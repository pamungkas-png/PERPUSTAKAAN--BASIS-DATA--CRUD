const express = require('express');
const { query } = require('../db');

const router = express.Router();

function ambilInputBuku(body = {}) {
    return {
        id_buku: String(body.id_buku ?? '').trim().toUpperCase(),
        judul: String(body.judul ?? '').trim(),
        pengarang: String(body.pengarang ?? '').trim(),
        penerbit: String(body.penerbit ?? '').trim(),
        tahun_terbit: body.tahun_terbit === null || body.tahun_terbit === undefined
            ? ''
            : String(body.tahun_terbit).trim(),
        stok: body.stok === null || body.stok === undefined
            ? '0'
            : String(body.stok).trim(),
    };
}

function validasiBuku(b) {
    const errors = [];
    if (!/^B\d{3}$/.test(b.id_buku)) {
        errors.push('ID buku harus berformat Bxxx, contoh B008.');
    }
    if (!b.judul) {
        errors.push('Judul wajib diisi.');
    }
    if (!b.pengarang) {
        errors.push('Pengarang wajib diisi.');
    }
    if (b.tahun_terbit !== '') {
        if (!/^\d+$/.test(b.tahun_terbit)) {
            errors.push('Tahun terbit harus berupa angka.');
        } else {
            const tahun = Number(b.tahun_terbit);
            if (tahun < 1900 || tahun > 2100) {
                errors.push('Tahun terbit harus antara 1900 dan 2100.');
            }
        }
    }
    if (!/^\d+$/.test(b.stok)) {
        errors.push('Stok harus bilangan bulat >= 0.');
    }
    return errors;
}

// GET /api/buku?q=...
router.get('/', async (req, res, next) => {
    try {
        const q = String(req.query.q ?? '').trim();
        let rows;
        if (q !== '') {
            const like = `%${q}%`;
            rows = await query(
                'SELECT * FROM buku WHERE judul LIKE ? OR pengarang LIKE ? ORDER BY id_buku',
                [like, like]
            );
        } else {
            rows = await query('SELECT * FROM buku ORDER BY id_buku');
        }
        res.json({ data: rows });
    } catch (err) {
        next(err);
    }
});

// GET /api/buku/:id
router.get('/:id', async (req, res, next) => {
    try {
        const rows = await query('SELECT * FROM buku WHERE id_buku = ?', [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Buku tidak ditemukan.' });
        }
        res.json({ data: rows[0] });
    } catch (err) {
        next(err);
    }
});

// POST /api/buku
router.post('/', async (req, res, next) => {
    try {
        const buku = ambilInputBuku(req.body);
        const errors = validasiBuku(buku);
        if (errors.length > 0) {
            return res.status(400).json({ errors });
        }

        await query(
            `INSERT INTO buku (id_buku, judul, pengarang, penerbit, tahun_terbit, stok)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                buku.id_buku,
                buku.judul,
                buku.pengarang,
                buku.penerbit !== '' ? buku.penerbit : null,
                buku.tahun_terbit !== '' ? Number(buku.tahun_terbit) : null,
                Number(buku.stok),
            ]
        );

        res.status(201).json({ message: 'Buku berhasil ditambahkan.' });
    } catch (err) {
        if (err && (err.errno === 1062 || err.code === 'ER_DUP_ENTRY')) {
            return res.status(409).json({ errors: ['ID buku sudah digunakan.'] });
        }
        next(err);
    }
});

// PUT /api/buku/:id
router.put('/:id', async (req, res, next) => {
    try {
        const existing = await query('SELECT * FROM buku WHERE id_buku = ?', [req.params.id]);
        if (existing.length === 0) {
            return res.status(404).json({ error: 'Buku tidak ditemukan.' });
        }

        const buku = ambilInputBuku(req.body);
        buku.id_buku = existing[0].id_buku; // ID tidak boleh diubah
        const errors = validasiBuku(buku);
        if (errors.length > 0) {
            return res.status(400).json({ errors });
        }

        await query(
            `UPDATE buku
             SET judul = ?, pengarang = ?, penerbit = ?, tahun_terbit = ?, stok = ?
             WHERE id_buku = ?`,
            [
                buku.judul,
                buku.pengarang,
                buku.penerbit !== '' ? buku.penerbit : null,
                buku.tahun_terbit !== '' ? Number(buku.tahun_terbit) : null,
                Number(buku.stok),
                buku.id_buku,
            ]
        );

        res.json({ message: 'Data buku berhasil diperbarui.' });
    } catch (err) {
        next(err);
    }
});

// DELETE /api/buku/:id
router.delete('/:id', async (req, res, next) => {
    try {
        const result = await query('DELETE FROM buku WHERE id_buku = ?', [req.params.id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Buku tidak ditemukan.' });
        }
        res.json({ message: `Buku ${req.params.id} berhasil dihapus.` });
    } catch (err) {
        if (err && (err.errno === 1451 || err.code === 'ER_ROW_IS_REFERENCED_2')) {
            return res.status(409).json({
                error: 'Buku tidak dapat dihapus karena memiliki riwayat peminjaman.',
            });
        }
        next(err);
    }
});

module.exports = router;
