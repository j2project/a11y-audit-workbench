import type { Planted, SampleId } from '../src/samples';

export const SAMPLE_IDS: readonly SampleId[] = ['looks-fine', 'flawed', 'repaired'];

type Found = Pick<Planted, 'rule' | 'criterion'> & { readonly found: string };

/**
 * What the audit of each sample has to report. It stands here once more, so a mistake that disappears from
 * src/samples.ts by accident is noticed. test/samples.test.ts holds the two lists together.
 */
const FLAWED: readonly Found[] = [
  { rule: 'image-alt', criterion: '1.1.1', found: 'Images must have alternative text' },
  { rule: 'list', criterion: '1.3.1', found: 'Element: <ul class="days">' },
  { rule: 'autocomplete-valid', criterion: '1.3.5', found: 'autocomplete="e-mail"' },
  { rule: 'link-in-text-block', criterion: '1.4.1', found: 'Element: <a href="#map">' },
  { rule: 'color-contrast', criterion: '1.4.3', found: 'Element: <p class="hint">' },
  { rule: 'meta-viewport', criterion: '1.4.4', found: 'user-scalable=no' },
  { rule: 'page-moves-on', criterion: '2.2.1', found: '2.2.1: The page moves on by itself' },
  { rule: 'link-name', criterion: '2.4.4', found: 'Element: <a href="#search">' },
  { rule: 'target-size', criterion: '2.5.8', found: '2.5.8: All touch targets' },
  { rule: 'html-has-lang', criterion: '3.1.1', found: 'Element: <html>' },
  { rule: 'button-name', criterion: '4.1.2', found: 'Buttons must have discernible text' },
  { rule: 'label', criterion: '4.1.2', found: 'Element: <input id="phone"' },
  { rule: 'select-name', criterion: '4.1.2', found: 'Element: <select id="reason"' },
  { rule: 'heading-order', criterion: null, found: 'GOOD PRACTICE' },
];

export const plantedIn = (id: SampleId) => (id === 'flawed' ? FLAWED : []);
