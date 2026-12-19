import assert from "node:assert/strict";
import test from "node:test";

import { createBreadcrumbListJsonLd, createServiceJsonLd } from "./structured-data";

test("breadcrumb JSON-LD serializes absolute visible route labels in order", () => {
  const breadcrumbs = JSON.parse(createBreadcrumbListJsonLd([
    { name: "Home", url: "https://www.arazidigitalmedia.com/" },
    { name: "Insights", url: "https://www.arazidigitalmedia.com/blogs" },
    { name: "Article", url: "https://www.arazidigitalmedia.com/blogs/article" },
  ])) as { "@type": string; itemListElement: Array<{ position: number; name: string; item: string }> };

  assert.equal(breadcrumbs["@type"], "BreadcrumbList");
  assert.deepEqual(breadcrumbs.itemListElement.map(({ position, name }) => [position, name]), [[1, "Home"], [2, "Insights"], [3, "Article"]]);
});

test("service schema uses its approved canonical and stable ADM provider identity", () => {
  const graph = JSON.parse(createServiceJsonLd({
    name: "Approved service",
    description: "Service description.",
    url: "https://publisher.example/approved-service",
  })) as { "@graph": Array<Record<string, unknown>> };
  const [service, breadcrumbs] = graph["@graph"] ?? [];

  assert.equal(service?.["@id"], "https://publisher.example/approved-service#service");
  assert.equal(service?.url, "https://publisher.example/approved-service");
  assert.deepEqual(service?.provider, { "@id": "https://www.arazidigitalmedia.com/#organization" });
  assert.equal(breadcrumbs?.["@id"], "https://publisher.example/approved-service#breadcrumb");
});

test("service structured data omits empty editorial descriptions", () => {
  const graph = JSON.parse(createServiceJsonLd({
    name: "Service",
    description: "  ",
    url: "https://www.arazidigitalmedia.com/services/service",
  })) as { "@graph": Array<Record<string, unknown>> };
  assert.equal("description" in graph["@graph"][0]!, false);
});
