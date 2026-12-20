const ORDER_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Generates a readable mock order ID, e.g. NIMBU-7K2M9Q. */
export function generateOrderId(): string {
  let suffix = '';
  try {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    for (const byte of bytes) suffix += ORDER_ALPHABET[byte % ORDER_ALPHABET.length];
  } catch {
    for (let i = 0; i < 6; i += 1) {
      suffix += ORDER_ALPHABET[Math.floor(Math.random() * ORDER_ALPHABET.length)];
    }
  }
  return `NIMBU-${suffix}`;
}

export function generateAddressId(): string {
  return `addr-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`;
}

/** Copies text using the async clipboard API with a legacy fallback. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path below.
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}
