import React, { useEffect, useState } from 'react';
import { Copy, Check, Download, Printer, Tablet, ExternalLink } from 'lucide-react';
import QRCode from 'qrcode';
import { useApp } from '../../context/AppContext';
import { SchoolLogo } from '../SchoolLogo';

interface QrCodeTabProps {
  onOpenKiosk: () => void;
  onOpenForm: () => void;
}

export const QrCodeTab: React.FC<QrCodeTabProps> = ({
  onOpenKiosk,
  onOpenForm,
}) => {
  const { settings, pushToast } = useApp();
  const [target, setTarget] = useState<'form' | 'home' | 'kiosk'>('form');
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}/?view=${target}`;

  useEffect(() => {
    QRCode.toDataURL(shareUrl, {
      width: 600,
      margin: 2,
      color: { dark: '#0B1E40', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      pushToast({
        type: 'success',
        title: 'Tautan Disalin',
        message: 'Tautan buku tamu siap dibagikan.',
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast({
        type: 'error',
        title: 'Gagal Menyalin',
        message: 'Salin tautan secara manual dari kolom alamat.',
      });
    }
  };

  const handleDownloadPng = () => {
    if (!qrUrl) return;
    const a = document.createElement('a');
    a.href = qrUrl;
    a.download = `QR_Buku_Tamu_Cahaya_Qurani_${target}.png`;
    a.click();
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Configuration Controls */}
      <div className="lg:col-span-5 space-y-5 no-print">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1E40]">
              Generator QR Code Buku Tamu
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Pilih tujuan halaman yang akan dibuka saat pengunjung memindai kode QR menggunakan kamera smartphone.
            </p>
          </div>

          <div className="space-y-2">
            {(
              [
                { id: 'form', label: 'Langsung Formulir Buku Tamu', desc: 'Direkomendasikan untuk meja resepsionis' },
                { id: 'home', label: 'Halaman Utama Sekolah', desc: 'Menampilkan sambutan, jam, dan info kontak' },
                { id: 'kiosk', label: 'Tampilan Khusus Tablet', desc: 'Layar penuh untuk perangkat kios sekolah' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTarget(opt.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  target === opt.id
                    ? 'border-[#1D63FF] bg-blue-50/60'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <p className="text-sm font-semibold text-[#0B1E40]">{opt.label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{opt.desc}</p>
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Tautan Langsung
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-[#0B1E40]"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B1E40] text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Disalin' : 'Salin'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1E40] hover:bg-[#112A58] text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#F5C518]" />
              Unduh PNG
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1E40] text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak Poster QR
            </button>
          </div>
        </div>

        <div className="bg-[#0B1E40] text-white rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-[#F5C518]">
              <Tablet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold">
                Mode Kios Tablet Resepsionis
              </h3>
              <p className="text-xs text-blue-200">
                Antarmuka layar penuh khusus tamu di lobi sekolah
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onOpenKiosk}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D63FF] hover:bg-[#4A85FF] text-white text-xs font-semibold cursor-pointer"
            >
              <Tablet className="w-4 h-4" />
              Buka Mode Tablet
            </button>
            <button
              type="button"
              onClick={onOpenForm}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              Buka Form
            </button>
          </div>
        </div>
      </div>

      {/* Printable Poster Preview */}
      <div className="lg:col-span-7 flex justify-center">
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-8 sm:p-12 max-w-md w-full text-center flex flex-col items-center">
          <SchoolLogo src={settings.logoUrl} size="lg" className="mb-4" />
          <p className="text-xs font-semibold text-[#1D63FF]">
            {settings.foundationName || 'Yayasan Pendidikan Islam Cahaya Qurani'}
          </p>
          <h3 className="font-display text-2xl font-extrabold text-[#0B1E40] mt-1">
            {settings.schoolName}
          </h3>
          <div className="w-16 h-1 bg-[#F5C518] rounded-full my-5" />
          <p className="font-display text-lg font-bold text-[#0B1E40]">
            SCAN UNTUK ISI BUKU TAMU
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Arahkan kamera smartphone Anda ke QR Code di bawah untuk mengisi buku tamu secara digital.
          </p>

          <div className="mt-6 p-4 rounded-2xl border-2 border-[#0B1E40]/15 bg-white">
            {qrUrl ? (
              <img
                src={qrUrl}
                alt="Poster QR Code Buku Tamu"
                className="w-56 h-56 mx-auto"
              />
            ) : (
              <div className="w-56 h-56 bg-slate-100 animate-pulse rounded-xl" />
            )}
          </div>

          <p className="text-xs text-slate-600 mt-6 font-medium">
            {settings.address}
          </p>
          <p className="text-xs font-mono tabular-nums font-semibold text-[#0B1E40] mt-1">
            Telp / WA: {settings.phone || '085795328990'}
          </p>
        </div>
      </div>
    </div>
  );
};
