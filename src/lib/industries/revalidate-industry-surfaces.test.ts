import test from "node:test";
import assert from "node:assert/strict";
import { INDUSTRY_REVALIDATION_PATHS, industryRevalidationTargets } from "./revalidate-industry-surfaces";

test("industry mutations invalidate directory, detail route and CMS sitemap", () => {
  assert.deepEqual(INDUSTRY_REVALIDATION_PATHS, ["/industries", "/industries/[slug]", "/cms-sitemap.xml"]);
});

test("industry mutation invalidation refreshes the public surfaces and only unique concrete slugs", () => {
  assert.deepEqual(industryRevalidationTargets(["education", "education", null, "real-estate"]), [
    { path: "/industries", type: undefined },
    { path: "/industries/[slug]", type: "page" },
    { path: "/cms-sitemap.xml", type: undefined },
    { path: "/industries/education", type: undefined },
    { path: "/industries/real-estate", type: undefined },
  ]);
});
