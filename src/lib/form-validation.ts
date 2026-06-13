import {
  formatPhoneE164,
  getCountryByDial,
  isValidPhoneForCountry,
  parseStoredPhone,
  phoneValidationMessage,
} from './phone-countries';

export type PhoneFieldValue = {
  countryDial: string;
  nationalNumber: string;
};

export const MAX_FULL_NAME_LENGTH = 50;

const NAME_CHARS =
  'a-zA-Z\u00C0-\u024F\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0B00-\u0B7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F';
const NAME_ALLOWED_RE = new RegExp(`^[${NAME_CHARS}\\s.'-]+$`);
const NAME_STRIP_RE = new RegExp(`[^${NAME_CHARS}\\s.'-]`, 'g');

export function normalizeFullNameInput(value: string): string {
  return value.replace(NAME_STRIP_RE, '').slice(0, MAX_FULL_NAME_LENGTH);
}

export function validateFullName(name: string): string | null {
  const v = name.trim();
  if (!v) return 'Full name is required.';
  if (v.length < 2) return 'Name must be at least 2 characters.';
  if (v.length > MAX_FULL_NAME_LENGTH) {
    return `Name cannot exceed ${MAX_FULL_NAME_LENGTH} characters.`;
  }
  if (!NAME_ALLOWED_RE.test(v)) {
    return "Name can only contain letters, spaces, and . ' -";
  }
  return null;
}

export function validatePhoneField(
  phone: PhoneFieldValue,
  required = true,
): string | null {
  const national = phone.nationalNumber.replace(/\D/g, '');
  if (!national) {
    return required ? 'Mobile number is required.' : null;
  }
  if (!isValidPhoneForCountry(phone.countryDial, national)) {
    return `Enter ${phoneValidationMessage(phone.countryDial)}.`;
  }
  return null;
}

export function normalizePhoneForStorage(phone: PhoneFieldValue): string {
  return formatPhoneE164(phone.countryDial, phone.nationalNumber);
}

export function validateCompanyName(name: string): string | null {
  const v = name.trim();
  if (!v) return null;
  if (v.length < 2) return 'Company name must be at least 2 characters.';
  return null;
}

export function validateEmail(email: string): string | null {
  const v = email.trim();
  if (!v) return 'Email is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(v)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validateEmailOptional(email: string): string | null {
  const v = email.trim();
  if (!v) return null;
  return validateEmail(v);
}

export function phoneFromStored(stored: string): PhoneFieldValue {
  const parsed = parseStoredPhone(stored);
  return {
    countryDial: parsed.countryDial,
    nationalNumber: parsed.national,
  };
}

export function validateLeadFormFields(fields: {
  name: string;
  phone: PhoneFieldValue;
  email: string;
  companyName?: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = fields.name.trim();
  const email = fields.email.trim();
  const company = fields.companyName?.trim() ?? '';

  if (name) {
    const nameErr = validateFullName(name);
    if (nameErr) errors.name = nameErr;
  }

  const national = fields.phone.nationalNumber.replace(/\D/g, '');
  if (national) {
    const phoneErr = validatePhoneField(fields.phone, true);
    if (phoneErr) errors.phone = phoneErr;
  }

  if (email) {
    const emailErr = validateEmailOptional(email);
    if (emailErr) errors.email = emailErr;
  }

  if (company) {
    const companyErr = validateCompanyName(company);
    if (companyErr) errors.companyName = companyErr;
  }

  const hasValidPhone =
    national &&
    !errors.phone &&
    isValidPhoneForCountry(fields.phone.countryDial, national);

  if (!name && !hasValidPhone) {
    errors._form = 'Enter at least a name or a valid mobile number.';
  } else if (!hasValidPhone && name && !errors.name) {
    errors.phone = 'A valid mobile number is required to save this lead.';
  }

  return errors;
}

export function validateLeadEditFormFields(fields: {
  name: string;
  phone: PhoneFieldValue;
  email: string;
  companyName?: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = fields.name.trim();
  const email = fields.email.trim();
  const company = fields.companyName?.trim() ?? '';

  if (name) {
    const nameErr = validateFullName(name);
    if (nameErr) errors.name = nameErr;
  }

  const phoneErr = validatePhoneField(fields.phone, true);
  if (phoneErr) errors.phone = phoneErr;

  if (email) {
    const emailErr = validateEmailOptional(email);
    if (emailErr) errors.email = emailErr;
  }

  if (company) {
    const companyErr = validateCompanyName(company);
    if (companyErr) errors.companyName = companyErr;
  }

  return errors;
}

export function prepareLeadPayload(fields: {
  name: string;
  phone: PhoneFieldValue;
  email: string;
  companyName?: string;
}) {
  const name = fields.name.trim().replace(/\s+/g, ' ');
  const phone = normalizePhoneForStorage(fields.phone);
  return {
    name: name || phone || 'Lead',
    phone,
    email: fields.email.trim() || undefined,
    companyName: fields.companyName?.trim() || undefined,
  };
}

export function validateLoginForm(fields: {
  email: string;
  password: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const emailErr = validateEmail(fields.email);
  if (emailErr) errors.email = emailErr;
  if (!fields.password.trim()) {
    errors.password = 'Password is required.';
  } else if (fields.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  return errors;
}

export function validateForgotPasswordEmailForm(
  email: string,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const emailErr = validateEmail(email);
  if (emailErr) errors.email = emailErr;
  return errors;
}

export function validatePhoneFieldOptional(phone: PhoneFieldValue): string | null {
  if (!phone.nationalNumber.replace(/\D/g, '')) return null;
  return validatePhoneField(phone, true);
}

export function validateEmployeeCreateForm(fields: {
  fullName: string;
  email: string;
  password: string;
  phone?: PhoneFieldValue;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const nameErr = validateFullName(fields.fullName);
  if (nameErr) errors.fullName = nameErr;

  const emailErr = validateEmail(fields.email);
  if (emailErr) errors.email = emailErr;

  if (!fields.password.trim()) {
    errors.password = 'Password is required.';
  } else if (fields.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  if (fields.phone?.nationalNumber.replace(/\D/g, '')) {
    const mobileErr = validatePhoneFieldOptional(fields.phone);
    if (mobileErr) errors.mobile = mobileErr;
  }

  return errors;
}

export function validateEmployeeEditForm(fields: {
  fullName: string;
  phone?: PhoneFieldValue;
  newPassword?: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const nameErr = validateFullName(fields.fullName);
  if (nameErr) errors.fullName = nameErr;

  if (fields.phone?.nationalNumber.replace(/\D/g, '')) {
    const mobileErr = validatePhoneFieldOptional(fields.phone);
    if (mobileErr) errors.mobile = mobileErr;
  }

  if (fields.newPassword?.trim() && fields.newPassword.length < 6) {
    errors.newPassword = 'Password must be at least 6 characters.';
  }

  return errors;
}

export function validateCallLogFormFields(fields: {
  phone: PhoneFieldValue;
  contactName?: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const phoneErr = validatePhoneField(fields.phone, true);
  if (phoneErr) errors.phone = phoneErr;

  const contact = fields.contactName?.trim() ?? '';
  if (contact) {
    const nameErr = validateFullName(contact);
    if (nameErr) errors.contactName = nameErr;
  }

  return errors;
}

export function validateForgotPasswordResetForm(fields: {
  otp: string;
  password: string;
  confirmPassword: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const otp = fields.otp.replace(/\D/g, '');
  if (!otp) {
    errors.otp = 'Verification code is required.';
  } else if (otp.length !== 6) {
    errors.otp = 'Enter the 6-digit code from your email.';
  }
  if (!fields.password.trim()) {
    errors.password = 'Password is required.';
  } else if (fields.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  if (!fields.confirmPassword.trim()) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (fields.password !== fields.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}
