import React, { useMemo, useState } from 'react';
import { RefreshCw, Search, ChevronRight, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { syncVisitorDirectoryFromVisits } from '../../lib/firestoreService';
import { formatIndonesianDateTime, toDate } from '../../lib/helpers';
import { VisitRecord } from '../../types/guestbook';

interface VisitorsTabProps {
  onSelectVisit: (visit: VisitRecord) => void;
}

interface GroupedVisitor {
  visitorKey: string;
  fullName: string;
  phone: string;
  institution: string;
  address: string;
  gender: string;
  totalVisits: number;
  lastVisit: VisitRecord;
  history: VisitRecord[];
}

export const VisitorsTab: React.FC<VisitorsTabProps> = ({ onSelectVisit }) => {
  const { visits, pushToast } = useApp();
  const [search, setSearch] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [selected, setSelected] = useState<GroupedVisitor | null>(null);

  const directory = useMemo(() => {
    const map = new Map<string, GroupedVisitor>();
    const sorted = [...visits].sort(
      (a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime()
    );

    for (const v of sorted) {
      const existing = map.get(v.visitorKey);
      if (!existing) {
        map.set(v.visitorKey, {
          visitorKey: v.visitorKey,
          fullName: v.fullName,
          phone: v.phone,
          institution: v.institution || '-',
          address: v.address,
          gender: v.gender,
          totalVisits: 1,
          lastVisit: v,
          history: [v],
        });
      } else {
        existing.totalVisits += 1;
        existing.history.push(v);
      }
    }

    const q = search.trim().toLowerCase();
    return Array.from(map.values())
      .filter((item) => {
        if (!q) return true;
        return (
          item.fullName.toLowerCase().includes(q) ||
          item.phone.toLowerCase().includes(q) ||
          item.institution.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.totalVisits - a.totalVisits);
  }, [visits, search]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const total = await syncVisitorDirectoryFromVisits(visits);
      pushToast({
        type: 'success',
        title: 'Direktori Tersinkronisasi',
        message: `${total} profil pengunjung berhasil disinkronkan ke tabel visitors.`,
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Sinkronisasi',
        message: 'Tidak dapat menyinkronkan direktori pengunjung.',
      });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pengunjung, no. WhatsApp, instansi..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/25 focus:border-[#1D63FF]"
          />
        </div>

        <button
          type="button"
          disabled={syncing || visits.length === 0}
          onClick={handleSync}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1E40] hover:bg-[#112A58] disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          Sinkronkan Direktori
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        {directory.length === 0 ? (
          <div className="p-14 text-center text-sm text-slate-500">
            Belum ada riwayat pengunjung yang tersedia.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3.5 px-5">Nama Pengunjung</th>
                  <th className="py-3.5 px-4">No. WhatsApp</th>
                  <th className="py-3.5 px-4">Instansi</th>
                  <th className="py-3.5 px-4 text-right">Total Kunjungan</th>
                  <th className="py-3.5 px-4">Kunjungan Terakhir</th>
                  <th className="py-3.5 px-5 text-right">Riwayat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {directory.map((item) => (
                  <tr
                    key={item.visitorKey}
                    onClick={() => setSelected(item)}
                    className="hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5 font-semibold text-[#0B1E40]">
                      {item.fullName}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-600">
                      {item.phone}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {item.institution}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#1D63FF]">
                      {item.totalVisits}×
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                      {formatIndonesianDateTime(item.lastVisit.createdAt).replace(' WIB', '')}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <ChevronRight className="w-4 h-4 text-slate-400 inline" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Visitor History Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-[#050F24]/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B1E40] text-white px-6 py-5 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold">{selected.fullName}</h3>
                <p className="text-xs text-blue-200 font-mono tabular-nums mt-0.5">
                  {selected.phone} · {selected.totalVisits} kunjungan tercatat
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-2 rounded-xl hover:bg-white/10 text-blue-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 max-h-[65vh] overflow-y-auto divide-y divide-slate-100">
              {selected.history.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    setSelected(null);
                    onSelectVisit(h);
                  }}
                  className="w-full py-3.5 text-left hover:bg-slate-50 px-2 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono tabular-nums text-xs font-bold text-[#1D63FF]">
                      {h.queueNumber}
                    </span>
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      {formatIndonesianDateTime(h.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#0B1E40] mt-1">
                    {h.purposeName}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Menemui {h.personToMeet} — {h.notes}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
