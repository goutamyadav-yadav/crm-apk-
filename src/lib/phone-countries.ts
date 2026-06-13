export type PhoneCountry = {
  code: string;
  name: string;
  dial: string;
  digits: number;
};

export const PHONE_COUNTRIES: PhoneCountry[] = [
  { code: 'IN', name: 'India', dial: '+91', digits: 10 },
  { code: 'US', name: 'United States', dial: '+1', digits: 10 },
  { code: 'CA', name: 'Canada', dial: '+1', digits: 10 },
  { code: 'GB', name: 'United Kingdom', dial: '+44', digits: 10 },
  { code: 'AE', name: 'UAE', dial: '+971', digits: 9 },
  { code: 'AU', name: 'Australia', dial: '+61', digits: 9 },
  { code: 'BD', name: 'Bangladesh', dial: '+880', digits: 10 },
  { code: 'CN', name: 'China', dial: '+86', digits: 11 },
  { code: 'DE', name: 'Germany', dial: '+49', digits: 11 },
  { code: 'FR', name: 'France', dial: '+33', digits: 9 },
  { code: 'HK', name: 'Hong Kong', dial: '+852', digits: 8 },
  { code: 'ID', name: 'Indonesia', dial: '+62', digits: 10 },
  { code: 'IT', name: 'Italy', dial: '+39', digits: 10 },
  { code: 'JP', name: 'Japan', dial: '+81', digits: 10 },
  { code: 'MY', name: 'Malaysia', dial: '+60', digits: 9 },
  { code: 'NP', name: 'Nepal', dial: '+977', digits: 10 },
  { code: 'NL', name: 'Netherlands', dial: '+31', digits: 9 },
  { code: 'NZ', name: 'New Zealand', dial: '+64', digits: 9 },
  { code: 'PH', name: 'Philippines', dial: '+63', digits: 10 },
  { code: 'PK', name: 'Pakistan', dial: '+92', digits: 10 },
  { code: 'QA', name: 'Qatar', dial: '+974', digits: 8 },
  { code: 'SA', name: 'Saudi Arabia', dial: '+966', digits: 9 },
  { code: 'SG', name: 'Singapore', dial: '+65', digits: 8 },
  { code: 'LK', name: 'Sri Lanka', dial: '+94', digits: 9 },
  { code: 'ZA', name: 'South Africa', dial: '+27', digits: 9 },
  { code: 'KR', name: 'South Korea', dial: '+82', digits: 10 },
  { code: 'ES', name: 'Spain', dial: '+34', digits: 9 },
  { code: 'TH', name: 'Thailand', dial: '+66', digits: 9 },
  { code: 'TR', name: 'Turkey', dial: '+90', digits: 10 },
  { code: 'VN', name: 'Vietnam', dial: '+84', digits: 9 },
];

export const DEFAULT_PHONE_COUNTRY = PHONE_COUNTRIES[0];

const BY_DIAL_DESC = [...PHONE_COUNTRIES].sort(
  (a, b) => b.dial.length - a.dial.length,
);

export function getCountryByDial(dial: string): PhoneCountry {
  return PHONE_COUNTRIES.find((c) => c.dial === dial) ?? DEFAULT_PHONE_COUNTRY;
}

export function normalizeNationalNumber(
  value: string,
  country: PhoneCountry,
): string {
  return value.replace(/\D/g, '').slice(0, country.digits);
}

export function formatPhoneE164(countryDial: string, national: string): string {
  const country = getCountryByDial(countryDial);
  const digits = national.replace(/\D/g, '');
  return `${country.dial}${digits}`;
}

export function parseStoredPhone(stored: string): {
  countryDial: string;
  national: string;
} {
  const raw = (stored ?? '').trim().replace(/[\s-]/g, '');
  if (!raw) {
    return { countryDial: DEFAULT_PHONE_COUNTRY.dial, national: '' };
  }

  const withPlus = raw.startsWith('+') ? raw : `+${raw.replace(/\D/g, '')}`;

  for (const c of BY_DIAL_DESC) {
    if (withPlus.startsWith(c.dial)) {
      return {
        countryDial: c.dial,
        national: withPlus.slice(c.dial.length).replace(/\D/g, ''),
      };
    }
  }

  const digitsOnly = raw.replace(/\D/g, '');
  if (digitsOnly.length === DEFAULT_PHONE_COUNTRY.digits) {
    return { countryDial: DEFAULT_PHONE_COUNTRY.dial, national: digitsOnly };
  }

  return { countryDial: DEFAULT_PHONE_COUNTRY.dial, national: digitsOnly };
}

export function isValidStoredPhone(stored: string): boolean {
  const { countryDial, national } = parseStoredPhone(stored);
  return isValidPhoneForCountry(countryDial, national);
}

export function isValidPhoneForCountry(
  countryDial: string,
  national: string,
): boolean {
  const country = getCountryByDial(countryDial);
  const digits = national.replace(/\D/g, '');
  return digits.length === country.digits && /^\d+$/.test(digits);
}

export function phoneValidationMessage(countryDial: string): string {
  const c = getCountryByDial(countryDial);
  return `${c.digits} digits for ${c.name} (${c.dial})`;
}
