import React, { useEffect, useState, useCallback } from 'react';
import { UserPlus, Trash2, Loader2, Shield } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  createOrUpdateStaffInvite,
  deleteAdminUser,
  deleteStaffInvite,
  fetchAdminUsers,
  fetchStaffInvites,
  logActivity,
  updateAdminUser,
} from '../../lib/firestoreService';
import { AdminUser, StaffInvite, UserRole } from '../../types/guestbook';
import { ROLE_LABELS } from '../../lib/constants';

export const UsersTab: React.FC = () => {
  const { adminProfile, isSuperAdmin, pushToast } = useApp();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [invites, setInvites] = useState<StaffInvite[]>([]);
  const [loading, setLoading] = useState(true);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('admin_tu');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!isSuperAdmin) return;
    setLoading(true);
    try {
      const [u, inv] = await Promise.all([
        fetchAdminUsers(),
        fetchStaffInvites(),
      ]);
      setUsers(u);
      setInvites(inv);
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Memuat Pengguna',
        message: 'Pastikan Anda masuk sebagai Super Admin.',
      });
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, pushToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!isSuperAdmin) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <Shield className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <p className="font-display text-lg font-bold text-[#0B1E40]">
          Akses Terbatas
        </p>
        <p className="text-sm text-slate-500 mt-1">
          Halaman Manajemen Pengguna hanya dapat diakses oleh Super Admin.
        </p>
      </div>
    );
  }

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminProfile) return;
    setSubmitting(true);
    try {
      await createOrUpdateStaffInvite(adminProfile.uid, {
        email,
        displayName,
        username,
        phone,
        role,
        active: true,
      });
      await logActivity(
        {
          uid: adminProfile.uid,
          displayName: adminProfile.displayName,
          role: adminProfile.role,
        },
        'INVITE_USER',
        'staff_invites',
        email.trim().toLowerCase(),
        `Menambahkan akses ${ROLE_LABELS[role]} untuk ${email.trim().toLowerCase()}`
      );
      pushToast({
        type: 'success',
        title: 'Pengguna Ditambahkan',
        message: `${email} kini dapat login sebagai ${ROLE_LABELS[role]}.`,
      });
      setDisplayName('');
      setUsername('');
      setEmail('');
      setPhone('');
      setRole('admin_tu');
      await loadData();
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Menambahkan Pengguna',
        message: 'Periksa kembali data email dan peran pengguna.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRole = async (u: AdminUser) => {
    if (u.uid === adminProfile?.uid) return;
    const nextRole: UserRole = u.role === 'super_admin' ? 'admin_tu' : 'super_admin';
    try {
      await updateAdminUser(u.id, { role: nextRole });
      await loadData();
      pushToast({
        type: 'success',
        title: 'Peran Diperbarui',
        message: `${u.displayName} kini berperan sebagai ${ROLE_LABELS[nextRole]}.`,
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Mengubah Peran',
        message: 'Silakan coba kembali.',
      });
    }
  };

  const handleToggleActive = async (u: AdminUser) => {
    if (u.uid === adminProfile?.uid) return;
    try {
      await updateAdminUser(u.id, { active: !u.active });
      await loadData();
      pushToast({
        type: 'success',
        title: 'Status Akun Diperbarui',
        message: `${u.displayName} kini ${!u.active ? 'Aktif' : 'Nonaktif'}.`,
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Mengubah Status',
        message: 'Silakan coba kembali.',
      });
    }
  };

  const handleRemoveInvite = async (inv: StaffInvite) => {
    try {
      await deleteStaffInvite(inv.id);
      await loadData();
      pushToast({
        type: 'success',
        title: 'Undangan Dihapus',
        message: `Akses undangan untuk ${inv.email} telah dihapus.`,
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Menghapus',
        message: 'Silakan coba kembali.',
      });
    }
  };

  const handleRemoveUser = async (u: AdminUser) => {
    if (u.uid === adminProfile?.uid) return;
    try {
      await deleteAdminUser(u.id);
      await loadData();
      pushToast({
        type: 'success',
        title: 'Akun Dihapus',
        message: `${u.displayName} telah dihapus dari daftar administrator.`,
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Menghapus',
        message: 'Silakan coba kembali.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Add / Invite Staff Form */}
      <form
        onSubmit={handleInvite}
        className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1E40]">
            Tambah Administrator / Tata Usaha
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Masukkan email staf agar akun tersebut otomatis memperoleh hak akses saat masuk melalui Google Sign-In.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Nama lengkap"
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="text"
            required
            minLength={3}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Google staf"
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="admin_tu">Admin / Tata Usaha</option>
            <option value="super_admin">Super Admin</option>
          </select>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D63FF] hover:bg-[#154FD1] text-white text-sm font-semibold cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            Tambah Staf
          </button>
        </div>
      </form>

      {/* Active Admin Accounts */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-[#0B1E40]">
            Administrator Aktif ({users.length})
          </h3>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3 px-5">Nama & Username</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u.uid === adminProfile?.uid;
                  return (
                    <tr key={u.id}>
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[#0B1E40]">{u.displayName}</p>
                        <p className="text-xs text-slate-500 font-mono">@{u.username}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">{u.email}</td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-[#1D63FF]">
                        {ROLE_LABELS[u.role]}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold">
                        <span className={u.active ? 'text-emerald-700' : 'text-red-600'}>
                          {u.active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {isSelf ? (
                          <span className="text-xs text-slate-400">Akun Anda</span>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleRole(u)}
                              className="text-xs font-semibold text-[#0B1E40] hover:text-[#1D63FF] cursor-pointer"
                            >
                              Ubah Role
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(u)}
                              className="text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
                            >
                              {u.active ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveUser(u)}
                              className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                              aria-label="Hapus pengguna"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pending Staff Invites */}
      {invites.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="font-display text-base font-bold text-[#0B1E40]">
              Daftar Undangan Staf ({invites.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3 px-5">Nama</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-5 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invites.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3 px-5 font-medium text-[#0B1E40]">
                      {inv.displayName}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{inv.email}</td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#1D63FF]">
                      {ROLE_LABELS[inv.role]}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveInvite(inv)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label="Hapus undangan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
