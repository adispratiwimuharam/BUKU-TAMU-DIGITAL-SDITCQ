import React, { useRef, useState } from 'react';
import {
  Save,
  Loader2,
  Download,
  Upload,
  Plus,
  Trash2,
  Shield,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  deleteLookupItem,
  logActivity,
  restoreVisitsBackup,
  saveSchoolSettings,
  upsertLookupItem,
} from '../../lib/firestoreService';
import { downloadJsonBackup } from '../../lib/exportService';
import { SchoolSettings } from '../../types/guestbook';

export const SettingsTab: React.FC = () => {
  const {
    settings,
    categories,
    purposes,
    visits,
    adminProfile,
    isSuperAdmin,
    refreshPublicConfig,
    pushToast,
  } = useApp();

  const [form, setForm] = useState<SchoolSettings>({ ...settings });
  const [saving, setSaving] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [newPurpose, setNewPurpose] = useState('');
  const [restoring, setRestoring] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  if (!isSuperAdmin) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <Shield className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <p className="font-display text-lg font-bold text-[#0B1E40]">
          Akses Terbatas
        </p>
        <p className="text-sm text-slate-500 mt-1">
          Hanya Super Admin yang dapat mengubah identitas sekolah dan cadangan database.
        </p>
      </div>
    );
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSchoolSettings(form);
      await refreshPublicConfig();
      if (adminProfile) {
        await logActivity(
          {
            uid: adminProfile.uid,
            displayName: adminProfile.displayName,
            role: adminProfile.role,
          },
          'UPDATE_SETTINGS',
          'school_settings',
          'public',
          'Memperbarui identitas dan pengaturan sekolah'
        );
      }
      pushToast({
        type: 'success',
        title: 'Pengaturan Disimpan',
        message: 'Identitas sekolah berhasil diperbarui.',
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Menyimpan',
        message: 'Periksa kembali kolom yang diisi.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategory.trim()) return;
    try {
      await upsertLookupItem('visitor_categories', {
        name: newCategory.trim(),
        order: categories.length + 1,
        active: true,
      });
      setNewCategory('');
      await refreshPublicConfig();
      pushToast({
        type: 'success',
        title: 'Kategori Ditambahkan',
        message: 'Opsi baru siap digunakan pada formulir tamu.',
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Menambah Kategori',
        message: 'Silakan coba lagi.',
      });
    }
  };

  const handleAddPurpose = async () => {
    if (!newPurpose.trim()) return;
    try {
      await upsertLookupItem('visit_purposes', {
        name: newPurpose.trim(),
        order: purposes.length + 1,
        active: true,
      });
      setNewPurpose('');
      await refreshPublicConfig();
      pushToast({
        type: 'success',
        title: 'Tujuan Ditambahkan',
        message: 'Opsi baru siap digunakan pada formulir tamu.',
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Menambah Tujuan',
        message: 'Silakan coba lagi.',
      });
    }
  };

  const handleBackup = async () => {
    downloadJsonBackup(visits, settings);
    if (adminProfile) {
      await logActivity(
        {
          uid: adminProfile.uid,
          displayName: adminProfile.displayName,
          role: adminProfile.role,
        },
        'BACKUP_DATABASE',
        'visits',
        'all',
        `Mengunduh backup JSON berisi ${visits.length} kunjungan`
      );
    }
    pushToast({
      type: 'success',
      title: 'Backup Berhasil Diunduh',
      message: `${visits.length} catatan kunjungan tersimpan dalam berkas JSON.`,
    });
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : parsed?.visits;
      if (!Array.isArray(list)) {
        throw new Error('Format berkas backup JSON tidak valid.');
      }
      const res = await restoreVisitsBackup(list);
      if (adminProfile) {
        await logActivity(
          {
            uid: adminProfile.uid,
            displayName: adminProfile.displayName,
            role: adminProfile.role,
          },
          'RESTORE_DATABASE',
          'visits',
          'batch',
          `Memulihkan ${res.imported} kunjungan dari berkas backup (${res.skipped} dilewati)`
        );
      }
      pushToast({
        type: 'success',
        title: 'Restore Selesai',
        message: `${res.imported} data baru dipulihkan, ${res.skipped} data dilewati.`,
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Restore Database',
        message: 'Pastikan berkas JSON berasal dari fitur Backup aplikasi ini.',
      });
    } finally {
      setRestoring(false);
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* School Identity Form */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 space-y-5"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1E40]">
            Identitas Sekolah & Teks Sambutan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Informasi ini tampil pada halaman depan, mode tablet, dan kop laporan resmi PDF.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
              Nama Sekolah
            </label>
            <input
              type="text"
              required
              value={form.schoolName}
              onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
              Nama Yayasan
            </label>
            <input
              type="text"
              value={form.foundationName || ''}
              onChange={(e) => setForm({ ...form, foundationName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
              Judul Halaman Depan
            </label>
            <input
              type="text"
              required
              value={form.welcomeTitle}
              onChange={(e) => setForm({ ...form, welcomeTitle: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
              Pesan Selamat Datang
            </label>
            <input
              type="text"
              required
              value={form.welcomeMessage}
              onChange={(e) => setForm({ ...form, welcomeMessage: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
              Pesan Terima Kasih Setelah Simpan Kunjungan
            </label>
            <input
              type="text"
              required
              value={form.thankYouMessage}
              onChange={(e) => setForm({ ...form, thankYouMessage: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
              Alamat Sekolah
            </label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
              Nomor Telepon / WhatsApp
            </label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) =>
                setForm({ ...form, phone: e.target.value, whatsapp: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
              Email Resmi
            </label>
            <input
              type="email"
              value={form.email || ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
              Jam Layanan Tamu
            </label>
            <input
              type="text"
              value={form.operatingHours || ''}
              onChange={(e) => setForm({ ...form, operatingHours: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
              Website Sekolah
            </label>
            <input
              type="text"
              value={form.website || ''}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
              Nama Kepala Sekolah (Kop Laporan)
            </label>
            <input
              type="text"
              value={form.headmasterName || ''}
              onChange={(e) => setForm({ ...form, headmasterName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
              NIP / NIY Kepala Sekolah
            </label>
            <input
              type="text"
              value={form.headmasterNip || ''}
              onChange={(e) => setForm({ ...form, headmasterNip: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1D63FF] hover:bg-[#154FD1] text-white text-sm font-semibold cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Simpan Pengaturan
          </button>
        </div>
      </form>

      {/* Master Categories & Purposes */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#0B1E40]">
            Kategori Pengunjung
          </h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Tambah kategori baru..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="button"
              onClick={handleAddCategory}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#0B1E40] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah
            </button>
          </div>
          <ul className="divide-y divide-slate-100 text-sm">
            {categories.map((c) => (
              <li key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-slate-800">{c.name}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteLookupItem('visitor_categories', c.id);
                    await refreshPublicConfig();
                  }}
                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                  aria-label={`Hapus ${c.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#0B1E40]">
            Tujuan Kunjungan
          </h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={newPurpose}
              onChange={(e) => setNewPurpose(e.target.value)}
              placeholder="Tambah tujuan baru..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="button"
              onClick={handleAddPurpose}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#0B1E40] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah
            </button>
          </div>
          <ul className="divide-y divide-slate-100 text-sm">
            {purposes.map((p) => (
              <li key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-slate-800">{p.name}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteLookupItem('visit_purposes', p.id);
                    await refreshPublicConfig();
                  }}
                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                  aria-label={`Hapus ${p.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Backup & Restore Database */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#0B1E40]">
            Backup & Restore Database
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Unduh salinan aman data buku tamu dalam format JSON atau pulihkan kembali dari berkas cadangan.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleBackup}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1E40] hover:bg-[#112A58] text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#F5C518]" />
            Backup JSON ({visits.length})
          </button>

          <button
            type="button"
            disabled={restoring}
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1E40] text-xs font-semibold cursor-pointer"
          >
            {restoring ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            Restore JSON
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept="application/json"
            onChange={handleRestoreFile}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
};
