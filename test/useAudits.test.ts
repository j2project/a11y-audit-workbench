import { describe, expect, it } from 'vitest';
import { trim } from '../src/useAudits';
import type { Held } from '../src/useAudits';
import { audit, fine } from './make';

const held = (id: string, answers: Held['answers'] = {}): Held => ({
  audit: audit({ id }),
  answers,
  html: '',
});
const ids = (list: readonly Held[]) => list.map((h) => h.audit.id).join('');
const many = (names: string, isSigned: (id: string) => boolean) =>
  names.split('').map((id) => held(id, isSigned(id) ? { '1.1.1': fine } : {}));

describe('how many audits stay', () => {
  it('keeps six, and lets the oldest go', () => {
    expect(ids(trim(many('abcdef', () => false)))).toBe('abcdef');
    expect(ids(trim(many('abcdefg', () => false)))).toBe('bcdefg');
  });

  it('lets one without answers go first, because somebody spent time on the others', () =>
    expect(ids(trim(many('abcdefg', (id) => id < 'c')))).toBe('abdefg'));

  it('never lets the new one go', () =>
    expect(ids(trim(many('abcdefg', (id) => id < 'g')))).toBe('bcdefg'));
});
