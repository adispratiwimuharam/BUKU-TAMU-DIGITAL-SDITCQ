import React, { useState } from 'react';
import { ArrowLeft, Loader2, Lock, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SCHOOL_ASSETS } from '../lib/constants';
import { SchoolLogo } from './SchoolLogo';

interface LoginViewProps {
  onSuccess: () => void;
  onBack: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onSuccess, onBack }) => {
  const { settings, loginWithGoogle, loginWithEmail, authError } = useApp();
  const [mode, setMode] = useState<'google' | 'email'>('google');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const ok = await loginWithGoogle();
      if (ok) onSuccess();
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoading(true);
    try {
      const ok = await loginWithEmail(email, password);
      if (ok) onSuccess();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F6F8FC]">
      {/* Left Institutional Brand Panel */}
      <div className="hidden lg:flex lg:col-span-6 relative bg-[#071630] text-white flex-col justify-between p-12 overflow-hidden">
        <img
          src={SCHOOL_ASSETS.navyBackdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#050F24]/90 via-transparent to-[#1D63FF]/15" />

        <div className="relative z-10">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-blue-100 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Buku Tamu
          </button>
        </div>

        <div className="relative z-10 max-w-md">
          <SchoolLogo src={settings.logoUrl} size="xl" className="mb-7" />
          <p className="text-xs font-semibold text-[#F5C518] mb-2">
            {settings.foundationName || 'Yayasan Pendidikan Islam Cahaya Qurani'}
          </p>
          <h1 className="font-display text-4xl font-bold leading-tight text-white">
            Portal Administrator Buku Tamu Digital
          </h1>
          <p className="text-sm text-blue-100/85 mt-4 leading-relaxed">
            Kelola seluruh kunjungan tamu, pantau grafik statistik harian hingga bulanan, cetak laporan resmi berkop sekolah, serta atur hak akses staf secara aman.
          </p>
        </div>

        <div className="relative z-10 text-xs text-blue-200/70">
          {settings.schoolName} · {settings.phone || '085795328990'}
        </div>
      </div>

      {/* Right Login Card */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-6">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0B1E40] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Buku Tamu
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-10">
            <div className="flex items-center gap-3.5 mb-7">
              <SchoolLogo src={settings.logoUrl} size="md" />
              <div>
                <h2 className="font-display text-xl font-bold text-[#0B1E40]">
                  Masuk Administrator
                </h2>
                <p className="text-xs text-slate-500">
                  {settings.schoolName}
                </p>
              </div>
            </div>

            {/* Method Segmented Switch */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 mb-6">
              <button
                type="button"
                onClick={() => setMode('google')}
                className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'google'
                    ? 'bg-white text-[#0B1E40] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B1E40]'
                }`}
              >
                Akun Google
              </button>
              <button
                type="button"
                onClick={() => setMode('email')}
                className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'email'
                    ? 'bg-white text-[#0B1E40] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B1E40]'
                }`}
              >
                Email & Password
              </button>
            </div>

            {authError && (
              <div className="mb-5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs font-medium text-red-700 leading-relaxed">
                {authError}
              </div>
            )}

            {mode === 'google' ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-blue-50/70 border border-blue-200/80 p-3.5 text-xs text-[#0B1E40] leading-relaxed">
                  <p className="font-semibold text-[#1D63FF] mb-1">
                    Akun Super Admin Sudah Siap
                  </p>
                  <p className="text-slate-700">
                    Masuk langsung menggunakan akun Google{' '}
                    <span className="font-mono font-semibold text-[#0B1E40] break-all">
                      adispratiwimuharam@gmail.com
                    </span>{' '}
                    untuk membuka Dashboard Admin secara otomatis.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleLogin}
                  className="w-full inline-flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:bg-slate-100 text-[#0B1E40] text-sm font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin text-[#1D63FF]" />
                  ) : (
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                    </svg>
                  )}
                  {loading ? 'Memverifikasi...' : 'Masuk dengan Google'}
                </button>
                <p className="text-[11px] text-slate-500 leading-relaxed text-center pt-1">
                  Setelah masuk, Super Admin dapat menambahkan akun staf Tata Usaha lain melalui menu <span className="font-semibold text-[#0B1E40]">Pengguna</span>.
                </p>
              </div>
            ) : (
              <form onSubmit={handleEmailLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-[#0B1E40] mb-1.5"
                  >
                    Email / Username
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@cahayaqurani.sch.id"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0B1E40] focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/30 focus:border-[#1D63FF]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-[#0B1E40] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0B1E40] focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/30 focus:border-[#1D63FF]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1D63FF] hover:bg-[#154FD1] disabled:bg-slate-400 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loading ? 'Memproses...' : 'Masuk'}
                </button>

                <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                  Catatan: Jika login Email/Password belum diaktifkan di Firebase Console, silakan gunakan tab <span className="font-semibold text-[#0B1E40]">Akun Google</span>.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
