import React, { useState } from 'react';
import { ArrowLeft, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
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
                <p className="text-sm text-slate-600 leading-relaxed">
                  Gunakan akun Google resmi administrator yang terdaftar untuk masuk ke dashboard dengan verifikasi keamanan penuh.
                </p>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleLogin}
                  className="w-full inline-flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl bg-[#0B1E40] hover:bg-[#112A58] disabled:bg-slate-400 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-[#F5C518]" />
                  )}
                  {loading ? 'Memverifikasi...' : 'Masuk dengan Google'}
                </button>
                <p className="text-[11px] text-slate-500 leading-relaxed text-center pt-1">
                  Super Admin dan Admin/Tata Usaha dapat langsung masuk setelah emailnya terdaftar di menu Manajemen Pengguna.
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
