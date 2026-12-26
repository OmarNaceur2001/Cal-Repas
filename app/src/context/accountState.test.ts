import { describe, expect, it } from 'vitest';
import { didAuthenticatedAccountChange } from './accountState';

describe('authenticated account isolation', () => {
  it('detects a switch from in-memory state even when the persisted id is missing', () => {
    expect(didAuthenticatedAccountChange('account-a', null, 'account-b')).toBe(true);
  });

  it('detects a switch from persisted state after a reload', () => {
    expect(didAuthenticatedAccountChange(null, 'account-a', 'account-b')).toBe(true);
  });

  it('keeps the current account when its ids match', () => {
    expect(didAuthenticatedAccountChange('account-a', 'account-a', 'account-a')).toBe(false);
  });

  it('does not treat the first authenticated account as a switch', () => {
    expect(didAuthenticatedAccountChange(null, null, 'account-a')).toBe(false);
  });
});
