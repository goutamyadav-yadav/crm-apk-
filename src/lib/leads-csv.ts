import Papa from 'papaparse';
import type { ImportRow } from './leads-types';

const CSV_HEADER_MAP: Record<string, keyof ImportRow> = {
  phone: 'phone',
  'phone number': 'phone',
  contact: 'phone',
  'contact number': 'phone',
  'contact no': 'phone',
  mobile: 'phone',
  'mobile number': 'phone',
  name: 'name',
  'full name': 'name',
  email: 'email',
  'email address': 'email',
  company: 'companyName',
  'company name': 'companyName',
  organization: 'companyName',
  source: 'source',
  'lead source': 'source',
  remarks: 'remarks',
  notes: 'remarks',
  comment: 'remarks',
  comments: 'remarks',
};

function normalizeHeader(h: string): keyof ImportRow | null {
  const k = h.trim().toLowerCase().replace(/[_-]+/g, ' ');
  return CSV_HEADER_MAP[k] ?? null;
}

function rowsFromCsv(
  data: Array<Record<string, string>>,
  headers: string[],
): ImportRow[] {
  const headerToField = new Map<string, keyof ImportRow>();
  for (const h of headers) {
    const field = normalizeHeader(h);
    if (field) headerToField.set(h, field);
  }
  return data.map((raw) => {
    const out: ImportRow = { phone: '' };
    headerToField.forEach((field, csvKey) => {
      const v = (raw[csvKey] ?? '').toString().trim();
      if (v) (out as Record<string, string>)[field] = v;
    });
    return out;
  });
}

export function parseLeadsCsvFile(text: string): Promise<ImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(text, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (h) => h.trim(),
      complete: (res) => {
        const headers = (res.meta.fields ?? []).filter(Boolean);
        const knownFields = new Set(
          headers
            .map((h) => normalizeHeader(h))
            .filter((x): x is keyof ImportRow => !!x),
        );
        if (!knownFields.has('phone')) {
          reject(
            new Error(
              'CSV must include a Phone (or Contact Number / Mobile) column.',
            ),
          );
          return;
        }
        const rows = rowsFromCsv(res.data, headers).filter(
          (r) => r.phone.trim() !== '',
        );
        if (rows.length === 0) {
          reject(new Error('No rows with a phone number were found in the file.'));
          return;
        }
        if (rows.length > 2000) {
          reject(
            new Error(
              `Too many rows (${rows.length}). Maximum is 2000 per import.`,
            ),
          );
          return;
        }
        resolve(rows);
      },
      error: (err) => reject(err),
    });
  });
}

export const LEADS_CSV_TEMPLATE =
  'phone,name,email,company,source,remarks\n' +
  '+919876500001,Neha Kapoor,neha@example.com,Brightwave Retail,Website,Interested in pricing\n' +
  '+919876500002,,arjun@example.com,,LinkedIn,\n';
