/**
 * The screen that is open now, as one piece of HTML with its styles inside, so the tool can audit itself.
 * It leaves out the closed frame’s own page, because that one has its own audit.
 */
export function snapshot(): string {
  const copy = document.documentElement.cloneNode(true);
  if (!(copy instanceof HTMLElement)) return '';
  const styles = [...document.styleSheets].map((sheet) =>
    [...sheet.cssRules].map((rule) => rule.cssText).join('\n'),
  );
  copy
    .querySelectorAll('script, style, link, meta[http-equiv], noscript')
    .forEach((el) => el.remove());
  copy.querySelectorAll('iframe').forEach((el) => el.removeAttribute('srcdoc'));
  const style = document.createElement('style');
  style.textContent = styles.join('\n');
  copy.querySelector('head')?.append(style);
  return `<!doctype html>\n${copy.outerHTML}`;
}
