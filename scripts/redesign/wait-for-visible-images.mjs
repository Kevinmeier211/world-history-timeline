/* global document */
import { expect } from '@playwright/test';

export async function waitForVisibleImages(page) {
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const { clientHeight, clientWidth } = document.documentElement;
          return [...document.images]
            .filter((image) => {
              if (
                !image.checkVisibility({
                  contentVisibilityAuto: true,
                  visibilityProperty: true,
                })
              )
                return false;
              if (image.loading !== 'lazy') return true;
              const rect = image.getBoundingClientRect();
              return (
                rect.bottom > 0 &&
                rect.right > 0 &&
                rect.top < clientHeight &&
                rect.left < clientWidth
              );
            })
            .filter((image) => !image.complete || !image.naturalWidth)
            .map((image) => image.getAttribute('src'));
        }),
      { timeout: 15000 },
    )
    .toEqual([]);
}
