import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { Timestamp } from 'firebase/firestore';

export function getDateKey(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

export function getMonthKey(date: Date = new Date()): string {
  return format(date, 'yyyy-MM');
}

export function formatQueueNumber(seq: number): string {
  return `A-${String(seq).padStart(3, '0')}`;
}

export function normalizePhoneKey(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  const trimmed = digits.startsWith('62') ? '0' + digits.slice(2) : digits;
  const safe = trimmed.slice(0, 20) || 'guest';
  return `v_${safe}`;
}

export function safeEmailKey(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function toDate(value?: Timestamp | Date | string | number | null): Date {
  if (!value) return new Date();
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function formatIndonesianDate(
  value?: Timestamp | Date | string | null,
  pattern = 'EEEE, d MMMM yyyy'
): string {
  return format(toDate(value), pattern, { locale: idLocale });
}

export function formatIndonesianDateTime(
  value?: Timestamp | Date | string | null
): string {
  return format(toDate(value), 'd MMM yyyy, HH:mm', { locale: idLocale }) + ' WIB';
}

export function formatClockWib(date: Date): string {
  return format(date, 'HH:mm:ss');
}

export function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

/**
 * Compress a photo (from camera stream or file upload) into a compact JPEG
 * base64 data URL strictly within Firestore blueprint size boundaries.
 */
export async function compressImageToDataUrl(
  source: HTMLVideoElement | HTMLImageElement | File,
  maxSide = 320,
  quality = 0.68
): Promise<string> {
  const canvas = document.createElement('canvas');
  let imgWidth = 0;
  let imgHeight = 0;

  if (source instanceof File) {
    const objectUrl = URL.createObjectURL(source);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
        el.src = objectUrl;
      });
      imgWidth = img.naturalWidth;
      imgHeight = img.naturalHeight;
      const ratio = Math.min(1, maxSide / Math.max(imgWidth, imgHeight));
      canvas.width = Math.max(1, Math.round(imgWidth * ratio));
      canvas.height = Math.max(1, Math.round(imgHeight * ratio));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Kanvas gambar tidak tersedia.');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } else if (source instanceof HTMLVideoElement) {
    imgWidth = source.videoWidth || 640;
    imgHeight = source.videoHeight || 480;
    const ratio = Math.min(1, maxSide / Math.max(imgWidth, imgHeight));
    canvas.width = Math.max(1, Math.round(imgWidth * ratio));
    canvas.height = Math.max(1, Math.round(imgHeight * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Kanvas kamera tidak tersedia.');
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  } else {
    imgWidth = source.naturalWidth;
    imgHeight = source.naturalHeight;
    const ratio = Math.min(1, maxSide / Math.max(imgWidth, imgHeight));
    canvas.width = Math.max(1, Math.round(imgWidth * ratio));
    canvas.height = Math.max(1, Math.round(imgHeight * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Kanvas gambar tidak tersedia.');
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  }

  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  if (dataUrl.length > 72000) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.45);
  }
  if (dataUrl.length > 74500) {
    const smaller = document.createElement('canvas');
    smaller.width = Math.round(canvas.width * 0.7);
    smaller.height = Math.round(canvas.height * 0.7);
    const sCtx = smaller.getContext('2d');
    if (sCtx) {
      sCtx.drawImage(canvas, 0, 0, smaller.width, smaller.height);
      dataUrl = smaller.toDataURL('image/jpeg', 0.42);
    }
  }
  return dataUrl;
}

export function buildWhatsappHref(phone: string, text?: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  const intl = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('62')
      ? digits
      : `62${digits}`;
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${intl}${query}`;
}

export async function imageUrlToDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed converting logo'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}
