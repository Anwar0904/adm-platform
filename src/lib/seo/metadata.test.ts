import assert from "node:assert/strict";
import test from "node:test";

import {
  canonicalUrl,
  createPublicMetadata,
  isValidPublicSlug,
  organizationAndWebsiteJsonLd,
  publicRobotsDirective,
  resolvePublicRobots,
  serializeJsonLd,
} from "./metadata";

test("canonical URLs use the configured production origin and omit query strings", () => {
  assert.equal(canonicalUrl("/about///?campaign=mail#team"), "https://www.arazidigitalmedia.com/about");
  assert.equal(canonicalUrl("/"), "https://www.arazidigitalmedia.com/");
});

test("valid HTTPS editorial canonicals retain path while dropping query and fragment", () => {
  assert.equal(
    canonicalUrl("/blogs/example", "https://publisher.example/story?source=adm#top"),
    "https://publisher.example/story",
  );
  assert.equal(canonicalUrl("/blogs/example", "javascript:alert(1)"), "https://www.arazidigitalmedia.com/blogs/example");
  assert.equal(canonicalUrl("/blogs/example", "https://arazidigitalmedia.com/blogs/example/"), "https://www.arazidigitalmedia.com/blogs/example");
  assert.equal(canonicalUrl("/blogs/example", "https://www.arazidigitalmedia.com/"), "https://www.arazidigitalmedia.com/blogs/example");
  assert.equal(canonicalUrl("/blogs/example", "https://arazidigitalmedia.com/another-article"), "https://www.arazidigitalmedia.com/blogs/example");
  assert.equal(canonicalUrl("/blogs/example", "https://adm.invalid/spam"), "https://www.arazidigitalmedia.com/blogs/example");
  assert.equal(canonicalUrl("/blogs/example", "https://127.0.0.1/admin"), "https://www.arazidigitalmedia.com/blogs/example");
  assert.equal(canonicalUrl("/blogs/example", "https://writer.localhost/story"), "https://www.arazidigitalmedia.com/blogs/example");
});

test("public metadata supplies unique canonical, Open Graph and Twitter values with a fallback image", () => {
  const metadata = createPublicMetadata({
    title: "About ADM | Arazi Digital Media",
    description: "Technology, Marketing, AI and Data.",
    pathname: "/about?utm_source=ignored",
  });

  const actualTitle = metadata.title && typeof metadata.title === "object" && "absolute" in metadata.title
    ? metadata.title.absolute
    : metadata.title;
  assert.equal(actualTitle, "About ADM | Arazi Digital Media");
  assert.equal(metadata.alternates?.canonical, "https://www.arazidigitalmedia.com/about");
  assert.equal(metadata.openGraph?.url, "https://www.arazidigitalmedia.com/about");
  assert.equal(metadata.openGraph?.title, "About ADM | Arazi Digital Media");
  assert.equal(metadata.twitter?.title, "About ADM | Arazi Digital Media");
  assert.deepEqual(metadata.twitter?.images, ["/home/team.jpeg"]);
});

test("paginated Insights metadata emits a crawlable self canonical", () => {
  const metadata = createPublicMetadata({
    title: "Insights | Arazi Digital Media",
    description: "ADM insights.",
    pathname: "/blogs",
    canonicalPage: 3,
  });

  assert.equal(metadata.alternates?.canonical, "https://www.arazidigitalmedia.com/blogs?page=3");
  assert.equal(metadata.openGraph?.url, "https://www.arazidigitalmedia.com/blogs?page=3");
});

test("CMS robots directives preserve explicit noindex and nofollow choices", () => {
  assert.deepEqual(publicRobotsDirective("noindex,nofollow"), { index: false, follow: false });
  assert.deepEqual(publicRobotsDirective("index,follow"), { index: true, follow: true });
  assert.deepEqual(publicRobotsDirective("none"), { index: false, follow: false });
});

test("Preview metadata remains noindex even when public content requests indexing", () => {
  assert.deepEqual(resolvePublicRobots("preview", { index: true, follow: true }), {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false, noimageindex: true },
  });
});

test("dynamic slugs reject path separators and URL delimiters", () => {
  assert.equal(isValidPublicSlug("growth & data"), true);
  assert.equal(isValidPublicSlug("nested/slug"), false);
  assert.equal(isValidPublicSlug("bad?query"), false);
  assert.equal(isValidPublicSlug("#fragment"), false);
});

test("JSON-LD safely escapes HTML delimiters and emits verified ADM entities", () => {
  assert.equal(serializeJsonLd({ name: "</script><tag>" }), '{"name":"\\u003c/script\\u003e\\u003ctag\\u003e"}');
  const graph = JSON.parse(organizationAndWebsiteJsonLd()) as { "@graph": Array<Record<string, unknown>> };
  assert.deepEqual(graph["@graph"].map((item) => item["@type"]), ["Organization", "WebSite"]);
  assert.equal(graph["@graph"][0].name, "Arazi Digital Media");
  assert.equal(graph["@graph"][1].publisher && typeof graph["@graph"][1].publisher === "object" ? (graph["@graph"][1].publisher as Record<string, unknown>)["@id"] : undefined, "https://www.arazidigitalmedia.com/#organization");
});
