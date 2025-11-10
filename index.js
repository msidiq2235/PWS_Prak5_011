const express = require('express');
const path = require('path');
const crypto = require('crypto');
const mysql = require('mysql2/promise'); // Import mysql2/promise
const app = express();
const port = 3000;

// --- 1. Konfigurasi Koneksi Database ---
const pool = mysql.createPool({
    host: 'localhost',      // Ganti jika perlu (seringkali 'localhost')
    user: 'root',           // Username MySQL kamu
    password: 'MSidiq',     // Password MySQL kamu
    database: 'apikey_db',
    port: '3307',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// --- 2. Rute Halaman Utama ---
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// --- 3. Rute Membuat API Key ---
app.post('/create', async (req, res) => {
    let connection;

    try {
        const username = req.body.username || 'Anonim';

        // Buat API Key acak
        const randomBytes = crypto.randomBytes(32);
        const rawToken = randomBytes.toString('base64url');
        const finalApiKey = `mh_${rawToken}`; // ← ini diperbaiki (tanda backtick salah di kode kamu)

        console.log(`[SERVER] Menyimpan API Key untuk ${username}...`);

        // Ambil koneksi dari pool
        connection = await pool.getConnection();

        // Simpan ke database
        const sql = "INSERT INTO api_keys (username, api_key) VALUES (?, ?)";
        await connection.execute(sql, [username, finalApiKey]);

        console.log(`[SERVER] API Key baru dibuat dan disimpan untuk ${username}: ${finalApiKey}`);

        // Kirim respon sukses
        res.status(201).json({
            success: true,
            apiKey: finalApiKey,
            message: 'API Key berhasil dibuat dan disimpan.'
        });

    } catch (error) {
        console.error('Error saat membuat atau menyimpan API Key:', error);
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan server saat memproses kunci.'
        });
    } finally {
        // Lepaskan koneksi
        if (connection) {
            connection.release();
            console.log("[SERVER] Koneksi dilepaskan.");
        }
    }
});

// --- 4. Jalankan Server ---
async function startServer() {
    try {
        // Tes koneksi database
        const connectionTest = await pool.getConnection();
        console.log('Koneksi ke database MySQL berhasil.');
        connectionTest.release();

        // Jalankan server
        app.listen(port, () => {
            console.log(`Server berjalan di http://localhost:${port}`);
        });
    } catch (error) {
        console.error('Gagal terhubung ke database:', error.message);
        process.exit(1);
    }
}

// Mulai server
startServer();
