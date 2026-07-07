const fs = require('fs');
const path = require('path');
const os = require('os');
const open = require('open');
const ytSearch = require('yt-search');
const util = require('util');
const exec = util.promisify(require('child_process').exec);
const say = require('say');
const http = require('http');
const weather = require('weather-js'); 

function botReply(message) {
    return new Promise((resolve) => {
        console.log(`🤖 Bot: ${message}`);
        say.speak(message, null, 1.0, (err) => {
            setTimeout(resolve, 500); 
        });
    });
}

async function executeCommand(command) {
    let originalCommand = command.trim();
    command = command.toLowerCase().replace(/[^\w\s]/gi, '').trim();
    if (!command) return;

    console.log(`\n🎤 Command Aayi: "${originalCommand}"`);

    // ==========================================
    // 🔊 1. VOLUME CONTROLS (Naya Feature)
    // ==========================================
    if (command === 'mute my pc' || command === 'unmute my pc' || command === 'mute volume') {
        await botReply("Toggling PC volume.");
        exec('powershell -c "(new-object -com wscript.shell).SendKeys([char]173)"');
    }
    else if (command.includes('volume up') || command.includes('increase volume')) {
        await botReply("Increasing volume.");
        // Volume 5 steps badhayega
        exec('powershell -c "$obj = new-object -com wscript.shell; 1..5 | % { $obj.SendKeys([char]175) }"');
    }
    else if (command.includes('volume down') || command.includes('decrease volume')) {
        await botReply("Decreasing volume.");
        // Volume 5 steps kam karega
        exec('powershell -c "$obj = new-object -com wscript.shell; 1..5 | % { $obj.SendKeys([char]174) }"');
    }

    // ==========================================
    // ⏱️ 4. SMART TIMER & REMINDERS (Naya Feature)
    // ==========================================
    else if (command.includes('timer') || command.includes('remind')) {
        // Command mein se number aur minute/second nikalna
        let timeMatch = command.match(/(\d+)\s*(minute|second|min|sec)/);
        
        if (timeMatch) {
            let timeValue = parseInt(timeMatch[1]);
            let timeUnit = timeMatch[2];
            // Milliseconds mein convert karna
            let milliseconds = (timeUnit.startsWith('min')) ? timeValue * 60000 : timeValue * 1000;
            
            await botReply(`Setting a timer for ${timeValue} ${timeUnit}s. I will remind you.`);
            
            // Background mein timer lagana
            setTimeout(() => {
                console.log(`\n⏰ 🤖 Bot: Sir, your timer for ${timeValue} ${timeUnit}s is complete!`);
                say.speak(`Sir, your timer for ${timeValue} ${timeUnit}s is complete!`);
            }, milliseconds);
        } else {
            await botReply("Please specify time. For example, say: set timer for 5 minutes.");
        }
    }

    // ==========================================
    // 🧹 5. PC CLEANUP (Naya Feature)
    // ==========================================
    else if (command.includes('empty recycle bin') || command.includes('clean my pc')) {
        await botReply("Emptying the recycle bin.");
        exec('powershell.exe -NoProfile -Command Clear-RecycleBin -Force').catch(() => {
            // Agar pehle se khali ho toh error ignore karega
        });
    }

    // ==========================================
    // 💻 PC SYSTEM CONTROLS (Purane)
    // ==========================================
    else if (command.includes('battery')) {
        try {
            const { stdout } = await exec('powershell "(Get-WmiObject win32_battery).estimatedchargeremaining"');
            await botReply(`Sir, your laptop battery is at ${stdout.trim()} percent.`);
        } catch (e) {
            await botReply("Sorry, main battery read nahi kar pa raha.");
        }
    }
    else if (command.includes('lock pc') || command.includes('lock my laptop')) {
        await botReply("Locking your PC screen right now.");
        exec('rundll32.exe user32.dll,LockWorkStation'); 
    }
    else if (command.includes('shutdown') || command.includes('turn off pc')) {
        await botReply("Warning! Your PC will shut down in 15 seconds.");
        exec('shutdown /s /t 15'); 
    }
    else if (command.includes('cancel shutdown') || command.includes('abort')) {
        await botReply("Shutdown cancelled.");
        exec('shutdown /a');
    }

    // ==========================================
    // ⛅ LIVE WEATHER
    // ==========================================
    else if (command.includes('weather') || command.includes('mausam')) {
        let city = command.replace(/what is the weather in/g, '').replace(/weather in/g, '').replace(/weather/g, '').replace(/mausam/g, '').trim();
        if (!city) city = 'Malakand'; 
        
        await botReply(`Checking live weather for ${city}...`);
        
        await new Promise((resolve) => {
            weather.find({search: city, degreeType: 'C'}, async function(err, result) {
                if (err || result.length === 0) {
                    await botReply("Sorry, mujhe us shehar ka mausam nahi mila.");
                } else {
                    let temp = result[0].current.temperature;
                    let condition = result[0].current.skytext;
                    await botReply(`The current temperature in ${city} is ${temp} degrees and the weather is ${condition}.`);
                }
                resolve();
            });
        });
    }
    // ==========================================
    // 📂 1. FILE FINDER (Naya Feature)
    // ==========================================
    else if (command.startsWith('find file')) {
        let fileName = command.replace('find file', '').trim();
        if (!fileName) {
            await botReply("Please, file ka naam batayein.");
            return;
        }

        await botReply(`Searching for ${fileName}. Please wait...`);

        try {
            // C drive mein dhoond raha hai (aap drive letter change kar sakte hain)
            // 'dir /s /b' command file dhundti hai
            const { stdout } = await exec(`dir C:\\*${fileName}* /s /b`);
            
            if (stdout) {
                let files = stdout.split('\n');
                let foundFile = files[0].trim(); // Pehli mili hui file
                await botReply(`File mil gayi hai! Opening it now.`);
                await open(foundFile);
            } else {
                await botReply("Sorry, mujhe yeh file nahi mili.");
            }
        } catch (e) {
            await botReply("File dhundne mein error aaya.");
        }
    }

    // ==========================================
    // 📁 REGULAR FEATURES
    // ==========================================
    else if (command.startsWith('save note')) {
        let note = command.replace('save note', '').trim();
        const notePath = path.join(os.homedir(), 'Desktop', 'MyNotes.txt');
        fs.appendFileSync(notePath, `- ${note}\n`);
        await botReply("Note saved on desktop.");
    }
    else if (command.startsWith('open app')) {
        let app = command.replace('open app', '').trim();
        await botReply(`Opening ${app}.`);
        exec(`start ${app}`).catch(() => botReply("Sorry, app nahi mili."));
    }
    else if (command.includes('make a folder')) {
        let folderName = command.includes('named') ? command.split('named')[1].trim() : command.replace('make a folder', '').trim();
        if (!folderName) folderName = 'NewBotFolder';
        const desktopPath = path.join(os.homedir(), 'Desktop', folderName);
        if (!fs.existsSync(desktopPath)) {
            fs.mkdirSync(desktopPath);
            await botReply(`${folderName} folder ban gaya hai.`);
        } else {
            await botReply("Yeh folder pehle se bana hua hai.");
        }
    }
    else if (command.startsWith('play')) {
        let song = command.replace('play', '').replace('on youtube', '').replace('youtube', '').trim();
        await botReply(`Playing ${song}`);
        try {
            const results = await ytSearch(song);
            if (results.videos.length > 0) {
                await open(results.videos[0].url); 
            } else {
                await botReply("Sorry, video nahi mili.");
            }
        } catch (error) {}
    }
    else if (command.startsWith('open')) {
        let site = command.replace('open', '').replace('web', '').trim();
        await botReply(`Opening ${site}.`);
        if (site === 'chatgpt' || site === 'ai') await open('https://chatgpt.com');
        else if (site === 'youtube') await open('https://youtube.com');
        else await open(`https://${site.replace(/\s+/g, '')}.com`);
    }
    else if (command.includes('time') || command.includes('waqt')) {
        let currentTime = new Date().toLocaleTimeString('ur-PK', { hour: '2-digit', minute: '2-digit' });
        await botReply(`The time is ${currentTime}`);
    }
    else if (command === 'exit' || command === 'stop') {
        await botReply("Goodbye sir!");
        process.exit(0);
    }
    
    // ==========================================
    // 🛑 IGNORE UNKNOWN COMMANDS
    // ==========================================
    else {
        console.log("🤖 Bot: (Shor ya na-samajh aane wali baat ko ignore kar diya gaya)");
    }
}

// === LOCAL SERVER & BROWSER UI ===
const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*'); 
    if (req.url.startsWith('/send-command')) {
        const urlParams = new URL(req.url, `http://${req.headers.host}`);
        const spokenText = urlParams.searchParams.get('text');
        
        if (spokenText) {
            await executeCommand(spokenText);
        }
        res.end('Success');
    }
});

server.listen(3000, async () => {
    console.log("=== AAPKA OFFLINE SMART BOT READY HAI ===");
    botReply("All systems are online. Ready for your command.");
    const htmlPath = path.join(os.tmpdir(), 'voice-bot.html');
    
    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Smart Assistant</title>
        <style>
            body { background: #0f0f1a; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; font-family: sans-serif; }
            .container { background: rgba(255, 255, 255, 0.05); backdrop-filter: blur(10px); border: 1px solid rgba(0, 242, 234, 0.3); padding: 40px; border-radius: 20px; box-shadow: 0 0 20px rgba(255, 0, 80, 0.5); text-align: center; color: white; width: 80%; max-width: 600px; }
            h1 { color: #00F2EA; text-shadow: 0 0 10px #00F2EA; }
            .status-box { margin-top: 20px; padding: 20px; border: 1px solid #FF0050; border-radius: 10px; box-shadow: inset 0 0 10px rgba(255, 0, 80, 0.2); }
            .input-area { margin-top: 30px; display: flex; gap: 10px; justify-content: center; }
            input[type="text"] { flex: 1; padding: 12px; border-radius: 8px; border: 1px solid #00F2EA; background: rgba(0,0,0,0.5); color: white; font-size: 16px; outline: none; }
            button { padding: 12px 25px; background: #00F2EA; color: black; border: none; border-radius: 8px; font-size: 16px; font-weight: bold; cursor: pointer; transition: 0.3s; }
            button:hover { background: #00c2bb; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>🎙️ Voice & Text Interface Active</h1>
            <p style="color: #ccc;">Bolein ya niche type karein...</p>
            <div class="status-box"><h2 id="result" style="color: #FF0050; font-weight: normal; margin: 0;">Listening...</h2></div>
            <div class="input-area">
                <input type="text" id="commandInput" placeholder="Type command here (e.g., set timer for 5 seconds)">
                <button onclick="sendTypedCommand()">Send</button>
            </div>
        </div>
        <script>
            let isProcessing = false; 
            const statusDisplay = document.getElementById('result');

            async function sendCommandToServer(text) {
                if (isProcessing) return;
                isProcessing = true;
                recognition.stop(); 
                
                statusDisplay.innerText = 'Processing: "' + text + '"...';
                statusDisplay.style.color = "#FFD700"; 

                try {
                    await fetch('http://localhost:3000/send-command?text=' + encodeURIComponent(text));
                } catch(e) {}

                isProcessing = false;
                statusDisplay.innerText = 'Listening...';
                statusDisplay.style.color = "#FF0050";
                recognition.start(); 
            }

            function sendTypedCommand() {
                const inputField = document.getElementById('commandInput');
                const text = inputField.value.trim();
                if(text) {
                    sendCommandToServer(text);
                    inputField.value = '';
                }
            }
            document.getElementById('commandInput').addEventListener('keypress', function(e) {
                if (e.key === 'Enter') sendTypedCommand();
            });

            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognition = new SpeechRecognition();
            recognition.continuous = true; 
            recognition.interimResults = false;
            
            recognition.onresult = function(event) {
                if (isProcessing) return; 
                const last = event.results.length - 1;
                const text = event.results[last][0].transcript;
                sendCommandToServer(text);
            };
            
            recognition.onend = function() { 
                if (!isProcessing) recognition.start(); 
            };
            recognition.start();
        </script>
    </body>
    </html>
    `;
    fs.writeFileSync(htmlPath, htmlContent);
    await open(htmlPath); 
});