import test from "node:test";
import assert from "node:assert/strict";
import { articleHeadings, sanitizeArticleHtml } from "./sanitize-html";

test("article sanitizer preserves formatting and removes executable markup", () => {
  const html = sanitizeArticleHtml('<h2>Safe</h2><p><strong>Bold</strong> <a href="javascript:alert(1)">link</a><script>alert(1)</script></p>');
  assert.match(html, /<h2>Safe<\/h2>/);
  assert.match(html, /<strong>Bold<\/strong>/);
  assert.doesNotMatch(html, /script|javascript:/i);
});

test("article heading IDs and TOC derive from sanitized headings and stay unique", () => {
  const result = articleHeadings('<h2>Same title</h2><h3>Same title</h3><h2><img src=x onerror=alert(1)>Second</h2>');
  assert.deepEqual(result.tableOfContents.map(({ id }) => id), ["same-title", "same-title-2", "second"]);
  assert.match(result.html, /id="same-title-2"/);
  assert.doesNotMatch(result.html, /onerror/i);
});
