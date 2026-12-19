import assert from "node:assert/strict";
import test from "node:test";

import { createServiceDirectoryMetadata, getServiceDirectoryPageRedirect, serviceDirectoryPageNumber } from "./service-directory-metadata";

test("unfiltered service pagination has a crawlable self-canonical page", () => {
  const metadata = createServiceDirectoryMetadata({ page: "2", capability: undefined });
  assert.equal(metadata.alternates?.canonical, "https://www.arazidigitalmedia.com/services?page=2");
  assert.equal(metadata.robots && typeof metadata.robots === "object" ? metadata.robots.index : undefined, true);
  assert.equal(metadata.robots && typeof metadata.robots === "object" ? metadata.robots.follow : undefined, true);
});

test("capability filters are followable but not independently indexed", () => {
  const metadata = createServiceDirectoryMetadata({ page: "2", capability: "technology" });
  assert.equal(metadata.alternates?.canonical, "https://www.arazidigitalmedia.com/services");
  assert.equal(metadata.robots && typeof metadata.robots === "object" ? metadata.robots.index : undefined, false);
  assert.equal(metadata.robots && typeof metadata.robots === "object" ? metadata.robots.follow : undefined, true);
});

test("tracking and malformed query values do not become canonical pagination", () => {
  const metadata = createServiceDirectoryMetadata({ page: "2junk", capability: "unknown" });
  assert.equal(metadata.alternates?.canonical, "https://www.arazidigitalmedia.com/services");
  assert.equal(serviceDirectoryPageNumber(["3", "99"]), 3);
  assert.equal(serviceDirectoryPageNumber("0"), 1);
  assert.equal(serviceDirectoryPageNumber("9999"), 9999);
  assert.equal(serviceDirectoryPageNumber("10000"), 1);
});

test("service pagination redirects beyond the last CMS page and retains valid filters", () => {
  assert.equal(getServiceDirectoryPageRedirect(4, 3, "technology"), "/services?capability=technology&page=3#all-services");
  assert.equal(getServiceDirectoryPageRedirect(2, 1, ""), "/services#all-services");
  assert.equal(getServiceDirectoryPageRedirect(2, 3, "marketing"), null);
});
