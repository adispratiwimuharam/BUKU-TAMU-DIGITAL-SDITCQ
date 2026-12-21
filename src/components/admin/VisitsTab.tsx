import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowUpDown,
  Eye,
  Trash2,
  RotateCcw,
  FileSpreadsheet,
  TableProperties,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VISIT_STATUS_META } from '../../lib/constants';
import { deleteVisitRecord, logActivity } from '../../lib/firestoreService';
import { exportVisitsToCsv, exportVisitsToExcel } from '../../lib/exportService';
import { formatIndonesianDateTime, toDate } from '../../lib/helpers';
import { VisitRecord } from '../../types/guestbook';
import { GoogleSheetsModal } from './GoogleSheetsModal';

interface VisitsTabProps {
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  onSelectVisit: (visit: VisitRecord) => void;
}

export const VisitsTab: React.FC<VisitsTabProps> = ({
  globalSearch,
  onGlobalSearchChange,
  onSelectVisit,
}) => {
  const {
    visits,
    visitsLoading,
    categories,
    purposes,
    settings,
    isSuperAdmin,
    adminProfile,
    pushToast,
  } = useApp();

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [purposeFilter, setPurposeFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [deleteTarget, setDeleteTarget] = useState<VisitRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showSheetsModal, setShowSheetsModal] = useState(false);

  const filteredVisits = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const list = visits.filter((v) => {
      if (q) {
        const hit =
          v.fullName.toLowerCase().includes(q) ||
          v.phone.toLowerCase().includes(q) ||
          v.institution.toLowerCase().includes(q) ||
          v.queueNumber.toLowerCase().includes(q) ||
          v.personToMeet.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (dateFrom && v.dateKey < dateFrom) return false;
      if (dateTo && v.dateKey > dateTo) return false;
      if (categoryFilter !== 'all' && v.categoryId !== categoryFilter) return false;
      if (purposeFilter !== 'all' && v.purposeId !== purposeFilter) return false;
      return true;
    });

    list.sort((a, b) => {
      const diff = toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime();
      return sortOrder === 'newest' ? diff : -diff;
    });

    return list;
  }, [visits, globalSearch, dateFrom, dateTo, categoryFilter, purposeFilter, sortOrder]);

  const resetFilters = () => {
    onGlobalSearchChange('');
    setDateFrom('');
    setDateTo('');
    setCategoryFilter('all');
    setPurposeFilter('all');
    setSortOrder('newest');
  };

  const confirmDeleteVisit = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteVisitRecord(deleteTarget.id, deleteTarget.hasPhoto);
      if (adminProfile) {
        await logActivity(
          {
            uid: adminProfile.uid,
            displayName: adminProfile.displayName,
            role: adminProfile.role,
          },
          'DELETE_VISIT',
          'visits',
          deleteTarget.id,
          `Menghapus kunjungan ${deleteTarget.queueNumber} (${deleteTarget.fullName})`
        );
      }
      pushToast({
        type: 'success',
        title: 'Kunjungan Dihapus',
        message: `Data ${deleteTarget.queueNumber} berhasil dihapus.`,
      });
      setDeleteTarget(null);
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Menghapus',
        message: 'Terjadi kendala saat menghapus data.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => onGlobalSearchChange(e.target.value)}
              placeholder="Cari nama, no. HP, antrean, instansi..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0B1E40] focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/25 focus:border-[#1D63FF]"
            />
          </div>

          <input
            type="date"
            aria-label="Filter tanggal awal"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0B1E40]"
          />

          <input
            type="date"
            aria-label="Filter tanggal akhir"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0B1E40]"
          />

          <button
            type="button"
            onClick={() => setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1E40] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowUpDown className="w-4 h-4 text-[#1D63FF]" />
            {sortOrder === 'newest' ? 'Terbaru' : 'Terlama'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter kategori pengunjung"
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-[#0B1E40]"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={purposeFilter}
              onChange={(e) => setPurposeFilter(e.target.value)}
              aria-label="Filter tujuan kunjungan"
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-[#0B1E40]"
            >
              <option value="all">Semua Tujuan</option>
              {purposes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs text-slate-500 font-medium tabular-nums mr-1">
              Menampilkan {filteredVisits.length} dari {visits.length} kunjungan
            </span>
            <button
              type="button"
              disabled={filteredVisits.length === 0}
              onClick={() => setShowSheetsModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D63FF] hover:bg-[#154FD1] disabled:bg-slate-300 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <TableProperties className="w-3.5 h-3.5" />
              Google Sheets
            </button>
            <button
              type="button"
              disabled={filteredVisits.length === 0}
              onClick={() =>
                exportVisitsToCsv(
                  filteredVisits,
                  dateFrom || dateTo
                    ? `${dateFrom || 'Awal'}_sd_${dateTo || 'Akhir'}`
                    : 'Semua_Data'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:bg-slate-100 text-[#0B1E40] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              CSV
            </button>
            <button
              type="button"
              disabled={filteredVisits.length === 0}
              onClick={() =>
                exportVisitsToExcel(
                  filteredVisits,
                  settings,
                  dateFrom || dateTo
                    ? `${dateFrom || 'Awal'}_sd_${dateTo || 'Akhir'}`
                    : 'Semua_Data'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B1E40] hover:bg-[#112A58] disabled:bg-slate-300 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#F5C518]" />
              Excel
            </button>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        {visitsLoading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filteredVisits.length === 0 ? (
          <div className="p-14 text-center">
            <p className="font-display text-lg font-bold text-[#0B1E40]">
              Data kunjungan tidak ditemukan
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Sesuaikan filter pencarian atau tunggu kunjungan baru masuk.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3.5 px-4 whitespace-nowrap">Antrean</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Waktu</th>
                  <th className="py-3.5 px-4 min-w-[180px]">Pengunjung</th>
                  <th className="py-3.5 px-4 min-w-[160px]">Kategori & Tujuan</th>
                  <th className="py-3.5 px-4 min-w-[140px]">Menemui</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVisits.map((v) => {
                  const statusMeta = VISIT_STATUS_META[v.status];
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs font-bold text-[#0B1E40] whitespace-nowrap">
                        {v.queueNumber}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap font-mono tabular-nums">
                        {formatIndonesianDateTime(v.createdAt).replace(' WIB', '')}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#0B1E40] leading-snug">
                          {v.fullName}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                          {v.phone} · {v.institution || '-'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <p className="font-semibold text-[#1D63FF]">{v.categoryName}</p>
                        <p className="text-slate-600 mt-0.5">{v.purposeName}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 font-medium">
                        {v.personToMeet}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`text-xs font-semibold ${statusMeta.textClass}`}>
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onSelectVisit(v)}
                            title="Lihat Detail / Edit"
                            aria-label={`Lihat detail ${v.fullName}`}
                            className="p-2 rounded-lg text-[#0B1E40] hover:bg-blue-50 hover:text-[#1D63FF] transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(v)}
                              title="Hapus"
                              aria-label={`Hapus ${v.fullName}`}
                              className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#050F24]/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full p-6 border border-slate-200 shadow-2xl animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-[#0B1E40]">
              Konfirmasi Hapus Data
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Apakah Anda yakin ingin menghapus kunjungan{' '}
              <span className="font-semibold text-[#0B1E40]">
                {deleteTarget.fullName} ({deleteTarget.queueNumber})
              </span>
              ? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteVisit}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                {deleting ? 'Menghapus...' : 'Hapus Permanen'}
              </button>
            </div>
          </div>
        </div>
      )}

      <GoogleSheetsModal
        open={showSheetsModal}
        onClose={() => setShowSheetsModal(false)}
        visits={filteredVisits}
        periodLabel={
          dateFrom || dateTo
            ? `${dateFrom || 'Awal'} s.d. ${dateTo || 'Akhir'}`
            : 'Semua Data'
        }
      />
    </div>
  );
};
