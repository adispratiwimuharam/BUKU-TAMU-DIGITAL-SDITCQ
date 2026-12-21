import React, { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { fetchActivityLogs } from '../../lib/firestoreService';
import { ActivityLog } from '../../types/guestbook';
import { ROLE_LABELS } from '../../lib/constants';
import { formatIndonesianDateTime } from '../../lib/helpers';

export const LogsTab: React.FC = () => {
  const { isSuperAdmin } = useApp();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSuperAdmin) return;
    fetchActivityLogs(120)
      .then(setLogs)
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, [isSuperAdmin]);

  if (!isSuperAdmin) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <Shield className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <p className="font-display text-lg font-bold text-[#0B1E40]">
          Akses Terbatas
        </p>
        <p className="text-sm text-slate-500 mt-1">
          Log aktivitas hanya dapat dilihat oleh Super Admin.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="font-display text-base font-bold text-[#0B1E40]">
          Riwayat Log Aktivitas Administrator
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Catatan audit bersifat permanen untuk menjaga keamanan dan akuntabilitas sistem.
        </p>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-slate-500">Memuat log...</div>
      ) : logs.length === 0 ? (
        <div className="p-12 text-center text-sm text-slate-500">
          Belum ada aktivitas administrator yang tercatat.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-5">Waktu</th>
                <th className="py-3 px-4">Pelaksana</th>
                <th className="py-3 px-4">Aksi</th>
                <th className="py-3 px-5">Ringkasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="py-3 px-5 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {formatIndonesianDateTime(log.createdAt)}
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-xs font-semibold text-[#0B1E40]">{log.actorName}</p>
                    <p className="text-[11px] text-slate-500">{ROLE_LABELS[log.actorRole]}</p>
                  </td>
                  <td className="py-3 px-4 text-xs font-mono font-semibold text-[#1D63FF] whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="py-3 px-5 text-xs text-slate-700">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
