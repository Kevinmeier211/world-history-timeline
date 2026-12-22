// The same navigation items are inline on wide screens and inside Menu on phones.
export async function clickAtlasNavigation(page, name) {
  const trigger = page.locator('.menu-trigger[aria-expanded="false"]');
  if (await trigger.isVisible()) await trigger.click();
  await page
    .locator('.app-header nav')
    .getByRole('button', { name, exact: true })
    .click();
}
