import { describe, expect, it } from 'vitest';
import { formatStoreDate } from './format-date';

describe('formatStoreDate', () => {
  it('formats ISO timestamps as a readable UTC date', () => {
    expect(formatStoreDate('2026-12-20T10:15:00.000Z', 'en-GB')).toBe('20 December 2026');
  });

  it('supports another store locale', () => {
    expect(formatStoreDate('2026-12-20T10:15:00.000Z', 'en-US')).toBe('December 20, 2026');
  });

  it('returns an empty string for missing or invalid values', () => {
    expect(formatStoreDate('', 'en-GB')).toBe('');
    expect(formatStoreDate('not-a-date', 'en-GB')).toBe('');
  });
});
