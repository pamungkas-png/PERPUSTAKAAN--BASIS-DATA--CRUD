const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const express = require('express');
const bukuRoutes = require('./routes/buku');
const peminjamanRoutes = require('./routes/peminjaman');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// API Routes - Buku
app.use('/api/buku', bukuRoutes);
app.use('/api/peminjaman', peminjamanRoutes);

// Frontend - serve static HTML
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error handler untuk API
app.use('/api', (err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Terjadi kesalahan pada server atau basis data.' });
});

app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});