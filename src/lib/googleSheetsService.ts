import { SchoolSettings, VisitRecord } from '../types/guestbook';
import { VISIT_STATUS_META } from './constants';
import { buildCategoryRecap } from './exportService';
import { formatIndonesianDateTime } from './helpers';

export const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'] as const;

export interface SpreadsheetMeta {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  sheets: Array<{ sheetId: number; title: string }>;
}

export interface CreatedSpreadsheetResult {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  rowCount: number;
}

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// Keep Google Sheets OAuth access token strictly in memory (never localStorage/sessionStorage)
let cachedSheetsAccessToken: string | null = null;

export function setSheetsAccessToken(token: string | null): void {
  cachedSheetsAccessToken = token;
}

export function getSheetsAccessToken(): string | null {
  return cachedSheetsAccessToken;
}

export function parseSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  if (/^[a-zA-Z0-9-_]{20,80}$/.test(trimmed)) return trimmed;
  return null;
}

function buildVisitRows(
  visits: VisitRecord[],
  settings: SchoolSettings,
  periodLabel: string
): (string | number)[][] {
  const header = [
    'No',
    'No. Antrean',
    'ID Kunjungan',
    'Tanggal',
    'Waktu Kunjungan',
    'Nama Lengkap',
    'No. WhatsApp / Telepon',
    'Asal Instansi / Lembaga',
    'Alamat',
    'Jenis Kelamin',
    'Kategori Pengunjung',
    'Tujuan Kunjungan',
    'Menemui',
    'Keperluan Detail',
    'Status',
    'Catatan Petugas',
  ];

  const metaRows: (string | number)[][] = [
    [`BUKU TAMU DIGITAL — ${settings.schoolName.toUpperCase()}`],
    [`Periode: ${periodLabel} | Total Kunjungan: ${visits.length} | Diperbarui: ${formatIndonesianDateTime(new Date())}`],
    [],
    header,
  ];

  const dataRows = visits.map((v, idx) => [
    idx + 1,
    v.queueNumber,
    v.id,
    v.dateKey,
    formatIndonesianDateTime(v.createdAt || v.dateKey),
    v.fullName,
    `'${v.phone}`, // preserve leading zero in Google Sheets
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

  return [...metaRows, ...dataRows];
}

function buildRecapRows(
  visits: VisitRecord[],
  settings: SchoolSettings,
  periodLabel: string
): (string | number)[][] {
  const recap = buildCategoryRecap(visits);
  return [
    [`REKAPITULASI PENGUNJUNG — ${settings.schoolName.toUpperCase()}`],
    [`Periode: ${periodLabel} | Total Kunjungan: ${visits.length}`],
    [],
    ['No', 'Kategori Pengunjung', 'Jumlah Kunjungan', 'Persentase'],
    ...recap.map((r, idx) => [idx + 1, r.category, r.count, r.percentage]),
  ];
}

async function sheetsFetch<T>(
  url: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let msg = `Permintaan ke Google Sheets gagal (HTTP ${res.status}).`;
    try {
      const data = await res.json();
      if (data?.error?.message) {
        msg = data.error.message;
      }
    } catch {
      // ignore json parse failure
    }
    throw new SheetsApiError(msg, res.status);
  }
  return (await res.json()) as T;
}

export async function fetchSpreadsheetMeta(
  spreadsheetId: string,
  accessToken: string
): Promise<SpreadsheetMeta> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title)`;

  const data = await sheetsFetch<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties: { title: string };
    sheets: Array<{ properties: { sheetId: number; title: string } }>;
  }>(url, accessToken);

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties.title,
    spreadsheetUrl: data.spreadsheetUrl,
    sheets: (data.sheets || []).map((s) => ({
      sheetId: s.properties.sheetId,
      title: s.properties.title,
    })),
  };
}

export async function createGuestbookSpreadsheet(
  visits: VisitRecord[],
  settings: SchoolSettings,
  periodLabel: string,
  customTitle: string,
  accessToken: string
): Promise<CreatedSpreadsheetResult> {
  const title =
    customTitle.trim() ||
    `Buku Tamu Digital ${settings.schoolName} (${periodLabel})`;

  // Step 1: Create spreadsheet with two dedicated tabs
  const created = await sheetsFetch<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties: { title: string };
    sheets: Array<{ properties: { sheetId: number; title: string } }>;
  }>('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title, locale: 'id_ID' },
      sheets: [
        {
          properties: {
            sheetId: 1,
            title: 'Data Kunjungan',
            gridProperties: { frozenRowCount: 4, rowCount: Math.max(visits.length + 10, 50), columnCount: 16 },
          },
        },
        {
          properties: {
            sheetId: 2,
            title: 'Rekap Kategori',
            gridProperties: { frozenRowCount: 4, rowCount: 40, columnCount: 4 },
          },
        },
      ],
    }),
  });

  const visitValues = buildVisitRows(visits, settings, periodLabel);
  const recapValues = buildRecapRows(visits, settings, periodLabel);

  // Step 2: Populate values via batchUpdate
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${created.spreadsheetId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          {
            range: "'Data Kunjungan'!A1",
            values: visitValues,
          },
          {
            range: "'Rekap Kategori'!A1",
            values: recapValues,
          },
        ],
      }),
    }
  );

  // Step 3: Apply clean institutional Navy & Gold styling
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${created.spreadsheetId}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: { sheetId: 1, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 16 },
              cell: {
                userEnteredFormat: {
                  textFormat: { bold: true, fontSize: 13, foregroundColor: { red: 0.043, green: 0.118, blue: 0.251 } },
                },
              },
              fields: 'userEnteredFormat.textFormat',
            },
          },
          {
            repeatCell: {
              range: { sheetId: 1, startRowIndex: 3, endRowIndex: 4, startColumnIndex: 0, endColumnIndex: 16 },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.043, green: 0.118, blue: 0.251 },
                  textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } },
                  horizontalAlignment: 'CENTER',
                  verticalAlignment: 'MIDDLE',
                },
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment)',
            },
          },
          {
            repeatCell: {
              range: { sheetId: 2, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 4 },
              cell: {
                userEnteredFormat: {
                  textFormat: { bold: true, fontSize: 12, foregroundColor: { red: 0.043, green: 0.118, blue: 0.251 } },
                },
              },
              fields: 'userEnteredFormat.textFormat',
            },
          },
          {
            repeatCell: {
              range: { sheetId: 2, startRowIndex: 3, endRowIndex: 4, startColumnIndex: 0, endColumnIndex: 4 },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.114, green: 0.388, blue: 1 },
                  textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } },
                  horizontalAlignment: 'CENTER',
                },
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment)',
            },
          },
          {
            autoResizeDimensions: {
              dimensions: { sheetId: 1, dimension: 'COLUMNS', startIndex: 0, endIndex: 16 },
            },
          },
          {
            autoResizeDimensions: {
              dimensions: { sheetId: 2, dimension: 'COLUMNS', startIndex: 0, endIndex: 4 },
            },
          },
        ],
      }),
    }
  );

  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl,
    title: created.properties.title,
    rowCount: visits.length,
  };
}

export async function syncToExistingSpreadsheet(
  spreadsheetId: string,
  targetSheetTitle: string,
  visits: VisitRecord[],
  settings: SchoolSettings,
  periodLabel: string,
  accessToken: string
): Promise<{ spreadsheetUrl: string; rowCount: number }> {
  const safeRange = `'${targetSheetTitle.replace(/'/g, "''")}'!A1:Z`;

  // Clear existing range first so stale rows don't remain
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(safeRange)}:clear`,
    accessToken,
    { method: 'POST', body: JSON.stringify({}) }
  );

  const values = buildVisitRows(visits, settings, periodLabel);
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`'${targetSheetTitle.replace(/'/g, "''")}'!A1`)}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({ values }),
    }
  );

  return {
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    rowCount: visits.length,
  };
}
