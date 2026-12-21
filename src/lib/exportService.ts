import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { SchoolSettings, VisitRecord } from '../types/guestbook';
import { SCHOOL_ASSETS, VISIT_STATUS_META } from './constants';
import { formatIndonesianDate, formatIndonesianDateTime, imageUrlToDataUrl } from './helpers';

export interface CategoryRecap {
  category: string;
  count: number;
  percentage: string;
}

export function buildCategoryRecap(visits: VisitRecord[]): CategoryRecap[] {
  const total = visits.length;
  const counts = new Map<string, number>();
  for (const v of visits) {
    counts.set(v.categoryName, (counts.get(v.categoryName) || 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category, count]) => ({
      category,
      count,
      percentage: total > 0 ? `${((count / total) * 100).toFixed(1)}%` : '0%',
    }));
}

export function exportVisitsToExcel(
  visits: VisitRecord[],
  settings: SchoolSettings,
  periodLabel: string
): void {
  const recap = buildCategoryRecap(visits);

  const mainRows = visits.map((v, idx) => ({
    No: idx + 1,
    'No. Antrean': v.queueNumber,
    'Waktu Kunjungan': formatIndonesianDateTime(v.createdAt || v.dateKey),
    'Nama Lengkap': v.fullName,
    'No. WhatsApp/Telepon': v.phone,
    'Asal Instansi': v.institution || '-',
    Alamat: v.address,
    'Jenis Kelamin': v.gender,
    Kategori: v.categoryName,
    'Tujuan Kunjungan': v.purposeName,
    'Menemui': v.personToMeet,
    Keperluan: v.notes,
    Status: VISIT_STATUS_META[v.status]?.label || v.status,
  }));

  const recapRows = recap.map((r, idx) => ({
    No: idx + 1,
    'Kategori Pengunjung': r.category,
    'Jumlah Kunjungan': r.count,
    Persentase: r.percentage,
  }));

  const wb = XLSX.utils.book_new();
  const wsData = XLSX.utils.json_to_sheet(mainRows);
  wsData['!cols'] = [
    { wch: 5 },
    { wch: 12 },
    { wch: 22 },
    { wch: 24 },
    { wch: 18 },
    { wch: 22 },
    { wch: 28 },
    { wch: 14 },
    { wch: 22 },
    { wch: 28 },
    { wch: 22 },
    { wch: 36 },
    { wch: 12 },
  ];

  const wsRecap = XLSX.utils.json_to_sheet(recapRows);
  wsRecap['!cols'] = [{ wch: 6 }, { wch: 28 }, { wch: 18 }, { wch: 14 }];

  const infoSheet = XLSX.utils.aoa_to_sheet([
    [settings.foundationName || 'YAYASAN PENDIDIKAN ISLAM CAHAYA QURANI'],
    [settings.schoolName],
    [settings.address],
    [`Telp/WA: ${settings.phone} | Email: ${settings.email || '-'}`],
    [],
    ['LAPORAN BUKU TAMU DIGITAL'],
    [`Periode: ${periodLabel}`],
    [`Total Kunjungan: ${visits.length}`],
    [`Dicetak pada: ${formatIndonesianDateTime(new Date())}`],
  ]);

  XLSX.utils.book_append_sheet(wb, infoSheet, 'Informasi Laporan');
  XLSX.utils.book_append_sheet(wb, wsData, 'Data Kunjungan');
  XLSX.utils.book_append_sheet(wb, wsRecap, 'Rekap Kategori');

  const safePeriod = periodLabel.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  XLSX.writeFile(wb, `Laporan_Buku_Tamu_Cahaya_Qurani_${safePeriod}.xlsx`);
}

function escapeCsvCell(value: string | number): string {
  const text = String(value ?? '');
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function exportVisitsToCsv(
  visits: VisitRecord[],
  periodLabel: string
): void {
  const headers = [
    'No',
    'No. Antrean',
    'ID Kunjungan',
    'Tanggal',
    'Waktu Kunjungan',
    'Nama Lengkap',
    'No. WhatsApp/Telepon',
    'Asal Instansi',
    'Alamat',
    'Jenis Kelamin',
    'Kategori',
    'Tujuan Kunjungan',
    'Menemui',
    'Keperluan',
    'Status',
    'Catatan Petugas',
  ];

  const rows = visits.map((v, idx) => [
    idx + 1,
    v.queueNumber,
    v.id,
    v.dateKey,
    formatIndonesianDateTime(v.createdAt || v.dateKey),
    v.fullName,
    `="${v.phone.replace(/"/g, '')}"`,
    v.institution || '-',
    v.address,
    v.gender,
    v.categoryName,
    v.purposeName,
    v.personToMeet,
    v.notes,
    VISIT_STATUS_META[v.status]?.label || v.status,
    v.adminNotes || '',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safePeriod = periodLabel.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  a.href = url;
  a.download = `Buku_Tamu_Cahaya_Qurani_${safePeriod}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportVisitsToPdf(
  visits: VisitRecord[],
  settings: SchoolSettings,
  periodLabel: string
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const logoDataUrl = await imageUrlToDataUrl(settings.logoUrl || SCHOOL_ASSETS.logo);

  // Official Letterhead (Kop Sekolah)
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'JPEG', 14, 10, 20, 20);
  }

  doc.setTextColor(11, 30, 64);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(
    (settings.foundationName || 'YAYASAN PENDIDIKAN ISLAM CAHAYA QURANI').toUpperCase(),
    pageWidth / 2,
    14,
    { align: 'center' }
  );
  doc.setFontSize(16);
  doc.text(settings.schoolName.toUpperCase(), pageWidth / 2, 20.5, {
    align: 'center',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(settings.address, pageWidth / 2, 25.5, { align: 'center' });
  doc.text(
    `Telp/WhatsApp: ${settings.phone}  |  Email: ${settings.email || '-'}  |  ${settings.website || '-'}`,
    pageWidth / 2,
    29.5,
    { align: 'center' }
  );

  // Double gold & navy horizontal rule
  doc.setDrawColor(11, 30, 64);
  doc.setLineWidth(0.9);
  doc.line(14, 33, pageWidth - 14, 33);
  doc.setDrawColor(217, 164, 6);
  doc.setLineWidth(0.4);
  doc.line(14, 34.4, pageWidth - 14, 34.4);

  // Report title
  doc.setTextColor(11, 30, 64);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('LAPORAN RESMI BUKU TAMU DIGITAL', pageWidth / 2, 41, {
    align: 'center',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Periode: ${periodLabel}  •  Total Kunjungan: ${visits.length} Tamu`, pageWidth / 2, 46, {
    align: 'center',
  });

  // Main table
  autoTable(doc, {
    startY: 50,
    margin: { left: 14, right: 14 },
    head: [
      [
        'No',
        'Antrean',
        'Tanggal / Jam',
        'Nama Lengkap',
        'No. WA / Telp',
        'Instansi',
        'Kategori',
        'Tujuan',
        'Menemui',
        'Status',
      ],
    ],
    body: visits.map((v, idx) => [
      idx + 1,
      v.queueNumber,
      formatIndonesianDateTime(v.createdAt || v.dateKey).replace(' WIB', ''),
      v.fullName,
      v.phone,
      v.institution || '-',
      v.categoryName,
      v.purposeName,
      v.personToMeet,
      VISIT_STATUS_META[v.status]?.label || v.status,
    ]),
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.15,
    },
    headStyles: {
      fillColor: [11, 30, 64],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    alternateRowStyles: {
      fillColor: [246, 248, 252],
    },
  });

  // Recap table below
  const recap = buildCategoryRecap(visits);
  const afterMainY =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY || 90) + 8;

  if (afterMainY < 165) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(11, 30, 64);
    doc.text('Rekapitulasi Pengunjung Berdasarkan Kategori', 14, afterMainY);

    autoTable(doc, {
      startY: afterMainY + 2.5,
      margin: { left: 14 },
      tableWidth: 110,
      head: [['Kategori Pengunjung', 'Jumlah', 'Persentase']],
      body: recap.map((r) => [r.category, r.count, r.percentage]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: {
        fillColor: [29, 99, 255],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
    });
  }

  // Signature block
  const sigY = Math.min(
    Math.max(
      ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY || 120) + 10,
      afterMainY + 6
    ),
    170
  );
  const sigX = pageWidth - 68;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Dicetak: ${formatIndonesianDate(new Date())}`, sigX, sigY);
  doc.text('Mengetahui,', sigX, sigY + 5);
  doc.text('Kepala Sekolah,', sigX, sigY + 9.5);
  doc.setFont('helvetica', 'bold');
  doc.text(
    settings.headmasterName || 'Kepala SDIT/SMPIT Cahaya Qurani',
    sigX,
    sigY + 25
  );
  doc.setFont('helvetica', 'normal');
  if (settings.headmasterNip) {
    doc.text(`NIP/NIY. ${settings.headmasterNip}`, sigX, sigY + 29.5);
  }

  const safePeriod = periodLabel.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  doc.save(`Laporan_Buku_Tamu_Cahaya_Qurani_${safePeriod}.pdf`);
}

export function downloadJsonBackup(
  visits: VisitRecord[],
  settings: SchoolSettings
): void {
  const payload = {
    application: 'Buku Tamu Digital Cahaya Qurani',
    exportedAt: new Date().toISOString(),
    schoolSettings: {
      schoolName: settings.schoolName,
      address: settings.address,
      phone: settings.phone,
      whatsapp: settings.whatsapp,
      email: settings.email,
      website: settings.website,
    },
    totalVisits: visits.length,
    visits: visits.map((v) => ({
      id: v.id,
      queueNumber: v.queueNumber,
      queueSeq: v.queueSeq,
      dateKey: v.dateKey,
      monthKey: v.monthKey,
      fullName: v.fullName,
      phone: v.phone,
      institution: v.institution,
      address: v.address,
      gender: v.gender,
      categoryId: v.categoryId,
      categoryName: v.categoryName,
      purposeId: v.purposeId,
      purposeName: v.purposeName,
      personToMeet: v.personToMeet,
      notes: v.notes,
      status: v.status,
      adminNotes: v.adminNotes || '',
    })),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Backup_Buku_Tamu_Cahaya_Qurani_${new Date()
    .toISOString()
    .slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
