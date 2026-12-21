import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  MapPin,
  Phone,
  Tablet,
  Mail,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useApp } from '../context/AppContext';
import { SCHOOL_ASSETS } from '../lib/constants';
import {
  buildWhatsappHref,
  formatClockWib,
  formatIndonesianDate,
} from '../lib/helpers';
import { SchoolLogo } from './SchoolLogo';

interface HomeViewProps {
  onOpenForm: () => void;
  onOpenKiosk: () => void;
  onOpenLogin: () => void;
  onOpenAdmin: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onOpenForm,
  onOpenKiosk,
  onOpenLogin,
  onOpenAdmin,
}) => {
  const { settings, isStaff } = useApp();
  const [now, setNow] = useState(() => new Date());
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showQrModal, setShowQrModal] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const url = `${window.location.origin}/?view=form`;
    QRCode.toDataURL(url, {
      width: 240,
      margin: 2,
      color: { dark: '#0B1E40', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FC] text-[#0B1E40]">
      {/* Top Navigation Bar — clean 3-zone contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#beranda"
            onClick={(e) => e.preventDefault()}
            className="flex items-center gap-3 whitespace-nowrap shrink-0"
          >
            <SchoolLogo src={settings.logoUrl} size="sm" />
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0B1E40]">
              {settings.schoolName}
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#beranda"
              className="hover:text-[#1D63FF] transition-colors whitespace-nowrap shrink-0"
            >
              Beranda
            </a>
            <button
              type="button"
              onClick={onOpenForm}
              className="hover:text-[#1D63FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Buku Tamu
            </button>
            <button
              type="button"
              onClick={onOpenKiosk}
              className="hover:text-[#1D63FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Mode Tablet
            </button>
            <a
              href="#kontak"
              className="hover:text-[#1D63FF] transition-colors whitespace-nowrap shrink-0"
            >
              Kontak
            </a>
          </nav>

          <button
            type="button"
            onClick={isStaff ? onOpenAdmin : onOpenLogin}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B1E40] text-white text-xs sm:text-sm font-semibold hover:bg-[#112A58] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#F5C518]" />
            {isStaff ? 'Dashboard Admin' : 'Login Admin'}
          </button>
        </div>
      </header>

      {/* Main Hero Section */}
      <main id="beranda" className="flex-1">
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-14 lg:pt-14 lg:pb-16">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Dominant Column */}
            <div className="lg:col-span-7 flex flex-col justify-between bg-white rounded-3xl border border-slate-200/80 p-7 sm:p-10 lg:p-12 shadow-sm">
              <div>
                <div className="flex items-center gap-4 mb-8">
                  <SchoolLogo src={settings.logoUrl} size="lg" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1D63FF] tracking-wide">
                      {settings.foundationName || 'Yayasan Pendidikan Islam Cahaya Qurani'}
                    </p>
                    <p className="font-display text-lg sm:text-xl font-bold text-[#0B1E40] truncate">
                      {settings.schoolName}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {settings.levelLabel || 'Sekolah Islam Terpadu'} · {settings.operatingHours || 'Senin - Jumat, 07.00 - 15.30 WIB'}
                    </p>
                  </div>
                </div>

                <h1
                  className="font-display font-extrabold text-[#0B1E40] tracking-tight leading-[1.08]"
                  style={{
                    fontSize: 'clamp(2.25rem, 4.4vw, 3.6rem)',
                    textWrap: 'balance',
                  }}
                >
                  {settings.welcomeTitle || 'BUKU TAMU DIGITAL'}
                </h1>

                <p className="font-display text-xl sm:text-2xl font-semibold text-[#1D63FF] mt-3">
                  {settings.welcomeMessage || 'Selamat Datang di Sekolah Kami'}
                </p>

                <p className="text-sm sm:text-base text-slate-600 mt-4 leading-relaxed max-w-xl">
                  Silakan mencatat data kunjungan Anda secara mudah dan cepat untuk mendapatkan nomor antrean layanan serta mempermudah koordinasi dengan pimpinan dan staf sekolah.
                </p>

                {/* Live Digital Clock & Date */}
                <div className="mt-8 pt-6 border-t border-slate-200/80 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-1">
                      Tanggal Kunjungan
                    </p>
                    <p className="text-sm sm:text-base font-semibold text-[#0B1E40]">
                      {formatIndonesianDate(now)}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xs font-medium text-slate-500 mb-1">
                      Waktu Saat Ini
                    </p>
                    <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#0B1E40] tracking-tight">
                      {formatClockWib(now)} <span className="text-xs font-semibold text-[#D9A406] font-sans">WIB</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Primary & Secondary Actions */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onOpenForm}
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#1D63FF] hover:bg-[#154FD1] text-white font-display font-bold text-base shadow-md shadow-[#1D63FF]/25 transition-all cursor-pointer active:scale-[0.99] whitespace-nowrap"
                >
                  ISI BUKU TAMU
                  <ArrowRight className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={onOpenKiosk}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#F6F8FC] hover:bg-slate-200/70 text-[#0B1E40] font-semibold text-sm border border-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Tablet className="w-4 h-4 text-[#0B1E40]" />
                  Mode Tablet
                </button>

                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-[#0B1E40] font-semibold text-sm border border-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <QrCode className="w-4 h-4 text-[#D9A406]" />
                  QR Code
                </button>
              </div>
            </div>

            {/* Right Architectural Visual Column */}
            <div className="lg:col-span-5 relative rounded-3xl overflow-hidden min-h-[340px] lg:min-h-full bg-[#0B1E40] border border-[#0B1E40]/10 shadow-sm">
              <img
                src={SCHOOL_ASSETS.heroLobby}
                alt="Lobi Resepsionis SDIT/SMPIT Cahaya Qurani"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050F24]/92 via-[#0B1E40]/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-7 sm:p-8 text-white">
                <p className="text-xs font-semibold text-[#F5C518] mb-2">
                  Layanan Resepsionis Terpadu
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-white">
                  Ramah, Tertib, dan Terdokumentasi
                </h2>
                <p className="text-sm text-slate-200 mt-2 leading-relaxed">
                  Setiap kunjungan tercatat otomatis dengan nomor antrean dan notifikasi langsung kepada tim Tata Usaha.
                </p>
              </div>
            </div>
          </div>

          {/* Full-width 3-column School Info Row */}
          <div
            id="kontak"
            className="mt-8 bg-white rounded-2xl border border-slate-200/80 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 grid md:grid-cols-3"
          >
            <div className="p-6 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#0B1E40]/5 text-[#0B1E40] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Alamat Sekolah</p>
                <p className="text-sm font-semibold text-[#0B1E40] mt-1 leading-relaxed">
                  {settings.address}
                </p>
              </div>
            </div>

            <div className="p-6 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#1D63FF]/10 text-[#1D63FF] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Telepon & WhatsApp</p>
                <a
                  href={buildWhatsappHref(
                    settings.whatsapp || '085795328990',
                    'Assalamualaikum, saya ingin informasi mengenai kunjungan ke SDIT/SMPIT Cahaya Qurani.'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-semibold font-mono tabular-nums text-[#0B1E40] hover:text-[#1D63FF] transition-colors mt-1 inline-block"
                >
                  {settings.phone || '085795328990'}
                </a>
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  {settings.email || 'info@cahayaqurani.sch.id'}
                </p>
              </div>
            </div>

            <div className="p-6 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#F5C518]/20 text-[#B38300] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Jam Layanan Tamu</p>
                <p className="text-sm font-semibold text-[#0B1E40] mt-1">
                  {settings.operatingHours || 'Senin - Jumat, 07.00 - 15.30 WIB'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {settings.website || 'www.cahayaqurani.sch.id'}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            © {now.getFullYear()} {settings.schoolName}. Hak cipta dilindungi.
          </p>
          <p className="font-medium text-slate-600">
            Buku Tamu Digital Cahaya Qurani
          </p>
        </div>
      </footer>

      {/* Quick QR Code Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 bg-[#050F24]/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-7 text-center border border-slate-200 shadow-2xl animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center mb-3">
              <SchoolLogo src={settings.logoUrl} size="md" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0B1E40]">
              Scan untuk Isi Buku Tamu
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              Arahkan kamera ponsel Anda ke kode QR di bawah ini.
            </p>
            {qrDataUrl ? (
              <div className="inline-block p-3 rounded-2xl border border-slate-200 bg-white">
                <img
                  src={qrDataUrl}
                  alt="QR Code Buku Tamu Digital"
                  className="w-52 h-52 mx-auto"
                />
              </div>
            ) : (
              <div className="w-52 h-52 mx-auto bg-slate-100 rounded-2xl animate-pulse" />
            )}
            <p className="text-xs font-mono text-slate-500 mt-4 break-all">
              {window.location.origin}/?view=form
            </p>
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="mt-6 w-full py-2.5 rounded-xl bg-[#0B1E40] text-white text-sm font-semibold hover:bg-[#112A58] transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
