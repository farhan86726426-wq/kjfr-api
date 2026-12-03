import { isValidSafeUrl } from './is-safe-url.validator';

describe('Safe URL Validator', () => {
  it('accepts valid https and http URLs', () => {
    expect(isValidSafeUrl('https://cdn.example.org/hero/img.png')).toBe(true);
    expect(isValidSafeUrl('http://localhost:3000/donate')).toBe(true);
  });

  it('accepts safe relative paths when allowRelative is true and rejects protocol-relative //', () => {
    expect(isValidSafeUrl('/donate', { allowRelative: true })).toBe(true);
    expect(isValidSafeUrl('//evil.com/phish', { allowRelative: true })).toBe(
      false,
    );
    expect(isValidSafeUrl('/donate', { allowRelative: false })).toBe(false);
  });

  it('rejects javascript:, data:, vbscript:, and file: URIs', () => {
    expect(isValidSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isValidSafeUrl('JAVASCRIPT:alert(1)')).toBe(false);
    expect(isValidSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(
      false,
    );
    expect(isValidSafeUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isValidSafeUrl('file:///etc/passwd')).toBe(false);
  });
});
