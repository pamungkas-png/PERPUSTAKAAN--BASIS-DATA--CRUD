const state = {
    activeTab: 'buku',
    bukuMode: 'tambah',
    editingBukuId: null,
    searchQuery: '',
    statusFilter: '',
};

const modalBukuEl = document.getElementById('modalBuku');
const modalPeminjamanEl = document.getElementById('modalPeminjaman');
const modalBuku = new bootstrap.Modal(modalBukuEl);
const modalPeminjaman = new bootstrap.Modal(modalPeminjamanEl);

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function showFlash(type, message) {
    const container = document.getElementById('flash-container');
    container.innerHTML = `
        <div class="alert alert-${escapeHtml(type)} alert-dismissible fade show" role="alert">
            ${escapeHtml(message)}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;
}

function renderFormErrors(containerId, errors) {
    const el = document.getElementById(containerId);
    if (!errors || errors.length === 0) {
        el.innerHTML = '';
        return;
    }
    const items = errors.map((err) => `<li>${escapeHtml(err)}</li>`).join('');
    el.innerHTML = `<div class="alert alert-danger"><ul class="mb-0">${items}</ul></div>`;
}

async function apiJson(url, options = {}) {
    const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
        const err = new Error(body.error || 'Terjadi kesalahan pada server.');
        err.errors = body.errors || (body.error ? [body.error] : ['Terjadi kesalahan pada server.']);
        throw err;
    }
    return body;
}

function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('[data-tab]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.getElementById('section-buku').classList.toggle('d-none', tab !== 'buku');
    document.getElementById('section-peminjaman').classList.toggle('d-none', tab !== 'peminjaman');
    if (tab === 'buku') {
        loadBuku();
    } else {
        loadPeminjaman();
    }
}

async function loadBuku() {
    const tbody = document.getElementById('tbody-buku');
    try {
        const params = new URLSearchParams();
        if (state.searchQuery) {
            params.set('q', state.searchQuery);
        }
        const qs = params.toString() ? `?${params.toString()}` : '';
        const { data } = await apiJson(`/api/buku${qs}`);

        if (data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-muted py-4">Data tidak ditemukan</td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = data
            .map(
                (b) => `
                <tr>
                    <td>${escapeHtml(b.id_buku)}</td>
                    <td>${escapeHtml(b.judul)}</td>
                    <td>${escapeHtml(b.pengarang)}</td>
                    <td>${escapeHtml(b.penerbit || '-')}</td>
                    <td>${escapeHtml(b.tahun_terbit || '-')}</td>
                    <td>${escapeHtml(b.stok)}</td>
                    <td>
                        <button type="button" class="btn btn-sm btn-warning btn-edit-buku" data-id="${escapeHtml(b.id_buku)}">
                            <i class="bi bi-pencil"></i> Edit
                        </button>
                        <button type="button" class="btn btn-sm btn-danger btn-hapus-buku" data-id="${escapeHtml(b.id_buku)}">
                            <i class="bi bi-trash"></i> Hapus
                        </button>
                    </td>
                </tr>
            `
            )
            .join('');
    } catch (err) {
        showFlash('danger', err.message);
    }
}

async function loadPeminjaman() {
    const tbody = document.getElementById('tbody-peminjaman');
    try {
        const params = new URLSearchParams();
        if (state.statusFilter) {
            params.set('status', state.statusFilter);
        }
        const qs = params.toString() ? `?${params.toString()}` : '';
        const { data } = await apiJson(`/api/peminjaman${qs}`);

        if (data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-muted py-4">Belum ada transaksi</td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = data
            .map((p) => {
                let badge;
                if (p.status === 'kembali') {
                    badge = '<span class="badge bg-success">kembali</span>';
                } else if (Number(p.hari_terlambat) > 0) {
                    badge = `<span class="badge bg-danger">terlambat ${escapeHtml(p.hari_terlambat)} hari</span>`;
                } else {
                    badge = '<span class="badge bg-warning text-dark">dipinjam</span>';
                }

                const kembalikanBtn =
                    p.status === 'dipinjam'
                        ? `<button type="button" class="btn btn-sm btn-primary btn-kembalikan" data-id="${escapeHtml(p.id_pinjam)}">
                               <i class="bi bi-arrow-return-left"></i> Kembalikan
                           </button>`
                        : '';

                return `
                    <tr>
                        <td>${escapeHtml(p.id_pinjam)}</td>
                        <td>${escapeHtml(p.nama)}</td>
                        <td>${escapeHtml(p.judul)}</td>
                        <td>${escapeHtml(p.tgl_pinjam)}</td>
                        <td>${escapeHtml(p.tgl_kembali || '-')}</td>
                        <td>${badge}</td>
                        <td>
                            ${kembalikanBtn}
                            <button type="button" class="btn btn-sm btn-danger btn-hapus-pinjam" data-id="${escapeHtml(p.id_pinjam)}">
                                <i class="bi bi-trash"></i> Hapus
                            </button>
                        </td>
                    </tr>
                `;
            })
            .join('');
    } catch (err) {
        showFlash('danger', err.message);
    }
}

function openTambahBuku() {
    state.bukuMode = 'tambah';
    state.editingBukuId = null;
    document.getElementById('modalBukuTitle').innerHTML = '<i class="bi bi-plus me-2"></i>Tambah Buku';
    renderFormErrors('buku-form-errors', []);
    const idInput = document.getElementById('buku-id');
    idInput.readOnly = false;
    idInput.value = '';
    document.getElementById('buku-judul').value = '';
    document.getElementById('buku-pengarang').value = '';
    document.getElementById('buku-penerbit').value = '';
    document.getElementById('buku-tahun').value = '';
    document.getElementById('buku-stok').value = '0';
    modalBuku.show();
}

async function openEditBuku(idBuku) {
    try {
        const { data } = await apiJson(`/api/buku/${encodeURIComponent(idBuku)}`);
        state.bukuMode = 'edit';
        state.editingBukuId = data.id_buku;
        document.getElementById('modalBukuTitle').innerHTML = '<i class="bi bi-pencil me-2"></i>Edit Buku';
        renderFormErrors('buku-form-errors', []);
        const idInput = document.getElementById('buku-id');
        idInput.readOnly = true;
        idInput.value = data.id_buku;
        document.getElementById('buku-judul').value = data.judul;
        document.getElementById('buku-pengarang').value = data.pengarang;
        document.getElementById('buku-penerbit').value = data.penerbit || '';
        document.getElementById('buku-tahun').value = data.tahun_terbit || '';
        document.getElementById('buku-stok').value = data.stok;
        modalBuku.show();
    } catch (err) {
        showFlash('warning', err.message);
    }
}

async function openTambahPeminjaman() {
    try {
        renderFormErrors('peminjaman-form-errors', []);
        const { anggota, buku } = await apiJson('/api/peminjaman/referensi');

        const selAnggota = document.getElementById('pinjam-anggota');
        selAnggota.innerHTML =
            '<option value="">-- pilih anggota --</option>' +
            anggota
                .map(
                    (a) =>
                        `<option value="${escapeHtml(a.id_anggota)}">${escapeHtml(a.id_anggota)} - ${escapeHtml(a.nama)}</option>`
                )
                .join('');

        const selBuku = document.getElementById('pinjam-buku');
        selBuku.innerHTML =
            '<option value="">-- pilih buku --</option>' +
            buku
                .map(
                    (b) =>
                        `<option value="${escapeHtml(b.id_buku)}">${escapeHtml(b.judul)} (stok ${escapeHtml(b.stok)})</option>`
                )
                .join('');

        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        document.getElementById('pinjam-tanggal').value = `${yyyy}-${mm}-${dd}`;

        modalPeminjaman.show();
    } catch (err) {
        showFlash('danger', err.message);
    }
}

document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});
document.getElementById('brand-link').addEventListener('click', (e) => {
    e.preventDefault();
    switchTab('buku');
});

document.getElementById('form-cari-buku').addEventListener('submit', (e) => {
    e.preventDefault();
    state.searchQuery = document.getElementById('input-cari-buku').value.trim();
    document.getElementById('btn-reset-cari').classList.toggle('d-none', state.searchQuery === '');
    loadBuku();
});

document.getElementById('btn-reset-cari').addEventListener('click', () => {
    document.getElementById('input-cari-buku').value = '';
    state.searchQuery = '';
    document.getElementById('btn-reset-cari').classList.add('d-none');
    loadBuku();
});

document.getElementById('btn-tambah-buku').addEventListener('click', openTambahBuku);

document.getElementById('form-buku').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        id_buku: document.getElementById('buku-id').value,
        judul: document.getElementById('buku-judul').value,
        pengarang: document.getElementById('buku-pengarang').value,
        penerbit: document.getElementById('buku-penerbit').value,
        tahun_terbit: document.getElementById('buku-tahun').value,
        stok: document.getElementById('buku-stok').value,
    };

    try {
        let res;
        if (state.bukuMode === 'tambah') {
            res = await apiJson('/api/buku', { method: 'POST', body: JSON.stringify(payload) });
        } else {
            res = await apiJson(`/api/buku/${encodeURIComponent(state.editingBukuId)}`, {
                method: 'PUT',
                body: JSON.stringify(payload),
            });
        }
        modalBuku.hide();
        showFlash('success', res.message);
        loadBuku();
    } catch (err) {
        renderFormErrors('buku-form-errors', err.errors);
    }
});

document.getElementById('tbody-buku').addEventListener('click', async (e) => {
    const editBtn = e.target.closest('.btn-edit-buku');
    if (editBtn) {
        openEditBuku(editBtn.dataset.id);
        return;
    }

    const delBtn = e.target.closest('.btn-hapus-buku');
    if (delBtn) {
        if (!confirm('Yakin ingin menghapus buku ini?')) {
            return;
        }
        try {
            const res = await apiJson(`/api/buku/${encodeURIComponent(delBtn.dataset.id)}`, {
                method: 'DELETE',
            });
            showFlash('success', res.message);
            loadBuku();
        } catch (err) {
            showFlash('danger', err.message);
        }
    }
});

document.getElementById('filter-status').addEventListener('change', (e) => {
    state.statusFilter = e.target.value;
    loadPeminjaman();
});

document.getElementById('btn-tambah-peminjaman').addEventListener('click', openTambahPeminjaman);

document.getElementById('form-peminjaman').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        id_anggota: document.getElementById('pinjam-anggota').value,
        id_buku: document.getElementById('pinjam-buku').value,
        tgl_pinjam: document.getElementById('pinjam-tanggal').value,
    };
    try {
        const res = await apiJson('/api/peminjaman', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        modalPeminjaman.hide();
        showFlash('success', res.message);
        loadPeminjaman();
    } catch (err) {
        renderFormErrors('peminjaman-form-errors', err.errors);
    }
});

document.getElementById('tbody-peminjaman').addEventListener('click', async (e) => {
    const retBtn = e.target.closest('.btn-kembalikan');
    if (retBtn) {
        try {
            const res = await apiJson(
                `/api/peminjaman/${encodeURIComponent(retBtn.dataset.id)}/kembalikan`,
                { method: 'POST' }
            );
            showFlash('success', res.message);
            loadPeminjaman();
        } catch (err) {
            showFlash('danger', err.message);
        }
        return;
    }

    const delBtn = e.target.closest('.btn-hapus-pinjam');
    if (delBtn) {
        if (!confirm('Hapus transaksi ini?')) {
            return;
        }
        try {
            const res = await apiJson(`/api/peminjaman/${encodeURIComponent(delBtn.dataset.id)}`, {
                method: 'DELETE',
            });
            showFlash('success', res.message);
            loadPeminjaman();
        } catch (err) {
            showFlash('danger', err.message);
        }
    }
});

loadBuku();
