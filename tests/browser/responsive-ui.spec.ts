import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

// 640 CSS px approximates a 1280 px viewport at 200% browser zoom.
const widths = [320, 360, 375, 390, 414, 640, 768, 1024, 1280, 1440, 1920];
const publicRoutes = ["/", "/services", "/industries", "/blogs", "/contact", "/consultation"];
const publicRouteInventory = [
  "/", "/about", "/about/sustainability", "/about/leadership-governance",
  "/about/leadership-governance/leadership-board", "/about/leadership-governance/executive-committee",
  "/about/leadership-governance/management-committee", "/careers", "/services",
  "/services/technology", "/services/marketing", "/services/ai", "/services/data",
  "/industries", "/portfolio", "/blogs", "/contact", "/consultation", "/testimonials",
  "/faqs", "/privacy-policy", "/terms", "/cookies",
];

async function expectNoDocumentOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    offenders: Array.from(document.querySelectorAll<HTMLElement>("body *"))
      .map((element) => ({ element, rect: element.getBoundingClientRect() }))
      .filter(({ element, rect }) => {
        const style = getComputedStyle(element);
        return rect.width > 0 && rect.right > document.documentElement.clientWidth + 1 &&
          style.position !== "fixed" && style.visibility !== "hidden" && style.display !== "none";
      })
      .slice(0, 10)
      .map(({ element, rect }) => ({
        tag: element.tagName,
        className: typeof element.className === "string" ? element.className.slice(0, 100) : "",
        text: element.textContent?.trim().slice(0, 60),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
      })),
  }));
  expect(dimensions.document, JSON.stringify(dimensions)).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body, JSON.stringify(dimensions)).toBeLessThanOrEqual(dimensions.viewport);
}

test.describe("Public route responsive layout", () => {
  for (const route of publicRoutes) {
    test(`${route} renders without document overflow at required widths`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));

      await page.goto(route, { waitUntil: "domcontentloaded" });
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await expect(page.locator("body")).toBeVisible();
        await page.waitForTimeout(50);
        await expectNoDocumentOverflow(page);
        if (route === "/" && [375, 768, 1440].includes(width)) {
          const directory = join(tmpdir(), "adm-ux-test-captures", process.env.ADM_UX_CAPTURE_PHASE ?? "unlabeled");
          await mkdir(directory, { recursive: true });
          await page.screenshot({ path: join(directory, `homepage-${width}.png`), fullPage: true });
        }
        if (route === "/contact" && width === 320) {
          const directory = join(tmpdir(), "adm-ux-test-captures", process.env.ADM_UX_CAPTURE_PHASE ?? "unlabeled");
          await mkdir(directory, { recursive: true });
          await page.screenshot({ path: join(directory, "contact-320.png"), fullPage: true });
        }
        if (route === "/" && width === 1024) {
          const navigation = await page.locator(".site-nav").evaluate((header) => {
            const logo = header.querySelector('a[href="/"]')?.getBoundingClientRect();
            const nav = header.querySelector('nav[aria-label="Main navigation"]')?.getBoundingClientRect();
            const cta = header.querySelector('a[href="/contact"]')?.getBoundingClientRect();
            return logo && nav && cta
              ? { logoRight: logo.right, navLeft: nav.left, navRight: nav.right, ctaLeft: cta.left }
              : null;
          });
          expect(navigation, "desktop navigation and CTA should be laid out").not.toBeNull();
          expect(navigation!.logoRight).toBeLessThanOrEqual(navigation!.navLeft + 1);
          expect(navigation!.navRight).toBeLessThanOrEqual(navigation!.ctaLeft + 1);
        }
      }

      expect(pageErrors).toEqual([]);
    });
  }
});

test("implemented public route inventory returns pages with titles, descriptions, and canonicals", async ({ request }) => {
  test.setTimeout(120_000);
  const failures: string[] = [];

  for (let offset = 0; offset < publicRouteInventory.length; offset += 6) {
    const batch = publicRouteInventory.slice(offset, offset + 6);
    const results = await Promise.all(batch.map(async (route) => {
      const response = await request.get(route, { timeout: 30_000 });
      const html = await response.text();
      if (response.status() !== 200) return `${route}: HTTP ${response.status()}`;

      const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "";
      const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1]?.trim() ?? "";
      const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1]?.trim() ?? "";
      return title && description && canonical ? null : `${route}: missing title, description, or canonical`;
    }));
    failures.push(...results.filter((failure): failure is string => failure !== null));
  }

  expect(failures).toEqual([]);
});

test("apex host permanently redirects to the www canonical origin and retains path/query", async ({ request }) => {
  const response = await request.get("/blogs?page=2&utm_source=smoke", {
    headers: { host: "arazidigitalmedia.com" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(308);
  expect(response.headers().location).toBe("https://www.arazidigitalmedia.com/blogs?page=2&utm_source=smoke");
});

test("industry cards use the verified Education image and responsive image sizes", async ({ page }) => {
  await page.goto("/industries", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("img", { name: "Industries" })).toHaveAttribute("fetchpriority", "high");
  const educationImage = page.getByRole("img", { name: "Education" });
  await expect(educationImage).toHaveAttribute("sizes", "(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw");
  const imageSource = await educationImage.getAttribute("src");
  expect(imageSource).toContain("1509062522246");
  expect(imageSource).not.toContain("1523050854058");
});

test("published industry cards navigate through their full card area on mobile and desktop", async ({ browser, baseURL }) => {
  const probeContext = await browser.newContext({ baseURL });
  const probe = await probeContext.newPage();
  await probe.goto("/industries", { waitUntil: "domcontentloaded" });
  const count = await probe.locator('a[aria-label^="Read "][href^="/industries/"]').count();
  await probeContext.close();
  test.skip(count === 0, "The isolated browser database has no published CMS industry fixture.");

  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const context = await browser.newContext({ baseURL, viewport });
    const page = await context.newPage();
    await page.goto("/industries", { waitUntil: "domcontentloaded" });
    const card = page.locator('a[aria-label^="Read "][href^="/industries/"]').first();
    const destination = await card.getAttribute("href");
    expect(destination).toMatch(/^\/industries\/[a-z0-9-]+$/);
    await card.locator(".relative.h-64").click({ position: { x: 12, y: 12 } });
    await expect(page).toHaveURL((url) => url.pathname === destination);
    await expect(page.locator("main h1")).toBeVisible();
    await context.close();
  }
});

test("industry content and native FAQ controls work without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  await page.goto("/industries", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: /Solutions Built For Your Industry/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Modern Technologies/ })).toBeVisible();
  await expect(page.getByText("ADM Methodology")).toBeVisible();
  const faq = page.getByText("Can ADM build software specifically for my industry?");
  const faqDisclosure = faq.locator("xpath=ancestor::details");
  await expect(faqDisclosure).toHaveAttribute("open", "");
  await faq.click();
  await expect(faqDisclosure).not.toHaveAttribute("open");
  await faq.click();
  await expect(faqDisclosure).toHaveAttribute("open", "");
  await expectNoDocumentOverflow(page);
  await context.close();
});

test("service hero remains visible without JavaScript and prioritizes its above-fold image", async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 375, height: 812 },
  });
  const page = await context.newPage();
  await page.goto("/services", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: /Connected Digital Capabilities/ })).toBeVisible();
  await expect(page.locator("#main-content").getByRole("link", { name: "Book Consultation" }).first()).toBeVisible();
  await expect(page.getByRole("img", { name: "ADM Services" })).toHaveAttribute("fetchpriority", "high");
  await expect(page.getByRole("img", { name: "ADM Services" })).toHaveAttribute("loading", "eager");
  await context.close();
});

test("contact hero content and actions remain visible without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 812 } });
  const page = await context.newPage();
  await page.goto("/contact", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: /Start Your.*Digital Journey/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start Your Project" }).first()).toBeVisible();
  await expectNoDocumentOverflow(page);
  await context.close();
});

test("mobile navigation opens, exposes its dialog links, closes on Escape, and restores focus", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const trigger = page.getByRole("button", { name: "Open navigation menu" });
  await expect(trigger).toBeVisible();
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Mobile navigation" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Capabilities" })).toBeVisible();
  await dialog.getByRole("button", { name: "Capabilities" }).click();
  await expect(dialog.getByRole("link", { name: "View All Services" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("admin mobile sidebar is operable without document overflow", async ({ page }) => {
  await page.context().addCookies([
    { name: "adm_access_token", value: "isolated-ui-fixture", url: "http://localhost:3102" },
  ]);
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/auth/me") {
      await route.fulfill({
        json: {
          success: true,
          data: {
            name: "Isolated UX Test",
            email: "ux-test@example.invalid",
            role: { name: "Super Admin", permissions: [] },
          },
        },
      });
      return;
    }
    if (url.pathname === "/api/consultations") {
      await route.fulfill({ json: { success: true, data: { consultations: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } } } });
      return;
    }
    if (url.pathname === "/api/leads") {
      await route.fulfill({ json: { success: true, data: { leads: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } } } });
      return;
    }
    await route.fulfill({ json: { success: true, data: [] } });
  });

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/admin/consultations", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Consultations", exact: true })).toBeVisible();
  await expectNoDocumentOverflow(page);

  await page.getByRole("button", { name: "Open sidebar" }).click();
  const sidebar = page.getByRole("dialog", { name: "Admin navigation" });
  await expect(sidebar).toBeVisible();
  await expect(page.getByRole("banner").getByRole("button", { name: "Close sidebar" })).toHaveAttribute("aria-expanded", "true");
  await expect(sidebar.getByRole("link", { name: "Blogs" })).toBeVisible();
  const firstItem = sidebar.getByRole("link").first();
  const lastItem = sidebar.locator('button[title="Sign out"]');
  await expect(firstItem).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(lastItem).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(firstItem).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("banner").getByRole("button", { name: "Open sidebar" })).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("banner").getByRole("button", { name: "Open sidebar" })).toBeFocused();
  await expect(page.getByRole("button", { name: "Open sidebar" })).toBeVisible();
  const directory = join(tmpdir(), "adm-ux-test-captures", process.env.ADM_UX_CAPTURE_PHASE ?? "unlabeled");
  await mkdir(directory, { recursive: true });
  await page.getByRole("button", { name: "Leads", exact: true }).click();
  const table = page.getByRole("table");
  await expect(table).toBeVisible();
  const tableScroll = await table.locator("xpath=..").evaluate((element) => ({
    overflowX: getComputedStyle(element).overflowX,
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
  }));
  expect(tableScroll.overflowX).toBe("auto");
  expect(tableScroll.scrollWidth).toBeGreaterThan(tableScroll.clientWidth);
  await page.screenshot({ path: join(directory, "admin-leads-375.png"), fullPage: true });
});

test("Industries CMS admin route renders for an authorized editor on mobile", async ({ page }) => {
  await page.context().addCookies([
    { name: "adm_access_token", value: "isolated-ui-fixture", url: "http://localhost:3102" },
  ]);
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/auth/me") {
      await route.fulfill({ json: { success: true, data: { name: "Isolated UX Test", email: "ux-test@example.invalid", role: { name: "Content Editor", permissions: ["industry.read", "industry.create", "industry.update", "industry.delete", "service.read"] } } } });
      return;
    }
    if (url.pathname === "/api/services") {
      await route.fulfill({ json: { success: true, data: { services: [
        { _id: "published-service", title: "Published Service", slug: "published-service", status: "published" },
        { _id: "draft-service", title: "Draft Service", slug: "draft-service", status: "draft" },
      ], pagination: { page: 1, limit: 100, total: 2, totalPages: 1 } } } });
      return;
    }
    await route.fulfill({ json: { success: true, data: { industries: [], services: [], pagination: { page: 1, limit: 100, total: 0, totalPages: 0 } } } });
  });
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto("/admin/industries", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("main").getByRole("heading", { name: "Industries", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add Industry" })).toBeVisible();
  await page.getByRole("button", { name: "Add Industry" }).click();
  await expect(page.getByLabel("Industry title")).toBeVisible();
  await expect(page.getByLabel("Technologies and capabilities (comma-separated)")).toBeVisible();
  await expect(page.getByLabel("Publication status")).toHaveValue("draft");
  await expect(page.getByText("The selected media item's alternative text is used on public cards and detail pages.", { exact: false })).toBeVisible();
  const relatedServices = page.getByRole("group", { name: "Related published services" });
  await expect(relatedServices.getByLabel("Published Service")).toBeVisible();
  await expect(relatedServices.getByLabel("Draft Service")).toHaveCount(0);
  await expectNoDocumentOverflow(page);
  await page.setViewportSize({ width: 640, height: 812 });
  await expect(page.getByLabel("Industry title")).toBeVisible();
  await expectNoDocumentOverflow(page);
});
