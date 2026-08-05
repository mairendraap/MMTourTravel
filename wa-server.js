const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const fs = require('fs');

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

let qrCodeDataUrl = null;
let clientStatus = 'DISCONNECTED';

const getExecutablePath = () => {
    // Jalur untuk Docker (Linux)
    if (process.env.PUPPETEER_EXECUTABLE_PATH) {
        return process.env.PUPPETEER_EXECUTABLE_PATH;
    }

    // Jalur untuk Windows Lokal
    const paths = [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
    ];
    for (const p of paths) {
        if (fs.existsSync(p)) return p;
    }
    return undefined;
};

const client = new Client({
    authStrategy: new LocalAuth({ dataPath: './.wwebjs_auth' }),
    puppeteer: {
        executablePath: getExecutablePath(),
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
    }
});

client.on('qr', async (qr) => {
    console.log('WA-BOT: QR Code Received! Scan this to login.');
    qrCodeDataUrl = await qrcode.toDataURL(qr);
    clientStatus = 'QR';
});

client.on('ready', () => {
    console.log('WA-BOT: Client is ready!');
    clientStatus = 'CONNECTED';
    qrCodeDataUrl = null;
});

client.on('authenticated', () => {
    console.log('WA-BOT: Authenticated!');
    clientStatus = 'CONNECTED';
});

client.on('disconnected', (reason) => {
    console.log('WA-BOT: Disconnected!', reason);
    clientStatus = 'DISCONNECTED';
    // Restart client to get a new QR code
    client.initialize();
});

const path = require('path');
const cleanLockFiles = (dir) => {
    if (!fs.existsSync(dir)) return;
    try {
        const files = fs.readdirSync(dir);
        for (const file of files) {
            const fullPath = path.join(dir, file);
            try {
                if (file === 'SingletonLock' || file === 'SingletonCookie' || file === 'SingletonSocket') {
                    fs.unlinkSync(fullPath);
                    console.log(`WA-BOT: Deleted lock file: ${fullPath}`);
                    continue;
                }
                const stat = fs.lstatSync(fullPath);
                if (stat.isDirectory()) {
                    cleanLockFiles(fullPath);
                }
            } catch (e) {
                // Ignore stat/unlink errors for individual files
            }
        }
    } catch (err) {
        console.error('WA-BOT: Error reading directory:', err.message);
    }
};

cleanLockFiles(path.join(__dirname, '.wwebjs_auth'));
client.initialize();

// API: Get Status
app.get('/status', (req, res) => {
    res.json({
        status: clientStatus,
        qrUrl: qrCodeDataUrl
    });
});

// API: Send Message
app.post('/send', async (req, res) => {
    try {
        if (clientStatus !== 'CONNECTED') {
            return res.status(400).json({ success: false, error: 'WhatsApp belum terhubung (belum scan QR).' });
        }

        const { target, message, filename, file_base64, mimetype } = req.body;

        if (!target) {
            return res.status(400).json({ success: false, error: 'Target (nomor HP) wajib diisi.' });
        }

        let formattedPhone = target.trim().replace(/\D/g, '');
        if (formattedPhone.startsWith('0')) {
            formattedPhone = '62' + formattedPhone.substring(1);
        }

        // Cek apakah nomor valid dan dapatkan ID-nya
        const numberId = await client.getNumberId(formattedPhone);
        if (!numberId) {
            return res.status(400).json({ success: false, error: 'Nomor HP tidak terdaftar di WhatsApp.' });
        }
        
        const chatId = numberId._serialized;

        let media = null;
        if (file_base64) {
            media = new MessageMedia(
                mimetype || 'application/pdf',
                file_base64,
                filename || 'document.pdf'
            );
        }

        if (media) {
            await client.sendMessage(chatId, media, { caption: message || '' });
        } else {
            await client.sendMessage(chatId, message);
        }

        return res.json({ success: true, detail: 'Pesan berhasil dikirim via WA Lokal!' });
    } catch (error) {
        console.error('WA-BOT Error Sending:', error);
        return res.status(500).json({ success: false, error: error.message });
    }
});

// API: Logout
app.post('/logout', async (req, res) => {
    try {
        if (clientStatus === 'CONNECTED') {
            await client.logout();
            clientStatus = 'DISCONNECTED';
            qrCodeDataUrl = null;
            // Restart client to get a new QR code
            client.initialize();
            res.json({ success: true });
        } else {
            res.json({ success: false, error: 'Not connected' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Storage Cleanup Cron Job (Runs every 24 hours)
const uploadsDir = path.join(__dirname, 'public', 'uploads');
const cleanOldUploads = () => {
    if (!fs.existsSync(uploadsDir)) return;
    try {
        const files = fs.readdirSync(uploadsDir);
        const now = Date.now();
        const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 Days

        let deletedCount = 0;
        for (const file of files) {
            const filePath = path.join(uploadsDir, file);
            try {
                const stat = fs.statSync(filePath);
                if (now - stat.mtimeMs > MAX_AGE_MS) {
                    fs.unlinkSync(filePath);
                    deletedCount++;
                }
            } catch (err) {
                // Ignore individual file errors
            }
        }
        if (deletedCount > 0) {
            console.log(`STORAGE-CLEANUP: Deleted ${deletedCount} old files from uploads folder.`);
        }
    } catch (err) {
        console.error('STORAGE-CLEANUP Error:', err.message);
    }
};

// Run cleanup once on startup, then every 24 hours
setTimeout(cleanOldUploads, 5000); // Wait 5s after boot
setInterval(cleanOldUploads, 24 * 60 * 60 * 1000);

app.listen(port, () => {
    console.log(`WA-BOT Server berjalan di http://localhost:${port}`);
});
