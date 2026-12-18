import assert from "node:assert/strict";
import test from "node:test";

import { getBlogPageRedirect, getBlogPaginationHrefs } from "./blog-pagination";

test("Insights pagination uses crawlable links for each valid page", () => {
  assert.deepEqual(getBlogPaginationHrefs(1, 3), { previous: null, next: "/blogs?page=2" });
  assert.deepEqual(getBlogPaginationHrefs(2, 3), { previous: "/blogs", next: "/blogs?page=3" });
  assert.deepEqual(getBlogPaginationHrefs(3, 3), { previous: "/blogs?page=2", next: null });
});

test("Insights pagination rejects invalid page ranges", () => {
  assert.deepEqual(getBlogPaginationHrefs(0, 3), { previous: null, next: null });
  assert.deepEqual(getBlogPaginationHrefs(4, 3), { previous: null, next: null });
});

test("out-of-range Insights pages redirect to the final available page", () => {
  assert.equal(getBlogPageRedirect(6, 5), "/blogs?page=5");
  assert.equal(getBlogPageRedirect(2, 0), "/blogs");
  assert.equal(getBlogPageRedirect(5, 5), null);
});
