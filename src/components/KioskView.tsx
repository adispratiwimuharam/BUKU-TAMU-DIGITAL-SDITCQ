import React, { useEffect, useState } from 'react';
import { ArrowRight, Maximize2, Minimize2, ArrowLeft, Phone, MapPin } from 'lucide-react';
import QRCode from 'qrcode';
import { useApp } from '../context/AppContext';
import { SCHOOL_ASSETS } from '../lib/constants';
import { formatClockWib, formatIndonesianDate } from '../lib/helpers';
import { SchoolLogo } from './SchoolLogo';

interface KioskViewProps {
  onStartForm: () => void;
  onExit: () => void;
}

export const KioskView: React.FC<KioskViewProps> = ({ onStartForm, onExit }) => {
  const { settings } = useApp();
  const [now, setNow] = useState(() => new Date());
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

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

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore if iframe restricts fullscreen
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#071630] text-white flex flex-col">
      <img
        src={SCHOOL_ASSETS.navyBackdrop}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#050F24]/50 via-transparent to-[#050F24]/85 pointer-events-none" />

      {/* Minimal Kiosk Top Bar */}
      <div className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Keluar Mode Tablet
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          {isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
        </button>
      </div>

      {/* Main Centered Reception Display */}
      <div className="relative z-10 flex-1 max-w-6xl mx-auto w-full px-6 sm:px-10 py-6 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 text-center lg:text-left">
          <div className="inline-flex items-center gap-4 mb-7">
            <SchoolLogo src={settings.logoUrl} size="xl" />
            <div className="text-left">
              <p className="text-sm font-semibold text-[#F5C518]">
                {settings.foundationName || 'Yayasan Pendidikan Islam Cahaya Qurani'}
              </p>
              <p className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                {settings.schoolName}
              </p>
            </div>
          </div>

          <h1
            className="font-display font-extrabold tracking-tight text-white leading-[1.06]"
            style={{ fontSize: 'clamp(2.6rem, 5.2vw, 4.4rem)' }}
          >
            {settings.welcomeTitle || 'BUKU TAMU DIGITAL'}
          </h1>

          <p className="font-display text-xl sm:text-3xl font-medium text-blue-200 mt-3">
            {settings.welcomeMessage || 'Selamat Datang di Sekolah Kami'}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-end justify-center lg:justify-start gap-6">
            <div>
              <p className="font-mono tabular-nums text-5xl sm:text-6xl font-bold text-[#F5C518] tracking-tight">
                {formatClockWib(now)}
              </p>
              <p className="text-sm sm:text-base text-blue-100 mt-1">
                {formatIndonesianDate(now)} · WIB
              </p>
            </div>
          </div>

          <div className="mt-9 flex justify-center lg:justify-start">
            <button
              type="button"
              onClick={onStartForm}
              className="inline-flex items-center gap-3 px-10 py-5 rounded-2xl bg-[#1D63FF] hover:bg-[#4A85FF] text-white font-display text-xl font-bold shadow-2xl shadow-[#1D63FF]/40 transition-all cursor-pointer active:scale-[0.98]"
            >
              ISI BUKU TAMU
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* QR Code Reception Card */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="bg-white text-[#0B1E40] rounded-3xl p-8 max-w-xs w-full text-center shadow-2xl">
            <p className="font-display text-lg font-bold text-[#0B1E40]">
              Isi dari Ponsel Anda
            </p>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              Pindai QR Code di bawah untuk membuka formulir buku tamu langsung di smartphone.
            </p>
            {qrDataUrl ? (
              <div className="p-3 rounded-2xl border border-slate-200 bg-white inline-block">
                <img
                  src={qrDataUrl}
                  alt="QR Code Buku Tamu"
                  className="w-52 h-52 mx-auto"
                />
              </div>
            ) : (
              <div className="w-52 h-52 mx-auto rounded-2xl bg-slate-100 animate-pulse" />
            )}
            <p className="text-xs font-semibold text-[#1D63FF] mt-4">
              {settings.operatingHours || 'Senin - Jumat, 07.00 - 15.30 WIB'}
            </p>
          </div>
        </div>
      </div>

      {/* Footer Contact Strip */}
      <div className="relative z-10 border-t border-white/10 px-6 sm:px-10 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-blue-100/90">
          <span className="inline-flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#F5C518] shrink-0" />
            {settings.address}
          </span>
          <span className="inline-flex items-center gap-2 font-mono tabular-nums">
            <Phone className="w-4 h-4 text-[#F5C518] shrink-0" />
            {settings.phone || '085795328990'}
          </span>
        </div>
      </div>
    </div>
  );
};
