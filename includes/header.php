<?php $flash = get_flash(); ?>
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e($title ?? 'Perpustakaan') ?></title>
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
<link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css" rel="stylesheet">
<link href="<?= BASE_URL ?>/assets/css/style.css" rel="stylesheet">
</head>
<body>
<nav class="navbar navbar-expand navbar-dark bg-gradient mb-4 shadow-sm">
<div class="container">
<a class="navbar-brand d-flex align-items-center" href="<?= BASE_URL ?>/">
<i class="bi bi-book me-2"></i> Perpustakaan
</a>
<div class="navbar-nav ms-auto">
<a class="nav-link px-3" href="<?= BASE_URL ?>/buku/"><i class="bi bi-book-half me-1"></i> Buku</a>
<a class="nav-link px-3" href="<?= BASE_URL ?>/peminjaman/"><i class="bi bi-journal-bookmark me-1"></i> Peminjaman</a>
</div>
</div>
</nav>
<main class="container">
<?php if ($flash): ?>
<div class="alert alert-<?= e($flash['tipe']) ?> alert-dismissible fade show" role="alert">
<?= e($flash['pesan']) ?>
<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
</div>
<?php endif; ?>