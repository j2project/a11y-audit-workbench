import { describe, expect, it } from 'vitest';
import { nextToGo } from '../src/useAudits';
import type { Held } from '../src/useAudits';
import { audit, fine } from './make';

const held = (id: string, work: Partial<Held> = {}): Held => ({
  audit: audit({ id }),
  number: 1,
  answers: {},
  drafts: {},
  html: '',
  ...work,
});
const many = (names: string, workOn: (id: string) => Partial<Held>) =>
  names.split('').map((id) => held(id, workOn(id)));
const goes = (names: string, workOn: (id: string) => Partial<Held> = () => ({})) =>
  nextToGo(many(names, workOn))?.audit.id;
const signed = { answers: { '1.1.1': fine } };
const begun = (note: string, is: 'problem' | null = null) => ({
  drafts: { '1.1.1': { is, note } },
});

describe('how many audits stay', () => {
  it('keeps six, and lets the oldest go', () => {
    expect(goes('abcde')).toBeUndefined();
    expect(goes('abcdef')).toBe('a');
  });

  it('lets one without answers go first, because somebody spent time on the others', () =>
    expect(goes('abcdef', (id) => (id < 'c' ? signed : {}))).toBe('c'));

  it('R24 counts words that somebody has begun to write as work, and an empty form not', () => {
    expect(goes('abcdef', (id) => (id === 'a' ? begun('Half') : {}))).toBe('b');
    expect(goes('abcdef', (id) => (id === 'a' ? begun('', 'problem') : {}))).toBe('b');
    expect(goes('abcdef', (id) => (id === 'a' ? begun('  ') : {}))).toBe('a');
  });

  it('R24 names the oldest one when there is work in all, so the screen can ask', () =>
    expect(goes('abcdef', () => signed)).toBe('a'));
});
