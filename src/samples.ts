import flawed from '../public/samples/flawed.html?raw';
import looksFine from '../public/samples/looks-fine.html?raw';
import repaired from '../public/samples/repaired.html?raw';
import type { CriterionId } from './criteria';

export type SampleId = 'looks-fine' | 'flawed' | 'repaired';

/** A mistake that was put there on purpose. */
export interface Planted {
  /** The check that finds it, or null when only a person can. */
  readonly rule: string | null;
  readonly criterion: CriterionId | null;
  readonly what: string;
}

export interface Sample {
  readonly id: SampleId;
  readonly name: string;
  readonly source: string;
  readonly planted: readonly Planted[];
}

/** One small page of a made-up clinic, three times. The files also open in a tab of their own. */
export const SAMPLES: Readonly<Record<SampleId, Sample>> = {
  'looks-fine': {
    id: 'looks-fine',
    name: 'Clinic page that looks fine to software',
    source: looksFine,
    planted: [
      {
        rule: null,
        criterion: '1.1.1',
        what: 'The picture shows the side entrance with its ramp. Its text alternative says “Our friendly team at the front desk”.',
      },
      {
        rule: null,
        criterion: '2.4.4',
        what: 'In the menu, “Book a visit” leads to canceling, and “Cancel a visit” leads to booking.',
      },
      {
        rule: null,
        criterion: '3.3.2',
        what: 'The labels for phone and email are connected to each other’s field. Somebody who listens types the phone number into the email field.',
      },
    ],
  },
  flawed: {
    id: 'flawed',
    name: 'Clinic page with mistakes',
    source: flawed,
    planted: [
      { rule: 'image-alt', criterion: '1.1.1', what: 'The picture has no text alternative.' },
      { rule: 'list', criterion: '1.3.1', what: 'A paragraph stands straight inside a list.' },
      {
        rule: 'autocomplete-valid',
        criterion: '1.3.5',
        what: 'The email field uses “e-mail”, a word the standard doesn’t know.',
      },
      { rule: 'link-in-text-block', criterion: '1.4.1', what: 'Only its color shows a link.' },
      { rule: 'color-contrast', criterion: '1.4.3', what: 'The hint is pale gray.' },
      { rule: 'meta-viewport', criterion: '1.4.4', what: 'Zooming is turned off.' },
      { rule: 'page-moves-on', criterion: '2.2.1', what: 'The page loads again after 5 minutes.' },
      { rule: 'link-name', criterion: '2.4.4', what: 'The search link is only a drawing.' },
      { rule: 'target-size', criterion: '2.5.8', what: 'The days are tiny and close together.' },
      { rule: 'html-has-lang', criterion: '3.1.1', what: 'The page doesn’t name its language.' },
      { rule: 'button-name', criterion: '4.1.2', what: 'The arrows have no name.' },
      { rule: 'label', criterion: '4.1.2', what: 'The phone field has no label.' },
      { rule: 'select-name', criterion: '4.1.2', what: 'The list of reasons has no label.' },
      { rule: 'heading-order', criterion: null, what: 'A heading skips a level.' },
    ],
  },
  repaired: { id: 'repaired', name: 'Clinic page, repaired', source: repaired, planted: [] },
};

/** What no check can see on this page, so the screen can lead to it. Nothing for any page that isn’t a sample. */
export const hiddenOn = (source: string): readonly Planted[] =>
  Object.values(SAMPLES)
    .find((s) => s.source === source)
    ?.planted.filter((p) => p.rule === null) ?? [];
