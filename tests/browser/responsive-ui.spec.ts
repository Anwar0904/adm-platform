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

function apiJson(status: number, data: unknown, message = "ok") {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify({ success: status < 400, message, data }),
  };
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

test("service capability links have descriptive visible names on mobile and desktop", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });

  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const capability of ["Technology", "Marketing", "AI", "Data"]) {
      const name = capability === "AI" ? "Artificial Intelligence" : capability === "Data" ? "Data & Intelligence" : capability;
      await page.locator('section[aria-labelledby="capabilities-title"]').getByRole("button", { name }).click();
      const link = page.getByRole("link", { name: `Explore ${capability} services` }).first();
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", `/services/${capability.toLowerCase()}`);
    }
  }
});

test("contact form retains service choices, idempotency, and retryable error state", async ({ page }) => {
  const idempotencyKeys: string[] = [];
  let submissions = 0;
  await page.route("**/api/public/services", (route) => route.fulfill(apiJson(200, [{ title: "Technology" }, { title: "Data" }])));
  await page.route("**/api/public/contact", async (route) => {
    submissions += 1;
    idempotencyKeys.push(route.request().headers()["idempotency-key"] ?? "");
    if (submissions === 1) {
      await route.fulfill(apiJson(200, { reference: "isolated-contact-reference" }, "Inquiry received."));
      return;
    }
    await route.fulfill(apiJson(503, null, "Temporary fixture failure."));
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contact", { waitUntil: "domcontentloaded" });
  await page.locator("#contact-full-name").fill("Isolated Contact");
  await page.locator("#contact-email").fill("isolated@example.test");
  await page.getByLabel("Technology", { exact: true }).check();
  await page.locator("#contact-message").fill("This is an isolated contact workflow test.");
  await page.getByRole("button", { name: "Send Inquiry" }).click();
  await expect(page.getByRole("status")).toContainText("Your inquiry has been received");
  expect(idempotencyKeys[0]).toBeTruthy();

  await page.locator("#contact-full-name").fill("Isolated Contact Retry");
  await page.locator("#contact-email").fill("isolated@example.test");
  await page.locator("#contact-message").fill("This is a retry after an isolated fixture failure.");
  await page.getByRole("button", { name: "Send Inquiry" }).click();
  await expect(page.getByText(/We couldn't send your inquiry/i)).toBeVisible();
  expect(idempotencyKeys).toHaveLength(2);
  expect(idempotencyKeys[1]).not.toBe(idempotencyKeys[0]);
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

test("homepage LCP hero image is requested eagerly at high priority", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const heroImage = page.getByRole("img", { name: "Modern glass building at dusk" });
  await expect(heroImage).toHaveAttribute("loading", "eager");
  await expect(heroImage).toHaveAttribute("fetchpriority", "high");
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
  await expect(dialog.getByRole("link", { name: "Explore All Services" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("capabilities mega menu supports desktop keyboard, pointer, dismissal, and verified destinations", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const trigger = page.getByRole("button", { name: "Capabilities" });
  const panel = page.locator('[id="desktop-capabilities-submenu"]');
  await trigger.focus();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(panel).toHaveAttribute("aria-hidden", "false");
  await expect.poll(() => panel.evaluate((element) => getComputedStyle(element).transitionProperty)).toBe("none");

  await expect(panel.getByRole("heading", { name: "Our Capabilities" })).toBeVisible();
  const expected = [
    ["Technology", "/services/technology"], ["Marketing", "/services/marketing"],
    ["Artificial Intelligence", "/services/ai"], ["Data & Intelligence", "/services/data"],
  ] as const;
  for (const [title, href] of expected) {
    await expect(panel.getByRole("link", { name: title, exact: true })).toHaveAttribute("href", href);
  }
  const futureCapabilities = [
    ["Marketing Technology & Automation", "Customer platforms, campaign systems, and marketing automation workflows."],
    ["Enterprise Solutions", "Enterprise applications, connected business systems, and platform integration."],
    ["Media & Creative", "Brand identity, visual design, and creative content for digital experiences."],
    ["Cloud & Cybersecurity", "Cloud infrastructure, platform resilience, and cybersecurity practices."],
    ["Digital Commerce", "Commerce platforms and digital storefronts for online customer journeys."],
    ["Research & Innovation", "Research and strategy to explore opportunities, technologies, and new ideas."],
  ];
  for (const [title, overview] of futureCapabilities) {
    const capability = panel.getByRole("button", { name: title, exact: true });
    await expect(capability).toHaveAttribute("aria-expanded", "false");
    await capability.click();
    await expect(capability).toHaveAttribute("aria-expanded", "true");
    await expect(panel.getByRole("region", { name: title })).toContainText(overview);
    await expect(panel.getByRole("link", { name: "Discuss this capability" })).toHaveAttribute("href", "/consultation");
  }
  await expect(panel.getByText(/Coming soon/i)).toHaveCount(0);
  await expect(panel.getByRole("heading", { name: /Core Capabilities|Specialized Solutions/ })).toHaveCount(0);
  await expect(panel.getByRole("link", { name: /Explore All Services/ })).toHaveAttribute("href", "/services");
  await expect(panel.getByRole("link", { name: /Discuss Your Project/ })).toHaveAttribute("href", "/consultation");
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();

  await trigger.click();
  await page.getByRole("button", { name: "About" }).click();
  await expect(page.locator('[id="desktop-about-submenu"]')).toBeVisible();
  await expect(panel).toHaveAttribute("aria-hidden", "true");

  await trigger.hover();
  await expect(panel).toHaveAttribute("aria-hidden", "false");
  await page.mouse.click(20, 300);
  await expect(panel).toHaveAttribute("aria-hidden", "true");
});

test("capabilities menu remains usable without overflow at required mobile, tablet, and desktop widths", async ({ page }) => {
  test.setTimeout(90_000);
  const viewports = [[320, 568], [360, 800], [375, 812], [390, 844], [414, 896], [430, 932], [640, 900], [768, 1024], [820, 900], [1024, 768], [1280, 720], [1366, 768], [1440, 900], [1536, 864], [1920, 1080]] as const;
  const captureDirectory = process.env.ADM_023_CAPTURE_DIR ?? join(tmpdir(), "adm-023-capabilities-captures");
  await mkdir(captureDirectory, { recursive: true });
  await page.goto("/", { waitUntil: "domcontentloaded" });

  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    if (width >= 1024) {
      const trigger = page.getByRole("button", { name: "Capabilities" });
      await trigger.click();
      const panel = page.locator('[id="desktop-capabilities-submenu"]');
      await expect(panel).toHaveAttribute("aria-hidden", "false");
      await expect(panel.getByRole("heading", { name: "Our Capabilities" })).toBeVisible();
      await expect(panel.getByText(/Coming soon/i)).toHaveCount(0);
      const panelBounds = await panel.boundingBox();
      expect(panelBounds).not.toBeNull();
      expect(panelBounds!.x).toBeGreaterThanOrEqual(8);
      expect(panelBounds!.x + panelBounds!.width).toBeLessThanOrEqual(width - 8);
      if (width === 1366) {
        console.log(`ADM-023 desktop dropdown at ${width}x${height}: ${Math.round(panelBounds!.width)}x${Math.round(panelBounds!.height)}px`);
      }
      await expectNoDocumentOverflow(page);
      if ([1024, 1280, 1366, 1536, 1920].includes(width)) {
        await page.screenshot({ path: join(captureDirectory, `capabilities-desktop-${width}.png`) });
      }
      await page.keyboard.press("Escape");
    } else {
      await page.getByRole("button", { name: "Open navigation menu" }).click();
      const dialog = page.getByRole("dialog", { name: "Mobile navigation" });
      await dialog.getByRole("button", { name: "Capabilities" }).click();
      await expect(dialog.getByRole("heading", { name: "Our Capabilities" })).toBeVisible();
      for (const title of [
        "Technology", "Marketing", "Artificial Intelligence", "Data & Intelligence",
        "Marketing Technology & Automation", "Enterprise Solutions", "Media & Creative",
        "Cloud & Cybersecurity", "Digital Commerce", "Research & Innovation",
      ]) {
        await expect(dialog.getByRole(title === "Technology" || title === "Marketing" || title === "Artificial Intelligence" || title === "Data & Intelligence" ? "link" : "button", { name: title, exact: true })).toBeVisible();
      }
      await expect(dialog.getByText(/Coming soon/i)).toHaveCount(0);
      const enterprise = dialog.getByRole("button", { name: "Enterprise Solutions" });
      await enterprise.click();
      await expect(enterprise).toHaveAttribute("aria-expanded", "true");
      await expect(dialog.getByRole("region", { name: "Enterprise Solutions" })).toContainText("Enterprise applications");
      const mobileNavigation = dialog.getByRole("navigation", { name: "Mobile navigation" });
      await mobileNavigation.evaluate((element) => { element.scrollTop = 0; });
      const exploreServices = dialog.getByRole("link", { name: "Explore All Services" });
      if ([320, 390, 430, 768].includes(width)) {
        await page.screenshot({ path: join(captureDirectory, `capabilities-mobile-${width}.png`) });
      }
      await exploreServices.scrollIntoViewIfNeeded();
      await expect(exploreServices).toBeInViewport();
      await expectNoDocumentOverflow(page);
      await dialog.getByRole("button", { name: "Close navigation" }).click();
    }
  }

  await page.setViewportSize({ width: 1366, height: 540 });
  await page.getByRole("button", { name: "Capabilities" }).click();
  const shortDesktopPanel = page.locator('[id="desktop-capabilities-submenu"]');
  const discussProject = shortDesktopPanel.getByRole("link", { name: /Discuss Your Project/ });
  await discussProject.scrollIntoViewIfNeeded();
  await expect(discussProject).toBeInViewport();
  const shortDesktopBounds = await shortDesktopPanel.boundingBox();
  expect(shortDesktopBounds).not.toBeNull();
  expect(shortDesktopBounds!.y + shortDesktopBounds!.height).toBeLessThanOrEqual(540);
  await expectNoDocumentOverflow(page);
  await page.keyboard.press("Escape");

  await page.setViewportSize({ width: 844, height: 390 });
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  const landscapeDialog = page.getByRole("dialog", { name: "Mobile navigation" });
  await landscapeDialog.getByRole("button", { name: "Capabilities" }).click();
  const landscapeAction = landscapeDialog.getByRole("link", { name: "Discuss Your Project" });
  await landscapeAction.scrollIntoViewIfNeeded();
  await expect(landscapeAction).toBeInViewport();
  await expectNoDocumentOverflow(page);
  await landscapeDialog.getByRole("button", { name: "Close navigation" }).click();
});

test("mobile capability navigation closes after selecting an action and supports keyboard disclosure", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const openButton = page.getByRole("button", { name: "Open navigation menu" });
  await openButton.click();
  const dialog = page.getByRole("dialog", { name: "Mobile navigation" });
  const capabilityTrigger = dialog.getByRole("button", { name: "Capabilities" });
  await capabilityTrigger.focus();
  await page.keyboard.press("Space");
  await expect(capabilityTrigger).toHaveAttribute("aria-expanded", "true");
  await expect(dialog.getByRole("link", { name: "Technology", exact: true })).toHaveAttribute("href", "/services/technology");
  await dialog.getByRole("link", { name: "Discuss Your Project" }).click();
  await expect(page).toHaveURL(/\/consultation$/);
  await expect(dialog).toBeHidden();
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

test("authorized isolated industry CMS fixture covers create, edit, publish, unpublish, sitemap, and delete", async ({ page }) => {
  const records: Array<Record<string, unknown>> = [];
  let nextId = 0;
  const json = (status: number, value: unknown) => ({
    status,
    contentType: "application/json",
    body: JSON.stringify(value),
  });
  const result = (data: unknown, message = "ok") => ({ success: true, message, data });
  const requestJson = (path: string) => page.evaluate(async (url) => {
    const response = await fetch(url);
    return { status: response.status, body: await response.json() };
  }, path);
  const requestText = (path: string) => page.evaluate(async (url) => {
    const response = await fetch(url);
    return { status: response.status, body: await response.text() };
  }, path);

  await page.context().addCookies([
    { name: "adm_access_token", value: "isolated-industry-editor-session", url: "http://localhost:3102" },
  ]);
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    if (url.pathname === "/api/auth/me") {
      await route.fulfill(json(200, result({
        name: "Isolated Industry Editor",
        role: { name: "Content Editor", permissions: ["industry.read", "industry.create", "industry.update", "industry.delete"] },
      })));
      return;
    }
    if (url.pathname === "/api/industries" && method === "GET") {
      await route.fulfill(json(200, result({ industries: records, pagination: { page: 1, limit: 100, total: records.length, totalPages: 1 } })));
      return;
    }
    if (url.pathname === "/api/industries" && method === "POST") {
      const payload = route.request().postDataJSON() as Record<string, unknown>;
      const saved = { ...payload, _id: `isolated-industry-${++nextId}` };
      records.push(saved);
      await route.fulfill(json(201, result(saved)));
      return;
    }
    const adminMatch = /^\/api\/industries\/([^/]+)$/.exec(url.pathname);
    if (adminMatch && method === "PATCH") {
      const index = records.findIndex((record) => record._id === adminMatch[1]);
      if (index < 0) {
        await route.fulfill(json(404, { success: false, message: "Industry not found." }));
        return;
      }
      records[index] = { ...records[index], ...route.request().postDataJSON() as Record<string, unknown> };
      await route.fulfill(json(200, result(records[index])));
      return;
    }
    if (adminMatch && method === "DELETE") {
      const index = records.findIndex((record) => record._id === adminMatch[1]);
      if (index >= 0) records.splice(index, 1);
      await route.fulfill(json(200, result(null, "Industry deleted successfully.")));
      return;
    }
    if (url.pathname === "/api/public/industries") {
      const industries = records.filter((record) => record.status === "published");
      await route.fulfill(json(200, result({ industries, pagination: { page: 1, limit: 100, total: industries.length, totalPages: 1 } })));
      return;
    }
    const publicMatch = /^\/api\/public\/industries\/([^/]+)$/.exec(url.pathname);
    if (publicMatch) {
      const industry = records.find((record) => record.status === "published" && record.slug === publicMatch[1]);
      await route.fulfill(industry
        ? json(200, result(industry))
        : json(404, { success: false, message: "Industry not found." }));
      return;
    }
    await route.continue();
  });
  await page.route("**/cms-sitemap.xml", async (route) => {
    const urls = records
      .filter((record) => record.status === "published" && record.seo && typeof record.seo === "object" && (record.seo as Record<string, unknown>).robots !== "noindex,follow")
      .map((record) => `<url><loc>https://www.arazidigitalmedia.com/industries/${record.slug}</loc></url>`)
      .join("");
    await route.fulfill({ status: 200, contentType: "application/xml", body: `<urlset>${urls}</urlset>` });
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/industries", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Add Industry" }).click();
  await page.getByLabel("Industry title").fill("Education QA");
  await page.getByLabel("Short description").fill("Isolated lifecycle fixture description.");
  await page.getByLabel("Page content").fill("<h2>Fixture overview</h2><p>Isolated test content.</p>");
  await page.getByRole("button", { name: "Create industry" }).click();
  await expect(page.getByRole("status")).toContainText("Industry created.");
  await expect(page.getByRole("heading", { name: "Education QA", exact: true })).toBeVisible();
  expect(records[0].status).toBe("draft");

  const draftList = await requestJson("/api/public/industries");
  expect(draftList.body.data.industries).toEqual([]);
  const draftDetail = await requestJson("/api/public/industries/education-qa");
  expect(draftDetail.status).toBe(404);
  expect((await requestText("/cms-sitemap.xml")).body).not.toContain("/industries/education-qa");

  await page.getByRole("button", { name: "Edit Education QA" }).click();
  await page.getByLabel("Industry title").fill("Education QA Revised");
  await page.getByLabel("Publication status").selectOption("published");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toContainText("Industry updated.");
  await expect(page.getByRole("heading", { name: "Education QA Revised", exact: true })).toBeVisible();
  const publishedList = await requestJson("/api/public/industries");
  expect(publishedList.body.data.industries.map((record: Record<string, unknown>) => record.slug)).toEqual(["education-qa"]);
  expect((await requestJson("/api/public/industries/education-qa")).status).toBe(200);
  expect((await requestText("/cms-sitemap.xml")).body).toContain("/industries/education-qa");

  await page.getByRole("button", { name: "Edit Education QA Revised" }).click();
  await page.getByLabel("Publication status").selectOption("draft");
  await page.getByRole("button", { name: "Save changes" }).click();
  expect((await requestJson("/api/public/industries")).body.data.industries).toEqual([]);
  expect((await requestJson("/api/public/industries/education-qa")).status).toBe(404);
  expect((await requestText("/cms-sitemap.xml")).body).not.toContain("/industries/education-qa");

  await page.getByRole("button", { name: "Delete Education QA Revised" }).click();
  const deleteDialog = page.getByRole("dialog", { name: "Delete industry?" });
  await deleteDialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Industry deleted.");
  await expect(page.getByRole("heading", { name: "No industries yet" })).toBeVisible();
  expect(records).toEqual([]);
  await expectNoDocumentOverflow(page);
});

test("authorized isolated lead and consultation fixtures cover View, Add Note, Mark Contacted, and Delete API contracts", async ({ page }) => {
  const leadId = "isolated-lead-1";
  const consultationId = "isolated-consultation-1";
  const calls: Array<{ method: string; path: string }> = [];
  let deleted = false;
  const lead: Record<string, unknown> = {
    _id: leadId,
    fullName: "Fixture Lead",
    email: "fixture@example.invalid",
    phone: "555-0100",
    projectTitle: "Isolated test project",
    inquiryType: "contact",
    message: "This lead exists only in the browser fixture.",
    status: "new",
    source: "website",
    createdAt: "2026-12-20T10:00:00.000Z",
    notes: [],
    emailNotifications: { admin: { status: "suppressed", lastErrorCode: "NOTIFICATIONS_DISABLED" }, customer: { status: "suppressed", lastErrorCode: "NOTIFICATIONS_DISABLED" } },
  };
  const consultation: Record<string, unknown> = {
    _id: consultationId,
    lead,
    scheduledAt: "2027-01-10T15:00:00.000Z",
    duration: 30,
    meetingType: "zoom",
    status: "scheduled",
    notes: [],
    createdAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-20T10:00:00.000Z",
  };
  const json = (status: number, data: unknown, message = "ok") => ({
    status,
    contentType: "application/json",
    body: JSON.stringify({ success: status < 400, message, data }),
  });

  await page.context().addCookies([
    { name: "adm_access_token", value: "isolated-lead-editor-session", url: "http://localhost:3102" },
  ]);
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    calls.push({ method, path: url.pathname });

    if (url.pathname === "/api/auth/me") {
      await route.fulfill(json(200, {
        name: "Isolated Lead Editor",
        role: { name: "Super Admin", permissions: ["lead.read", "lead.update", "lead.delete", "consultation.read", "consultation.update"] },
      }));
      return;
    }
    if (url.pathname === "/api/leads" && method === "GET") {
      const leads = deleted ? [] : [lead];
      await route.fulfill(json(200, { leads, pagination: { page: 1, limit: 10, total: leads.length, totalPages: 1 } }));
      return;
    }
    if (url.pathname === "/api/consultations" && method === "GET") {
      await route.fulfill(json(200, { consultations: [consultation], pagination: { page: 1, limit: 10, total: 1, totalPages: 1 } }));
      return;
    }
    if (url.pathname === `/api/consultations/${consultationId}/notes` && method === "POST") {
      const payload = route.request().postDataJSON() as { content: string };
      (consultation.notes as unknown[]).push({ content: payload.content, createdAt: "2026-12-20T11:00:00.000Z" });
      await route.fulfill(json(200, consultation, "Consultation note added successfully."));
      return;
    }
    if (url.pathname === `/api/leads/${leadId}/notes` && method === "POST") {
      const payload = route.request().postDataJSON() as { note: string };
      (lead.notes as unknown[]).push({ note: payload.note, createdAt: "2026-12-20T11:00:00.000Z" });
      await route.fulfill(json(200, lead, "Lead note added successfully."));
      return;
    }
    if (url.pathname === `/api/consultations/status/${consultationId}` && method === "PATCH") {
      consultation.status = (route.request().postDataJSON() as { status: string }).status;
      await route.fulfill(json(200, consultation));
      return;
    }
    if (url.pathname === `/api/leads/contacted/${leadId}` && method === "PATCH") {
      lead.contactedAt = "2026-12-20T11:00:00.000Z";
      await route.fulfill(json(200, lead, "Lead marked as contacted."));
      return;
    }
    if (url.pathname === `/api/leads/${leadId}` && method === "DELETE") {
      deleted = true;
      await route.fulfill(json(200, null, "Lead deleted successfully."));
      return;
    }
    await route.fulfill(json(404, null, "Fixture API route not found."));
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/consultations", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Consultations", exact: true }).click();
  await page.getByRole("button", { name: /Fixture Lead/ }).first().click();
  await expect(page.getByRole("heading", { name: "Fixture Lead", exact: true })).toBeVisible();
  await page.locator("select").last().selectOption("completed");
  await expect.poll(() => consultation.status).toBe("completed");
  await page.getByRole("button", { name: /Add Note/ }).click();
  await page.getByPlaceholder("Write a note about this consultation...").fill("Consultation fixture note");
  await page.getByRole("button", { name: "Add Note", exact: true }).click();
  await expect(page.getByText("Consultation fixture note")).toBeVisible();
  await page.getByRole("button", { name: "Close" }).last().click();

  await page.getByRole("button", { name: "Leads", exact: true }).click();
  await page.getByRole("button", { name: /Fixture Lead/ }).first().click();
  await expect(page.getByText("This lead exists only in the browser fixture.")).toBeVisible();
  await page.getByRole("button", { name: /Add Note/ }).click();
  await page.getByPlaceholder("Write a note about this lead...").fill("Lead fixture note");
  await page.getByRole("button", { name: "Add Note", exact: true }).click();
  await expect(page.getByText("Lead fixture note")).toBeVisible();
  await page.getByRole("button", { name: "Mark Contacted" }).click();
  await expect(page.getByRole("button", { name: "Mark Contacted" })).toHaveCount(0);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete Lead" }).click();
  await expect(page.getByText("No leads found.")).toBeVisible();

  expect(calls).toContainEqual({ method: "PATCH", path: `/api/consultations/status/${consultationId}` });
  expect(calls).toContainEqual({ method: "POST", path: `/api/consultations/${consultationId}/notes` });
  expect(calls).toContainEqual({ method: "POST", path: `/api/leads/${leadId}/notes` });
  expect(calls).toContainEqual({ method: "PATCH", path: `/api/leads/contacted/${leadId}` });
  expect(calls).toContainEqual({ method: "DELETE", path: `/api/leads/${leadId}` });
  await expectNoDocumentOverflow(page);
});

test("homepage cards, project goals and consultation work at both widths", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  for (const width of [320, 1363]) {
    await page.setViewportSize({ width, height: 900 });
    const region=page.locator('section[aria-labelledby="capabilities-title"]')
    for(const [name,slug] of [["Technology","Technology"],["Marketing","Marketing"],["Artificial Intelligence","AI"],["Data & Intelligence","Data"]]){
      const button=region.getByRole("button",{name})
      await button.click()
      await expect(button).toHaveAttribute("aria-pressed","true")
      const article=region.locator("article")
      await expect(article.getByRole("link",{name:"Explore "+slug+" services"})).toHaveAttribute("href","/services/"+slug.toLowerCase())
      const description=article.locator("p")
      await expect(description).toBeVisible()
      expect(await description.evaluate(p => p.scrollHeight <= p.clientHeight + 1 && parseFloat(getComputedStyle(p).fontSize) >= 16)).toBe(true);
    }
    await expect(page.locator("[data-footer-consultation]")).toBeHidden();
    await expect(page.locator("#home-consultation a")).toHaveCount(2);
  }
  const planner = page.locator("#project-brief");
  await planner.getByRole("button",{name:/Reach the right customers/}).click();
  await planner.getByRole("combobox").last().selectOption({ label: "An existing team" });
  await expect(planner.locator("blockquote")).toContainText("My team needs help");
  await expect(planner.locator("blockquote")).toContainText("search campaign");
  await expect(planner.getByRole("link", { name: "Explore marketing" })).toHaveAttribute("href", "/services/marketing");
});

test("homepage motion respects reduced motion and keyboard focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const card = page.locator('section[aria-labelledby="capabilities-title"] article');
  await card.scrollIntoViewIfNeeded();
  await card.hover();
  await expect(card).toHaveCSS("transform", "none");
  await expect(card.locator("img")).toHaveCSS("transform", "none");
  await card.locator("a").focus();
  await expect(card.locator("a")).toBeFocused();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await card.hover();
  await expect(card.locator("img")).not.toHaveCSS("transform", "none");
});

test("campaign art, format, motion and consultation grid", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const studio = page.getByRole("region", { name: /One trail/ });
  const twilight = studio.getByRole("button", { name: "Twilight" });
  await twilight.focus();
  await page.keyboard.press("Enter");
  await expect(twilight).toHaveAttribute("aria-pressed", "true");
  await expect(studio.getByText("Stay for the stars.")).toBeVisible();
  await studio.getByRole("button", { name: "Social story" }).click();
  await expect(studio.locator("[data-story=true]")).toBeVisible();
  const slider=studio.getByRole("slider")
  await slider.press("Home")
  await expect(slider).toHaveValue("0")
  await slider.press("ArrowRight")
  await expect(slider).toHaveValue("1")
  const formatDurationMs = () => studio.locator("[data-story]").evaluate((sun) => {
    const duration = getComputedStyle(sun).transitionDuration;
    return parseFloat(duration) * (duration.endsWith("ms") ? 1 : 1000);
  });
  await expect.poll(formatDurationMs).toBeGreaterThan(100);
  await page.emulateMedia({ reducedMotion: "reduce" });
  // Global reduced-motion styles use 0.01ms, serialized as 1e-05s in Chromium.
  await expect.poll(formatDurationMs).toBeLessThanOrEqual(0.01);
  await expect(page.locator("#home-consultation > div[aria-hidden=true]")).toHaveCSS("background-image", /linear-gradient/);
  await page.setViewportSize({ width: 320, height: 800 });
  await studio.getByRole("button", { name: "Alpine" }).click();
  await expect(studio.getByText("A little further from the road.")).toBeVisible();
  const step = page.locator("[data-step]").filter({hasText:"Develop"});
  await step.click();
  await expect(step).toHaveAttribute("aria-pressed","true");
  await expectNoDocumentOverflow(page);
});

test("homepage scroll sequences pin, advance, reverse and release", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  for (const width of [390, 1363]) {
    await page.setViewportSize({ width, height: 844 });
    for (const [id, count] of [
      ["capabilities-title", 4],
      ["specialties-heading", 6],
    ] as const) {
      const section = page.locator(`section[aria-labelledby="${id}"]`);
      await expect(section).toHaveAttribute("data-pinned", "true");
      const panel = section.locator(":scope > div").first();
      const buttons = section.getByRole("button");
      await expect(buttons).toHaveCount(count);
      const { start, distance, top } = await section.evaluate((el) => {
        const pin = el.firstElementChild as HTMLElement;
        const top = parseFloat(getComputedStyle(pin).top);
        return {
          start: el.getBoundingClientRect().top + scrollY - top,
          distance: el.clientHeight - pin.offsetHeight,
          top,
        };
      });
      expect(distance).toBeGreaterThan(0);
      for (const i of [...Array.from({ length: count }, (_, j) => j), count - 2, 0, count - 1]) {
        await page.evaluate(
          (y) => window.scrollTo({ top: y, behavior: "instant" }),
          start + ((i + 0.5) * distance) / count,
        );
        await expect(buttons.nth(i)).toHaveAttribute("aria-pressed", "true");
        const box = await panel.boundingBox();
        expect(Math.abs((box?.y ?? 0) - top)).toBeLessThan(2);
        expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(846);
      }
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), start + distance + 150);
      await expect.poll(async () => (await panel.boundingBox())?.y).toBeLessThan(top - 100);
      await expectNoDocumentOverflow(page);
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator('[data-pinned="true"]')).toHaveCount(0);
});

test("Our Company embeds one paused film in Company Overview and publishes matching metadata", async ({ page }) => {
  // Keep third-party playback and tracking out of CI.
  await page.route("https://www.youtube-nocookie.com/**", route => route.fulfill({ contentType: "text/html", body: "<html></html>" }));
  await page.route("https://i.ytimg.com/**", route => route.fulfill({ status: 204 }));
  await page.goto("/about", { waitUntil: "domcontentloaded" });
  const title = "Our Company | Technology, Marketing, AI & Data | ADM";
  const description = "Discover Arazi Digital Media, bringing technology, marketing, AI and data together to build what's next for the digital economy.";
  await expect(page).toHaveTitle(title);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", description);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", title);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", description);
  const overview = page.locator('section[aria-labelledby="company-overview-heading"]');
  await expect(overview.getByRole("heading", { name: "Watch Our Corporate Film" })).toBeVisible();
  await expect(page.locator('iframe[src*="M4c_lUHdhUQ"]')).toHaveCount(1);
  const frame = overview.locator("iframe");
  const name = "Arazi Digital Media — Official Corporate Brand Film";
  await expect(frame).toHaveAttribute("title", name);
  await expect(frame).toHaveAttribute("loading", "lazy");
  const src = new URL((await frame.getAttribute("src"))!);
  expect(src.origin + src.pathname).toBe("https://www.youtube-nocookie.com/embed/M4c_lUHdhUQ");
  expect(src.searchParams.get("autoplay")).toBe("0");
  expect(src.searchParams.get("cc_load_policy")).toBe("1");
  expect(src.searchParams.get("cc_lang_pref")).toBe("en");
  const url = "https://www.youtube.com/watch?v=M4c_lUHdhUQ";
  await expect(overview.getByRole("link", {name: /Watch on YouTube/})).toHaveAttribute("href", url);
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
  const films = scripts.map(data => JSON.parse(data)).filter(data => data["@type"] === "VideoObject");
  expect(films).toHaveLength(1);
  expect(films[0]).toMatchObject({
    name, url, embedUrl: src.href,
    thumbnailUrl: "https://i.ytimg.com/vi/M4c_lUHdhUQ/hqdefault.jpg",
    uploadDate: "2027-01-01", duration: "PT2M", inLanguage: "en",
  });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(frame).toBeVisible();
    const box = await frame.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(200);
    expect(box?.width).toBeGreaterThanOrEqual(200);
    await expectNoDocumentOverflow(page);
  }
});
