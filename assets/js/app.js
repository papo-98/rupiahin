// Logika Utama SPA Multi-Akun - Rupiahin v3 (Papo & Yaya)
let activeAccount = getActiveAccountId();
let pendingPinAccount = activeAccount;
let state = loadAccountData(activeAccount);
let currentPage = 'beranda';

const pageTitles = {
  beranda: 'Beranda',
  rekening: 'Rekening & Kantong',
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
  pajak: 'Catatan Pajak & BPJS',
  pengaturan: 'PIN & Supabase'
};

function showLoading(text = 'Memuat data...') {
  document.getElementById('loadingText').textContent = text;
  document.getElementById('loadingOverlay').classList.remove('d-none');
}

function hideLoading() {
  document.getElementById('loadingOverlay').classList.add('d-none');
}

function withLoading(text, fn, delay = 220) {
  showLoading(text);
  setTimeout(async () => {
    try {
      await fn();
    } finally {
      hideLoading();
    }
  }, delay);
}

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

function selectPinAccount(accountId) {
  pendingPinAccount = accountId;
  document.getElementById('pinPickPapo').classList.toggle('active', accountId === 'papo');
  document.getElementById('pinPickYaya').classList.toggle('active', accountId === 'yaya');
  document.getElementById('pinError').classList.add('d-none');
  document.getElementById('pinInput').value = '';
  document.getElementById('pinInput').focus();
}

function lockApp() {
  document.getElementById('appWrapper').classList.add('d-none');
  document.getElementById('pinLockScreen').classList.remove('d-none');
  selectPinAccount(activeAccount);
}

function requestSwitchAccount(accountId) {
  if (accountId === activeAccount) return;
  document.getElementById('appWrapper').classList.add('d-none');
  document.getElementById('pinLockScreen').classList.remove('d-none');
  selectPinAccount(accountId);
}

function getWalletName(walletId) {
  const w = (state.wallets || []).find(x => x.id === walletId);
  return w ? w.name : 'Cash';
}

function getWalletBalance(wallet) {
  let bal = Number(wallet.initial || 0);
  state.transactions.forEach(t => {
    if (t.walletId === wallet.id) {
      bal += t.type === 'income' ? Number(t.amount) : -Number(t.amount);
    }
  });
  return bal;
}

function isCashWallet(w) {
  return String(w.name || '').toLowerCase().includes('cash') || String(w.id || '').toLowerCase().includes('cash');
}

function populateWalletOptions(preferredMethod = null) {
  const sel = document.getElementById('txWallet');
  if (!sel) return;
  const method = preferredMethod || (document.getElementById('txMethod') ? document.getElementById('txMethod').value : 'Transfer');
  const allWallets = state.wallets || [];
  let filtered = method === 'Cash'
    ? allWallets.filter(isCashWallet)
    : allWallets.filter(w => !isCashWallet(w));
  if (!filtered.length) filtered = allWallets;

  const prevVal = sel.value;
  sel.innerHTML = filtered
    .map(w => `<option value="${w.id}" data-currency="${w.currency}">${w.name} (${w.currency})</option>`)
    .join('');
  if (filtered.some(w => w.id === prevVal)) sel.value = prevVal;

  const opt = sel.options[sel.selectedIndex];
  if (opt && isYaya()) {
    const cur = opt.dataset.currency || 'IDR';
    document.getElementById('txCurrency').value = cur;
    document.getElementById('txCurrencyLabel').textContent = cur === 'JPY' ? '¥' : 'Rp';
  }
}

function openWalletModal(editId = null) {
  const titleEl = document.getElementById('walletModalTitle');
  const btnEl = document.getElementById('walletSubmitBtn');
  const editInput = document.getElementById('walletEditId');

  if (editId !== null) {
    const w = (state.wallets || []).find(x => x.id === editId);
    if (!w) return;
    editInput.value = w.id;
    titleEl.textContent = 'Edit Rekening / Kantong';
    btnEl.textContent = 'Simpan Perubahan';
    document.getElementById('walletName').value = w.name;
    document.getElementById('walletCurrency').value = w.currency || 'IDR';
    document.getElementById('walletInitial').value = Number(w.initial || 0);
  } else {
    editInput.value = '';
    titleEl.textContent = 'Tambah Rekening / Kantong';
    btnEl.textContent = 'Tambah';
    document.getElementById('formWallet').reset();
    document.getElementById('walletInitial').value = 0;
  }
  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalWallet')).show();
}

function deleteWallet(id) {
  if ((state.wallets || []).length <= 1) {
    alert('Minimal harus ada 1 rekening/kantong.');
    return;
  }
  const w = (state.wallets || []).find(x => x.id === id);
  if (!w) return;
  if (!confirm(`Hapus rekening "${w.name}"?`)) return;
  withLoading('Menghapus rekening...', () => {
    state.wallets = state.wallets.filter(x => x.id !== id);
    saveAccountData(activeAccount, state);
    populateWalletOptions();
    renderPage('rekening');
  });
}

function populateCategoryOptions() {
  const sel = document.getElementById('txCategory');
  if (!sel) return;
  sel.innerHTML = state.categories.map(c => `<option value="${c}">${c}</option>`).join('');
}

function syncAccountUI() {
  const meta = ACCOUNT_META[activeAccount];
  document.getElementById('switchPapo').classList.toggle('active', activeAccount === 'papo');
  document.getElementById('switchYaya').classList.toggle('active', activeAccount === 'yaya');
  document.getElementById('activeAccountBadge').textContent = meta.label;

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

function updateJpyRate() {
  const val = Number(document.getElementById('jpyRateInput').value);
  if (val > 0) {
    withLoading('Menyimpan kurs...', () => {
      state.jpyToIdrRate = val;
      saveAccountData(activeAccount, state);
      renderPage(currentPage);
    });
  }
}

function getTotals() {
  const rate = getRate();
  let incomeIdr = 0, expenseIdr = 0;
  let walletJpyTotal = 0, walletIdrTotal = 0;

  (state.wallets || []).forEach(w => {
    const b = getWalletBalance(w);
    if (w.currency === 'JPY') walletJpyTotal += b;
    else walletIdrTotal += b;
  });

  state.transactions.forEach(t => {
    const cur = t.currency || 'IDR';
    const eq = toIdr(t.amount, cur, rate);
    if (t.type === 'income') incomeIdr += eq;
    else expenseIdr += eq;
  });

  return {
    income: incomeIdr,
    expense: expenseIdr,
    walletBalanceCombined: walletIdrTotal + walletJpyTotal * rate,
    walletJpyTotal,
    walletIdrTotal
  };
}

function openTxModal(editId = null) {
  populateWalletOptions();
  populateCategoryOptions();
  const titleEl = document.getElementById('txModalTitle');
  const submitEl = document.getElementById('txSubmitBtn');
  const editInput = document.getElementById('txEditId');

  if (editId !== null) {
    const tx = state.transactions.find(t => t.id === editId);
    if (!tx) return;
    editInput.value = tx.id;
    titleEl.textContent = 'Edit Transaksi';
    submitEl.textContent = 'Simpan Perubahan';
    document.getElementById('txType').value = tx.type;
    document.getElementById('txMethod').value = tx.method || 'Transfer';
    populateWalletOptions(tx.method || 'Transfer');
    document.getElementById('txWallet').value = tx.walletId || state.wallets[0].id;
    document.getElementById('txCurrency').value = tx.currency || 'IDR';
    document.getElementById('txCurrencyLabel').textContent = (tx.currency || 'IDR') === 'JPY' ? '¥' : 'Rp';
    document.getElementById('txTitle').value = tx.title;
    document.getElementById('txAmount').value = tx.amount;
    document.getElementById('txDate').value = tx.date;
    document.getElementById('txCategory').value = tx.category;
  } else {
    editInput.value = '';
    titleEl.textContent = `Catat Transaksi (${ACCOUNT_META[activeAccount].name})`;
    submitEl.textContent = 'Simpan';
    document.getElementById('formTransaksi').reset();
    document.getElementById('txDate').value = new Date().toISOString().split('T')[0];
    if (!isYaya()) {
      document.getElementById('txCurrency').value = 'IDR';
      document.getElementById('txCurrencyLabel').textContent = 'Rp';
    }
  }
  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalTransaksi')).show();
}

function navigateTo(page) {
  withLoading('Membuka halaman...', () => renderPage(page), 150);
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
                <div class="text-muted small">Total Kantong Yen (¥)</div>
                <div class="fs-5 fw-bold text-primary">${formatYen(totals.walletJpyTotal)}</div>
              </div>
              <span class="badge text-bg-light border">≈ ${formatRupiah(totals.walletJpyTotal * rate)}</span>
            </div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="card p-3 border-success-subtle">
            <div class="d-flex justify-content-between align-items-center">
              <div>
                <div class="text-muted small">Total Kantong Rupiah (Rp)</div>
                <div class="fs-5 fw-bold text-success">${formatRupiah(totals.walletIdrTotal)}</div>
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
                <div class="text-muted small">${isYaya() ? 'Total Saldo Semua Rekening (≈ Rp)' : 'Total Saldo Semua Rekening'}</div>
                <div class="fs-5 fw-bold">${formatRupiah(totals.walletBalanceCombined)}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card p-3">
            <div class="d-flex align-items-center gap-3">
              <div class="stat-icon bg-success-subtle text-success"><i class="bi bi-arrow-down-left-circle"></i></div>
              <div>
                <div class="text-muted small">${isYaya() ? 'Pemasukan (≈ Rp)' : 'Total Pemasukan'}</div>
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
                <div class="text-muted small">${isYaya() ? 'Pengeluaran (≈ Rp)' : 'Total Pengeluaran'}</div>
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
          <button class="btn btn-sm btn-outline-primary" onclick="navigateTo('transaksi')">Lihat Semua</button>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead><tr><th>Tanggal</th><th>Keterangan</th><th>Via / Rekening</th><th class="text-end">Nominal</th><th class="text-end">Aksi</th></tr></thead>
            <tbody>
              ${state.transactions.slice(0, 5).map(t => {
                const cur = t.currency || 'IDR';
                const sub = cur === 'JPY' ? `<div class="small text-muted fw-normal">≈ ${formatRupiah(toIdr(t.amount, cur, rate))}</div>` : '';
                return `
                  <tr>
                    <td>${t.date}</td>
                    <td class="fw-medium">${t.title}</td>
                    <td>
                      <span class="badge text-bg-light border">${t.method || 'Transfer'}</span>
                      <div class="small text-muted">${getWalletName(t.walletId)}</div>
                    </td>
                    <td class="text-end fw-semibold ${t.type === 'income' ? 'text-success' : 'text-danger'}">
                      ${t.type === 'income' ? '+' : '-'}${formatMoney(t.amount, cur)}${sub}
                    </td>
                    <td class="text-end">
                      <button class="btn btn-sm btn-outline-primary" onclick="openTxModal(${t.id})" title="Edit"><i class="bi bi-pencil"></i></button>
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
  } else if (page === 'rekening') {
    container.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h6 class="fw-semibold mb-0">Rekening & Kantong Uang (${ACCOUNT_META[activeAccount].name})</h6>
          <small class="text-muted">Pisahkan saldo Cash, Bank, dan E-Wallet Anda.</small>
        </div>
        <button class="btn btn-sm btn-primary" onclick="openWalletModal()">
          <i class="bi bi-plus-lg"></i> Tambah Rekening
        </button>
      </div>
      <div class="row g-3">
        ${(state.wallets || []).map(w => {
          const bal = getWalletBalance(w);
          const sub = w.currency === 'JPY' ? `<div class="small text-muted">≈ ${formatRupiah(bal * rate)}</div>` : '';
          return `
            <div class="col-sm-6 col-lg-3">
              <div class="card p-3 wallet-card h-100">
                <div class="d-flex justify-content-between align-items-start mb-2">
                  <span class="fw-semibold">${w.name}</span>
                  <span class="badge ${w.currency === 'JPY' ? 'text-bg-primary' : 'text-bg-light border'}">${w.currency}</span>
                </div>
                <div class="fs-5 fw-bold ${bal >= 0 ? 'text-primary' : 'text-danger'}">${formatMoney(bal, w.currency)}</div>
                ${sub}
                <div class="small text-muted mt-2 mb-3">Saldo awal: ${formatMoney(w.initial, w.currency)}</div>
                <div class="mt-auto d-flex gap-1">
                  <button class="btn btn-sm btn-outline-primary flex-fill" onclick="openWalletModal('${w.id}')"><i class="bi bi-pencil"></i> Edit</button>
                  <button class="btn btn-sm btn-outline-danger" onclick="deleteWallet('${w.id}')" title="Hapus"><i class="bi bi-trash"></i></button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (page === 'transaksi') {
    container.innerHTML = `
      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h6 class="fw-semibold mb-0">Semua Riwayat Transaksi (${ACCOUNT_META[activeAccount].name})</h6>
          <button class="btn btn-sm btn-outline-success" id="btnExportCsv"><i class="bi bi-file-earmark-spreadsheet"></i> Ekspor CSV</button>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th>Via / Rekening</th><th class="text-end">Nominal</th><th class="text-end">Aksi</th></tr></thead>
            <tbody>
              ${state.transactions.map(t => {
                const cur = t.currency || 'IDR';
                const sub = cur === 'JPY' ? `<div class="small text-muted fw-normal">≈ ${formatRupiah(toIdr(t.amount, cur, rate))}</div>` : '';
                return `
                  <tr>
                    <td>${t.date}</td>
                    <td class="fw-medium">${t.title}</td>
                    <td><span class="badge text-bg-light border">${t.category}</span></td>
                    <td>
                      <span class="badge ${t.method === 'Cash' ? 'text-bg-warning-subtle text-warning-emphasis border' : 'text-bg-info-subtle text-info-emphasis border'}">${t.method || 'Transfer'}</span>
                      <div class="small text-muted">${getWalletName(t.walletId)}</div>
                    </td>
                    <td class="text-end fw-semibold ${t.type === 'income' ? 'text-success' : 'text-danger'}">
                      ${t.type === 'income' ? '+' : '-'}${formatMoney(t.amount, cur)}${sub}
                    </td>
                    <td class="text-end text-nowrap">
                      <button class="btn btn-sm btn-outline-primary me-1" onclick="openTxModal(${t.id})" title="Edit"><i class="bi bi-pencil"></i></button>
                      <button class="btn btn-sm btn-outline-danger" onclick="deleteTx(${t.id})" title="Hapus"><i class="bi bi-trash"></i></button>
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
        withLoading('Menyimpan kategori...', () => {
          state.categories.push(val);
          saveAccountData(activeAccount, state);
          populateCategoryOptions();
          renderPage('kategori');
        });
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
  } else if (page === 'pengaturan') {
    const sbReady = isSupabaseConfigured();
    container.innerHTML = `
      <div class="row g-3">
        <div class="col-md-6">
          <div class="card p-4 h-100">
            <h6 class="fw-semibold mb-3"><i class="bi bi-shield-lock text-primary"></i> Ganti PIN (${ACCOUNT_META[activeAccount].name})</h6>
            <form id="formChangePin">
              <div class="mb-3">
                <label class="form-label">PIN Baru (4–6 angka)</label>
                <input type="password" inputmode="numeric" maxlength="6" class="form-control" id="newPinInput" placeholder="Masukkan PIN baru" required />
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Simpan PIN Baru</button>
            </form>
          </div>
        </div>
        <div class="col-md-6">
          <div class="card p-4 h-100">
            <h6 class="fw-semibold mb-2"><i class="bi bi-cloud-check text-success"></i> Sinkronisasi Supabase</h6>
            <p class="small text-muted mb-3">
              Status: <span class="badge ${sbReady ? 'text-bg-success' : 'text-bg-secondary'}">${sbReady ? 'Terkonfigurasi' : 'Mode Lokal (localStorage)'}</span>
            </p>
            <div class="d-flex gap-2">
              <button class="btn btn-outline-primary btn-sm" id="btnPushSb"><i class="bi bi-cloud-upload"></i> Push ke Cloud</button>
              <button class="btn btn-outline-success btn-sm" id="btnPullSb"><i class="bi bi-cloud-download"></i> Pull dari Cloud</button>
            </div>
            <div id="sbStatus" class="small mt-2"></div>
          </div>
        </div>
      </div>
    `;
    document.getElementById('formChangePin').addEventListener('submit', e => {
      e.preventDefault();
      const val = document.getElementById('newPinInput').value.trim();
      if (!/^[0-9]{4,6}$/.test(val)) {
        alert('PIN harus 4 sampai 6 digit angka.');
        return;
      }
      withLoading('Memperbarui PIN...', () => {
        state.pin = val;
        saveAccountData(activeAccount, state);
        e.target.reset();
        alert(`PIN akun ${ACCOUNT_META[activeAccount].name} berhasil diubah!`);
      });
    });

    document.getElementById('btnPushSb').addEventListener('click', () => {
      withLoading('Mengirim data ke Supabase...', async () => {
        const el = document.getElementById('sbStatus');
        try {
          await syncPushToSupabase(activeAccount, state);
          el.className = 'small mt-2 text-success';
          el.textContent = 'Berhasil tersinkron ke Supabase!';
        } catch (err) {
          el.className = 'small mt-2 text-danger';
          el.textContent = err.message;
        }
      }, 300);
    });

    document.getElementById('btnPullSb').addEventListener('click', () => {
      withLoading('Mengambil data dari Supabase...', async () => {
        const el = document.getElementById('sbStatus');
        try {
          const remote = await syncPullFromSupabase(activeAccount);
          if (remote) {
            state = remote;
            saveAccountData(activeAccount, state);
            el.className = 'small mt-2 text-success';
            el.textContent = 'Data berhasil diperbarui dari Supabase!';
            syncAccountUI();
          } else {
            el.className = 'small mt-2 text-warning';
            el.textContent = 'Belum ada data untuk akun ini di Supabase.';
          }
        } catch (err) {
          el.className = 'small mt-2 text-danger';
          el.textContent = err.message;
        }
      }, 300);
    });
  }
}

function deleteTx(id) {
  if (!confirm('Hapus transaksi ini?')) return;
  withLoading('Menghapus transaksi...', () => {
    state.transactions = state.transactions.filter(t => t.id !== id);
    saveAccountData(activeAccount, state);
    renderPage(currentPage);
  });
}

function togglePaid(id) {
  withLoading('Memperbarui status...', () => {
    const item = state.installments.find(i => i.id === id);
    if (!item) return;
    item.paid = !item.paid;
    saveAccountData(activeAccount, state);
    renderPage('cicilan');
  });
}

function exportCSV() {
  const rate = getRate();
  const rows = [['Akun', 'Tanggal', 'Jenis', 'Via', 'Rekening', 'Keterangan', 'Kategori', 'Mata Uang', 'Nominal Asli', 'Setara IDR']];
  state.transactions.forEach(t => {
    const cur = t.currency || 'IDR';
    rows.push([activeAccount, t.date, t.type, t.method || 'Transfer', getWalletName(t.walletId), `"${t.title}"`, t.category, cur, t.amount, toIdr(t.amount, cur, rate)]);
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
  selectPinAccount(activeAccount);

  document.getElementById('formPinLogin').addEventListener('submit', e => {
    e.preventDefault();
    const entered = document.getElementById('pinInput').value.trim();
    const targetState = loadAccountData(pendingPinAccount);
    if (entered === String(targetState.pin || (pendingPinAccount === 'yaya' ? '5678' : '1234'))) {
      document.getElementById('pinError').classList.add('d-none');
      withLoading(`Membuka akun ${ACCOUNT_META[pendingPinAccount].name}...`, () => {
        activeAccount = pendingPinAccount;
        setActiveAccountId(activeAccount);
        state = targetState;
        applyTheme(state.theme || 'light');
        populateWalletOptions();
        populateCategoryOptions();
        syncAccountUI();
        document.getElementById('pinLockScreen').classList.add('d-none');
        document.getElementById('appWrapper').classList.remove('d-none');
        renderPage('beranda');
      }, 280);
    } else {
      document.getElementById('pinError').classList.remove('d-none');
    }
  });

  document.getElementById('txMethod').addEventListener('change', e => {
    populateWalletOptions(e.target.value);
  });

  document.getElementById('txCurrency').addEventListener('change', e => {
    document.getElementById('txCurrencyLabel').textContent = e.target.value === 'JPY' ? '¥' : 'Rp';
  });

  document.getElementById('txWallet').addEventListener('change', e => {
    const opt = e.target.options[e.target.selectedIndex];
    if (opt && isYaya()) {
      const cur = opt.dataset.currency || 'IDR';
      document.getElementById('txCurrency').value = cur;
      document.getElementById('txCurrencyLabel').textContent = cur === 'JPY' ? '¥' : 'Rp';
    }
  });

  document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      navigateTo(link.dataset.page);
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
      withLoading('Mereset data akun...', () => {
        localStorage.removeItem(STORAGE_KEYS[activeAccount]);
        state = loadAccountData(activeAccount);
        applyTheme(state.theme);
        populateWalletOptions();
        populateCategoryOptions();
        syncAccountUI();
        renderPage('beranda');
      });
    }
  });

  document.getElementById('formTransaksi').addEventListener('submit', e => {
    e.preventDefault();
    const editId = document.getElementById('txEditId').value;
    const cur = isYaya() ? document.getElementById('txCurrency').value : 'IDR';
    const payload = {
      type: document.getElementById('txType').value,
      method: document.getElementById('txMethod').value,
      walletId: document.getElementById('txWallet').value,
      currency: cur,
      title: document.getElementById('txTitle').value.trim(),
      amount: Number(document.getElementById('txAmount').value),
      date: document.getElementById('txDate').value,
      category: document.getElementById('txCategory').value
    };

    bootstrap.Modal.getInstance(document.getElementById('modalTransaksi')).hide();
    withLoading(editId ? 'Memperbarui transaksi...' : 'Menyimpan transaksi...', () => {
      if (editId) {
        const idx = state.transactions.findIndex(t => String(t.id) === String(editId));
        if (idx !== -1) state.transactions[idx] = { ...state.transactions[idx], ...payload };
      } else {
        state.transactions.unshift({ id: Date.now(), ...payload });
      }
      saveAccountData(activeAccount, state);
      renderPage(currentPage);
    });
  });

  document.getElementById('formWallet').addEventListener('submit', e => {
    e.preventDefault();
    const editId = document.getElementById('walletEditId').value;
    const name = document.getElementById('walletName').value.trim();
    const currency = document.getElementById('walletCurrency').value;
    const initial = Number(document.getElementById('walletInitial').value || 0);
    bootstrap.Modal.getInstance(document.getElementById('modalWallet')).hide();
    withLoading(editId ? 'Memperbarui rekening...' : 'Menambah rekening...', () => {
      if (editId) {
        const idx = state.wallets.findIndex(w => w.id === editId);
        if (idx !== -1) state.wallets[idx] = { ...state.wallets[idx], name, currency, initial };
      } else {
        state.wallets.push({ id: 'w_' + Date.now(), name, currency, initial });
      }
      saveAccountData(activeAccount, state);
      e.target.reset();
      populateWalletOptions();
      renderPage('rekening');
    });
  });
});
