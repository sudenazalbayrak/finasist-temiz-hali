'use client';

import dynamic from 'next/dynamic';
import type { ReportResult } from '@/server/report-actions';

const COLOR_PALETTE = ['#1D4ED8', '#0F766E', '#B45309', '#7E22CE', '#BE123C', '#334155', '#64748B'];

const PieChart = dynamic(() => import('recharts').then((module) => module.PieChart), {
  ssr: false,
});
const Pie = dynamic(() => import('recharts').then((module) => module.Pie), { ssr: false });
const Cell = dynamic(() => import('recharts').then((module) => module.Cell), { ssr: false });
const BarChart = dynamic(() => import('recharts').then((module) => module.BarChart), {
  ssr: false,
});
const LineChart = dynamic(() => import('recharts').then((module) => module.LineChart), {
  ssr: false,
});
const Bar = dynamic(() => import('recharts').then((module) => module.Bar), { ssr: false });
const Line = dynamic(() => import('recharts').then((module) => module.Line), { ssr: false });
const XAxis = dynamic(() => import('recharts').then((module) => module.XAxis), { ssr: false });
const YAxis = dynamic(() => import('recharts').then((module) => module.YAxis), { ssr: false });
const Tooltip = dynamic(() => import('recharts').then((module) => module.Tooltip), { ssr: false });
const ResponsiveContainer = dynamic(
  () => import('recharts').then((module) => module.ResponsiveContainer),
  { ssr: false },
);

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(
    amount / 100,
  );
}

export function ReportCharts({ report }: { report: ReportResult }) {
  const categoryData = report.categories.map((item, index) => ({
    ...item,
    fill: COLOR_PALETTE[index % COLOR_PALETTE.length],
  }));

  return (
    <div className="report-grid">
      <section className="card report-chart-card" aria-labelledby="category-chart-title">
        <h2 id="category-chart-title">En çok harcadığınız alanlar</h2>
        {categoryData.length === 0 ? (
          <p className="summary-empty">Bu dönemde kategori bazlı gider yok.</p>
        ) : (
          <>
            <div className="chart-box" role="img" aria-label="Kategori dağılımı grafiği">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="amount"
                    nameKey="name"
                    innerRadius="58%"
                    outerRadius="82%"
                    label={({ name, percent }) => `${name} %${Math.round((percent ?? 0) * 100)}`}
                  >
                    {categoryData.map((item) => (
                      <Cell key={item.name} fill={item.fill} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="table-wrap report-table-alternative">
              <table>
                <caption>Kategori dağılımı tablo alternatifi</caption>
                <thead>
                  <tr>
                    <th>Kategori</th>
                    <th>Tutar</th>
                    <th>Yüzde</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryData.map((item) => (
                    <tr key={item.name}>
                      <td data-label="Kategori">{item.name}</td>
                      <td data-label="Tutar">{formatCurrency(item.amount)}</td>
                      <td data-label="Yüzde">%{item.percent}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="card report-chart-card" aria-labelledby="trend-chart-title">
        <h2 id="trend-chart-title">Gelir-gider eğilimi</h2>
        {report.trend.length === 0 ? (
          <p className="summary-empty">Bu dönemde işlem bulunmuyor.</p>
        ) : (
          <>
            <div className="chart-box" role="img" aria-label="Gelir ve gider çizgi grafiği">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={report.trend}>
                  <XAxis dataKey="label" />
                  <YAxis tickFormatter={(value) => formatCurrency(Number(value))} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Line
                    type="monotone"
                    dataKey="income"
                    name="Gelir"
                    stroke="#0F766E"
                    strokeWidth={3}
                  />
                  <Line
                    type="monotone"
                    dataKey="expense"
                    name="Gider"
                    stroke="#B45309"
                    strokeWidth={3}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="table-wrap report-table-alternative">
              <table>
                <caption>Gelir-gider eğilimi tablo alternatifi</caption>
                <thead>
                  <tr>
                    <th>Dönem</th>
                    <th>Gelir</th>
                    <th>Gider</th>
                  </tr>
                </thead>
                <tbody>
                  {report.trend.map((item) => (
                    <tr key={item.label}>
                      <td data-label="Dönem">{item.label}</td>
                      <td data-label="Gelir">{formatCurrency(item.income)}</td>
                      <td data-label="Gider">{formatCurrency(item.expense)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="card report-chart-card" aria-labelledby="savings-chart-title">
        <h2 id="savings-chart-title">Net birikim değişimi</h2>
        {report.netSavings.length === 0 ? (
          <p className="summary-empty">Birikim değişimi hesaplanamadı.</p>
        ) : (
          <>
            <div className="chart-box" role="img" aria-label="Net birikim sütun grafiği">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.netSavings}>
                  <XAxis dataKey="label" />
                  <YAxis tickFormatter={(value) => formatCurrency(Number(value))} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Bar dataKey="income" name="Net birikim" fill="#1D4ED8" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="table-wrap report-table-alternative">
              <table>
                <caption>Net birikim değişimi tablo alternatifi</caption>
                <thead>
                  <tr>
                    <th>Dönem</th>
                    <th>Net birikim değişimi</th>
                  </tr>
                </thead>
                <tbody>
                  {report.netSavings.map((item) => (
                    <tr key={item.label}>
                      <td data-label="Dönem">{item.label}</td>
                      <td data-label="Net birikim değişimi">{formatCurrency(item.income)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="card report-chart-card" aria-labelledby="debt-chart-title">
        <h2 id="debt-chart-title">Borç ve taksit özeti</h2>
        <div className="report-kpis">
          <div>
            <span>Kalan borç</span>
            <strong>{formatCurrency(report.debtRemaining)}</strong>
          </div>
          <div>
            <span>Ödenmeyen taksit</span>
            <strong>{formatCurrency(report.debtMonthly)}</strong>
          </div>
          <div>
            <span>Vadesi geçmiş</span>
            <strong>{report.debtOverdue}</strong>
          </div>
        </div>
        {report.debtSchedule.length === 0 ? (
          <p>Bu dönemde taksit kaydı yok.</p>
        ) : (
          <div className="table-wrap report-table-alternative">
            <table>
              <caption>Borç taksit takvimi</caption>
              <thead>
                <tr>
                  <th>Borç</th>
                  <th>Vade</th>
                  <th>Tutar</th>
                  <th>Durum</th>
                </tr>
              </thead>
              <tbody>
                {report.debtSchedule.map((item) => (
                  <tr key={`${item.name}-${item.dueDate}`}>
                    <td data-label="Borç">{item.name}</td>
                    <td data-label="Vade">{item.dueDate}</td>
                    <td data-label="Tutar">{formatCurrency(item.amount)}</td>
                    <td data-label="Durum">{item.paid ? 'Ödendi' : 'Bekliyor'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card report-chart-card" aria-labelledby="budget-chart-title">
        <h2 id="budget-chart-title">Bütçe uyumu</h2>
        {report.budgets.length === 0 ? (
          <p>Bu dönemde bütçe kaydı yok.</p>
        ) : (
          <>
            <div
              className="chart-box"
              role="img"
              aria-label="Bütçe limitleri ve harcamalar grafiği"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.budgets} layout="vertical">
                  <XAxis type="number" tickFormatter={(value) => formatCurrency(Number(value))} />
                  <YAxis type="category" dataKey="name" width={100} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Bar dataKey="limit" name="Limit" fill="#94A3B8" />
                  <Bar dataKey="spent" name="Harcanan" fill="#1D4ED8" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="table-wrap report-table-alternative">
              <table>
                <caption>Bütçe uyumu tablo alternatifi</caption>
                <thead>
                  <tr>
                    <th>Bütçe</th>
                    <th>Limit</th>
                    <th>Harcanan</th>
                    <th>Kullanım</th>
                  </tr>
                </thead>
                <tbody>
                  {report.budgets.map((item) => (
                    <tr key={item.name}>
                      <td data-label="Bütçe">{item.name}</td>
                      <td data-label="Limit">{formatCurrency(item.limit)}</td>
                      <td data-label="Harcanan">{formatCurrency(item.spent)}</td>
                      <td data-label="Kullanım">%{item.percent}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
