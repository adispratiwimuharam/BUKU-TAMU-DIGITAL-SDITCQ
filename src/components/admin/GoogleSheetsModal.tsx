import React, { useState } from 'react';
import {
  X,
  Loader2,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  TableProperties,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CreatedSpreadsheetResult,
  SheetsApiError,
  SpreadsheetMeta,
  createGuestbookSpreadsheet,
  fetchSpreadsheetMeta,
  parseSpreadsheetId,
  syncToExistingSpreadsheet,
} from '../../lib/googleSheetsService';
import { logActivity } from '../../lib/firestoreService';
import { VisitRecord } from '../../types/guestbook';

interface GoogleSheetsModalProps {
  open: boolean;
  onClose: () => void;
  visits: VisitRecord[];
  periodLabel: string;
}

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({
  open,
  onClose,
  visits,
  periodLabel,
}) => {
  const {
    settings,
    adminProfile,
    sheetsToken,
    connectGoogleSheets,
    clearSheetsToken,
    pushToast,
  } = useApp();

  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [title, setTitle] = useState(
    `Buku Tamu Digital ${settings.schoolName} (${periodLabel})`
  );
  const [sheetUrlInput, setSheetUrlInput] = useState('');
  const [meta, setMeta] = useState<SpreadsheetMeta | null>(null);
  const [selectedTab, setSelectedTab] = useState('');
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  const [connecting, setConnecting] = useState(false);
  const [checkingMeta, setCheckingMeta] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{
    spreadsheetUrl: string;
    title: string;
    rowCount: number;
    actionLabel: string;
  } | null>(null);

  if (!open) return null;

  const handleClose = () => {
    setErrorMsg(null);
    setConfirmOverwrite(false);
    setResult(null);
    onClose();
  };

  const handleConnect = async () => {
    setConnecting(true);
    setErrorMsg(null);
    try {
      await connectGoogleSheets();
      pushToast({
        type: 'success',
        title: 'Google Sheets Terhubung',
        message: 'Anda kini dapat membuat atau memperbarui Spreadsheet.',
      });
    } catch {
      setErrorMsg(
        'Izin akses Google Sheets dibatalkan atau jendela pop-up diblokir. Silakan izinkan pop-up dan coba lagi.'
      );
    } finally {
      setConnecting(false);
    }
  };

  const handleApiError = (err: unknown) => {
    if (err instanceof SheetsApiError && (err.status === 401 || err.status === 403)) {
      clearSheetsToken();
      setErrorMsg(
        'Sesi akses Google Sheets telah berakhir atau izin tidak mencukupi. Silakan hubungkan ulang akun Google Anda.'
      );
    } else if (err instanceof Error) {
      setErrorMsg(err.message);
    } else {
      setErrorMsg('Terjadi kendala saat berkomunikasi dengan Google Sheets.');
    }
  };

  const handleCreateNew = async () => {
    if (!sheetsToken) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const created: CreatedSpreadsheetResult = await createGuestbookSpreadsheet(
        visits,
        settings,
        periodLabel,
        title,
        sheetsToken
      );
      setResult({
        spreadsheetUrl: created.spreadsheetUrl,
        title: created.title,
        rowCount: created.rowCount,
        actionLabel: 'Spreadsheet Baru Berhasil Dibuat',
      });
      if (adminProfile) {
        await logActivity(
          {
            uid: adminProfile.uid,
            displayName: adminProfile.displayName,
            role: adminProfile.role,
          },
          'EXPORT_GOOGLE_SHEETS',
          'visits',
          created.spreadsheetId,
          `Membuat Google Spreadsheet "${created.title}" (${created.rowCount} kunjungan)`
        );
      }
      pushToast({
        type: 'success',
        title: 'Ekspor Berhasil',
        message: `${created.rowCount} kunjungan berhasil dikirim ke Google Sheets.`,
      });
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckExisting = async () => {
    if (!sheetsToken) return;
    const spreadsheetId = parseSpreadsheetId(sheetUrlInput);
    if (!spreadsheetId) {
      setErrorMsg('URL atau ID Google Spreadsheet tidak valid.');
      return;
    }
    setCheckingMeta(true);
    setErrorMsg(null);
    setMeta(null);
    setConfirmOverwrite(false);
    try {
      const fetched = await fetchSpreadsheetMeta(spreadsheetId, sheetsToken);
      setMeta(fetched);
      setSelectedTab(fetched.sheets[0]?.title || '');
    } catch (err) {
      handleApiError(err);
    } finally {
      setCheckingMeta(false);
    }
  };

  const handleConfirmSyncExisting = async () => {
    if (!sheetsToken || !meta || !selectedTab) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const synced = await syncToExistingSpreadsheet(
        meta.spreadsheetId,
        selectedTab,
        visits,
        settings,
        periodLabel,
        sheetsToken
      );
      setConfirmOverwrite(false);
      setResult({
        spreadsheetUrl: synced.spreadsheetUrl,
        title: `${meta.title} (${selectedTab})`,
        rowCount: synced.rowCount,
        actionLabel: 'Spreadsheet Berhasil Diperbarui',
      });
      if (adminProfile) {
        await logActivity(
          {
            uid: adminProfile.uid,
            displayName: adminProfile.displayName,
            role: adminProfile.role,
          },
          'SYNC_GOOGLE_SHEETS',
          'visits',
          meta.spreadsheetId,
          `Memperbarui tab "${selectedTab}" pada "${meta.title}" (${synced.rowCount} kunjungan)`
        );
      }
      pushToast({
        type: 'success',
        title: 'Sinkronisasi Selesai',
        message: `Tab "${selectedTab}" kini memuat ${synced.rowCount} kunjungan terbaru.`,
      });
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050F24]/60 backdrop-blur-sm flex items-center justify-center p-4 no-print"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0B1E40] text-white px-6 py-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
              <TableProperties className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold leading-snug">
                Ekspor ke Google Sheets
              </h3>
              <p className="text-xs text-blue-200 tabular-nums">
                {visits.length} kunjungan · Periode {periodLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup"
            className="p-2 rounded-xl hover:bg-white/10 text-blue-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs font-medium text-red-700 leading-relaxed">
              {errorMsg}
            </div>
          )}

          {result ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-display text-lg font-bold text-[#0B1E40]">
                  {result.actionLabel}
                </h4>
                <p className="text-sm text-slate-600 mt-1">
                  {result.title} — <span className="font-mono tabular-nums font-semibold">{result.rowCount}</span> baris data kunjungan.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <a
                  href={result.spreadsheetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
                >
                  Buka Spreadsheet
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-3 rounded-xl border border-slate-300 text-sm font-semibold text-[#0B1E40] hover:bg-slate-50 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          ) : !sheetsToken ? (
            <div className="text-center py-3 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Hubungkan akun Google Anda untuk membuat Spreadsheet baru atau memperbarui file Google Sheets sekolah secara langsung.
              </p>
              <button
                type="button"
                disabled={connecting}
                onClick={handleConnect}
                className="w-full inline-flex items-center justify-center gap-3 px-5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1E40] text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                {connecting ? (
                  <Loader2 className="w-5 h-5 animate-spin text-[#1D63FF]" />
                ) : (
                  <svg className="w-5 h-5" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                )}
                {connecting ? 'Menghubungkan...' : 'Hubungkan Google Sheets'}
              </button>
              <p className="text-[11px] text-slate-500">
                Izin akses hanya disimpan sementara di memori selama sesi berlangsung.
              </p>
            </div>
          ) : confirmOverwrite && meta ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <p className="font-bold text-sm mb-1">Konfirmasi Timpa Data Spreadsheet</p>
                  <p>
                    Seluruh isi pada tab <span className="font-bold">{selectedTab}</span> di dalam file{' '}
                    <span className="font-bold">{meta.title}</span> akan dihapus dan diganti dengan{' '}
                    <span className="font-mono font-bold">{visits.length}</span> baris data kunjungan terbaru.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmOverwrite(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmSyncExisting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Konfirmasi & Perbarui
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setMode('new');
                    setErrorMsg(null);
                  }}
                  className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    mode === 'new'
                      ? 'bg-white text-[#0B1E40] shadow-sm'
                      : 'text-slate-600 hover:text-[#0B1E40]'
                  }`}
                >
                  Buat Spreadsheet Baru
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('existing');
                    setErrorMsg(null);
                  }}
                  className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    mode === 'existing'
                      ? 'bg-white text-[#0B1E40] shadow-sm'
                      : 'text-slate-600 hover:text-[#0B1E40]'
                  }`}
                >
                  Perbarui File yang Ada
                </button>
              </div>

              {mode === 'new' ? (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="gs-title"
                      className="block text-xs font-semibold text-[#0B1E40] mb-1.5"
                    >
                      Judul Google Spreadsheet
                    </label>
                    <input
                      id="gs-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0B1E40]"
                    />
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      Otomatis membuat 2 tab rapi: <span className="font-semibold">Data Kunjungan</span> dan{' '}
                      <span className="font-semibold">Rekap Kategori</span>.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={submitting || visits.length === 0}
                    onClick={handleCreateNew}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Membuat Spreadsheet...
                      </>
                    ) : (
                      'Buat & Kirim ke Google Sheets'
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="gs-url"
                      className="block text-xs font-semibold text-[#0B1E40] mb-1.5"
                    >
                      URL atau ID Google Spreadsheet
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="gs-url"
                        type="text"
                        value={sheetUrlInput}
                        onChange={(e) => {
                          setSheetUrlInput(e.target.value);
                          setMeta(null);
                        }}
                        placeholder="https://docs.google.com/spreadsheets/d/..."
                        className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono text-[#0B1E40]"
                      />
                      <button
                        type="button"
                        disabled={checkingMeta || !sheetUrlInput.trim()}
                        onClick={handleCheckExisting}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0B1E40] hover:bg-[#112A58] disabled:bg-slate-300 text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        {checkingMeta ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5" />
                        )}
                        Cek
                      </button>
                    </div>
                  </div>

                  {meta && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                      <div>
                        <p className="text-[11px] text-slate-500">File Ditemukan</p>
                        <p className="text-sm font-bold text-[#0B1E40]">{meta.title}</p>
                      </div>
                      <div>
                        <label
                          htmlFor="gs-tab"
                          className="block text-xs font-semibold text-[#0B1E40] mb-1"
                        >
                          Pilih Tab Tujuan
                        </label>
                        <select
                          id="gs-tab"
                          value={selectedTab}
                          onChange={(e) => setSelectedTab(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1E40]"
                        >
                          {meta.sheets.map((s) => (
                            <option key={s.sheetId} value={s.title}>
                              {s.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        disabled={!selectedTab || visits.length === 0}
                        onClick={() => setConfirmOverwrite(true)}
                        className="w-full py-2.5 rounded-xl bg-[#1D63FF] hover:bg-[#154FD1] disabled:bg-slate-300 text-white text-sm font-semibold cursor-pointer"
                      >
                        Lanjutkan ke Konfirmasi Pembaruan
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
