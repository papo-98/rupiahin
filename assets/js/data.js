// Data Default & Pengelola Multi-Akun LocalStorage (Papo & Yaya) - v3
const ACTIVE_ACCOUNT_KEY = 'rupiahin_active_account_v3';
const STORAGE_KEYS = {
  papo: 'rupiahin_papo_v3',
  yaya: 'rupiahin_yaya_v3'
};

const ACCOUNT_META = {
  papo: { name: 'Papo', label: 'Papo (Rp)', multiCurrency: false },
  yaya: { name: 'Yaya', label: 'Yaya (¥ & Rp)', multiCurrency: true }
};

const DEFAULT_ACCOUNTS = {
  papo: {
    pin: '1234',
    theme: 'light',
    jpyToIdrRate: 105,
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'IDR', initial: 500000 },
      { id: 'seabank', name: 'Seabank', currency: 'IDR', initial: 2000000 },
      { id: 'dana', name: 'Dana', currency: 'IDR', initial: 350000 },
      { id: 'superbank', name: 'Superbank', currency: 'IDR', initial: 1500000 },
      { id: 'ovo', name: 'OVO', currency: 'IDR', initial: 150000 },
      { id: 'gopay', name: 'GoPay', currency: 'IDR', initial: 200000 },
      { id: 'bca', name: 'BCA', currency: 'IDR', initial: 8000000 },
      { id: 'mandiri', name: 'Mandiri', currency: 'IDR', initial: 4500000 }
    ],
    categories: [
      'Gaji', 'Usaha', 'Makan & Minum', 'Transportasi',
      'Belanja', 'Tagihan', 'Cicilan', 'Ibadah', 'Tabungan', 'Lainnya'
    ],
    transactions: [
      { id: 1, type: 'income', method: 'Transfer', walletId: 'bca', currency: 'IDR', title: 'Gaji Bulanan', amount: 8500000, category: 'Gaji', date: '2026-12-01' },
      { id: 2, type: 'income', method: 'Transfer', walletId: 'seabank', currency: 'IDR', title: 'Bonus Proyek', amount: 2500000, category: 'Usaha', date: '2026-12-10' },
      { id: 3, type: 'expense', method: 'Transfer', walletId: 'mandiri', currency: 'IDR', title: 'Belanja Bulanan', amount: 1450000, category: 'Belanja', date: '2026-12-03' },
      { id: 4, type: 'expense', method: 'Transfer', walletId: 'bca', currency: 'IDR', title: 'Listrik & Internet', amount: 650000, category: 'Tagihan', date: '2026-12-05' },
      { id: 5, type: 'expense', method: 'Transfer', walletId: 'bca', currency: 'IDR', title: 'Cicilan Motor ke-5', amount: 950000, category: 'Cicilan', date: '2026-12-12' },
      { id: 6, type: 'expense', method: 'Cash', walletId: 'cash', currency: 'IDR', title: 'Makan & Kopi Mingguan', amount: 180000, category: 'Makan & Minum', date: '2026-12-18' }
    ],
    budgets: [
      { category: 'Makan & Minum', limit: 2000000 },
      { category: 'Transportasi', limit: 800000 },
      { category: 'Belanja', limit: 1500000 },
      { category: 'Tagihan', limit: 1000000 },
      { category: 'Cicilan', limit: 1200000 }
    ],
    installments: [
      { id: 1, name: 'Cicilan Motor', amount: 950000, currency: 'IDR', progress: '5 dari 12', due: '2026-12-28', paid: false, wa: '6281234567890' },
      { id: 2, name: 'Internet Rumah', amount: 350000, currency: 'IDR', progress: 'Bulanan', due: '2026-12-20', paid: true, wa: '' },
      { id: 3, name: 'Listrik PLN', amount: 300000, currency: 'IDR', progress: 'Bulanan', due: '2026-12-25', paid: false, wa: '' }
    ],
    assets: [
      { name: 'Emas Antam 5g', type: 'Aset', currency: 'IDR', amount: 7200000 },
      { name: 'Sisa Cicilan Motor', type: 'Hutang', currency: 'IDR', amount: 6650000 },
      { name: 'Piutang Teman', type: 'Piutang', currency: 'IDR', amount: 1200000 }
    ],
    goals: [
      { name: 'Dana Darurat', target: 25000000, current: 14500000, monthly: 1500000 },
      { name: 'Liburan Akhir Tahun', target: 6000000, current: 3200000, monthly: 700000 },
      { name: 'DP Rumah', target: 80000000, current: 18000000, monthly: 2500000 }
    ],
    plans: [
      { title: 'Servis Kendaraan', date: '2027-01-10', budget: 500000 },
      { title: 'Liburan Keluarga', date: '2027-06-15', budget: 6000000 }
    ],
    taxNote: {
      npwp: '00.000.000.0-000.000',
      bpjs: '0001234567890',
      notes: 'Lapor SPT tahunan sebelum 31 Maret. Catatan ini hanya tersimpan di browser Anda.'
    }
  },
  yaya: {
    pin: '5678',
    theme: 'light',
    jpyToIdrRate: 105,
    wallets: [
      { id: 'cash_jpy', name: 'Cash (JPY)', currency: 'JPY', initial: 35000 },
      { id: 'jpbank', name: 'JP Bank', currency: 'JPY', initial: 320000 },
      { id: 'cash_idr', name: 'Cash (IDR)', currency: 'IDR', initial: 400000 },
      { id: 'bca', name: 'BCA', currency: 'IDR', initial: 9000000 },
      { id: 'mandiri', name: 'Mandiri', currency: 'IDR', initial: 3500000 },
      { id: 'seabank', name: 'Seabank', currency: 'IDR', initial: 1500000 },
      { id: 'dana', name: 'Dana', currency: 'IDR', initial: 250000 },
      { id: 'ovo', name: 'OVO', currency: 'IDR', initial: 100000 },
      { id: 'gopay', name: 'GoPay', currency: 'IDR', initial: 150000 }
    ],
    categories: [
      'Gaji', 'Kirim ke Indo', 'Makan & Konbini', 'Transportasi',
      'Sewa / Apartemen', 'Belanja', 'Tagihan', 'Tabungan', 'Lainnya'
    ],
    transactions: [
      { id: 101, type: 'income', method: 'Transfer', walletId: 'jpbank', currency: 'JPY', title: 'Gaji Bulanan (Jepang)', amount: 185000, category: 'Gaji', date: '2026-12-01' },
      { id: 102, type: 'expense', method: 'Transfer', walletId: 'jpbank', currency: 'JPY', title: 'Sewa Apartemen', amount: 48000, category: 'Sewa / Apartemen', date: '2026-12-02' },
      { id: 103, type: 'expense', method: 'Cash', walletId: 'cash_jpy', currency: 'JPY', title: 'Belanja Konbini & Makan', amount: 12000, category: 'Makan & Konbini', date: '2026-12-08' },
      { id: 104, type: 'expense', method: 'Cash', walletId: 'cash_jpy', currency: 'JPY', title: 'Transportasi / Suica', amount: 9500, category: 'Transportasi', date: '2026-12-10' },
      { id: 105, type: 'income', method: 'Transfer', walletId: 'bca', currency: 'IDR', title: 'Tabungan Masuk dari Yen', amount: 3000000, category: 'Tabungan', date: '2026-12-15' },
      { id: 106, type: 'expense', method: 'Transfer', walletId: 'seabank', currency: 'IDR', title: 'Belanja Online Indonesia', amount: 450000, category: 'Belanja', date: '2026-12-18' }
    ],
    budgets: [
      { category: 'Makan & Konbini', limit: 3500000 },
      { category: 'Transportasi', limit: 1500000 },
      { category: 'Sewa / Apartemen', limit: 5500000 },
      { category: 'Belanja', limit: 2000000 }
    ],
    installments: [
      { id: 201, name: 'Sewa Apartemen Bulanan', amount: 48000, currency: 'JPY', progress: 'Bulanan', due: '2026-12-28', paid: true, wa: '' },
      { id: 202, name: 'Internet & HP Jepang', amount: 6500, currency: 'JPY', progress: 'Bulanan', due: '2026-12-27', paid: false, wa: '' },
      { id: 203, name: 'Kirim Keluarga di Bali', amount: 2000000, currency: 'IDR', progress: 'Bulanan', due: '2026-12-30', paid: false, wa: '' }
    ],
    assets: [
      { name: 'Deposito / Tabungan Berjangka', type: 'Aset', currency: 'IDR', amount: 15000000 }
    ],
    goals: [
      { name: 'Tabungan Nikah / Masa Depan', target: 50000000, current: 22000000, monthly: 4000000 },
      { name: 'Tiket Pulang Liburan Bali', target: 12000000, current: 6500000, monthly: 1500000 }
    ],
    plans: [
      { title: 'Pulang Liburan ke Bali', date: '2027-05-01', budget: 12000000 },
      { title: 'Perpanjang Kontrak / Visa', date: '2027-08-15', budget: 2500000 }
    ],
    taxNote: {
      npwp: '-',
      bpjs: '-',
      notes: 'Catat juga nomor My Number / asuransi Jepang secara lokal saja jika diperlukan.'
    }
  }
};

function getActiveAccountId() {
  const saved = localStorage.getItem(ACTIVE_ACCOUNT_KEY);
  return saved === 'yaya' ? 'yaya' : 'papo';
}

function setActiveAccountId(id) {
  localStorage.setItem(ACTIVE_ACCOUNT_KEY, id);
}

function loadAccountData(accountId) {
  const key = STORAGE_KEYS[accountId];
  const raw = localStorage.getItem(key);
  if (!raw) {
    const def = structuredClone(DEFAULT_ACCOUNTS[accountId]);
    localStorage.setItem(key, JSON.stringify(def));
    return def;
  }
  try {
    return JSON.parse(raw);
  } catch {
    const def = structuredClone(DEFAULT_ACCOUNTS[accountId]);
    localStorage.setItem(key, JSON.stringify(def));
    return def;
  }
}

function saveAccountData(accountId, data) {
  localStorage.setItem(STORAGE_KEYS[accountId], JSON.stringify(data));
}

function formatRupiah(num) {
  return 'Rp ' + Math.round(Number(num || 0)).toLocaleString('id-ID');
}

function formatYen(num) {
  return '¥ ' + Math.round(Number(num || 0)).toLocaleString('ja-JP');
}

function formatMoney(amount, currency = 'IDR') {
  return currency === 'JPY' ? formatYen(amount) : formatRupiah(amount);
}

function toIdr(amount, currency, rate) {
  return currency === 'JPY' ? Number(amount || 0) * Number(rate || 105) : Number(amount || 0);
}
