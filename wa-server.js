const express = require('express');
const multer = require('multer');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const fs = require('fs');

const app = express();
const port = 3001;

// Jangan biarkan error tak terduga mematikan seluruh proses WA bot.
process.on('unhandledRejection', (reason) => {
    console.error('WA-BOT Unhandled Rejection:', reason?.message || reason);
});
process.on('uncaughtException', (err) => {
    console.error('WA-BOT Uncaught Exception:', err?.message || err);
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

let qrCodeDataUrl = null;
let clientStatus = 'DISCONNECTED';
let isInitializing = false;

// --- Helpers for reliable sending -------------------------------------------
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const withTimeout = (promise, ms, label) => {
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(
            () => reject(new Error(`${label} timeout setelah ${Math.round(ms / 1000)} detik.`)),
            ms
        );
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};

// Serialize all sends so parallel requests don't break the WA Web session.
let sendQueue = Promise.resolve();
const enqueueSend = (task) => {
    const run = sendQueue.then(task, task);
    sendQueue = run.catch(() => {});
    return run;
};

const initializeClient = () => {
    if (isInitializing) return;
    isInitializing = true;
    client.initialize()
        .catch((err) => console.error('WA-BOT: Gagal initialize:', err.message))
        .finally(() => { isInitializing = false; });
};

const getExecutablePath = () => {
    // Jalur untuk Docker (Linux) - Chrome biasanya di /usr/bin/google-chrome
    if (process.env.PUPPETEER_EXECUTABLE_PATH) {
        return process.env.PUPPETEER_EXECUTABLE_PATH;
    }

    // Coba berbagai jalur Chrome di Linux/Docker
    const linuxPaths = [
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/chromium-browser',
        '/usr/bin/chromium',
        '/opt/google/chrome/chrome',
        '/app/.cache/puppeteer/chrome',
    ];
    for (const p of linuxPaths) {
        try {
            if (fs.existsSync(p)) return p;
        } catch {}
    }

    // Jalur untuk Windows Lokal (fallback)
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

client.on('error', (err) => {
    console.error('WA-BOT Client Error:', err?.message || err);
});

client.on('qr', async (qr) => {
    console.log('WA-BOT: QR Code Received! Scan this to login.');
    try {
        qrCodeDataUrl = await qrcode.toDataURL(qr);
        clientStatus = 'QR';
    } catch (err) {
        console.error('WA-BOT: Gagal membuat QR data URL:', err.message);
    }
});

client.on('ready', () => {
    console.log('WA-BOT: Client is ready!');
    clientStatus = 'CONNECTED';
    qrCodeDataUrl = null;
});

client.on('authenticated', () => {
    console.log('WA-BOT: Authenticated!');
    clientStatus = 'CONNECTED';
    qrCodeDataUrl = null;
});

client.on('disconnected', (reason) => {
    console.log('WA-BOT: Disconnected!', reason);
    clientStatus = 'DISCONNECTED';
    qrCodeDataUrl = null;
    // Re-initialize once after a short delay so a new QR can be generated.
    setTimeout(initializeClient, 3000);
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
initializeClient();

// API: Get Status
app.get('/status', (req, res) => {
    res.json({
        status: clientStatus,
        qrUrl: qrCodeDataUrl
    });
});

// API: Send Message
app.post('/send', async (req, res) => {
    const body = req.body || {};
    const target = body.target ?? body.phone;
    const { message, filename, file_base64, mimetype } = body;

    if (clientStatus !== 'CONNECTED') {
        return res.status(400).json({ success: false, error: 'WhatsApp belum terhubung (belum scan QR). Pastikan QR code telah discan di http://localhost:3001.' });
    }

    if (!target) {
        return res.status(400).json({ success: false, error: 'Target (nomor HP) wajib diisi.' });
    }

    // Bersihkan nomor: buang suffix @c.us / @s.whatsapp.net, spasi, tanda baca.
    let formattedPhone = String(target).trim().replace(/@.*$/, '').replace(/\D/g, '');
    if (formattedPhone.startsWith('0')) {
        formattedPhone = '62' + formattedPhone.substring(1);
    } else if (formattedPhone.startsWith('8')) {
        formattedPhone = '62' + formattedPhone;
    }

    if (formattedPhone.length < 8) {
        return res.status(400).json({ success: false, error: 'Nomor HP tidak valid.' });
    }

    // Validasi ukuran file (WhatsApp document limit jauh lebih besar, tapi
    // base64 via JSON membebani memori; batasi di 16 MB agar stabil).
    let media = null;
    if (file_base64) {
        const approxBytes = Math.ceil((String(file_base64).length * 3) / 4);
        if (approxBytes > 16 * 1024 * 1024) {
            return res.status(413).json({
                success: false,
                error: `Ukuran file terlalu besar (${(approxBytes / 1024 / 1024).toFixed(1)} MB). Maksimal 16 MB.`
            });
        }
        try {
            media = new MessageMedia(
                mimetype || 'application/pdf',
                file_base64,
                filename || 'document.pdf'
            );
        } catch (mediaErr) {
            console.error('WA-BOT Error creating MessageMedia:', mediaErr);
            return res.status(500).json({ success: false, error: 'Error membuat media pesan WhatsApp.' });
        }
    }

    try {
        await enqueueSend(async () => {
            // Verifikasi nomor dengan retry (getNumberId kadang gagal sementara
            // saat WA Web sedang sync).
            let numberId = null;
            let lastGetNumberError = null;
            for (let attempt = 1; attempt <= 2; attempt++) {
                try {
                    numberId = await withTimeout(client.getNumberId(formattedPhone), 15000, 'Verifikasi nomor');
                } catch (err) {
                    lastGetNumberError = err;
                    numberId = null;
                }
                if (numberId) break;
                if (attempt < 2) await sleep(1500 * attempt);
            }

            if (!numberId) {
                if (clientStatus !== 'CONNECTED') {
                    const disconnected = new Error('WhatsApp terputus saat verifikasi nomor. Silakan scan QR ulang di http://localhost:3001.');
                    disconnected.statusCode = 503;
                    throw disconnected;
                }
                const notRegistered = new Error('Nomor HP tidak terdaftar di WhatsApp atau gagal diverifikasi. Pastikan nomor aktif di WhatsApp.');
                notRegistered.statusCode = 400;
                notRegistered.cause = lastGetNumberError;
                throw notRegistered;
            }

            const chatId = numberId._serialized || `${formattedPhone}@c.us`;

            // Kirim dengan retry untuk error sementara (mis. sesi sedang reconnect).
            let lastSendError = null;
            for (let attempt = 1; attempt <= 2; attempt++) {
                try {
                    if (clientStatus !== 'CONNECTED') {
                        throw new Error('WhatsApp terputus saat proses pengiriman.');
                    }
                    if (media) {
                        await withTimeout(
                            client.sendMessage(chatId, media, { caption: message || '' }),
                            75000,
                            'Kirim pesan'
                        );
                    } else {
                        await withTimeout(client.sendMessage(chatId, message), 45000, 'Kirim pesan');
                    }
                    lastSendError = null;
                    break;
                } catch (err) {
                    lastSendError = err;
                    console.error(`WA-BOT send attempt ${attempt} gagal:`, err.message);
                    if (attempt < 2) await sleep(2000 * attempt);
                }
            }

            if (lastSendError) {
                throw new Error(lastSendError.message || 'Gagal mengirim pesan WhatsApp.');
            }
        });

        return res.json({ success: true, detail: 'Pesan berhasil dikirim via WA Lokal!' });
    } catch (error) {
        console.error('WA-BOT Error Sending:', error);

        // Bug kompatibilitas whatsapp-web.js: media (nota/tagihan) gagal
        // dikirim karena field __x_id menimpa id pesan. Patch ada di
        // patches/whatsapp-web.js+1.34.7.patch dan dipasang saat npm install.
        if (/Data passed to getter must include an id property/i.test(error?.message || '')) {
            return res.status(503).json({
                success: false,
                error: 'Pengiriman media WA gagal karena bug kompatibilitas WhatsApp Web. Jalankan ulang "npm install" / rebuild container agar patch whatsapp-web.js terpasang.'
            });
        }

        return res.status(error.statusCode || 500).json({ success: false, error: error.message || 'Terjadi kesalahan tak terduga saat mengirim WA.' });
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
            setTimeout(initializeClient, 2000);
            res.json({ success: true });
        } else {
            res.json({ success: false, error: 'Not connected' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Storage Cleanup Cron Job (Runs every 24 hours)
const uploadsDir = path.join(__dirname, 'uploads');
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
                // Folder uploads/site berisi foto alat dan wisata, jangan ikut dihapus.
                if (stat.isFile() && now - stat.mtimeMs > MAX_AGE_MS) {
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

// Hanya bisa dipanggil dari server ini (lewat /api/wa dan /api/whatsapp yang butuh login).
// Kalau terbuka ke jaringan, siapa pun bisa mengirim WhatsApp atas nama usaha ini.
app.listen(port, '127.0.0.1', () => {
    console.log(`WA-BOT Server berjalan di http://localhost:${port}`);
});
