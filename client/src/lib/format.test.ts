import { describe, expect, it } from 'vitest';
import { formatCurrency, formatFileSize, getInitials } from './format';

describe('format helpers', () => {
  it('formats USD currency cleanly', () => {
    expect(formatCurrency(1500)).toBe('$1,500');
    expect(formatCurrency(0)).toBe('$0');
  });

  it('extracts initials from full names', () => {
    expect(getInitials('Rajagopal S')).toBe('RS');
    expect(getInitials('')).toBe('FW');
  });

  it('formats human-readable file sizes', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
  });
});
