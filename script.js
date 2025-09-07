document.addEventListener('DOMContentLoaded', () => {
    // 获取DOM元素
    const textInput = document.getElementById('text-input');
    const morseOutput = document.getElementById('morse-output');
    const convertBtn = document.getElementById('convert-btn');
    const flashBtn = document.getElementById('flash-btn');
    const stopBtn = document.getElementById('stop-btn');
    const statusMessage = document.getElementById('status-message');
    
    // 创建闪光灯模拟元素
    const flashElement = document.createElement('div');
    flashElement.className = 'flash';
    document.body.appendChild(flashElement);
    
    // 莫斯码字典
    const morseDict = {
        'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.', 'F': '..-.', 'G': '--.',
        'H': '....', 'I': '..', 'J': '.---', 'K': '-.-', 'L': '.-..', 'M': '--', 'N': '-.',
        'O': '---', 'P': '.--.', 'Q': '--.-', 'R': '.-.', 'S': '...', 'T': '-', 'U': '..-',
        'V': '...-', 'W': '.--', 'X': '-..-', 'Y': '-.--', 'Z': '--..',
        '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
        '6': '-....', '7': '--...', '8': '---..', '9': '----.',
        '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--',
        '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...',
        ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-',
        '"': '.-..-.', '$': '...-..-', '@': '.--.-.',
        ' ': '/' // 空格转换为 /
    };
    
    // 莫斯码时间单位（毫秒）
    const timeUnit = 200; // 一个点的时间长度
    
    // 闪光灯控制变量
    let isFlashing = false;
    let flashInterval = null;
    let currentMorseCode = '';
    let currentPosition = 0;
    let stream = null;
    let track = null;
    
    // 转换文本为莫斯码
    function textToMorse(text) {
        return text.toUpperCase().split('').map(char => {
            return morseDict[char] || char; // 如果字符不在字典中，保持原样
        }).join(' ');
    }
    
    // 转换按钮点击事件
    convertBtn.addEventListener('click', () => {
        const text = textInput.value.trim();
        if (!text) {
            statusMessage.textContent = '请输入文本';
            return;
        }
        
        currentMorseCode = textToMorse(text);
        morseOutput.textContent = currentMorseCode;
        statusMessage.textContent = '转换完成';
    });
    
    // 请求摄像头权限并获取闪光灯
    async function getFlashlight() {
        try {
            // 请求摄像头权限
            stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' }
            });
            
            // 获取视频轨道
            track = stream.getVideoTracks()[0];
            
            // 检查是否支持闪光灯
            const capabilities = track.getCapabilities();
            if (!capabilities.torch) {
                throw new Error('您的设备不支持闪光灯');
            }
            
            statusMessage.textContent = '已获取闪光灯权限';
            return true;
        } catch (error) {
            console.error('获取闪光灯失败:', error);
            statusMessage.textContent = `获取闪光灯失败: ${error.message}`;
            
            // 如果无法获取真实闪光灯，使用屏幕模拟
            statusMessage.textContent = '使用屏幕模拟闪光灯';
            return false;
        }
    }
    
    // 控制闪光灯
    async function setTorch(on) {
        if (track && track.getCapabilities().torch) {
            try {
                await track.applyConstraints({
                    advanced: [{ torch: on }]
                });
                return true;
            } catch (error) {
                console.error('控制闪光灯失败:', error);
                return false;
            }
        } else {
            // 使用屏幕模拟闪光灯
            flashElement.style.display = on ? 'block' : 'none';
            return true;
        }
    }
    
    // 发送莫斯码
    async function sendMorseCode() {
        if (!currentMorseCode) {
            statusMessage.textContent = '请先转换文本';
            return;
        }
        
        // 获取闪光灯权限
        const hasFlashlight = await getFlashlight();
        
        // 启用停止按钮，禁用其他按钮
        stopBtn.disabled = false;
        flashBtn.disabled = true;
        convertBtn.disabled = true;
        
        isFlashing = true;
        currentPosition = 0;
        
        // 开始发送莫斯码
        statusMessage.textContent = '正在发送莫斯码...';
        sendNextSignal();
    }
    
    // 发送下一个信号
    function sendNextSignal() {
        if (!isFlashing || currentPosition >= currentMorseCode.length) {
            stopFlashing();
            return;
        }
        
        const signal = currentMorseCode[currentPosition];
        let duration = 0;
        
        switch (signal) {
            case '.':
                // 点 - 短闪
                setTorch(true);
                duration = timeUnit;
                break;
            case '-':
                // 划 - 长闪
                setTorch(true);
                duration = timeUnit * 3;
                break;
            case ' ':
                // 字符间隔
                setTorch(false);
                duration = timeUnit;
                break;
            case '/':
                // 单词间隔
                setTorch(false);
                duration = timeUnit * 7;
                break;
            default:
                // 其他字符
                duration = timeUnit;
                break;
        }
        
        // 高亮显示当前发送的字符
        highlightCurrentPosition();
        
        // 设置下一个信号的定时器
        setTimeout(() => {
            // 如果是点或划，需要在发送后关闭闪光灯
            if (signal === '.' || signal === '-') {
                setTorch(false);
                // 字符内部的间隔为一个时间单位
                setTimeout(() => {
                    currentPosition++;
                    sendNextSignal();
                }, timeUnit);
            } else {
                currentPosition++;
                sendNextSignal();
            }
        }, duration);
    }
    
    // 高亮显示当前发送的字符
    function highlightCurrentPosition() {
        const morseText = currentMorseCode;
        const beforeCurrent = morseText.substring(0, currentPosition);
        const current = morseText.substring(currentPosition, currentPosition + 1);
        const afterCurrent = morseText.substring(currentPosition + 1);
        
        morseOutput.innerHTML = `${beforeCurrent}<span style="background-color: #ffeb3b;">${current}</span>${afterCurrent}`;
    }
    
    // 停止发送
    function stopFlashing() {
        isFlashing = false;
        setTorch(false);
        
        // 释放摄像头资源
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            stream = null;
            track = null;
        }
        
        // 重置按钮状态
        stopBtn.disabled = true;
        flashBtn.disabled = false;
        convertBtn.disabled = false;
        
        statusMessage.textContent = '发送已停止';
    }
    
    // 闪光灯按钮点击事件
    flashBtn.addEventListener('click', sendMorseCode);
    
    // 停止按钮点击事件
    stopBtn.addEventListener('click', stopFlashing);
});