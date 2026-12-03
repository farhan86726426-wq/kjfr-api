import * as crypto from 'crypto';

/**
 * Generate a URL-safe unique slug from an input title.
 * Falls back to a short random suffix if input contains only non-ASCII characters (e.g. Bengali only).
 */
export function generateSlug(input: string): string {
  const asciiBase = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const suffix = crypto.randomBytes(3).toString('hex');
  if (!asciiBase) {
    return `item-${suffix}`;
  }
  return `${asciiBase.slice(0, 80)}-${suffix}`;
}
