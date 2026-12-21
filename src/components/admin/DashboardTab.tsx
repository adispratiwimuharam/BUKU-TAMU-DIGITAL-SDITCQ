import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import { format, subDays, subMonths, startOfWeek, addDays } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { ArrowUpRight, Calendar, Clock, Users, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VISIT_STATUS_META } from '../../lib/constants';
import {
  formatIndonesianDateTime,
  getDateKey,
  getMonthKey,
  toDate,
} from '../../lib/helpers';
import { AdminTab, VisitRecord } from '../../types/guestbook';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface DashboardTabProps {
  onNavigateTab: (tab: AdminTab) => void;
  onSelectVisit: (visit: VisitRecord) => void;
}

const CHART_COLORS = [
  '#0B1E40',
  '#1D63FF',
  '#F5C518',
  '#38BDF8',
  '#10B981',
  '#6366F1',
  '#F97316',
  '#64748B',
];

export const DashboardTab: React.FC<DashboardTabProps> = ({
  onNavigateTab,
  onSelectVisit,
}) => {
  const { visits, visitsLoading } = useApp();
  const [chartRange, setChartRange] = useState<'harian' | 'mingguan' | 'bulanan'>('harian');

  const todayKey = getDateKey(new Date());
  const thisMonthKey = getMonthKey(new Date());

  const stats = useMemo(() => {
    const todayCount = visits.filter((v) => v.dateKey === todayKey).length;
    const monthCount = visits.filter((v) => v.monthKey === thisMonthKey).length;
    const waitingCount = visits.filter((v) => v.status === 'menunggu').length;
    const doneCount = visits.filter((v) => v.status === 'selesai').length;

    const categoryMap = new Map<string, number>();
    const purposeMap = new Map<string, number>();
    for (const v of visits) {
      categoryMap.set(v.categoryName, (categoryMap.get(v.categoryName) || 0) + 1);
      purposeMap.set(v.purposeName, (purposeMap.get(v.purposeName) || 0) + 1);
    }

    const byCategory = Array.from(categoryMap.entries()).sort((a, b) => b[1] - a[1]);
    const byPurpose = Array.from(purposeMap.entries()).sort((a, b) => b[1] - a[1]);

    return {
      total: visits.length,
      todayCount,
      monthCount,
      waitingCount,
      doneCount,
      byCategory,
      byPurpose,
    };
  }, [visits, todayKey, thisMonthKey]);

  const trendChartData = useMemo(() => {
    const now = new Date();
    const labels: string[] = [];
    const values: number[] = [];

    if (chartRange === 'harian') {
      for (let i = 13; i >= 0; i--) {
        const d = subDays(now, i);
        const key = getDateKey(d);
        labels.push(format(d, 'd MMM', { locale: idLocale }));
        values.push(visits.filter((v) => v.dateKey === key).length);
      }
    } else if (chartRange === 'mingguan') {
      for (let i = 5; i >= 0; i--) {
        const start = startOfWeek(subDays(now, i * 7), { weekStartsOn: 1 });
        const end = addDays(start, 6);
        const startKey = getDateKey(start);
        const endKey = getDateKey(end);
        labels.push(`${format(start, 'd MMM', { locale: idLocale })}`);
        values.push(
          visits.filter((v) => v.dateKey >= startKey && v.dateKey <= endKey).length
        );
      }
    } else {
      for (let i = 11; i >= 0; i--) {
        const m = subMonths(now, i);
        const key = getMonthKey(m);
        labels.push(format(m, 'MMM yy', { locale: idLocale }));
        values.push(visits.filter((v) => v.monthKey === key).length);
      }
    }

    return {
      labels,
      datasets: [
        {
          label: 'Jumlah Kunjungan',
          data: values,
          borderColor: '#1D63FF',
          backgroundColor: 'rgba(29, 99, 255, 0.12)',
          fill: true,
          tension: 0.35,
          borderWidth: 2.5,
          pointBackgroundColor: '#0B1E40',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
        },
      ],
    };
  }, [visits, chartRange]);

  const categoryChartData = useMemo(() => {
    const entries = stats.byCategory.slice(0, 8);
    return {
      labels: entries.map(([name]) => name),
      datasets: [
        {
          data: entries.map(([, count]) => count),
          backgroundColor: CHART_COLORS.slice(0, Math.max(entries.length, 1)),
          borderWidth: 2,
          borderColor: '#FFFFFF',
        },
      ],
    };
  }, [stats.byCategory]);

  const purposeChartData = useMemo(() => {
    const entries = stats.byPurpose.slice(0, 7);
    return {
      labels: entries.map(([name]) =>
        name.length > 26 ? `${name.slice(0, 26)}…` : name
      ),
      datasets: [
        {
          label: 'Kunjungan',
          data: entries.map(([, count]) => count),
          backgroundColor: '#0B1E40',
          hoverBackgroundColor: '#1D63FF',
          borderRadius: 6,
          barThickness: 22,
        },
      ],
    };
  }, [stats.byPurpose]);

  const recentVisits = useMemo(() => {
    return [...visits]
      .sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime())
      .slice(0, 6);
  }, [visits]);

  if (visitsLoading) {
    return (
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          <div className="lg:col-span-4 h-80 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Total Seluruh Pengunjung</p>
            <Users className="w-4 h-4 text-[#0B1E40]" />
          </div>
          <p className="font-mono tabular-nums text-3xl font-bold text-[#0B1E40] mt-3">
            {stats.total}
          </p>
          <p className="text-xs text-slate-500 mt-1">Tercatat di database sekolah</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Kunjungan Hari Ini</p>
            <Clock className="w-4 h-4 text-[#1D63FF]" />
          </div>
          <p className="font-mono tabular-nums text-3xl font-bold text-[#1D63FF] mt-3">
            {stats.todayCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Menunggu layanan: {stats.waitingCount}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Kunjungan Bulan Ini</p>
            <Calendar className="w-4 h-4 text-[#D9A406]" />
          </div>
          <p className="font-mono tabular-nums text-3xl font-bold text-[#0B1E40] mt-3">
            {stats.monthCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Periode {format(new Date(), 'MMMM yyyy', { locale: idLocale })}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Kunjungan Selesai</p>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-mono tabular-nums text-3xl font-bold text-emerald-700 mt-3">
            {stats.doneCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Dari {stats.total} total kunjungan
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Trend Line Chart */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B1E40]">
                Grafik Kunjungan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Data asli berdasarkan catatan waktu kunjungan tamu
              </p>
            </div>
            <div className="inline-flex p-1 rounded-lg bg-slate-100">
              {(['harian', 'mingguan', 'bulanan'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setChartRange(r)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    chartRange === r
                      ? 'bg-white text-[#0B1E40] shadow-sm'
                      : 'text-slate-600 hover:text-[#0B1E40]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64 sm:h-72">
            <Line
              data={trendChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { display: false },
                  tooltip: {
                    backgroundColor: '#0B1E40',
                    padding: 10,
                    cornerRadius: 8,
                  },
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: { precision: 0, color: '#64748B', font: { size: 11 } },
                    grid: { color: 'rgba(148, 163, 184, 0.16)' },
                  },
                  x: {
                    ticks: { color: '#64748B', font: { size: 11 } },
                    grid: { display: false },
                  },
                },
              }}
            />
          </div>
        </div>

        {/* Category Doughnut */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col">
          <h2 className="font-display text-lg font-bold text-[#0B1E40]">
            Pengunjung per Kategori
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Distribusi kategori seluruh tamu
          </p>
          {stats.byCategory.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
              Belum ada data kunjungan
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <div className="h-44 relative">
                <Doughnut
                  data={categoryChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '64%',
                    plugins: { legend: { display: false } },
                  }}
                />
              </div>
              <div className="space-y-1.5 text-xs">
                {stats.byCategory.slice(0, 5).map(([name, count], idx) => (
                  <div key={name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-700 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="truncate">{name}</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#0B1E40]">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Purpose Stats & Recent Visitors */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-6">
          <h2 className="font-display text-lg font-bold text-[#0B1E40]">
            Statistik Tujuan Kunjungan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">
            Peringkat keperluan kunjungan terbanyak
          </p>
          {stats.byPurpose.length === 0 ? (
            <p className="text-sm text-slate-400 py-14 text-center">
              Belum ada data tujuan kunjungan.
            </p>
          ) : (
            <div className="h-64">
              <Bar
                data={purposeChartData}
                options={{
                  indexAxis: 'y',
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: {
                      beginAtZero: true,
                      ticks: { precision: 0, color: '#64748B', font: { size: 11 } },
                      grid: { color: 'rgba(148, 163, 184, 0.16)' },
                    },
                    y: {
                      ticks: { color: '#334155', font: { size: 11 } },
                      grid: { display: false },
                    },
                  },
                }}
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col">
          <div className="p-6 pb-4 flex items-center justify-between gap-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B1E40]">
                Pengunjung Terbaru
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                6 catatan kunjungan terakhir yang masuk
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('visits')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D63FF] hover:text-[#154FD1] cursor-pointer whitespace-nowrap"
            >
              Lihat Semua
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentVisits.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Belum ada kunjungan yang tercatat. Kunjungan baru dari formulir buku tamu akan muncul otomatis di sini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="py-3 px-5">Antrean</th>
                    <th className="py-3 px-3">Pengunjung</th>
                    <th className="py-3 px-3">Tujuan</th>
                    <th className="py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentVisits.map((v) => {
                    const meta = VISIT_STATUS_META[v.status];
                    return (
                      <tr
                        key={v.id}
                        onClick={() => onSelectVisit(v)}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-5 font-mono tabular-nums text-xs font-bold text-[#0B1E40] whitespace-nowrap">
                          {v.queueNumber}
                        </td>
                        <td className="py-3.5 px-3 min-w-[160px]">
                          <p className="font-semibold text-[#0B1E40] leading-snug">
                            {v.fullName}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {v.categoryName} · {formatIndonesianDateTime(v.createdAt).replace(' WIB', '')}
                          </p>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-600 min-w-[150px]">
                          <p className="font-medium text-slate-800">{v.purposeName}</p>
                          <p className="text-slate-500 mt-0.5">Menemui: {v.personToMeet}</p>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <span className={`text-xs font-semibold ${meta.textClass}`}>
                            {meta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
