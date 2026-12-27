import { describe, it, expect } from 'vitest';
import { isEarlyAccess } from './earlyAccess';
import { scanMerchantState } from '@/constants/merchants';

describe('isEarlyAccess', () => {
  it('matches only the listed accounts, ignoring case and spaces', () => {
    const list = 'a@example.com, B@Example.com';
    expect(isEarlyAccess('A@example.com', list)).toBe(true);
    expect(isEarlyAccess('b@example.com', list)).toBe(true);
    expect(isEarlyAccess('c@example.com', list)).toBe(false);
    expect(isEarlyAccess('a@example.co', list)).toBe(false);
  });

  it('lets nobody in when the list or the email is missing', () => {
    expect(isEarlyAccess('a@example.com', undefined)).toBe(false);
    expect(isEarlyAccess('a@example.com', '')).toBe(false);
    expect(isEarlyAccess('', ',')).toBe(false);
    expect(isEarlyAccess(null, 'a@example.com')).toBe(false);
  });
});

describe('scanMerchantState', () => {
  it('opens FamilyMart for early access only, and never changes 7-11', () => {
    expect(scanMerchantState('全家', false)).toBe('soon');
    expect(scanMerchantState('全家', true)).toBe('testing');
    expect(scanMerchantState('7-11', false)).toBe('open');
    expect(scanMerchantState('7-11', true)).toBe('open');
  });
});
