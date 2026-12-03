const express = require('express');
const { query, getPool } = require('../db');

const router = express.Router();

function isValidIsoDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }
    const [year, month, day] = value.split('-').map(Number);
    const dt = new Date(Date.UTC(year, month - 1, day));
    return (
        dt.getUTCFullYear() === year &&
        dt.getUTCMonth() + 1 === month &&
        dt.getUTCDate() === day
    );
}

// GET /api/peminjaman?status=dipinjam|kembali
router.get('/', async (req, res, next) => {
    try {
        const status = String(req.query.status ?? '').trim();
        let sql = `
            SELECT p.id_pinjam, a.nama, b.judul,
                   DATE_FORMAT(p.tgl_pinjam, '%Y-%m-%d') AS tgl_pinjam,
                   DATE_FORMAT(p.tgl_kembali, '%Y-%m-%d') AS tgl_kembali,
                   p.status,
                   CASE
                       WHEN p.status = 'dipinjam'
                       THEN GREATEST(DATEDIFF(CURDATE(), p.tgl_pinjam) - 7, 0)
                       ELSE 0
                   END AS hari_terlambat
            FROM peminjaman p
            INNER JOIN anggota a ON a.id_anggota = p.id_anggota
            INNER JOIN buku b ON b.id_buku = p.id_buku
        `;
        const params = [];

        if (status === 'dipinjam' || status === 'kembali') {
            sql += ' WHERE p.status = ?';
            params.push(status);
        }
        sql += ' ORDER BY p.tgl_pinjam DESC, p.id_pinjam DESC';

        const rows = await query(sql, params);
        res.json({ data: rows });
    } catch (err) {
        next(err);
    }
});

// GET /api/peminjaman/referensi - dropdown anggota & buku stok > 0
router.get('/referensi', async (req, res, next) => {
    try {
        const [anggota, buku] = await Promise.all([
            query('SELECT id_anggota, nama FROM anggota ORDER BY id_anggota'),
            query('SELECT id_buku, judul, stok FROM buku WHERE stok > 0 ORDER BY judul'),
        ]);
        res.json({ anggota, buku });
    } catch (err) {
        next(err);
    }
});

// POST /api/peminjaman
router.post('/', async (req, res, next) => {
    const id_anggota = String(req.body?.id_anggota ?? '').trim();
    const id_buku = String(req.body?.id_buku ?? '').trim();
    const tgl_pinjam = String(req.body?.tgl_pinjam ?? '').trim();

    const errors = [];
    if (!id_anggota || !id_buku) {
        errors.push('Anggota dan buku wajib dipilih.');
    }
    if (!isValidIsoDate(tgl_pinjam)) {
        errors.push('Tanggal pinjam tidak valid.');
    }
    if (errors.length > 0) {
        return res.status(400).json({ errors });
    }

    const pool = await getPool();
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const [anggotaRows] = await conn.execute(
            'SELECT 1 FROM anggota WHERE id_anggota = ?',
            [id_anggota]
        );
        if (anggotaRows.length === 0) {
            await conn.rollback();
            return res.status(400).json({ errors: ['Anggota tidak ditemukan.'] });
        }

        const [bukuRows] = await conn.execute(
            'SELECT stok FROM buku WHERE id_buku = ? FOR UPDATE',
            [id_buku]
        );
        if (bukuRows.length === 0 || Number(bukuRows[0].stok) < 1) {
            await conn.rollback();
            return res.status(400).json({
                errors: ['Stok buku habis atau buku tidak ditemukan.'],
            });
        }

        await conn.execute(
            "INSERT INTO peminjaman (id_anggota, id_buku, tgl_pinjam, status) VALUES (?, ?, ?, 'dipinjam')",
            [id_anggota, id_buku, tgl_pinjam]
        );
        await conn.execute('UPDATE buku SET stok = stok - 1 WHERE id_buku = ?', [id_buku]);

        await conn.commit();
        res.status(201).json({ message: 'Peminjaman berhasil dicatat.' });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

// POST /api/peminjaman/:id/kembalikan
router.post('/:id/kembalikan', async (req, res, next) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID peminjaman tidak valid.' });
    }

    const pool = await getPool();
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const [rows] = await conn.execute(
            'SELECT id_buku, status FROM peminjaman WHERE id_pinjam = ? FOR UPDATE',
            [id]
        );
        if (rows.length === 0 || rows[0].status !== 'dipinjam') {
            await conn.rollback();
            return res.status(400).json({
                error: 'Transaksi tidak ditemukan atau sudah dikembalikan.',
            });
        }

        await conn.execute(
            "UPDATE peminjaman SET status = 'kembali', tgl_kembali = CURDATE() WHERE id_pinjam = ?",
            [id]
        );
        await conn.execute('UPDATE buku SET stok = stok + 1 WHERE id_buku = ?', [
            rows[0].id_buku,
        ]);

        await conn.commit();
        res.json({ message: 'Buku berhasil dikembalikan.' });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

// DELETE /api/peminjaman/:id
router.delete('/:id', async (req, res, next) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID peminjaman tidak valid.' });
    }

    const pool = await getPool();
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const [rows] = await conn.execute(
            'SELECT id_buku, status FROM peminjaman WHERE id_pinjam = ? FOR UPDATE',
            [id]
        );
        if (rows.length === 0) {
            await conn.rollback();
            return res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
        }

        if (rows[0].status === 'dipinjam') {
            await conn.execute('UPDATE buku SET stok = stok + 1 WHERE id_buku = ?', [
                rows[0].id_buku,
            ]);
        }

        await conn.execute('DELETE FROM peminjaman WHERE id_pinjam = ?', [id]);
        await conn.commit();
        res.json({ message: 'Transaksi berhasil dihapus.' });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

module.exports = router;
