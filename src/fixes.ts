/**
 * How to repair what a check found, in plain words. For a rule that isn’t here, the reason from axe-core stands beside
 * the element, and the link leads to its own page about the rule.
 */
const FIXES = new Map<string, string>([
  [
    'page-moves-on',
    'Take the timer out, and put a link where people can go on when they are ready.',
  ],
  [
    'image-alt',
    'Add alt="…" with what the picture tells. If it’s only decoration, write alt="" so it’s skipped.',
  ],
  ['input-image-alt', 'Add alt="…" with what the button does, such as “Search”.'],
  [
    'svg-img-alt',
    'Put a title element inside the drawing, or add aria-label="…" with what it tells.',
  ],
  ['role-img-alt', 'Add aria-label="…" with what the picture tells.'],
  ['object-alt', 'Add aria-label="…" with what the object shows.'],
  ['area-alt', 'Give each area of the picture an alt="…" that says where it leads.'],
  ['video-caption', 'Add a track with captions to the film.'],
  [
    'label',
    'Put a label element beside the field, and connect both: for="…" on the label, the same id="…" on the field.',
  ],
  ['select-name', 'Give the list a label element that says what to choose.'],
  [
    'form-field-multiple-labels',
    'Keep one label for the field, and move the other text into a hint.',
  ],
  ['button-name', 'Write words inside the button, or add aria-label="…" with what it does.'],
  ['input-button-name', 'Add value="…" with what the button does.'],
  [
    'link-name',
    'Write words inside the link that say where it goes. For a picture link, its alt text does that.',
  ],
  ['link-in-text-block', 'Underline links inside a text, so they don’t depend on color.'],
  [
    'color-contrast',
    'Increase the difference between the text and what is behind it: darker text on a light background, lighter text on a dark one.',
  ],
  [
    'target-size',
    'Make it at least 24 by 24 pixels. Or move it away from the others, until a circle of 24 pixels around its middle touches nothing else to press.',
  ],
  ['html-has-lang', 'Name the language of the page in its first tag, such as <html lang="en">.'],
  ['html-lang-valid', 'Use a language code that exists, such as lang="en" or lang="es".'],
  ['valid-lang', 'Use a language code that exists, such as lang="en" or lang="es".'],
  [
    'document-title',
    'Add a title element in the head: what this page is about first, then the website.',
  ],
  ['meta-viewport', 'Take out user-scalable=no and maximum-scale, so people can zoom in.'],
  ['meta-viewport-large', 'Let people zoom in up to five times.'],
  [
    'bypass',
    'Put the content in a main element, or start it with a heading, or add a “Skip to content” link first on the page.',
  ],
  ['region', 'Put this into one of the big parts of the page: header, nav, main or footer.'],
  ['landmark-one-main', 'Put the content of the page into one main element.'],
  ['page-has-heading-one', 'Give the page one h1 that says what it’s about.'],
  ['heading-order', 'Go down one level at a time: an h2 comes after an h1, and an h3 after an h2.'],
  ['empty-heading', 'Write a text into the heading, or take it out.'],
  ['list', 'Put only li elements straight inside ul and ol.'],
  ['listitem', 'Put this li into a ul or an ol.'],
  [
    'definition-list',
    'Put only dt and dd elements inside the dl, in that order. A div may hold one group of them.',
  ],
  ['td-headers-attr', 'Let headers="…" name only header cells of the same table.'],
  ['th-has-data-cells', 'Give each header cell the cells it stands for, or make it a normal cell.'],
  [
    'empty-table-header',
    'Write into the header cell what the column or row holds. If it stands for nothing, make it a td.',
  ],
  ['frame-title', 'Add title="…" to the frame, and say what is inside.'],
  ['autocomplete-valid', 'Use one of the words the standard knows, such as autocomplete="email".'],
  ['avoid-inline-spacing', 'Take !important out of the spacing, so people can change it.'],
  ['scrollable-region-focusable', 'Add tabindex="0" to the part that scrolls, and give it a name.'],
  ['nested-interactive', 'Don’t put one thing to press inside another. Put them side by side.'],
  ['tabindex', 'Use tabindex="0" or none, and put things in the right order in the code.'],
  [
    'aria-hidden-focus',
    'Tab leads to something that a screen reader doesn’t name. If people use it, take aria-hidden="true" away. If nobody should use it now, hide it from everybody, for example with the hidden attribute.',
  ],
  ['aria-allowed-attr', 'Take out the aria attribute that doesn’t fit this kind of element.'],
  [
    'aria-required-attr',
    'Add the attribute that this role needs, such as aria-checked for a checkbox.',
  ],
  ['aria-roles', 'Use a role that exists, or better the HTML element for the job.'],
  ['aria-valid-attr', 'Correct the spelling of the aria attribute.'],
  [
    'aria-valid-attr-value',
    'Give the attribute a value it can have. An id it names has to be on the page.',
  ],
  ['blink', 'Take the blink element out.'],
  ['marquee', 'Take the marquee element out, and let the text stand still.'],
]);

export const fixFor = (rule: string) =>
  FIXES.get(rule) ?? 'Change what the reason above names. The page about this check has examples.';
