import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  X,
  Printer,
  Home,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Gender } from '../types/guestbook';
import { submitGuestVisit } from '../lib/firestoreService';
import {
  compressImageToDataUrl,
  formatClockWib,
  formatIndonesianDate,
  formatIndonesianDateTime,
} from '../lib/helpers';
import { VALIDATION_LIMITS } from '../lib/constants';
import { SchoolLogo } from './SchoolLogo';

interface GuestFormViewProps {
  kioskMode?: boolean;
  onBack: () => void;
}

interface ReceiptData {
  queueNumber: string;
  fullName: string;
  categoryName: string;
  purposeName: string;
  personToMeet: string;
  submittedAt: Date;
}

export const GuestFormView: React.FC<GuestFormViewProps> = ({
  kioskMode = false,
  onBack,
}) => {
  const { settings, categories, purposes, pushToast } = useApp();
  const activeCategories = categories.filter((c) => c.active);
  const activePurposes = purposes.filter((p) => p.active);

  const [now, setNow] = useState(() => new Date());
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [institution, setInstitution] = useState('');
  const [address, setAddress] = useState('');
  const [gender, setGender] = useState<Gender>('Laki-laki');
  const [categoryId, setCategoryId] = useState(activeCategories[0]?.id || 'orang-tua-wali');
  const [purposeId, setPurposeId] = useState(activePurposes[0]?.id || 'konsultasi-pendidikan');
  const [personToMeet, setPersonToMeet] = useState('');
  const [notes, setNotes] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!activeCategories.some((c) => c.id === categoryId) && activeCategories[0]) {
      setCategoryId(activeCategories[0].id);
    }
  }, [activeCategories, categoryId]);

  useEffect(() => {
    if (!activePurposes.some((p) => p.id === purposeId) && activePurposes[0]) {
      setPurposeId(activePurposes[0].id);
    }
  }, [activePurposes, purposeId]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Perangkat ini tidak mendukung akses kamera langsung. Gunakan unggah foto.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError(
        'Izin kamera ditolak atau kamera tidak ditemukan. Anda tetap dapat mengunggah foto dari perangkat.'
      );
    }
  };

  const capturePhoto = async () => {
    if (!videoRef.current) return;
    try {
      const compressed = await compressImageToDataUrl(videoRef.current, 320, 0.68);
      setPhotoDataUrl(compressed);
      stopCamera();
    } catch {
      setCameraError('Gagal mengambil foto dari kamera.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Berkas foto harus berformat gambar (JPG, PNG, atau WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setFormError('Ukuran gambar terlalu besar (maksimal 8 MB sebelum kompresi).');
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file, 320, 0.68);
      setPhotoDataUrl(compressed);
      setFormError(null);
    } catch {
      setFormError('Gagal memproses berkas foto.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const resetForm = () => {
    setFullName('');
    setPhone('');
    setInstitution('');
    setAddress('');
    setGender('Laki-laki');
    setPersonToMeet('');
    setNotes('');
    setPhotoDataUrl(null);
    setFormError(null);
    setCameraError(null);
    stopCamera();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (fullName.trim().length < VALIDATION_LIMITS.fullName.min) {
      setFormError('Nama lengkap wajib diisi minimal 2 karakter.');
      return;
    }
    const phoneDigits = phone.replace(/[^0-9]/g, '');
    if (phoneDigits.length < 6 || phoneDigits.length > 20) {
      setFormError('Nomor WhatsApp/telepon tidak valid (minimal 6 digit angka).');
      return;
    }
    if (address.trim().length < VALIDATION_LIMITS.address.min) {
      setFormError('Alamat wajib diisi minimal 3 karakter.');
      return;
    }
    if (personToMeet.trim().length < VALIDATION_LIMITS.personToMeet.min) {
      setFormError('Nama orang atau bagian yang ingin ditemui wajib diisi.');
      return;
    }
    if (notes.trim().length < VALIDATION_LIMITS.notes.min) {
      setFormError('Keperluan kunjungan secara detail wajib diisi.');
      return;
    }

    const cat = activeCategories.find((c) => c.id === categoryId) || {
      id: categoryId || 'lainnya',
      name: 'Lainnya',
    };
    const purp = activePurposes.find((p) => p.id === purposeId) || {
      id: purposeId || 'lainnya',
      name: 'Lainnya',
    };

    setSubmitting(true);
    try {
      const result = await submitGuestVisit({
        fullName: fullName.trim(),
        phone: phone.trim(),
        institution: institution.trim() || '-',
        address: address.trim(),
        gender,
        categoryId: cat.id,
        categoryName: cat.name,
        purposeId: purp.id,
        purposeName: purp.name,
        personToMeet: personToMeet.trim(),
        notes: notes.trim(),
        photoDataUrl,
      });

      setReceipt({
        queueNumber: result.queueNumber,
        fullName: fullName.trim(),
        categoryName: cat.name,
        purposeName: purp.name,
        personToMeet: personToMeet.trim(),
        submittedAt: result.submittedAt,
      });

      pushToast({
        type: 'success',
        title: `Kunjungan Tersimpan · ${result.queueNumber}`,
        message: 'Terima kasih telah berkunjung ke sekolah kami.',
      });
      resetForm();
    } catch (error) {
      console.error(error);
      setFormError(
        'Gagal menyimpan data kunjungan. Periksa koneksi internet Anda lalu coba kembali.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="min-h-screen bg-[#F6F8FC] flex items-center justify-center p-5">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-lg shadow-[#0B1E40]/5 p-8 sm:p-10 text-center animate-fade-up">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <h2 className="font-display text-2xl font-bold text-[#0B1E40]">
            Kunjungan Berhasil Dicatat
          </h2>

          <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
            {settings.thankYouMessage ||
              'Terima kasih telah berkunjung ke sekolah kami. Semoga kunjungan Anda membawa keberkahan.'}
          </p>

          <div className="mt-7 rounded-2xl bg-[#0B1E40] text-white p-6">
            <p className="text-xs font-medium text-[#F5C518]">
              Nomor Antrean Anda
            </p>
            <p className="font-mono tabular-nums text-5xl font-bold tracking-wider mt-1 text-white">
              {receipt.queueNumber}
            </p>
            <p className="text-xs text-slate-300 mt-2">
              {formatIndonesianDateTime(receipt.submittedAt)}
            </p>
          </div>

          <div className="mt-6 text-left border-t border-slate-200 pt-5 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Nama Pengunjung</span>
              <span className="font-semibold text-[#0B1E40] text-right">
                {receipt.fullName}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Kategori</span>
              <span className="font-medium text-[#0B1E40] text-right">
                {receipt.categoryName}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Tujuan</span>
              <span className="font-medium text-[#0B1E40] text-right">
                {receipt.purposeName}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Menemui</span>
              <span className="font-medium text-[#0B1E40] text-right">
                {receipt.personToMeet}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 text-[#0B1E40] text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak Bukti
            </button>
            <button
              type="button"
              onClick={() => {
                setReceipt(null);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1D63FF] text-white text-sm font-semibold hover:bg-[#154FD1] transition-colors cursor-pointer"
            >
              Isi Tamu Baru
            </button>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-slate-500 hover:text-[#0B1E40] transition-colors cursor-pointer no-print"
          >
            <Home className="w-4 h-4" />
            {kioskMode ? 'Kembali ke Layar Kios' : 'Kembali ke Halaman Utama'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-[#0B1E40] pb-14">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onBack();
            }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1E40] hover:text-[#1D63FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {kioskMode ? 'Kembali ke Kios' : 'Kembali'}
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <SchoolLogo src={settings.logoUrl} size="sm" />
            <span className="font-display text-sm sm:text-base font-bold text-[#0B1E40] truncate">
              {settings.schoolName}
            </span>
          </div>

          <div className="hidden sm:block text-right shrink-0">
            <p className="font-mono tabular-nums text-sm font-bold text-[#0B1E40]">
              {formatClockWib(now)}
            </p>
            <p className="text-[11px] text-slate-500">
              {formatIndonesianDate(now, 'd MMM yyyy')}
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-5 sm:px-8 pt-8">
        <div className="mb-7">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E40] tracking-tight">
            Formulir Buku Tamu Digital
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Mohon lengkapi identitas kunjungan Anda dengan benar. Nomor antrean akan diterbitkan otomatis setelah formulir disimpan.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-9 space-y-6"
        >
          {formError && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700 font-medium">
              {formError}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-5">
            {/* 1. Nama Lengkap */}
            <div className="sm:col-span-2">
              <label
                htmlFor="fullName"
                className="block text-sm font-semibold text-[#0B1E40] mb-1.5"
              >
                1. Nama Lengkap <span className="text-red-500">*</span>
              </label>
              <input
                id="fullName"
                type="text"
                required
                maxLength={VALIDATION_LIMITS.fullName.max}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-[#0B1E40] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/30 focus:border-[#1D63FF] transition-shadow"
              />
            </div>

            {/* 2. Nomor WhatsApp / Telepon */}
            <div>
              <label
                htmlFor="phone"
                className="block text-sm font-semibold text-[#0B1E40] mb-1.5"
              >
                2. Nomor WhatsApp / Telepon <span className="text-red-500">*</span>
              </label>
              <input
                id="phone"
                type="tel"
                required
                maxLength={VALIDATION_LIMITS.phone.max}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Contoh: 085795328990"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-[#0B1E40] font-mono tabular-nums text-sm focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/30 focus:border-[#1D63FF] transition-shadow"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Kontak layanan sekolah: {settings.phone || '085795328990'}
              </p>
            </div>

            {/* 3. Asal Instansi / Lembaga */}
            <div>
              <label
                htmlFor="institution"
                className="block text-sm font-semibold text-[#0B1E40] mb-1.5"
              >
                3. Asal Instansi atau Lembaga
              </label>
              <input
                id="institution"
                type="text"
                maxLength={VALIDATION_LIMITS.institution.max}
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="Contoh: Pribadi / Nama Instansi"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-[#0B1E40] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/30 focus:border-[#1D63FF] transition-shadow"
              />
            </div>

            {/* 4. Alamat */}
            <div className="sm:col-span-2">
              <label
                htmlFor="address"
                className="block text-sm font-semibold text-[#0B1E40] mb-1.5"
              >
                4. Alamat Lengkap <span className="text-red-500">*</span>
              </label>
              <textarea
                id="address"
                required
                rows={2}
                maxLength={VALIDATION_LIMITS.address.max}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Masukkan alamat domisili atau alamat instansi"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-[#0B1E40] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/30 focus:border-[#1D63FF] transition-shadow resize-none"
              />
            </div>

            {/* 5. Jenis Kelamin */}
            <div className="sm:col-span-2">
              <span className="block text-sm font-semibold text-[#0B1E40] mb-2">
                5. Jenis Kelamin <span className="text-red-500">*</span>
              </span>
              <div className="grid grid-cols-2 gap-3 max-w-md">
                {(['Laki-laki', 'Perempuan'] as Gender[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setGender(option)}
                    className={`px-4 py-3 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                      gender === option
                        ? 'bg-[#0B1E40] text-white border-[#0B1E40]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {/* 6. Kategori Pengunjung */}
            <div>
              <label
                htmlFor="category"
                className="block text-sm font-semibold text-[#0B1E40] mb-1.5"
              >
                6. Kategori Pengunjung <span className="text-red-500">*</span>
              </label>
              <select
                id="category"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-[#0B1E40] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/30 focus:border-[#1D63FF]"
              >
                {activeCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 7. Tujuan Kunjungan */}
            <div>
              <label
                htmlFor="purpose"
                className="block text-sm font-semibold text-[#0B1E40] mb-1.5"
              >
                7. Tujuan Kunjungan <span className="text-red-500">*</span>
              </label>
              <select
                id="purpose"
                required
                value={purposeId}
                onChange={(e) => setPurposeId(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-[#0B1E40] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/30 focus:border-[#1D63FF]"
              >
                {activePurposes.map((purp) => (
                  <option key={purp.id} value={purp.id}>
                    {purp.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 8. Nama Orang / Bagian yang Ditemui */}
            <div className="sm:col-span-2">
              <label
                htmlFor="personToMeet"
                className="block text-sm font-semibold text-[#0B1E40] mb-1.5"
              >
                8. Nama Orang atau Bagian yang Ingin Ditemui <span className="text-red-500">*</span>
              </label>
              <input
                id="personToMeet"
                type="text"
                required
                maxLength={VALIDATION_LIMITS.personToMeet.max}
                value={personToMeet}
                onChange={(e) => setPersonToMeet(e.target.value)}
                placeholder="Contoh: Kepala Sekolah / Bagian Tata Usaha / Ust. Ahmad"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-[#0B1E40] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/30 focus:border-[#1D63FF] transition-shadow"
              />
            </div>

            {/* 9. Keperluan Kunjungan Detail */}
            <div className="sm:col-span-2">
              <label
                htmlFor="notes"
                className="block text-sm font-semibold text-[#0B1E40] mb-1.5"
              >
                9. Keperluan Kunjungan Secara Detail <span className="text-red-500">*</span>
              </label>
              <textarea
                id="notes"
                required
                rows={3}
                maxLength={VALIDATION_LIMITS.notes.max}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Jelaskan keperluan kunjungan Anda secara singkat dan jelas"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-[#0B1E40] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/30 focus:border-[#1D63FF] transition-shadow resize-none"
              />
              <p className="text-[11px] text-slate-400 mt-1 text-right tabular-nums">
                {notes.length}/{VALIDATION_LIMITS.notes.max}
              </p>
            </div>

            {/* 10. Foto Pengunjung (Opsional) */}
            <div className="sm:col-span-2 pt-2 border-t border-slate-200/80">
              <p className="text-sm font-semibold text-[#0B1E40] mb-1">
                10. Foto Pengunjung <span className="text-xs font-normal text-slate-500">(Opsional)</span>
              </p>
              <p className="text-xs text-slate-500 mb-3">
                Ambil foto langsung melalui kamera atau unggah berkas foto dari perangkat Anda.
              </p>

              <div className="flex flex-wrap gap-3">
                {!cameraOpen && (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1E40] text-white text-xs sm:text-sm font-semibold hover:bg-[#112A58] transition-colors cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-[#F5C518]" />
                    Buka Kamera
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-[#0B1E40] text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Upload Foto
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />

                {photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl(null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-red-600 hover:bg-red-50 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Hapus Foto
                  </button>
                )}
              </div>

              {cameraError && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 mt-3">
                  {cameraError}
                </p>
              )}

              {cameraOpen && (
                <div className="mt-4 rounded-2xl overflow-hidden bg-[#050F24] border border-slate-300 max-w-md">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full aspect-[4/3] object-cover"
                  />
                  <div className="p-3 flex items-center justify-center gap-3 bg-[#0B1E40]">
                    <button
                      type="button"
                      onClick={capturePhoto}
                      className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#F5C518] text-[#0B1E40] text-sm font-bold hover:bg-[#D9A406] transition-colors cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      Ambil Foto
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      Tutup
                    </button>
                  </div>
                </div>
              )}

              {photoDataUrl && !cameraOpen && (
                <div className="mt-4 flex items-center gap-4">
                  <img
                    src={photoDataUrl}
                    alt="Pratinjau foto pengunjung"
                    className="w-24 h-24 rounded-2xl object-cover border border-slate-200 shadow-sm"
                  />
                  <div className="text-xs text-slate-600">
                    <p className="font-semibold text-emerald-700">
                      Foto siap disertakan
                    </p>
                    <p className="mt-0.5">
                      Gambar telah dikompresi secara otomatis agar tersimpan cepat dan aman.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Submit Row */}
          <div className="pt-4 border-t border-slate-200/80 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={resetForm}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reset Formulir
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-[#1D63FF] hover:bg-[#154FD1] disabled:bg-slate-400 text-white font-display font-bold text-base shadow-md shadow-[#1D63FF]/25 transition-all cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                'SIMPAN KUNJUNGAN'
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
