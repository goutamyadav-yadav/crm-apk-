import {
  normalizePhoneForStorage,
  phoneFromStored,
  type PhoneFieldValue,
} from './form-validation';
import type { TeamEmployee } from './team-types';

export function normalizeEmployeeMobile(stored?: string): string {
  if (!stored?.trim()) return '';
  return normalizePhoneForStorage(phoneFromStored(stored));
}

export function findLocalEmployeeDuplicate(
  rows: TeamEmployee[],
  email: string,
  mobileStored?: string,
  excludeId?: string,
): { banner: string; fieldErrors: Record<string, string> } | null {
  const emailNorm = email.trim().toLowerCase();
  const mobileNorm = mobileStored?.trim() ?? '';
  for (const row of rows) {
    if (excludeId && row._id === excludeId) continue;
    if (row.email.toLowerCase() === emailNorm) {
      const msg = 'This email is already used by an employee on your team.';
      return { banner: msg, fieldErrors: { email: msg } };
    }
    if (mobileNorm && row.mobile) {
      if (normalizeEmployeeMobile(row.mobile) === mobileNorm) {
        const msg =
          'This mobile number is already used by an employee on your team.';
        return { banner: msg, fieldErrors: { mobile: msg } };
      }
    }
  }
  return null;
}

export function mapEmployeeApiError(message: string): {
  banner: string;
  fieldErrors: Record<string, string>;
} {
  const lower = message.toLowerCase();
  const fieldErrors: Record<string, string> = {};
  const emailConflict =
    lower.includes('email') &&
    (lower.includes('already') ||
      lower.includes('registered') ||
      lower.includes('used') ||
      lower.includes('duplicate'));
  const mobileConflict =
    (lower.includes('mobile') ||
      lower.includes('phone') ||
      lower.includes('contact')) &&
    (lower.includes('already') ||
      lower.includes('registered') ||
      lower.includes('used') ||
      lower.includes('duplicate'));

  if (emailConflict) {
    fieldErrors.email = message;
    return { banner: message, fieldErrors };
  }
  if (mobileConflict) {
    fieldErrors.mobile = message;
    return { banner: message, fieldErrors };
  }
  if (lower.includes('already in use')) {
    return { banner: message, fieldErrors };
  }
  if (
    lower.includes('duplicate') ||
    lower.includes('in use') ||
    lower.includes('e11000')
  ) {
    if (lower.includes('email')) fieldErrors.email = message;
    else if (
      lower.includes('mobile') ||
      lower.includes('phone') ||
      lower.includes('contact')
    ) {
      fieldErrors.mobile = message;
    }
    return { banner: message, fieldErrors };
  }
  return { banner: message, fieldErrors };
}

export function companyRoleIdFromEmployee(emp: TeamEmployee): string {
  if (typeof emp.companyRoleId === 'object' && emp.companyRoleId) {
    return emp.companyRoleId._id;
  }
  return emp.companyRoleId ?? '';
}
