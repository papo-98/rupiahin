// Logika Utama SPA Multi-Akun - Rupiahin v3.2 (Full CRUD + Clean Sidebar)
let activeAccount = getActiveAccountId();
let pendingPinAccount = activeAccount;
let state = loadAccountData(activeAccount);
let currentPage = 'beranda';
let crudContext = { type: null, editIndex: null };

const _origSaveAccountData = saveAccountData;
saveAccountData = function(accountId, data) {
  _origSaveAccountData(accountId, data);
  scheduleAutoPush();
};

const pageTitles = {
  beranda: 'Beranda',
  rekening: 'Rekening & Kantong',
  transaksi: 'Transaksi',
  budget: 'Budget Bulanan',
  cicilan: 'Tagihan & Cicilan',
  aset: 'Aset & Hutang',
  tabungan: 'Tujuan Tabungan',
  laporan: 'Laporan Keuangan',
  kategori: 'Kategori',
  rencana: 'Rencana & Kalender'
};

function showLoading(text = 'Memuat data...') {
  document.getElementById('loadingText').textContent = text;
  document.getElementById('loadingOverlay').classList.remove('d-none');
}
function hideLoading() {
  document.getElementById('loadingOverlay').classList.add('d-none');
}
function withLoading(text, fn, delay = 180) {
  showLoading(text);
  setTimeout(async () => {
    try { await fn(); } finally { hideLoading(); }
  }, delay);
}
let autoSyncTimer = null;
function scheduleAutoPush() {
  if (typeof isSupabaseConfigured !== 'function' || !isSupabaseConfigured()) return;
  clearTimeout(autoSyncTimer);
  autoSyncTimer = setTimeout(async () => {
    try {
      await syncPushToSupabase(activeAccount, state);
      console.log('[Auto-Sync] Berhasil push ke Supabase');
    } catch (err) {
      console.warn('[Auto-Sync] Gagal push:', err.message);
    }
  }, 800);
}

function isYaya() { return activeAccount === 'yaya'; }
function getRate() { return Number(state.jpyToIdrRate || 105); }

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

function openPinModal() {
  document.getElementById('pinModalAccName').textContent = ACCOUNT_META[activeAccount].name;
  document.getElementById('newPinInput').value = '';
  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalPin')).show();
}

function openSyncModal() {
  const sbReady = isSupabaseConfigured();
  const badge = document.getElementById('sbModalBadge');
  badge.className = 'badge ' + (sbReady ? 'text-bg-success' : 'text-bg-secondary');
  badge.textContent = sbReady ? 'Terkonfigurasi' : 'Mode Lokal';
  document.getElementById('sbStatus').textContent = '';
  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalSync')).show();
}

function getWalletName(walletId) {
  const w = (state.wallets || []).find(x => x.id === walletId);
  return w ? w.name : 'Cash';
}

function getWalletBalance(wallet) {
  let bal = Number(wallet.initial || 0);
  state.transactions.forEach(t => {
    if (t.walletId === wallet.id) bal += t.type === 'income' ? Number(t.amount) : -Number(t.amount);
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
  let filtered = method === 'Cash' ? allWallets.filter(isCashWallet) : allWallets.filter(w => !isCashWallet(w));
  if (!filtered.length) filtered = allWallets;

  const prevVal = sel.value;
  sel.innerHTML = filtered.map(w => `<option value="${w.id}" data-currency="${w.currency}">${w.name} (${w.currency})</option>`).join('');
  if (filtered.some(w => w.id === prevVal)) sel.value = prevVal;

  const opt = sel.options[sel.selectedIndex];
  if (opt && isYaya()) {
    const cur = opt.dataset.currency || 'IDR';
    document.getElementById('txCurrency').value = cur;
    document.getElementById('txCurrencyLabel').textContent = cur === 'JPY' ? '¥' : 'Rp';
  }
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
  let incomeIdr = 0, expenseIdr = 0, walletJpyTotal = 0, walletIdrTotal = 0;
  (state.wallets || []).forEach(w => {
    const b = getWalletBalance(w);
    if (w.currency === 'JPY') walletJpyTotal += b; else walletIdrTotal += b;
  });
  state.transactions.forEach(t => {
    const eq = toIdr(t.amount, t.currency || 'IDR', rate);
    if (t.type === 'income') incomeIdr += eq; else expenseIdr += eq;
  });
  return { income: incomeIdr, expense: expenseIdr, walletBalanceCombined: walletIdrTotal + walletJpyTotal * rate, walletJpyTotal, walletIdrTotal };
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
  if ((state.wallets || []).length <= 1) { alert('Minimal harus ada 1 rekening/kantong.'); return; }
  const w = (state.wallets || []).find(x => x.id === id);
  if (!w || !confirm(`Hapus rekening "${w.name}"?`)) return;
  withLoading('Menghapus rekening...', () => {
    state.wallets = state.wallets.filter(x => x.id !== id);
    saveAccountData(activeAccount, state);
    populateWalletOptions();
    renderPage('rekening');
  });
}

// Universal CRUD Modal Handler
function openCrudModal(type, editIndex = null) {
  crudContext = { type, editIndex };
  const titleEl = document.getElementById('crudModalTitle');
  const bodyEl = document.getElementById('crudModalBody');
  const isEdit = editIndex !== null;

  if (type === 'budget') {
    const item = isEdit ? state.budgets[editIndex] : { category: state.categories[0] || '', limit: 1000000 };
    titleEl.textContent = isEdit ? 'Edit Budget' : 'Tambah Budget';
    bodyEl.innerHTML = `
      <div class="mb-3">
        <label class="form-label">Kategori</label>
        <select class="form-select" id="cCat">${state.categories.map(c => `<option value="${c}" ${c === item.category ? 'selected' : ''}>${c}</option>`).join('')}</select>
      </div>
      <div class="mb-3">
        <label class="form-label">Batas Budget (Rp)</label>
        <input type="number" class="form-control" id="cLimit" value="${item.limit}" min="1" required />
      </div>`;
  } else if (type === 'cicilan') {
    const item = isEdit ? state.installments[editIndex] : { name: '', progress: '1/1', due: '', amount: 0, currency: 'IDR', paid: false, wa: '' };
    titleEl.textContent = isEdit ? 'Edit Tagihan / Cicilan' : 'Tambah Tagihan / Cicilan';
    bodyEl.innerHTML = `
      <div class="mb-2"><label class="form-label">Nama Tagihan</label><input type="text" class="form-control" id="cName" value="${item.name}" required /></div>
      <div class="row g-2 mb-2">
        <div class="col-6"><label class="form-label">Progress</label><input type="text" class="form-control" id="cProg" value="${item.progress}" placeholder="3/12" /></div>
        <div class="col-6"><label class="form-label">Jatuh Tempo</label><input type="text" class="form-control" id="cDue" value="${item.due}" placeholder="Tgl 15" required /></div>
      </div>
      <div class="row g-2 mb-2">
        <div class="col-7"><label class="form-label">Nominal</label><input type="number" class="form-control" id="cAmt" value="${item.amount}" min="1" required /></div>
        <div class="col-5"><label class="form-label">Mata Uang</label><select class="form-select" id="cCur"><option value="IDR" ${item.currency === 'IDR' ? 'selected' : ''}>IDR</option><option value="JPY" ${item.currency === 'JPY' ? 'selected' : ''}>JPY</option></select></div>
      </div>
      <div class="mb-2"><label class="form-label">No. WA Pengingat (opsional, 628...)</label><input type="text" class="form-control" id="cWa" value="${item.wa || ''}" /></div>`;
  } else if (type === 'aset') {
    const item = isEdit ? state.assets[editIndex] : { name: '', type: 'Aset', currency: 'IDR', amount: 0 };
    titleEl.textContent = isEdit ? 'Edit Aset / Hutang' : 'Tambah Aset / Hutang';
    bodyEl.innerHTML = `
      <div class="mb-2"><label class="form-label">Nama Aset / Hutang</label><input type="text" class="form-control" id="cName" value="${item.name}" required /></div>
      <div class="row g-2 mb-2">
        <div class="col-6"><label class="form-label">Jenis</label><select class="form-select" id="cType"><option value="Aset" ${item.type === 'Aset' ? 'selected' : ''}>Aset</option><option value="Hutang" ${item.type === 'Hutang' ? 'selected' : ''}>Hutang</option><option value="Piutang" ${item.type === 'Piutang' ? 'selected' : ''}>Piutang</option></select></div>
        <div class="col-6"><label class="form-label">Mata Uang</label><select class="form-select" id="cCur"><option value="IDR" ${item.currency === 'IDR' ? 'selected' : ''}>IDR</option><option value="JPY" ${item.currency === 'JPY' ? 'selected' : ''}>JPY</option></select></div>
      </div>
      <div class="mb-2"><label class="form-label">Nilai</label><input type="number" class="form-control" id="cAmt" value="${item.amount}" min="0" required /></div>`;
  } else if (type === 'tabungan') {
    const item = isEdit ? state.goals[editIndex] : { name: '', current: 0, target: 1000000, monthly: 100000 };
    titleEl.textContent = isEdit ? 'Edit Tujuan Tabungan' : 'Tambah Tujuan Tabungan';
    bodyEl.innerHTML = `
      <div class="mb-2"><label class="form-label">Nama Tujuan</label><input type="text" class="form-control" id="cName" value="${item.name}" required /></div>
      <div class="row g-2 mb-2">
        <div class="col-6"><label class="form-label">Terkumpul (Rp)</label><input type="number" class="form-control" id="cCurrent" value="${item.current}" min="0" required /></div>
        <div class="col-6"><label class="form-label">Target (Rp)</label><input type="number" class="form-control" id="cTarget" value="${item.target}" min="1" required /></div>
      </div>
      <div class="mb-2"><label class="form-label">Saran Sisihkan/Bulan (Rp)</label><input type="number" class="form-control" id="cMonthly" value="${item.monthly}" min="0" required /></div>`;
  } else if (type === 'rencana') {
    const item = isEdit ? state.plans[editIndex] : { title: '', date: '', budget: 0 };
    titleEl.textContent = isEdit ? 'Edit Rencana' : 'Tambah Rencana';
    bodyEl.innerHTML = `
      <div class="mb-2"><label class="form-label">Judul Rencana</label><input type="text" class="form-control" id="cTitle" value="${item.title}" required /></div>
      <div class="mb-2"><label class="form-label">Tanggal / Bulan</label><input type="text" class="form-control" id="cDate" value="${item.date}" placeholder="Contoh: Maret 2027" required /></div>
      <div class="mb-2"><label class="form-label">Estimasi Biaya (Rp)</label><input type="number" class="form-control" id="cBudget" value="${item.budget}" min="0" required /></div>`;
  } else if (type === 'kategori') {
    const val = isEdit ? state.categories[editIndex] : '';
    titleEl.textContent = isEdit ? 'Edit Kategori' : 'Tambah Kategori';
    bodyEl.innerHTML = `<div class="mb-2"><label class="form-label">Nama Kategori</label><input type="text" class="form-control" id="cCatName" value="${val}" required /></div>`;
  }

  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalCrud')).show();
}

function deleteCrud(type, index) {
  if (!confirm('Yakin hapus item ini?')) return;
  withLoading('Menghapus data...', () => {
    if (type === 'budget') state.budgets.splice(index, 1);
    else if (type === 'cicilan') state.installments.splice(index, 1);
    else if (type === 'aset') state.assets.splice(index, 1);
    else if (type === 'tabungan') state.goals.splice(index, 1);
    else if (type === 'rencana') state.plans.splice(index, 1);
    else if (type === 'kategori') state.categories.splice(index, 1);
    saveAccountData(activeAccount, state);
    populateCategoryOptions();
    renderPage(currentPage);
  });
}

function navigateTo(page) {
  withLoading('Membuka halaman...', () => renderPage(page), 140);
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
    const ratio = totals.income > 0 ? Math.round(((totals.income - totals.expense) / totals.income) * 100) : 0;
    const score = totals.income > 0 ? Math.max(0, Math.min(100, ratio + 25)) : 50;
    const status = score >= 75 ? { label: 'Sehat', cls: 'success' } : score >= 50 ? { label: 'Waspada', cls: 'warning' } : { label: 'Perlu Evaluasi', cls: 'danger' };

    const dualCurrencyCards = isYaya() ? `
      <div class="row g-3 mb-3">
        <div class="col-md-6"><div class="card p-3 border-primary-subtle"><div class="d-flex justify-content-between align-items-center"><div><div class="text-muted small">Total Kantong Yen (¥)</div><div class="fs-5 fw-bold text-primary">${formatYen(totals.walletJpyTotal)}</div></div><span class="badge text-bg-light border">≈ ${formatRupiah(totals.walletJpyTotal * rate)}</span></div></div></div>
        <div class="col-md-6"><div class="card p-3 border-success-subtle"><div class="d-flex justify-content-between align-items-center"><div><div class="text-muted small">Total Kantong Rupiah (Rp)</div><div class="fs-5 fw-bold text-success">${formatRupiah(totals.walletIdrTotal)}</div></div><span class="badge text-bg-light border">Kurs: 1¥ = Rp ${rate}</span></div></div></div>
      </div>` : '';

    container.innerHTML = `
      ${dualCurrencyCards}
      <div class="row g-3 mb-3">
        <div class="col-md-4"><div class="card p-3"><div class="d-flex align-items-center gap-3"><div class="stat-icon bg-primary-subtle text-primary"><i class="bi bi-wallet2"></i></div><div><div class="text-muted small">${isYaya() ? 'Total Saldo (≈ Rp)' : 'Total Saldo Semua Rekening'}</div><div class="fs-5 fw-bold">${formatRupiah(totals.walletBalanceCombined)}</div></div></div></div></div>
        <div class="col-md-4"><div class="card p-3"><div class="d-flex align-items-center gap-3"><div class="stat-icon bg-success-subtle text-success"><i class="bi bi-arrow-down-left-circle"></i></div><div><div class="text-muted small">Pemasukan</div><div class="fs-5 fw-bold text-success">${formatRupiah(totals.income)}</div></div></div></div></div>
        <div class="col-md-4"><div class="card p-3"><div class="d-flex align-items-center gap-3"><div class="stat-icon bg-danger-subtle text-danger"><i class="bi bi-arrow-up-right-circle"></i></div><div><div class="text-muted small">Pengeluaran</div><div class="fs-5 fw-bold text-danger">${formatRupiah(totals.expense)}</div></div></div></div></div>
      </div>

      <!-- Kesehatan Keuangan (digabung ke Beranda) -->
      <div class="card p-3 mb-4 border-${status.cls}-subtle">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div class="d-flex align-items-center gap-3">
            <div class="stat-icon bg-${status.cls}-subtle text-${status.cls}"><i class="bi bi-activity"></i></div>
            <div>
              <div class="fw-semibold">Kesehatan Keuangan: <span class="text-${status.cls}">${score}/100 (${status.label})</span></div>
              <div class="small text-muted">Rasio tabungan bersih saat ini: <strong>${ratio}%</strong> dari pemasukan.</div>
            </div>
          </div>
          <span class="badge text-bg-${status.cls}">${status.label}</span>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-lg-7"><div class="card p-3 h-100"><h6 class="fw-semibold mb-3">Ringkasan Arus Kas</h6><div id="chartCashflow"></div></div></div>
        <div class="col-lg-5"><div class="card p-3 h-100"><h6 class="fw-semibold mb-3">Distribusi Pengeluaran</h6><div id="chartExpense"></div></div></div>
      </div>

      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h6 class="fw-semibold mb-0">Transaksi Terbaru</h6>
          <button class="btn btn-sm btn-outline-primary" onclick="navigateTo('transaksi')">Lihat Semua</button>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead><tr><th>Tanggal</th><th>Keterangan</th><th>Via / Rekening</th><th class="text-end">Nominal</th><th class="text-end">Aksi</th></tr></thead>
            <tbody>
              ${state.transactions.slice(0, 5).map(t => {
                const cur = t.currency || 'IDR';
                const sub = cur === 'JPY' ? `<div class="small text-muted fw-normal">≈ ${formatRupiah(toIdr(t.amount, cur, rate))}</div>` : '';
                return `<tr><td>${t.date}</td><td class="fw-medium">${t.title}</td><td><span class="badge text-bg-light border">${t.method || 'Transfer'}</span><div class="small text-muted">${getWalletName(t.walletId)}</div></td><td class="text-end fw-semibold ${t.type === 'income' ? 'text-success' : 'text-danger'}">${t.type === 'income' ? '+' : '-'}${formatMoney(t.amount, cur)}${sub}</td><td class="text-end"><button class="btn btn-sm btn-outline-primary" onclick="openTxModal(${t.id})"><i class="bi bi-pencil"></i></button></td></tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    renderDashboardCharts(state.transactions, rate);
  } else if (page === 'rekening') {
    container.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-3">
        <div><h6 class="fw-semibold mb-0">Rekening & Kantong Uang</h6><small class="text-muted">Edit saldo awal sesuai kondisi asli rekening Anda.</small></div>
        <button class="btn btn-sm btn-primary" onclick="openWalletModal()"><i class="bi bi-plus-lg"></i> Tambah Rekening</button>
      </div>
      <div class="row g-3">
        ${(state.wallets || []).map(w => {
          const bal = getWalletBalance(w);
          const sub = w.currency === 'JPY' ? `<div class="small text-muted">≈ ${formatRupiah(bal * rate)}</div>` : '';
          return `<div class="col-sm-6 col-lg-3"><div class="card p-3 wallet-card h-100"><div class="d-flex justify-content-between align-items-start mb-2"><span class="fw-semibold">${w.name}</span><span class="badge ${w.currency === 'JPY' ? 'text-bg-primary' : 'text-bg-light border'}">${w.currency}</span></div><div class="fs-5 fw-bold ${bal >= 0 ? 'text-primary' : 'text-danger'}">${formatMoney(bal, w.currency)}</div>${sub}<div class="small text-muted mt-2 mb-3">Saldo awal: ${formatMoney(w.initial, w.currency)}</div><div class="mt-auto d-flex gap-1"><button class="btn btn-sm btn-outline-primary flex-fill" onclick="openWalletModal('${w.id}')"><i class="bi bi-pencil"></i> Edit</button><button class="btn btn-sm btn-outline-danger" onclick="deleteWallet('${w.id}')"><i class="bi bi-trash"></i></button></div></div></div>`;
        }).join('')}
      </div>`;
  } else if (page === 'transaksi') {
    container.innerHTML = `
      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h6 class="fw-semibold mb-0">Semua Riwayat Transaksi</h6>
          <div class="d-flex gap-2">
            <button class="btn btn-sm btn-outline-success" id="btnExportCsv"><i class="bi bi-file-earmark-spreadsheet"></i> CSV</button>
            <button class="btn btn-sm btn-primary" onclick="openTxModal()"><i class="bi bi-plus-lg"></i> Tambah</button>
          </div>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th>Via / Rekening</th><th class="text-end">Nominal</th><th class="text-end">Aksi</th></tr></thead>
            <tbody>
              ${state.transactions.map(t => {
                const cur = t.currency || 'IDR';
                const sub = cur === 'JPY' ? `<div class="small text-muted fw-normal">≈ ${formatRupiah(toIdr(t.amount, cur, rate))}</div>` : '';
                return `<tr><td>${t.date}</td><td class="fw-medium">${t.title}</td><td><span class="badge text-bg-light border">${t.category}</span></td><td><span class="badge ${t.method === 'Cash' ? 'text-bg-warning-subtle text-warning-emphasis border' : 'text-bg-info-subtle text-info-emphasis border'}">${t.method || 'Transfer'}</span><div class="small text-muted">${getWalletName(t.walletId)}</div></td><td class="text-end fw-semibold ${t.type === 'income' ? 'text-success' : 'text-danger'}">${t.type === 'income' ? '+' : '-'}${formatMoney(t.amount, cur)}${sub}</td><td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary me-1" onclick="openTxModal(${t.id})"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-outline-danger" onclick="deleteTx(${t.id})"><i class="bi bi-trash"></i></button></td></tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    document.getElementById('btnExportCsv').addEventListener('click', exportCSV);
  } else if (page === 'budget') {
    container.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h6 class="fw-semibold mb-0">Budget Bulanan</h6>
        <button class="btn btn-sm btn-primary" onclick="openCrudModal('budget')"><i class="bi bi-plus-lg"></i> Tambah Budget</button>
      </div>
      <div class="row g-3">
        ${state.budgets.map((b, i) => {
          const spent = state.transactions.filter(t => t.type === 'expense' && t.category === b.category).reduce((a, x) => a + toIdr(x.amount, x.currency || 'IDR', rate), 0);
          const pct = Math.min(100, Math.round((spent / b.limit) * 100));
          const barColor = pct >= 90 ? 'bg-danger' : pct >= 70 ? 'bg-warning' : 'bg-primary';
          return `<div class="col-md-6"><div class="card p-3 h-100"><div class="d-flex justify-content-between align-items-center mb-1"><span class="fw-semibold">${b.category}</span><div class="d-flex gap-1"><button class="btn btn-sm btn-outline-primary py-0 px-1" onclick="openCrudModal('budget', ${i})"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-outline-danger py-0 px-1" onclick="deleteCrud('budget', ${i})"><i class="bi bi-trash"></i></button></div></div><div class="progress mb-2" style="height: 10px;"><div class="progress-bar ${barColor}" style="width: ${pct}%"></div></div><div class="small text-muted">Terpakai ${formatRupiah(spent)} dari ${formatRupiah(b.limit)} (${pct}%)</div></div></div>`;
        }).join('')}
      </div>`;
  } else if (page === 'cicilan') {
    container.innerHTML = `
      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h6 class="fw-semibold mb-0">Checklist Tagihan & Cicilan</h6>
          <button class="btn btn-sm btn-primary" onclick="openCrudModal('cicilan')"><i class="bi bi-plus-lg"></i> Tambah Tagihan</button>
        </div>
        <div class="list-group list-group-flush">
          ${state.installments.map((item, i) => {
            const cur = item.currency || 'IDR';
            return `<div class="list-group-item px-0 d-flex flex-wrap align-items-center justify-content-between gap-2"><div><div class="fw-semibold ${item.paid ? 'text-decoration-line-through text-muted' : ''}">${item.name}</div><div class="small text-muted">${item.progress} • Jatuh tempo: ${item.due}</div></div><div class="d-flex align-items-center gap-2"><span class="fw-bold">${formatMoney(item.amount, cur)}</span><button class="btn btn-sm ${item.paid ? 'btn-success' : 'btn-outline-primary'}" onclick="togglePaid(${item.id})">${item.paid ? 'Lunas' : 'Tandai Lunas'}</button><button class="btn btn-sm btn-outline-primary" onclick="openCrudModal('cicilan', ${i})"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-outline-danger" onclick="deleteCrud('cicilan', ${i})"><i class="bi bi-trash"></i></button></div></div>`;
          }).join('')}
        </div>
      </div>`;
  } else if (page === 'aset') {
    container.innerHTML = `
      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h6 class="fw-semibold mb-0">Daftar Aset, Hutang & Piutang</h6>
          <button class="btn btn-sm btn-primary" onclick="openCrudModal('aset')"><i class="bi bi-plus-lg"></i> Tambah</button>
        </div>
        <div class="table-responsive">
          <table class="table align-middle mb-0">
            <thead><tr><th>Nama</th><th>Jenis</th><th>Mata Uang</th><th class="text-end">Nilai</th><th class="text-end">Aksi</th></tr></thead>
            <tbody>
              ${state.assets.map((a, i) => {
                const cur = a.currency || 'IDR';
                const sub = cur === 'JPY' ? `<div class="small text-muted fw-normal">≈ ${formatRupiah(toIdr(a.amount, cur, rate))}</div>` : '';
                return `<tr><td class="fw-medium">${a.name}</td><td><span class="badge ${a.type === 'Aset' ? 'text-bg-success' : a.type === 'Hutang' ? 'text-bg-danger' : 'text-bg-warning'}">${a.type}</span></td><td><span class="badge ${cur === 'JPY' ? 'text-bg-primary' : 'text-bg-secondary'}">${cur}</span></td><td class="text-end fw-semibold">${formatMoney(a.amount, cur)}${sub}</td><td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary me-1" onclick="openCrudModal('aset', ${i})"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-outline-danger" onclick="deleteCrud('aset', ${i})"><i class="bi bi-trash"></i></button></td></tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  } else if (page === 'tabungan') {
    container.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h6 class="fw-semibold mb-0">Tujuan Tabungan</h6>
        <button class="btn btn-sm btn-primary" onclick="openCrudModal('tabungan')"><i class="bi bi-plus-lg"></i> Tambah Tujuan</button>
      </div>
      <div class="row g-3">
        ${state.goals.map((g, i) => {
          const pct = Math.min(100, Math.round((g.current / g.target) * 100));
          return `<div class="col-md-4"><div class="card p-3 h-100"><div class="d-flex justify-content-between align-items-start mb-1"><h6 class="fw-semibold mb-0">${g.name}</h6><div class="d-flex gap-1"><button class="btn btn-sm btn-outline-primary py-0 px-1" onclick="openCrudModal('tabungan', ${i})"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-outline-danger py-0 px-1" onclick="deleteCrud('tabungan', ${i})"><i class="bi bi-trash"></i></button></div></div><div class="fs-5 fw-bold text-primary mb-1">${formatRupiah(g.current)}</div><div class="small text-muted mb-2">Target: ${formatRupiah(g.target)} (${pct}%)</div><div class="progress mb-2" style="height: 8px;"><div class="progress-bar bg-primary" style="width:${pct}%"></div></div><div class="small text-muted">Saran sisihkan: ${formatRupiah(g.monthly)}/bulan</div></div></div>`;
        }).join('')}
      </div>`;
  } else if (page === 'laporan') {
    container.innerHTML = `
      <div class="card p-4">
        <h6 class="fw-semibold mb-3">Laporan Arus Kas Ringkas (${ACCOUNT_META[activeAccount].name})</h6>
        <p class="text-muted">Unduh ringkasan keuangan sebagai file CSV (Excel) atau cetak sebagai PDF.</p>
        <div class="d-flex gap-2">
          <button class="btn btn-primary" onclick="window.print()"><i class="bi bi-printer"></i> Cetak / Simpan PDF</button>
          <button class="btn btn-success" onclick="exportCSV()"><i class="bi bi-file-earmark-excel"></i> Unduh CSV</button>
        </div>
      </div>`;
  } else if (page === 'kategori') {
    container.innerHTML = `
      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h6 class="fw-semibold mb-0">Daftar Kategori</h6>
          <button class="btn btn-sm btn-primary" onclick="openCrudModal('kategori')"><i class="bi bi-plus-lg"></i> Tambah Kategori</button>
        </div>
        <div class="list-group list-group-flush">
          ${state.categories.map((c, i) => `
            <div class="list-group-item px-0 d-flex justify-content-between align-items-center">
              <span class="fw-medium">${c}</span>
              <div class="d-flex gap-1">
                <button class="btn btn-sm btn-outline-primary" onclick="openCrudModal('kategori', ${i})"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteCrud('kategori', ${i})"><i class="bi bi-trash"></i></button>
              </div>
            </div>`).join('')}
        </div>
      </div>`;
  } else if (page === 'rencana') {
    container.innerHTML = `
      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h6 class="fw-semibold mb-0">Rencana Besar & Kalender</h6>
          <button class="btn btn-sm btn-primary" onclick="openCrudModal('rencana')"><i class="bi bi-plus-lg"></i> Tambah Rencana</button>
        </div>
        <ul class="list-group list-group-flush">
          ${state.plans.map((p, i) => `
            <li class="list-group-item px-0 d-flex justify-content-between align-items-center">
              <div><div class="fw-medium">${p.title}</div><small class="text-muted">${p.date}</small></div>
              <div class="d-flex align-items-center gap-2">
                <strong>${formatRupiah(p.budget)}</strong>
                <button class="btn btn-sm btn-outline-primary" onclick="openCrudModal('rencana', ${i})"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteCrud('rencana', ${i})"><i class="bi bi-trash"></i></button>
              </div>
            </li>`).join('')}
        </ul>
      </div>`;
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
  const blob = new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `laporan-rupiahin-${activeAccount}.csv`;
  a.click();
}

document.addEventListener('DOMContentLoaded', () => {
  applyTheme(state.theme || 'light');
  selectPinAccount(activeAccount);

  document.getElementById('formPinLogin').addEventListener('submit', e => {
    e.preventDefault();
    const entered = document.getElementById('pinInput').value.trim();
    const targetState = loadAccountData(pendingPinAccount);
    if (entered === String(targetState.pin || (pendingPinAccount === 'yaya' ? '5678' : '1234'))) {
      document.getElementById('pinError').classList.add('d-none');
      withLoading(`Membuka akun ${ACCOUNT_META[pendingPinAccount].name}...`, async () => {
        activeAccount = pendingPinAccount;
        setActiveAccountId(activeAccount);
        state = targetState;

        // Auto-Pull dari Supabase saat login
        if (typeof isSupabaseConfigured === 'function' && isSupabaseConfigured()) {
          try {
            const remote = await syncPullFromSupabase(activeAccount);
            if (remote) {
              state = remote;
              _origSaveAccountData(activeAccount, state); // simpan lokal tanpa trigger push balik
            }
          } catch (err) {
            console.warn('[Auto-Sync] Gagal pull saat login:', err.message);
          }
        }

        applyTheme(state.theme || 'light');
        populateWalletOptions();
        populateCategoryOptions();
        syncAccountUI();
        document.getElementById('pinLockScreen').classList.add('d-none');
        document.getElementById('appWrapper').classList.remove('d-none');
        renderPage('beranda');
      }, 240);
    } else {
      document.getElementById('pinError').classList.remove('d-none');
    }
  });

  document.getElementById('formChangePin').addEventListener('submit', e => {
    e.preventDefault();
    const val = document.getElementById('newPinInput').value.trim();
    if (!/^[0-9]{4,6}$/.test(val)) { alert('PIN harus 4 sampai 6 digit angka.'); return; }
    bootstrap.Modal.getInstance(document.getElementById('modalPin')).hide();
    withLoading('Memperbarui PIN...', () => {
      state.pin = val;
      saveAccountData(activeAccount, state);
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
      } catch (err) { el.className = 'small mt-2 text-danger'; el.textContent = err.message; }
    }, 250);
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
          el.textContent = 'Data diperbarui dari Supabase!';
          syncAccountUI();
          renderPage(currentPage);
        } else {
          el.className = 'small mt-2 text-warning';
          el.textContent = 'Belum ada data di Supabase.';
        }
      } catch (err) { el.className = 'small mt-2 text-danger'; el.textContent = err.message; }
    }, 250);
  });

  document.getElementById('formCrud').addEventListener('submit', e => {
    e.preventDefault();
    const { type, editIndex } = crudContext;
    const isEdit = editIndex !== null;
    bootstrap.Modal.getInstance(document.getElementById('modalCrud')).hide();

    withLoading('Menyimpan perubahan...', () => {
      if (type === 'budget') {
        const obj = { category: document.getElementById('cCat').value, limit: Number(document.getElementById('cLimit').value) };
        if (isEdit) state.budgets[editIndex] = obj; else state.budgets.push(obj);
      } else if (type === 'cicilan') {
        const prev = isEdit ? state.installments[editIndex] : { id: Date.now(), paid: false };
        const obj = { ...prev, name: document.getElementById('cName').value.trim(), progress: document.getElementById('cProg').value.trim(), due: document.getElementById('cDue').value.trim(), amount: Number(document.getElementById('cAmt').value), currency: document.getElementById('cCur').value, wa: document.getElementById('cWa').value.trim() };
        if (isEdit) state.installments[editIndex] = obj; else state.installments.push(obj);
      } else if (type === 'aset') {
        const obj = { name: document.getElementById('cName').value.trim(), type: document.getElementById('cType').value, currency: document.getElementById('cCur').value, amount: Number(document.getElementById('cAmt').value) };
        if (isEdit) state.assets[editIndex] = obj; else state.assets.push(obj);
      } else if (type === 'tabungan') {
        const obj = { name: document.getElementById('cName').value.trim(), current: Number(document.getElementById('cCurrent').value), target: Number(document.getElementById('cTarget').value), monthly: Number(document.getElementById('cMonthly').value) };
        if (isEdit) state.goals[editIndex] = obj; else state.goals.push(obj);
      } else if (type === 'rencana') {
        const obj = { title: document.getElementById('cTitle').value.trim(), date: document.getElementById('cDate').value.trim(), budget: Number(document.getElementById('cBudget').value) };
        if (isEdit) state.plans[editIndex] = obj; else state.plans.push(obj);
      } else if (type === 'kategori') {
        const val = document.getElementById('cCatName').value.trim();
        if (val) {
          if (isEdit) state.categories[editIndex] = val;
          else if (!state.categories.includes(val)) state.categories.push(val);
        }
      }
      saveAccountData(activeAccount, state);
      populateCategoryOptions();
      renderPage(currentPage);
    });
  });

  document.getElementById('txMethod').addEventListener('change', e => populateWalletOptions(e.target.value));
  document.getElementById('txCurrency').addEventListener('change', e => { document.getElementById('txCurrencyLabel').textContent = e.target.value === 'JPY' ? '¥' : 'Rp'; });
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
