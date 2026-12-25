import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "node:test";
import { INDUSTRY_DIRECTORY_CATALOG } from "@/constants/industry-directory-catalog";
import IndustriesGrid from "./IndustriesGrid";

test("published industry card accessible name contains its visible title and description", () => {
  const html = renderToStaticMarkup(createElement(IndustriesGrid, {
    industries: INDUSTRY_DIRECTORY_CATALOG.map((industry) => ({
      title: industry.title,
      slug: industry.slug,
      shortDescription: `${industry.title} digital learning systems.`,
      status: "published" as const,
    })),
  }));

  const link = html.match(/<a\b[^>]*href="\/industries\/education"[^>]*>([\s\S]*?)<\/a>/)?.[0];
  assert.ok(link, "published CMS industry should render a working detail link");
  assert.doesNotMatch(link, /aria-label=/);
  assert.match(link, />Education<\/h3>/);
  assert.match(link, /View industry overview/);
});
