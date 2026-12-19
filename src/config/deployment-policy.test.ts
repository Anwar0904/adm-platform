import assert from "node:assert/strict";
import test from "node:test";
import type { Metadata, MetadataRoute } from "next";

import {
  getDeploymentIndexingHeaders,
  getRobotsRoute,
  getRootRobotsMetadata,
} from "./deployment-policy";

function rootRobotsValue(robots: Metadata["robots"], key: "index" | "follow") {
  if (!robots || typeof robots === "string") return undefined;
  return robots[key];
}

function firstRobotsRule(robots: MetadataRoute.Robots) {
  const rules = robots.rules;
  return Array.isArray(rules) ? rules[0] : rules;
}

test("Preview responses and metadata are noindex without changing Production indexing", () => {
  assert.deepEqual(getDeploymentIndexingHeaders("preview"), [
    { key: "X-Robots-Tag", value: "noindex, nofollow" },
  ]);
  assert.deepEqual(getDeploymentIndexingHeaders("production"), []);

  assert.equal(rootRobotsValue(getRootRobotsMetadata("preview"), "index"), false);
  assert.equal(rootRobotsValue(getRootRobotsMetadata("preview"), "follow"), false);
  assert.equal(rootRobotsValue(getRootRobotsMetadata("production"), "index"), true);
  assert.equal(rootRobotsValue(getRootRobotsMetadata("production"), "follow"), true);
});

test("Preview robots omits the Production sitemap and host while Production retains both", () => {
  const preview = getRobotsRoute("https://www.example.com/", "preview");
  assert.equal(preview.host, undefined);
  assert.equal(preview.sitemap, undefined);
  assert.deepEqual(firstRobotsRule(preview), {
    userAgent: "*",
    allow: ["/"],
    disallow: ["/admin", "/api", "/auth", "/checkout", "/*.json$"],
  });

  const production = getRobotsRoute("https://www.example.com/", "production");
  assert.equal(production.host, "https://www.example.com");
  assert.deepEqual(production.sitemap, [
    "https://www.example.com/sitemap.xml",
    "https://www.example.com/cms-sitemap.xml",
  ]);
  const productionFirstRule = firstRobotsRule(production);
  const productionAllow = productionFirstRule?.allow;
  assert.equal(typeof productionAllow === "string" ? productionAllow : productionAllow?.[0], "/");
  assert.deepEqual(productionFirstRule?.disallow, ["/admin", "/api", "/auth", "/checkout", "/*.json$"]);
  const productionDisallow = productionFirstRule?.disallow;
  assert.equal(Array.isArray(productionDisallow) ? productionDisallow.includes("/*?*") : productionDisallow === "/*?*", false);
  assert.equal(Array.isArray(production.rules) ? production.rules.length : 1, 1);
});
