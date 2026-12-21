import React, { useState } from 'react';
import { Save, Loader2, KeyRound } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { updateAdminUser } from '../../lib/firestoreService';
import { ROLE_LABELS } from '../../lib/constants';

export const ProfileTab: React.FC = () => {
  const {
    adminProfile,
    firebaseUser,
    refreshAdminProfile,
    changePassword,
    pushToast,
  } = useApp();

  const [displayName, setDisplayName] = useState(adminProfile?.displayName || '');
  const [phone, setPhone] = useState(adminProfile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const usesPasswordProvider = Boolean(
    firebaseUser?.providerData.some((p) => p.providerId === 'password')
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminProfile) return;
    setSavingProfile(true);
    try {
      await updateAdminUser(adminProfile.id, {
        displayName: displayName.trim(),
        phone: phone.trim(),
      });
      await refreshAdminProfile();
      pushToast({
        type: 'success',
        title: 'Profil Diperbarui',
        message: 'Informasi akun Anda berhasil disimpan.',
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Menyimpan Profil',
        message: 'Silakan coba kembali.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      pushToast({
        type: 'warning',
        title: 'Password Terlalu Pendek',
        message: 'Minimal 6 karakter untuk password baru.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      pushToast({
        type: 'warning',
        title: 'Konfirmasi Tidak Cocok',
        message: 'Password baru dan konfirmasi harus sama.',
      });
      return;
    }
    setSavingPwd(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      pushToast({
        type: 'success',
        title: 'Password Diperbarui',
        message: 'Kata sandi akun Anda berhasil diubah.',
      });
    } catch (error) {
      pushToast({
        type: 'error',
        title: 'Gagal Mengubah Password',
        message:
          error instanceof Error ? error.message : 'Periksa kembali password lama Anda.',
      });
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <form
        onSubmit={handleSaveProfile}
        className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1E40]">
            Profil Administrator
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {adminProfile ? ROLE_LABELS[adminProfile.role] : ''} · {adminProfile?.email}
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
            Nama Lengkap
          </label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
            Username
          </label>
          <input
            type="text"
            readOnly
            value={adminProfile?.username || ''}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono text-slate-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0B1E40] mb-1">
            Nomor Telepon / WhatsApp
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
          />
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1E40] hover:bg-[#112A58] text-white text-sm font-semibold cursor-pointer"
        >
          {savingProfile ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Simpan Profil
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1D63FF] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1E40]">
              Ubah Password
            </h2>
            <p className="text-xs text-slate-500">
              Keamanan akun administrator sekolah
            </p>
          </div>
        </div>

        {!usesPasswordProvider ? (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-600 leading-relaxed">
            Anda saat ini masuk menggunakan <span className="font-semibold text-[#0B1E40]">Google Sign-In</span>. Autentikasi dan perubahan kata sandi dikelola langsung dengan aman oleh akun Google Anda.
          </div>
        ) : (
          <form onSubmit={handleChangePassword} className="space-y-3.5">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Password saat ini"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Password baru (min. 6 karakter)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Konfirmasi password baru"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              disabled={savingPwd}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D63FF] hover:bg-[#154FD1] text-white text-sm font-semibold cursor-pointer"
            >
              {savingPwd && <Loader2 className="w-4 h-4 animate-spin" />}
              Perbarui Password
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
