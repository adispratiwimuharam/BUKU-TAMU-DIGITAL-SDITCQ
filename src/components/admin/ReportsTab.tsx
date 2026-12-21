import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Printer,
  Calendar,
  TableProperties,
  Download,
} from 'lucide-react';
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, format } from 'date-fns';
import { useApp } from '../../context/AppContext';
import {
  buildCategoryRecap,
  exportVisitsToCsv,
  exportVisitsToExcel,
  exportVisitsToPdf,
} from '../../lib/exportService';
import { GoogleSheetsModal } from './GoogleSheetsModal';
import { VISIT_STATUS_META } from '../../lib/constants';
import {
  formatIndonesianDate,
  formatIndonesianDateTime,
  getDateKey,
} from '../../lib/helpers';
import { SchoolLogo } from '../SchoolLogo';

type PeriodPreset = 'harian' | 'mingguan' | 'bulanan' | 'tahunan' | 'kustom';

export const ReportsTab: React.FC = () => {
  const { visits, settings, pushToast } = useApp();
  const [preset, setPreset] = useState<PeriodPreset>('bulanan');
  const [startDate, setStartDate] = useState(() => getDateKey(startOfMonth(new Date())));
  const [endDate, setEndDate] = useState(() => getDateKey(endOfMonth(new Date())));
  const [exportingPdf, setExportingPdf] = useState(false);
  const [showSheetsModal, setShowSheetsModal] = useState(false);

  const applyPreset = (p: PeriodPreset) => {
    setPreset(p);
    const now = new Date();
    if (p === 'harian') {
      const k = getDateKey(now);
      setStartDate(k);
      setEndDate(k);
    } else if (p === 'mingguan') {
      setStartDate(getDateKey(startOfWeek(now, { weekStartsOn: 1 })));
      setEndDate(getDateKey(endOfWeek(now, { weekStartsOn: 1 })));
    } else if (p === 'bulanan') {
      setStartDate(getDateKey(startOfMonth(now)));
      setEndDate(getDateKey(endOfMonth(now)));
    } else if (p === 'tahunan') {
      setStartDate(getDateKey(startOfYear(now)));
      setEndDate(getDateKey(endOfYear(now)));
    }
  };

  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      if (startDate && v.dateKey < startDate) return false;
      if (endDate && v.dateKey > endDate) return false;
      return true;
    });
  }, [visits, startDate, endDate]);

  const recap = useMemo(() => buildCategoryRecap(filteredVisits), [filteredVisits]);

  const periodLabel = `${startDate ? format(new Date(`${startDate}T00:00:00`), 'dd-MM-yyyy') : 'Awal'} s.d. ${
    endDate ? format(new Date(`${endDate}T00:00:00`), 'dd-MM-yyyy') : 'Akhir'
  }`;

  const handleExportPdf = async () => {
    if (filteredVisits.length === 0) return;
    setExportingPdf(true);
    try {
      await exportVisitsToPdf(filteredVisits, settings, periodLabel);
      pushToast({
        type: 'success',
        title: 'PDF Berhasil Diunduh',
        message: 'Laporan resmi berkop sekolah telah dibuat.',
      });
    } catch (err) {
      console.error(err);
      pushToast({
        type: 'error',
        title: 'Gagal Membuat PDF',
        message: 'Silakan coba kembali.',
      });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls Bar (hidden on print) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100">
            {(['harian', 'mingguan', 'bulanan', 'tahunan', 'kustom'] as PeriodPreset[]).map(
              (p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg capitalize transition-all cursor-pointer whitespace-nowrap ${
                    preset === p
                      ? 'bg-white text-[#0B1E40] shadow-sm'
                      : 'text-slate-600 hover:text-[#0B1E40]'
                  }`}
                >
                  {p}
                </button>
              )
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1E40] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Cetak Laporan
            </button>

            <button
              type="button"
              disabled={filteredVisits.length === 0}
              onClick={() => setShowSheetsModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D63FF] hover:bg-[#154FD1] disabled:bg-slate-300 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <TableProperties className="w-4 h-4" />
              Google Sheets
            </button>

            <button
              type="button"
              disabled={filteredVisits.length === 0}
              onClick={() => {
                exportVisitsToCsv(filteredVisits, periodLabel);
                pushToast({
                  type: 'success',
                  title: 'CSV Berhasil Diunduh',
                  message: 'File CSV siap dibuka di Excel atau Google Sheets.',
                });
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:bg-slate-100 text-[#0B1E40] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>

            <button
              type="button"
              disabled={filteredVisits.length === 0}
              onClick={() => {
                exportVisitsToExcel(filteredVisits, settings, periodLabel);
                pushToast({
                  type: 'success',
                  title: 'Excel Berhasil Diunduh',
                  message: 'Laporan lengkap beserta rekap kategori tersimpan.',
                });
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel (.xlsx)
            </button>

            <button
              type="button"
              disabled={filteredVisits.length === 0 || exportingPdf}
              onClick={handleExportPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1E40] hover:bg-[#112A58] disabled:bg-slate-300 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4 text-[#F5C518]" />
              {exportingPdf ? 'Membuat PDF...' : 'PDF'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <Calendar className="w-4 h-4 text-slate-500" />
          <span className="font-semibold text-slate-600">Periode Tanggal:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setPreset('kustom');
              setStartDate(e.target.value);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-[#0B1E40]"
          />
          <span className="text-slate-500">s.d.</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setPreset('kustom');
              setEndDate(e.target.value);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-[#0B1E40]"
          />
        </div>
      </div>

      {/* Official Printable Report Sheet (Kop Sekolah + Tabel + Rekap) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-10 print:border-0 print:p-0 print:rounded-none">
        {/* Official School Letterhead (Kop Sekolah) */}
        <div className="flex items-center justify-between gap-5 pb-5 border-b-[3px] border-[#0B1E40]">
          <SchoolLogo src={settings.logoUrl} size="lg" />
          <div className="flex-1 text-center">
            <p className="text-xs font-bold tracking-wider uppercase text-slate-600">
              {settings.foundationName || 'YAYASAN PENDIDIKAN ISLAM CAHAYA QURANI'}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0B1E40] uppercase tracking-tight mt-0.5">
              {settings.schoolName}
            </h2>
            <p className="text-xs text-slate-600 mt-1">{settings.address}</p>
            <p className="text-xs text-slate-600">
              Telp/WA: {settings.phone} · Email: {settings.email || '-'} · {settings.website || '-'}
            </p>
          </div>
          <div className="w-16 hidden sm:block" aria-hidden="true" />
        </div>
        <div className="h-0.5 bg-[#D9A406] mt-1 mb-6" />

        <div className="text-center mb-6">
          <h3 className="font-display text-lg font-bold text-[#0B1E40] uppercase">
            Laporan Resmi Buku Tamu Digital
          </h3>
          <p className="text-xs text-slate-600 mt-1">
            Periode: <span className="font-semibold text-[#0B1E40]">{periodLabel}</span> · Total Kunjungan:{' '}
            <span className="font-mono tabular-nums font-bold text-[#0B1E40]">
              {filteredVisits.length}
            </span>{' '}
            Tamu
          </p>
        </div>

        {/* Category Recap */}
        {recap.length > 0 && (
          <div className="mb-7">
            <h4 className="font-display text-sm font-bold text-[#0B1E40] mb-2.5">
              Rekapitulasi Jumlah Pengunjung Berdasarkan Kategori
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full sm:max-w-lg text-xs border border-slate-200 print-table">
                <thead className="bg-slate-50 text-slate-700 font-semibold">
                  <tr>
                    <th className="py-2 px-3 border-b border-slate-200 text-left">
                      Kategori Pengunjung
                    </th>
                    <th className="py-2 px-3 border-b border-slate-200 text-right">
                      Jumlah
                    </th>
                    <th className="py-2 px-3 border-b border-slate-200 text-right">
                      Persentase
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recap.map((r) => (
                    <tr key={r.category}>
                      <td className="py-2 px-3 text-slate-800">{r.category}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-[#0B1E40]">
                        {r.count}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                        {r.percentage}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Visit Details Table */}
        {filteredVisits.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-xl">
            Tidak ada data kunjungan pada periode {periodLabel}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border border-slate-200 print-table">
              <thead className="bg-[#0B1E40] text-white font-semibold">
                <tr>
                  <th className="py-2.5 px-2.5 text-left">No</th>
                  <th className="py-2.5 px-2.5 text-left">Antrean</th>
                  <th className="py-2.5 px-2.5 text-left">Waktu</th>
                  <th className="py-2.5 px-2.5 text-left">Nama Lengkap</th>
                  <th className="py-2.5 px-2.5 text-left">No. WA</th>
                  <th className="py-2.5 px-2.5 text-left">Instansi</th>
                  <th className="py-2.5 px-2.5 text-left">Kategori</th>
                  <th className="py-2.5 px-2.5 text-left">Tujuan</th>
                  <th className="py-2.5 px-2.5 text-left">Menemui</th>
                  <th className="py-2.5 px-2.5 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredVisits.map((v, idx) => (
                  <tr key={v.id} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                    <td className="py-2 px-2.5 font-mono tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-2.5 font-mono tabular-nums font-semibold">
                      {v.queueNumber}
                    </td>
                    <td className="py-2 px-2.5 font-mono tabular-nums whitespace-nowrap">
                      {formatIndonesianDateTime(v.createdAt).replace(' WIB', '')}
                    </td>
                    <td className="py-2 px-2.5 font-semibold text-[#0B1E40]">
                      {v.fullName}
                    </td>
                    <td className="py-2 px-2.5 font-mono tabular-nums whitespace-nowrap">
                      {v.phone}
                    </td>
                    <td className="py-2 px-2.5">{v.institution || '-'}</td>
                    <td className="py-2 px-2.5">{v.categoryName}</td>
                    <td className="py-2 px-2.5">{v.purposeName}</td>
                    <td className="py-2 px-2.5">{v.personToMeet}</td>
                    <td className="py-2 px-2.5 whitespace-nowrap">
                      {VISIT_STATUS_META[v.status]?.label || v.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Signature Footer */}
        <div className="mt-10 flex justify-end">
          <div className="text-xs text-slate-700 w-64">
            <p>Dicetak pada: {formatIndonesianDate(new Date())}</p>
            <p className="mt-1">Mengetahui,</p>
            <p className="font-semibold text-[#0B1E40]">Kepala {settings.schoolName}</p>
            <div className="h-16" />
            <p className="font-bold text-[#0B1E40] underline">
              {settings.headmasterName || 'Kepala Sekolah'}
            </p>
            {settings.headmasterNip && (
              <p className="text-slate-600 mt-0.5">NIP/NIY. {settings.headmasterNip}</p>
            )}
          </div>
        </div>
      </div>

      <GoogleSheetsModal
        open={showSheetsModal}
        onClose={() => setShowSheetsModal(false)}
        visits={filteredVisits}
        periodLabel={periodLabel}
      />
    </div>
  );
};
