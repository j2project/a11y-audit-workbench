import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';

/** How the tests find things: by role and name, as a screen reader does. */
export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
export const title = (page: Page) => page.getByRole('heading', { level: 1 });
export const pile = (page: Page, name: 'found' | 'ask' | 'notChecked' | 'checked') =>
  page.locator(`[data-pile="${name}"]`);
export const count = (page: Page, name: Parameters<typeof pile>[1]) =>
  pile(page, name).locator('.pile__count');
export const toasts = (page: Page) => page.getByRole('region', { name: 'Notifications' });

export async function save(
  page: Page,
  kind: 'As a web page' | 'As plain text' | 'Only the answers',
) {
  await button(page, 'Save the report').click();
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, kind).click()]);
  return { name: file.suggestedFilename(), text: await readFile(await file.path(), 'utf8') };
}
