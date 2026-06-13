const DEFAULT_WHATSAPP = '919034331890';

export const INTEFAI_SUPPORT_EMAIL = 'solution@intefai.com';
export const INTEFAI_WEBSITE_URL = 'https://intefai.com';
/** Public CRM web app origin for referral invite links */
export const PUBLIC_WEB_ORIGIN = 'https://crm.intefai.com';

function whatsappDigits(raw: string) {
  return raw.replace(/\D/g, '');
}

export function intefaiMailto(subject = 'CRM Recharge') {
  return `mailto:${INTEFAI_SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}

export function intefaiWhatsAppUrl(
  message = 'Hello IntefAI, I need help with CRM recharge or billing.',
) {
  const phone = whatsappDigits(DEFAULT_WHATSAPP);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
