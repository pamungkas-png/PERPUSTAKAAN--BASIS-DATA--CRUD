# Sistem Informasi Perpustakaan - CRUD Studi Kasus 1

Aplikasi web berbasis PHP Native yang mengimplementasikan operasi CRUD (Create, Read, Update, Delete) untuk manajemen perpustakaan, sesuai dengan materi Praktikum Basis Data "Studi Kasus 1: Sistem Informasi Perpustakaan".

## Struktur Project

```
perpus/
├── index.php                      # Redirect ke halaman buku
├── db_perpustakaan.sql            # Skrip basis data (MySQL/MariaDB)
├── README.md                      # Panduan ini
├── config/
│   └── config.php                 # Konstanta aplikasi + koneksi PDO
├── includes/
│   ├── functions.php              # Fungsi bantu (escape, flash, validasi)
│   ├── header.php                 # Template header + navbar + flash
│   └── footer.php                 # Template footer
├── assets/css/
│   └── style.css                  # CSS tambahan (tampilan menarik)
├── buku/
│   ├── index.php                  # READ: daftar buku + pencarian
│   ├── tambah.php                 # CREATE: tambah buku
│   ├── edit.php                   # UPDATE: ubah data buku
│   ├── hapus.php                  # DELETE: hapus buku
│   └── _form.php                  # Potongan form (digabung tambah & edit)
└── peminjaman/
    ├── index.php                  # READ: daftar transaksi (JOIN)
    ├── tambah.php                 # CREATE: catat peminjaman (transaksi)
    ├── kembalikan.php             # UPDATE: proses pengembalian
    └── hapus.php                  # DELETE: hapus transaksi
```

## Fitur Utama

### Modul Buku (CRUD penuh)
- Menampilkan daftar buku dengan fitur pencarian judul/pengarang
- Menambah buku baru dengan validasi input (format ID Bxxx, tahun angka, stok >= 0)
- Mengubah data buku (ID tidak dapat diubah)
- Menghapus buku, dengan penolakan jika sudah memiliki riwayat peminjaman (error 1451)

### Modul Peminjaman
- Menampilkan transaksi peminjaman dengan INNER JOIN (anggota + buku)
- Filter status (Semua / Dipinjam / Kembali)
- Penanda keterlambatan (lebih dari 7 hari)
- Mencatat peminjaman baru menggunakan transaksi basis data (atomic)
- Dropdown anggota dan buku (hanya yang stok > 0)
- Memproses pengembalian buku (kembalikan stok)
- Menghapus transaksi peminjaman

## Aturan Bisnis (dari PDF)

1. Stok berkurang saat buku dipinjam, bertambah saat dikembalikan; stok 0 tidak dapat dipinjam
2. Batas peminjaman 7 hari; keterlambatan dihitung dengan `DATEDIFF(CURDATE(), tgl_pinjam) - 7`
3. ID buku berformat `Bxxx` (contoh B008) dan tidak boleh diubah setelah disimpan
4. Buku yang sudah memiliki riwayat peminjaman tidak dapat dihapus (dilindungi foreign key)
5. Semua operasi yang mengubah data menggunakan `POST` (keamanan)
6. Menggunakan prepared statement untuk mencegah SQL injection

## Persyaratan

- PHP 8.0 atau lebih baru dengan ekstensi `pdo_mysql`
- MySQL/MariaDB dengan basis data `db_perpustakaan`
- Web server (Apache/Nginx) atau server bawaan PHP

## Cara Instalasi & Menjalankan

### 1. Siapkan Basis Data
Buat basis data dan tabel dengan menjalankan skrip SQL:
```bash
mysql -u root -p < db_perpustakaan.sql
```

### 2. Konfigurasi Koneksi
Buka `config/config.php` dan sesuaikan kredensial basis data jika perlu:
```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'db_perpustakaan');
define('DB_USER', 'root');
define('DB_PASS', '');
```

### 3. Jalankan Aplikasi

**Opsi A: XAMPP / Laragon**
- Letakkan folder `perpus` di `htdocs` (XAMPP) atau `www` (Laragon)
- Jalankan Apache dan MySQL
- Buka `http://localhost/perpus/` di browser

**Opsi B: Server bawaan PHP**
```bash
cd perpus
php -S localhost:8000
```
- Buka `http://localhost:8000` di browser

## Teknologi yang Digunakan

- PHP Native (PDO untuk koneksi basis data)
- MySQL/MariaDB
- Bootstrap 5 (CDN) untuk tampilan responsif
- Bootstrap Icons untuk ikon
- CSS kustom untuk penataan tambahan

## Keamanan

- Prepared statement (parameter binding) pada semua query
- Escape output dengan `htmlspecialchars()` untuk mencegah XSS
- Validasi input di sisi server
- Operasi menghapus menggunakan `POST` (bukan `GET`)
- Transaksi basis data untuk operasi peminjaman
- Pesan flash untuk umpan balik pengguna
