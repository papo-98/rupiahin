// Logika Utama SPA Multi-Akun - Rupiahin v2 (Papo & Yaya)
let activeAccount = getActiveAccountId();
let state = loadAccountData(activeAccount);
let currentPage = 'beranda';

const pageTitles = {
  beranda: 'Beranda',
  transaksi: 'Transaksi',
  budget: 'Budget Bulanan',
  cicilan: 'Tagihan & Cicilan',
  aset: 'Aset & Hutang',
  tabungan: 'Tujuan Tabungan',
  laporan: 'Laporan Keuangan',
  asisten: 'Asisten AI FIN',
  kesehatan: 'Kesehatan Keuangan',
  pengingat: 'Pengingat',
  kategori: 'Kategori',
  rencana: 'Rencana & Kalender',
  pajak: 'Catatan Pajak & BPJS'
};

function isYaya() {
  return activeAccount === 'yaya';
}

function getRate() {
  return Number(state.jpyToIdrRate || 105);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-bs-theme', theme);
  const icon = document.getElementById('themeIcon');
  if (icon) icon.className = theme === 'dark' ? 'bi bi-sun' : 'bi bi-moon-stars';
}

function syncAccountUI() {
  const meta = ACCOUNT_META[activeAccount];
  document.getElementById('switchPapo').classList.toggle('active', activeAccount === 'papo');
  document.getElementById('switchYaya').classList.toggle('active', activeAccount === 'yaya');
  document.getElementById('activeAccountBadge').textContent = meta.label;
  document.getElementById('modalAccountName').textContent = meta.name;

  const rateBox = document.getElementById('yayaRateBox');
  const rateInput = document.getElementById('jpyRateInput');
  const curWrapper = document.getElementById('txCurrencyWrapper');
  const curSelect = document.getElementById('txCurrency');
  const curLabel = document.getElementById('txCurrencyLabel');

  if (isYaya()) {
    rateBox.classList.remove('d-none');
    rateInput.value = getRate();
    curWrapper.classList.remove('d-none');
    curLabel.textContent = curSelect.value === 'JPY' ? '¥' : 'Rp';
  } else {
    rateBox.classList.add('d-none');
    curWrapper.classList.add('d-none');
    curSelect.value = 'IDR';
    curLabel.textContent = 'Rp';
  }
}

function switchAccount(accountId) {
  if (accountId === activeAccount) return;
  activeAccount = accountId;
  setActiveAccountId(accountId);
  state = loadAccountData(activeAccount);
  applyTheme(state.theme || 'light');
  populateCategoryOptions();
  syncAccountUI();
  renderPage(currentPage);
}

function updateJpyRate() {
  const val = Number(document.getElementById('jpyRateInput').value);
  if (val > 0) {
    state.jpyToIdrRate = val;
    saveAccountData(activeAccount, state);
    renderPage(currentPage);
  }
}

function populateCategoryOptions() {
  const sel = document.getElementById('txCategory');
  if (!sel) return;
  sel.innerHTML = state.categories.map(c => `<option value="${c}">${c}</option>`).join('');
}

function getTotals() {
  const rate = getRate();
  let incomeIdr = 0, expenseIdr = 0;
  let incomeJpyOnly = 0, expenseJpyOnly = 0;
  let incomeIdrOnly = 0, expenseIdrOnly = 0;

  state.transactions.forEach(t => {
    const cur = t.currency || 'IDR';
    const eq = toIdr(t.amount, cur, rate);
    if (t.type === 'income') {
      incomeIdr += eq;
      if (cur === 'JPY') incomeJpyOnly += t.amount;
      else incomeIdrOnly += t.amount;
    } else {
      expenseIdr += eq;
      if (cur === 'JPY') expenseJpyOnly += t.amount;
      else expenseIdrOnly += t.amount;
    }
  });

  return {
    income: incomeIdr,
    expense: expenseIdr,
    balance: incomeIdr - expenseIdr,
    balanceJpy: incomeJpyOnly - expenseJpyOnly,
    balanceIdrOnly: incomeIdrOnly - expenseIdrOnly
  };
}

function renderPage(page) {
  currentPage = page;
  document.getElementById('pageTitle').textContent = pageTitles[page] || 'Beranda';
  document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.page === page);
  });

  const container = document.getElementById('appContainer');
  const totals = getTotals();
  const rate = getRate();

  if (page === 'beranda') {
    const dualCurrencyCards = isYaya() ? `
      <div class="row g-3 mb-3">
        <div class="col-md-6">
          <div class="card p-3 border-primary-subtle">
            <div class="d-flex justify-content-between align-items-center">
              <div>
                <div class="text-muted small">Saldo Kantong Yen (¥)</div>
                <div class="fs-5 fw-bold text-primary">${formatYen(totals.balanceJpy)}</div>
              </div>
              <span class="badge text-bg-light border">≈ ${formatRupiah(totals.balanceJpy * rate)}</span>
            </div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="card p-3 border-success-subtle">
            <div class="d-flex justify-content-between align-items-center">
              <div>
                <div class="text-muted small">Saldo Kantong Rupiah (Rp)</div>
                <div class="fs-5 fw-bold text-success">${formatRupiah(totals.balanceIdrOnly)}</div>
              </div>
              <span class="badge text-bg-light border">Kurs: 1¥ = Rp ${rate}</span>
            </div>
          </div>
        </div>
      </div>
    ` : '';

    container.innerHTML = `
      ${dualCurrencyCards}
      <div class="row g-3 mb-4">
        <div class="col-md-4">
          <div class="card p-3">
            <div class="d-flex align-items-center gap-3">
              <div class="stat-icon bg-primary-subtle text-primary"><i class="bi bi-wallet2"></i></div>
              <div>
                <div class="text-muted small">${isYaya() ? 'Total Saldo Gabungan (≈ Rp)' : 'Saldo Bersih'}</div>
                <div class="fs-5 fw-bold">${formatRupiah(totals.balance)}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card p-3">
            <div class="d-flex align-items-center gap-3">
              <div class="stat-icon bg-success-subtle text-success"><i class="bi bi-arrow-down-left-circle"></i></div>
              <div>
                <div class="text-muted small">${isYaya() ? 'Total Pemasukan (≈ Rp)' : 'Total Pemasukan'}</div>
                <div class="fs-5 fw-bold text-success">${formatRupiah(totals.income)}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card p-3">
            <div class="d-flex align-items-center gap-3">
              <div class="stat-icon bg-danger-subtle text-danger"><i class="bi bi-arrow-up-right-circle"></i></div>
              <div>
                <div class="text-muted small">${isYaya() ? 'Total Pengeluaran (≈ Rp)' : 'Total Pengeluaran'}</div>
                <div class="fs-5 fw-bold text-danger">${formatRupiah(totals.expense)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-lg-7">
          <div class="card p-3 h-100">
            <h6 class="fw-semibold mb-3">Ringkasan Arus Kas ${isYaya() ? '(Setara Rp)' : ''}</h6>
            <div id="chartCashflow"></div>
          </div>
        </div>
        <div class="col-lg-5">
          <div class="card p-3 h-100">
            <h6 class="fw-semibold mb-3">Distribusi Pengeluaran ${isYaya() ? '(Setara Rp)' : ''}</h6>
            <div id="chartExpense"></div>
          </div>
        </div>
      </div>

      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h6 class="fw-semibold mb-0">Transaksi Terbaru (${ACCOUNT_META[activeAccount].name})</h6>
          <button class="btn btn-sm btn-outline-primary" onclick="renderPage('transaksi')">Lihat Semua</button>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th class="text-end">Nominal</th></tr></thead>
            <tbody>
              ${state.transactions.slice(0, 5).map(t => {
                const cur = t.currency || 'IDR';
                const sub = cur === 'JPY' ? `<div class="small text-muted fw-normal">≈ ${formatRupiah(toIdr(t.amount, cur, rate))}</div>` : '';
                return `
                  <tr>
                    <td>${t.date}</td>
                    <td class="fw-medium">${t.title} ${cur === 'JPY' ? '<span class="badge text-bg-info-subtle text-info border ms-1">JPY</span>' : ''}</td>
                    <td><span class="badge text-bg-light border">${t.category}</span></td>
                    <td class="text-end fw-semibold ${t.type === 'income' ? 'text-success' : 'text-danger'}">
                      ${t.type === 'income' ? '+' : '-'}${formatMoney(t.amount, cur)}${sub}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    renderDashboardCharts(state.transactions, rate);
  } else if (page === 'transaksi') {
    container.innerHTML = `
      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h6 class="fw-semibold mb-0">Semua Riwayat Transaksi (${ACCOUNT_META[activeAccount].name})</h6>
          <button class="btn btn-sm btn-outline-success" id="btnExportCsv"><i class="bi bi-file-earmark-spreadsheet"></i> Ekspor CSV</button>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th>Mata Uang</th><th class="text-end">Nominal</th><th class="text-end">Aksi</th></tr></thead>
            <tbody>
              ${state.transactions.map(t => {
                const cur = t.currency || 'IDR';
                const sub = cur === 'JPY' ? `<div class="small text-muted fw-normal">≈ ${formatRupiah(toIdr(t.amount, cur, rate))}</div>` : '';
                return `
                  <tr>
                    <td>${t.date}</td>
                    <td class="fw-medium">${t.title}</td>
                    <td><span class="badge text-bg-light border">${t.category}</span></td>
                    <td><span class="badge ${cur === 'JPY' ? 'text-bg-primary' : 'text-bg-secondary'}">${cur}</span></td>
                    <td class="text-end fw-semibold ${t.type === 'income' ? 'text-success' : 'text-danger'}">
                      ${t.type === 'income' ? '+' : '-'}${formatMoney(t.amount, cur)}${sub}
                    </td>
                    <td class="text-end">
                      <button class="btn btn-sm btn-outline-danger" onclick="deleteTx(${t.id})"><i class="bi bi-trash"></i></button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('btnExportCsv').addEventListener('click', exportCSV);
  } else if (page === 'budget') {
    container.innerHTML = `
      <div class="row g-3">
        ${state.budgets.map(b => {
          const spent = state.transactions
            .filter(t => t.type === 'expense' && t.category === b.category)
            .reduce((a, x) => a + toIdr(x.amount, x.currency || 'IDR', rate), 0);
          const pct = Math.min(100, Math.round((spent / b.limit) * 100));
          const barColor = pct >= 90 ? 'bg-danger' : pct >= 70 ? 'bg-warning' : 'bg-primary';
          return `
            <div class="col-md-6">
              <div class="card p-3">
                <div class="d-flex justify-content-between mb-1">
                  <span class="fw-semibold">${b.category}</span>
                  <span class="small text-muted">${pct}%</span>
                </div>
                <div class="progress mb-2" style="height: 10px;">
                  <div class="progress-bar ${barColor}" style="width: ${pct}%"></div>
                </div>
                <div class="small text-muted">Terpakai ${formatRupiah(spent)} dari ${formatRupiah(b.limit)}</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (page === 'cicilan') {
    container.innerHTML = `
      <div class="card p-3">
        <h6 class="fw-semibold mb-3">Checklist Tagihan & Cicilan Bulanan (${ACCOUNT_META[activeAccount].name})</h6>
        <div class="list-group list-group-flush">
          ${state.installments.map(item => {
            const cur = item.currency || 'IDR';
            return `
              <div class="list-group-item px-0 d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div>
                  <div class="fw-semibold ${item.paid ? 'text-decoration-line-through text-muted' : ''}">${item.name}</div>
                  <div class="small text-muted">${item.progress} • Jatuh tempo: ${item.due}</div>
                </div>
                <div class="d-flex align-items-center gap-2">
                  <span class="fw-bold">${formatMoney(item.amount, cur)}</span>
                  <button class="btn btn-sm ${item.paid ? 'btn-success' : 'btn-outline-primary'}" onclick="togglePaid(${item.id})">
                    ${item.paid ? 'Lunas' : 'Tandai Lunas'}
                  </button>
                  ${item.wa ? `<a target="_blank" href="https://wa.me/${item.wa}?text=${encodeURIComponent('Pengingat: ' + item.name + ' sebesar ' + formatMoney(item.amount, cur) + ' jatuh tempo ' + item.due)}" class="btn btn-sm btn-outline-success"><i class="bi bi-whatsapp"></i></a>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (page === 'aset') {
    container.innerHTML = `
      <div class="card p-3">
        <h6 class="fw-semibold mb-3">Daftar Aset, Hutang & Piutang (${ACCOUNT_META[activeAccount].name})</h6>
        <div class="table-responsive">
          <table class="table align-middle mb-0">
            <thead><tr><th>Nama</th><th>Jenis</th><th>Mata Uang</th><th class="text-end">Nilai</th></tr></thead>
            <tbody>
              ${state.assets.map(a => {
                const cur = a.currency || 'IDR';
                const sub = cur === 'JPY' ? `<div class="small text-muted fw-normal">≈ ${formatRupiah(toIdr(a.amount, cur, rate))}</div>` : '';
                return `
                  <tr>
                    <td class="fw-medium">${a.name}</td>
                    <td><span class="badge ${a.type === 'Aset' ? 'text-bg-success' : a.type === 'Hutang' ? 'text-bg-danger' : 'text-bg-warning'}">${a.type}</span></td>
                    <td><span class="badge ${cur === 'JPY' ? 'text-bg-primary' : 'text-bg-secondary'}">${cur}</span></td>
                    <td class="text-end fw-semibold">${formatMoney(a.amount, cur)}${sub}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (page === 'tabungan') {
    container.innerHTML = `
      <div class="row g-3">
        ${state.goals.map(g => {
          const pct = Math.min(100, Math.round((g.current / g.target) * 100));
          return `
            <div class="col-md-4">
              <div class="card p-3 h-100">
                <h6 class="fw-semibold">${g.name}</h6>
                <div class="fs-5 fw-bold text-primary mb-1">${formatRupiah(g.current)}</div>
                <div class="small text-muted mb-2">Target: ${formatRupiah(g.target)} (${pct}%)</div>
                <div class="progress mb-2" style="height: 8px;"><div class="progress-bar bg-primary" style="width:${pct}%"></div></div>
                <div class="small text-muted">Saran sisihkan: ${formatRupiah(g.monthly)}/bulan</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (page === 'laporan') {
    container.innerHTML = `
      <div class="card p-4">
        <h6 class="fw-semibold mb-3">Laporan Arus Kas Ringkas (${ACCOUNT_META[activeAccount].name})</h6>
        <p class="text-muted">Unduh ringkasan keuangan akun <strong>${ACCOUNT_META[activeAccount].name}</strong> sebagai file CSV (bisa dibuka di Excel) atau cetak sebagai PDF.</p>
        <div class="d-flex gap-2">
          <button class="btn btn-primary" onclick="window.print()"><i class="bi bi-printer"></i> Cetak / Simpan PDF</button>
          <button class="btn btn-success" onclick="exportCSV()"><i class="bi bi-file-earmark-excel"></i> Unduh CSV</button>
        </div>
      </div>
    `;
  } else if (page === 'asisten') {
    const ratio = totals.income > 0 ? Math.round(((totals.income - totals.expense) / totals.income) * 100) : 0;
    container.innerHTML = `
      <div class="card p-4">
        <h6 class="fw-semibold mb-2"><i class="bi bi-stars text-primary"></i> Insight Asisten AI FIN (${ACCOUNT_META[activeAccount].name})</h6>
        <p class="mb-2">Saat ini rasio tabungan bersih Anda berada di angka <strong>${ratio}%</strong> dari total pemasukan${isYaya() ? ' (gabungan Yen & Rupiah)' : ''}.</p>
        <div class="alert alert-info mb-0">
          ${ratio >= 20 ? 'Kondisi arus kas sangat sehat! Pertahankan konsistensi menabung Anda.' : 'Disarankan menekan pengeluaran konsumtif agar rasio tabungan minimal 20%.'}
        </div>
      </div>
    `;
  } else if (page === 'kesehatan') {
    const score = totals.income > 0 ? Math.max(0, Math.min(100, Math.round(((totals.income - totals.expense) / totals.income) * 100 + 25))) : 50;
    const status = score >= 75 ? { label: 'Hijau (Sehat)', cls: 'success' } : score >= 50 ? { label: 'Kuning (Waspada)', cls: 'warning' } : { label: 'Merah (Perlu Evaluasi)', cls: 'danger' };
    container.innerHTML = `
      <div class="card p-4 text-center">
        <div class="text-muted mb-1">Skor Kesehatan Keuangan (${ACCOUNT_META[activeAccount].name})</div>
        <div class="display-4 fw-bold text-${status.cls}">${score} / 100</div>
        <div><span class="badge text-bg-${status.cls} fs-6 mt-2">${status.label}</span></div>
      </div>
    `;
  } else if (page === 'pengingat') {
    const unpaid = state.installments.filter(i => !i.paid);
    container.innerHTML = `
      <div class="card p-3">
        <h6 class="fw-semibold mb-3">Pengingat Jatuh Tempo Aktif (${ACCOUNT_META[activeAccount].name})</h6>
        ${unpaid.length ? unpaid.map(u => `<div class="alert alert-warning d-flex justify-content-between mb-2"><span><strong>${u.name}</strong> jatuh tempo ${u.due}</span><strong>${formatMoney(u.amount, u.currency || 'IDR')}</strong></div>`).join('') : '<div class="alert alert-success mb-0">Semua tagihan sudah lunas!</div>'}
      </div>
    `;
  } else if (page === 'kategori') {
    container.innerHTML = `
      <div class="card p-3">
        <h6 class="fw-semibold mb-3">Daftar Kategori (${ACCOUNT_META[activeAccount].name})</h6>
        <div class="d-flex flex-wrap gap-2 mb-3">
          ${state.categories.map(c => `<span class="badge text-bg-light border fs-6 fw-normal">${c}</span>`).join('')}
        </div>
        <form class="d-flex gap-2" id="formKategori">
          <input type="text" class="form-control" id="newCatInput" placeholder="Tambah kategori baru..." required />
          <button class="btn btn-primary" type="submit">Tambah</button>
        </form>
      </div>
    `;
    document.getElementById('formKategori').addEventListener('submit', e => {
      e.preventDefault();
      const val = document.getElementById('newCatInput').value.trim();
      if (val && !state.categories.includes(val)) {
        state.categories.push(val);
        saveAccountData(activeAccount, state);
        populateCategoryOptions();
        renderPage('kategori');
      }
    });
  } else if (page === 'rencana') {
    container.innerHTML = `
      <div class="card p-3">
        <h6 class="fw-semibold mb-3">Rencana Besar & Kalender (${ACCOUNT_META[activeAccount].name})</h6>
        <ul class="list-group list-group-flush">
          ${state.plans.map(p => `<li class="list-group-item px-0 d-flex justify-content-between"><div><div class="fw-medium">${p.title}</div><small class="text-muted">${p.date}</small></div><strong>${formatRupiah(p.budget)}</strong></li>`).join('')}
        </ul>
      </div>
    `;
  } else if (page === 'pajak') {
    container.innerHTML = `
      <div class="card p-4">
        <h6 class="fw-semibold mb-3">Catatan Pajak & BPJS (${ACCOUNT_META[activeAccount].name})</h6>
        <div class="mb-2"><label class="form-label">NPWP</label><input type="text" class="form-control" value="${state.taxNote.npwp}" readonly /></div>
        <div class="mb-2"><label class="form-label">Nomor BPJS</label><input type="text" class="form-control" value="${state.taxNote.bpjs}" readonly /></div>
        <div class="mb-0"><label class="form-label">Catatan</label><textarea class="form-control" rows="3" readonly>${state.taxNote.notes}</textarea></div>
      </div>
    `;
  }
}

function deleteTx(id) {
  state.transactions = state.transactions.filter(t => t.id !== id);
  saveAccountData(activeAccount, state);
  renderPage(currentPage);
}

function togglePaid(id) {
  const item = state.installments.find(i => i.id === id);
  if (!item) return;
  item.paid = !item.paid;
  saveAccountData(activeAccount, state);
  renderPage('cicilan');
}

function exportCSV() {
  const rate = getRate();
  const rows = [['Akun', 'Tanggal', 'Jenis', 'Keterangan', 'Kategori', 'Mata Uang', 'Nominal Asli', 'Setara IDR']];
  state.transactions.forEach(t => {
    const cur = t.currency || 'IDR';
    rows.push([activeAccount, t.date, t.type, `"${t.title}"`, t.category, cur, t.amount, toIdr(t.amount, cur, rate)]);
  });
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `laporan-rupiahin-${activeAccount}.csv`;
  a.click();
}

// Inisialisasi
document.addEventListener('DOMContentLoaded', () => {
  applyTheme(state.theme || 'light');
  populateCategoryOptions();
  syncAccountUI();
  document.getElementById('txDate').value = new Date().toISOString().split('T')[0];

  document.getElementById('txCurrency').addEventListener('change', e => {
    document.getElementById('txCurrencyLabel').textContent = e.target.value === 'JPY' ? '¥' : 'Rp';
  });

  document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      renderPage(link.dataset.page);
      document.getElementById('sidebar').classList.remove('show');
    });
  });

  document.getElementById('openSidebar').addEventListener('click', () => document.getElementById('sidebar').classList.add('show'));
  document.getElementById('closeSidebar').addEventListener('click', () => document.getElementById('sidebar').classList.remove('show'));

  document.getElementById('toggleTheme').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveAccountData(activeAccount, state);
    applyTheme(state.theme);
  });

  document.getElementById('btnResetDemo').addEventListener('click', () => {
    if (confirm(`Reset semua data akun ${ACCOUNT_META[activeAccount].name} kembali ke data demo awal?`)) {
      localStorage.removeItem(STORAGE_KEYS[activeAccount]);
      state = loadAccountData(activeAccount);
      applyTheme(state.theme);
      populateCategoryOptions();
      syncAccountUI();
      renderPage('beranda');
    }
  });

  document.getElementById('formTransaksi').addEventListener('submit', e => {
    e.preventDefault();
    const cur = isYaya() ? document.getElementById('txCurrency').value : 'IDR';
    state.transactions.unshift({
      id: Date.now(),
      type: document.getElementById('txType').value,
      currency: cur,
      title: document.getElementById('txTitle').value.trim(),
      amount: Number(document.getElementById('txAmount').value),
      date: document.getElementById('txDate').value,
      category: document.getElementById('txCategory').value
    });
    saveAccountData(activeAccount, state);
    bootstrap.Modal.getInstance(document.getElementById('modalTransaksi')).hide();
    e.target.reset();
    document.getElementById('txDate').value = new Date().toISOString().split('T')[0];
    syncAccountUI();
    renderPage(currentPage);
  });

  renderPage('beranda');
});
