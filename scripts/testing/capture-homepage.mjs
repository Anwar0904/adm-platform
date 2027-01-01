import assert from "node:assert/strict";
import { join } from "node:path";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

assert.equal(process.env.ADM_LIGHTHOUSE_FIXTURES, "1");
const directory = join(process.env.RUNNER_TEMP, "homepage-previews");
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  for (const width of [390, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    const response = await page.goto("http://127.0.0.1:3104/");
    assert.equal(response?.status(), 200);
    for (const section of await page.locator("main section").all()) {
      await section.scrollIntoViewIfNeeded();
    }
    await page.evaluate(async () => {
      await Promise.all([...document.images].map(image => image.decode().catch(() => null)));
      window.scrollTo(0, 0);
    });
    await page.screenshot({ path: join(directory, `home-${width}.png`), fullPage: true });
    assert.equal(await page.locator('main a[href^="/blogs/"]').count(), 3);
    assert.ok(await page.locator('main a[href^="/industries/"]').count() > 0);
    assert.ok(await page.locator('section[aria-labelledby="explore-services-heading"] article').count() > 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    // Record a real transition with motion enabled as well as the reduced-motion stills.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const studio = page.locator('section[aria-labelledby="example-heading"]');
    await studio.getByRole("button", { name: "Twilight" }).click();
    const moving = await studio.evaluate(node => node.getAnimations({ subtree: true }).length);
    assert.ok(moving > 0, "Expected the artwork to animate");
    await studio.getByRole("button", { name: "Social story" }).click();
    await studio.evaluate(node => Promise.allSettled(node.getAnimations({ subtree: true }).map(animation => animation.finished)));
    await studio.screenshot({ path: join(directory, `twilight-${width}.png`) });
    await page.locator("#home-consultation").screenshot({ path: join(directory, `grid-${width}.png`) });
    await page.close();
  }
} finally {
  await browser.close();
}
