// Konfigurasi Grafik ApexCharts - Rupiahin v2
let cashflowChartInstance = null;
let expenseChartInstance = null;

function renderDashboardCharts(transactions, jpyRate) {
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((a, b) => a + toIdr(b.amount, b.currency || 'IDR', jpyRate), 0);
  const totalExpense = transactions
    .filter(t => t.type === 'expense')
    .reduce((a, b) => a + toIdr(b.amount, b.currency || 'IDR', jpyRate), 0);

  const cfEl = document.querySelector('#chartCashflow');
  if (cfEl) {
    if (cashflowChartInstance) cashflowChartInstance.destroy();
    cashflowChartInstance = new ApexCharts(cfEl, {
      chart: { type: 'bar', height: 260, toolbar: { show: false }, fontFamily: 'Inter, sans-serif' },
      series: [{ name: 'Nominal (Setara Rp)', data: [totalIncome, totalExpense, Math.max(0, totalIncome - totalExpense)] }],
      xaxis: { categories: ['Pemasukan', 'Pengeluaran', 'Selisih Bersih'] },
      colors: ['#16a34a', '#dc2626', '#2563eb'],
      plotOptions: { bar: { distributed: true, borderRadius: 6, columnWidth: '45%' } },
      legend: { show: false },
      yaxis: { labels: { formatter: v => 'Rp ' + (v / 1000000).toFixed(1) + 'jt' } },
      tooltip: { y: { formatter: v => formatRupiah(v) } }
    });
    cashflowChartInstance.render();
  }

  const expEl = document.querySelector('#chartExpense');
  if (expEl) {
    const grouped = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      const val = toIdr(t.amount, t.currency || 'IDR', jpyRate);
      grouped[t.category] = (grouped[t.category] || 0) + val;
    });
    const labels = Object.keys(grouped);
    const values = Object.values(grouped);

    if (expenseChartInstance) expenseChartInstance.destroy();
    expenseChartInstance = new ApexCharts(expEl, {
      chart: { type: 'donut', height: 260, fontFamily: 'Inter, sans-serif' },
      series: values.length ? values : [1],
      labels: values.length ? labels : ['Belum ada data'],
      colors: ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4'],
      legend: { position: 'bottom' },
      tooltip: { y: { formatter: v => formatRupiah(v) } }
    });
    expenseChartInstance.render();
  }
}
