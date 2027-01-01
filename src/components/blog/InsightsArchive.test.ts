import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "node:test";
import InsightsArchive from "./InsightsArchive";

test("the first Insights image requests a mobile-sized eager high-priority variant", () => {
  const html = renderToStaticMarkup(createElement(InsightsArchive, {
    blogs: [
      { _id: "first", title: "First article", slug: "first", featuredImage: "/first.webp" },
      { _id: "second", title: "Second article", slug: "second", featuredImage: "/second.webp" },
    ],
    page: 1,
    totalPages: 1,
  }));

  const images = [...html.matchAll(/<img\b[^>]*>/g)].map(([image]) => image);
  assert.equal(images.length, 2);
  assert.match(images[0], /sizes="\(max-width: 640px\) calc\(100vw - 3\.5rem\), \(max-width: 1024px\) 50vw, 33vw"/);
  assert.match(images[0], /loading="eager"/);
  assert.match(images[0], /fetchPriority="high"|fetchpriority="high"/);
  assert.match(images[1], /loading="lazy"/);
});

test("a missing first-card image does not leave the first available image lazy", () => {
  const html = renderToStaticMarkup(createElement(InsightsArchive, {
    blogs: [
      { _id: "first", title: "First article", slug: "first" },
      { _id: "second", title: "Second article", slug: "second", featuredImage: "/second.webp" },
    ],
    page: 1,
    totalPages: 1,
  }));

  const image = html.match(/<img\b[^>]*>/)?.[0];
  assert.ok(image);
  assert.match(image, /loading="eager"/);
  assert.match(image, /fetchPriority="high"|fetchpriority="high"/);
});
