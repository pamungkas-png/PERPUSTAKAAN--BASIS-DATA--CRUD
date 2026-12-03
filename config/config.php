<?php
// ---------- Pengaturan aplikasi ----------
$docRoot = !empty($_SERVER['DOCUMENT_ROOT']) ? realpath($_SERVER['DOCUMENT_ROOT']) : false;
$appRoot = realpath(dirname(__DIR__));
$baseUrl = '';
if ($docRoot !== false && $appRoot !== false) {
    $docRootNorm = rtrim(str_replace('\\', '/', $docRoot), '/');
    $appRootNorm = rtrim(str_replace('\\', '/', $appRoot), '/');
    if (strpos($appRootNorm, $docRootNorm) === 0) {
        $rel = substr($appRootNorm, strlen($docRootNorm));
        $baseUrl = ($rel === false || $rel === '/') ? '' : $rel;
    }
}
define('BASE_URL', $baseUrl);
date_default_timezone_set('Asia/Jakarta');

// ---------- Pengaturan basis data ----------
define('DB_HOST', 'localhost');
define('DB_NAME', 'db_perpustakaan');
define('DB_USER', 'root');
define('DB_PASS', '');

try {
    $pdo = new PDO(
        'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
        DB_USER,
        DB_PASS,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );
} catch (PDOException $e) {
    die('Koneksi basis data gagal: ' . $e->getMessage());
}