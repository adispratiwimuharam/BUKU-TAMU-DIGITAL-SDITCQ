import React, { useEffect, useState } from 'react';
import {
  X,
  Save,
  Trash2,
  Loader2,
  MessageCircle,
  CameraOff,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Gender, VisitRecord, VisitStatus } from '../../types/guestbook';
import {
  deleteVisitRecord,
  fetchVisitPhoto,
  logActivity,
  updateVisitRecord,
} from '../../lib/firestoreService';
import {
  buildWhatsappHref,
  formatIndonesianDateTime,
} from '../../lib/helpers';
import { VISIT_STATUS_META } from '../../lib/constants';

interface VisitDetailModalProps {
  visit: VisitRecord | null;
  onClose: () => void;
}

export const VisitDetailModal: React.FC<VisitDetailModalProps> = ({
  visit,
  onClose,
}) => {
  const {
    categories,
    purposes,
    adminProfile,
    isSuperAdmin,
    pushToast,
  } = useApp();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [institution, setInstitution] = useState('');
  const [address, setAddress] = useState('');
  const [gender, setGender] = useState<Gender>('Laki-laki');
  const [categoryId, setCategoryId] = useState('');
  const [purposeId, setPurposeId] = useState('');
  const [personToMeet, setPersonToMeet] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<VisitStatus>('menunggu');
  const [adminNotes, setAdminNotes] = useState('');

  useEffect(() => {
    if (!visit) return;
    setEditing(false);
    setConfirmDelete(false);
    setFullName(visit.fullName);
    setPhone(visit.phone);
    setInstitution(visit.institution || '');
    setAddress(visit.address);
    setGender(visit.gender);
    setCategoryId(visit.categoryId);
    setPurposeId(visit.purposeId);
    setPersonToMeet(visit.personToMeet);
    setNotes(visit.notes);
    setStatus(visit.status);
    setAdminNotes(visit.adminNotes || '');
    setPhotoUrl(null);

    if (visit.hasPhoto) {
      setPhotoLoading(true);
      fetchVisitPhoto(visit.id)
        .then((url) => setPhotoUrl(url))
        .finally(() => setPhotoLoading(false));
    }
  }, [visit]);

  if (!visit) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cat = categories.find((c) => c.id === categoryId);
      const purp = purposes.find((p) => p.id === purposeId);
      await updateVisitRecord(visit.id, {
        fullName: fullName.trim(),
        phone: phone.trim(),
        institution: institution.trim() || '-',
        address: address.trim(),
        gender,
        categoryId,
        categoryName: cat?.name || visit.categoryName,
        purposeId,
        purposeName: purp?.name || visit.purposeName,
        personToMeet: personToMeet.trim(),
        notes: notes.trim(),
        status,
        adminNotes: adminNotes.trim(),
      });

      if (adminProfile) {
        await logActivity(
          {
            uid: adminProfile.uid,
            displayName: adminProfile.displayName,
            role: adminProfile.role,
          },
          'EDIT_VISIT',
          'visits',
          visit.id,
          `Memperbarui kunjungan ${visit.queueNumber} (${fullName.trim()})`
        );
      }

      pushToast({
        type: 'success',
        title: 'Data Diperbarui',
        message: `Perubahan kunjungan ${visit.queueNumber} berhasil disimpan.`,
      });
      setEditing(false);
      onClose();
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Menyimpan',
        message: 'Tidak dapat memperbarui data kunjungan.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (nextStatus: VisitStatus) => {
    setSaving(true);
    try {
      await updateVisitRecord(visit.id, { status: nextStatus });
      setStatus(nextStatus);
      if (adminProfile) {
        await logActivity(
          {
            uid: adminProfile.uid,
            displayName: adminProfile.displayName,
            role: adminProfile.role,
          },
          'UPDATE_STATUS',
          'visits',
          visit.id,
          `Status kunjungan ${visit.queueNumber} diubah menjadi ${VISIT_STATUS_META[nextStatus].label}`
        );
      }
      pushToast({
        type: 'success',
        title: 'Status Diperbarui',
        message: `${visit.queueNumber} kini berstatus ${VISIT_STATUS_META[nextStatus].label}.`,
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Mengubah Status',
        message: 'Silakan coba kembali.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await deleteVisitRecord(visit.id, visit.hasPhoto);
      if (adminProfile) {
        await logActivity(
          {
            uid: adminProfile.uid,
            displayName: adminProfile.displayName,
            role: adminProfile.role,
          },
          'DELETE_VISIT',
          'visits',
          visit.id,
          `Menghapus kunjungan ${visit.queueNumber} (${visit.fullName})`
        );
      }
      pushToast({
        type: 'success',
        title: 'Data Dihapus',
        message: `Kunjungan ${visit.queueNumber} berhasil dihapus permanen.`,
      });
      onClose();
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Menghapus',
        message: 'Hanya Super Admin yang memiliki akses menghapus data.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050F24]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8 animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0B1E40] text-white px-6 py-5 flex items-center justify-between gap-4">
          <div>
            <p className="font-mono tabular-nums text-xs font-semibold text-[#F5C518]">
              Antrean {visit.queueNumber} · {formatIndonesianDateTime(visit.createdAt)}
            </p>
            <h3 className="font-display text-xl font-bold mt-0.5">
              {visit.fullName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail"
            className="p-2 rounded-xl hover:bg-white/10 text-blue-100 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {/* Quick Status Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-5 border-b border-slate-200">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
              {(['menunggu', 'diterima', 'selesai'] as VisitStatus[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={saving}
                  onClick={() => handleQuickStatus(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    status === s
                      ? 'bg-[#0B1E40] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#0B1E40]'
                  }`}
                >
                  {VISIT_STATUS_META[s].label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <a
                href={buildWhatsappHref(
                  visit.phone,
                  `Assalamualaikum Bapak/Ibu ${visit.fullName}, terkait kunjungan Anda (${visit.queueNumber}) di SDIT/SMPIT Cahaya Qurani.`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Hubungi WA
              </a>
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1E40] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {editing ? 'Batal Edit' : 'Edit Data'}
              </button>
            </div>
          </div>

          {!editing ? (
            <div className="grid sm:grid-cols-12 gap-6">
              {/* Photo box */}
              <div className="sm:col-span-4">
                {photoLoading ? (
                  <div className="aspect-square rounded-2xl bg-slate-100 animate-pulse flex items-center justify-center">
                    <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                  </div>
                ) : photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={`Foto ${visit.fullName}`}
                    className="w-full aspect-square object-cover rounded-2xl border border-slate-200"
                  />
                ) : (
                  <div className="aspect-square rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                    <CameraOff className="w-7 h-7 mb-2" />
                    <span className="text-xs">Tidak ada foto pengunjung</span>
                  </div>
                )}
              </div>

              {/* Detail metadata */}
              <div className="sm:col-span-8 space-y-3.5 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-slate-500">Nomor WhatsApp</p>
                    <p className="font-mono tabular-nums font-semibold text-[#0B1E40] mt-0.5">
                      {visit.phone}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Jenis Kelamin</p>
                    <p className="font-medium text-[#0B1E40] mt-0.5">{visit.gender}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Asal Instansi / Lembaga</p>
                  <p className="font-medium text-[#0B1E40] mt-0.5">
                    {visit.institution || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Alamat</p>
                  <p className="font-medium text-[#0B1E40] mt-0.5">{visit.address}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-slate-500">Kategori Pengunjung</p>
                    <p className="font-semibold text-[#1D63FF] mt-0.5">
                      {visit.categoryName}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Tujuan Kunjungan</p>
                    <p className="font-medium text-[#0B1E40] mt-0.5">
                      {visit.purposeName}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Menemui</p>
                  <p className="font-semibold text-[#0B1E40] mt-0.5">
                    {visit.personToMeet}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Keperluan Detail</p>
                  <p className="text-slate-700 mt-0.5 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                    {visit.notes}
                  </p>
                </div>
                {visit.adminNotes && (
                  <div>
                    <p className="text-xs text-slate-500">Catatan Petugas</p>
                    <p className="text-slate-700 mt-0.5 italic">{visit.adminNotes}</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
                    No. WhatsApp / Telepon
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
                    Instansi
                  </label>
                  <input
                    type="text"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
                    Alamat
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
                    Kategori
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
                    Tujuan
                  </label>
                  <select
                    value={purposeId}
                    onChange={(e) => setPurposeId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {purposes.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
                    Menemui
                  </label>
                  <input
                    type="text"
                    required
                    value={personToMeet}
                    onChange={(e) => setPersonToMeet(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
                    Keperluan Detail
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm resize-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
                    Catatan Petugas (Internal)
                  </label>
                  <input
                    type="text"
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Contoh: Sudah diarahkan ke ruang kepala sekolah"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D63FF] hover:bg-[#154FD1] text-white text-sm font-semibold cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer Delete (Super Admin only) */}
        {isSuperAdmin && (
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Hapus Kunjungan Ini
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-red-700">
                  Yakin ingin menghapus permanen?
                </span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleDelete}
                  className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                >
                  Ya, Hapus
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0B1E40] hover:bg-slate-100 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Selesai
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
