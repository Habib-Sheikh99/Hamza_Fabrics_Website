/**
 * Builds a WhatsApp click-to-chat URL.
 * The phone number is reduced to digits only, and the message is URL-encoded.
 */
export function buildWhatsAppUrl(phoneNumber: string, message?: string): string {
  const digitsOnly = phoneNumber.replace(/\D/g, "");
  const baseUrl = `https://wa.me/${digitsOnly}`;

  if (!message) {
    return baseUrl;
  }

  return `${baseUrl}?text=${encodeURIComponent(message)}`;
}
