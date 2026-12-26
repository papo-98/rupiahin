// Data Default & Pengelola LocalStorage Rupiahin
const STORAGE_KEY = 'rupiahin_modular_v1';

const DEFAULT_DATA = {
  theme: 'light',
  categories: [
    'Gaji', 'Usaha', 'Makan & Minum', 'Transportasi',
    'Belanja', 'Tagihan', 'Cicilan', 'Ibadah', 'Tabungan', 'Lainnya'
  ],
  transactions: [
    { id: 1, type: 'income', title: 'Gaji Bulanan', amount: 8500000, category: 'Gaji', date: '2026-12-01' },
    { id: 2, type: 'income', title: 'Bonus Proyek', amount: 2500000, category: 'Usaha', date: '2026-12-10' },
    { id: 3, type: 'expense', title: 'Belanja Bulanan', amount: 1450000, category: 'Belanja', date: '2026-12-03' },
    { id: 4, type: 'expense', title: 'Listrik & Internet', amount: 650000, category: 'Tagihan', date: '2026-12-05' },
    { id: 5, type: 'expense', title: 'Cicilan Motor ke-5', amount: 950000, category: 'Cicilan', date: '2026-12-12' },
    { id: 6, type: 'expense', title: 'Makan & Kopi Mingguan', amount: 480000, category: 'Makan & Minum', date: '2026-12-18' }
  ],
  budgets: [
    { category: 'Makan & Minum', limit: 2000000 },
    { category: 'Transportasi', limit: 800000 },
    { category: 'Belanja', limit: 1500000 },
    { category: 'Tagihan', limit: 1000000 },
    { category: 'Cicilan', limit: 1200000 }
  ],
  installments: [
    { id: 1, name: 'Cicilan Motor', amount: 950000, progress: '5 dari 12', due: '2026-12-28', paid: false, wa: '6281234567890' },
    { id: 2, name: 'Internet Rumah', amount: 350000, progress: 'Bulanan', due: '2026-12-20', paid: true, wa: '' },
    { id: 3, name: 'Listrik PLN', amount: 300000, progress: 'Bulanan', due: '2026-12-25', paid: false, wa: '' }
  ],
  assets: [
    { name: 'Rekening Utama (BCA)', type: 'Aset', amount: 18500000 },
    { name: 'Emas Antam 5g', type: 'Aset', amount: 7200000 },
    { name: 'Sisa Cicilan Motor', type: 'Hutang', amount: 6650000 },
    { name: 'Piutang Teman', type: 'Piutang', amount: 1200000 }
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
};

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    saveData(DEFAULT_DATA);
    return structuredClone(DEFAULT_DATA);
  }
  try {
    return JSON.parse(raw);
  } catch {
    saveData(DEFAULT_DATA);
    return structuredClone(DEFAULT_DATA);
  }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function formatRupiah(num) {
  return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}
