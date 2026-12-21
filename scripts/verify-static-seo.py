import json
import os
import time
import urllib.request
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit
from html.parser import HTMLParser
import xml.etree.ElementTree as ET


base_url = os.environ.get("SMOKE_BASE_URL", "http://127.0.0.1:3000").rstrip("/")
canonical_origin = os.environ["CANONICAL_ORIGIN"].rstrip("/")
namespace = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}


class MetadataParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""
        self.in_title = False
        self.meta = {}
        self.canonical = None
        self.json_ld = []
        self.in_json_ld = False
        self.json_ld_parts = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "title":
            self.in_title = True
        if tag == "meta":
            key = values.get("name") or values.get("property")
            if key and values.get("content") is not None:
                self.meta[key.lower()] = values["content"]
        if tag == "link" and values.get("rel", "").lower() == "canonical":
            self.canonical = values.get("href")
        if tag == "script" and values.get("type", "").lower() == "application/ld+json":
            self.in_json_ld = True
            self.json_ld_parts = []

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag == "script" and self.in_json_ld:
            self.json_ld.append("".join(self.json_ld_parts))
            self.in_json_ld = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self.in_json_ld:
            self.json_ld_parts.append(data)


def fetch(path):
    start = time.monotonic()
    request = urllib.request.Request(f"{base_url}{path}", headers={"User-Agent": "adm-ci-smoke/1.0"})
    with urllib.request.urlopen(request, timeout=10) as response:
        body = response.read()
        return response.status, response.headers.get("Content-Type", ""), dict(response.headers), body, time.monotonic() - start


class NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, response, code, message, headers, new_url):
        return None


def fetch_without_redirects(path):
    request = urllib.request.Request(f"{base_url}{path}", headers={"User-Agent": "adm-ci-smoke/1.0"})
    opener = urllib.request.build_opener(NoRedirectHandler)
    try:
        with opener.open(request, timeout=10) as response:
            return response.status, dict(response.headers), response.read()
    except HTTPError as response:
        return response.code, dict(response.headers), response.read()


robots_status, robots_type, _, robots_body, _ = fetch("/robots.txt")
sitemap_status, sitemap_type, _, sitemap_body, sitemap_seconds = fetch("/sitemap.xml")

assert robots_status == 200, f"robots status: {robots_status}"
assert robots_type.lower().startswith("text/plain"), f"robots content type: {robots_type}"
robots_text = robots_body.decode("utf-8")
assert f"Sitemap: {canonical_origin}/sitemap.xml" in robots_text
assert f"Sitemap: {canonical_origin}/cms-sitemap.xml" in robots_text
assert "Disallow: /*?*" not in robots_text, "query blanket must not block crawlable paginated content"

assert sitemap_status == 200, f"sitemap status: {sitemap_status}"
assert all(path in robots_text for path in ("/admin", "/api", "/auth")), "robots.txt must exclude private route families"
assert sitemap_type.lower().startswith(("application/xml", "text/xml")), f"sitemap content type: {sitemap_type}"
assert sitemap_seconds < 2, f"static sitemap took {sitemap_seconds:.3f}s"
root = ET.fromstring(sitemap_body)
assert root.tag == f"{{{namespace['sm']}}}urlset", f"unexpected XML root: {root.tag}"
locations = [node.text or "" for node in root.findall("sm:url/sm:loc", namespace)]
assert len(locations) == len(set(locations)), "static sitemap contains duplicate locations"
assert f"{canonical_origin}/" in locations, "home URL missing"
for path in ("/services/technology", "/services/marketing", "/services/ai", "/services/data"):
    assert f"{canonical_origin}{path}" in locations, f"expected route missing: {path}"
for absent_path in ("/team", "/faq", "/portfolio/example", "/industries/example"):
    assert f"{canonical_origin}{absent_path}" not in locations, f"unexpected route present: {absent_path}"
assert all(location.startswith(f"{canonical_origin}/") for location in locations)
assert all("?" not in location and "#" not in location for location in locations), "sitemap locations must be canonical paths without query or fragment"

metadata_routes = (
    "/", "/about", "/about/sustainability", "/about/leadership-governance",
    "/about/leadership-governance/leadership-board",
    "/about/leadership-governance/executive-committee",
    "/about/leadership-governance/management-committee", "/services",
    "/services/technology", "/services/marketing", "/services/ai", "/services/data",
    "/industries", "/portfolio", "/blogs", "/contact", "/consultation",
    "/faqs", "/privacy-policy", "/terms", "/cookies",
)
route_metadata = {}
for path in metadata_routes:
    status, _, headers, body, _ = fetch(path)
    assert status == 200, f"{path} status: {status}"
    assert "noindex" not in headers.get("X-Robots-Tag", "").lower(), f"Production route unexpectedly noindex: {path}"
    parser = MetadataParser()
    parser.feed(body.decode("utf-8", errors="replace"))
    expected_path = path if path != "/" else "/"
    expected_canonical = f"{canonical_origin}{expected_path}"
    if path == "/":
        # Next serializes the root canonical as the origin without a redundant slash.
        expected_canonical_values = {canonical_origin, f"{canonical_origin}/"}
    else:
        expected_canonical_values = {expected_canonical}
    assert parser.title.strip(), f"title missing: {path}"
    assert parser.meta.get("description"), f"description missing: {path}"
    assert "noindex" not in parser.meta.get("robots", "").lower(), f"Production metadata unexpectedly noindex: {path}"
    assert parser.canonical in expected_canonical_values, f"canonical mismatch for {path}: {parser.canonical}"
    assert parser.meta.get("og:title"), f"Open Graph title missing: {path}"
    assert parser.meta.get("og:description"), f"Open Graph description missing: {path}"
    assert parser.meta.get("og:url") in expected_canonical_values, f"Open Graph URL mismatch: {path}"
    assert parser.meta.get("og:image"), f"Open Graph image missing: {path}"
    assert parser.meta.get("twitter:card") == "summary_large_image", f"Twitter card missing: {path}"
    assert parser.meta.get("twitter:title"), f"Twitter title missing: {path}"
    route_metadata[path] = {"title": parser.title.strip(), "canonical": parser.canonical}

assert len({item["title"] for item in route_metadata.values()}) == len(route_metadata), "metadata titles must be unique across smoke routes"

testimonial_status, _, testimonial_headers, testimonial_body, _ = fetch("/testimonials")
assert testimonial_status == 200, f"/testimonials status: {testimonial_status}"
testimonial_parser = MetadataParser()
testimonial_parser.feed(testimonial_body.decode("utf-8", errors="replace"))
assert "noindex" in testimonial_parser.meta.get("robots", "").lower(), "unapproved customer stories should remain outside search results"
assert "/testimonials" not in locations, "unapproved customer stories should not be submitted in the sitemap"

for path, canonical in (
    ("/blogs?page=2", f"{canonical_origin}/blogs?page=2"),
    ("/services?page=2", f"{canonical_origin}/services?page=2"),
):
    status, headers, body = fetch_without_redirects(path)
    if status in (307, 308):
        destination = urlsplit(urljoin(f"{base_url}/", headers.get("Location", "")))
        base = urlsplit(base_url)
        expected_path = path.split("?", 1)[0]
        assert destination.scheme == base.scheme and destination.netloc == base.netloc, f"pagination redirect escaped the site origin: {path}"
        assert destination.path == expected_path, f"pagination redirect left its directory: {path} -> {destination.geturl()}"
        assert destination.query == "", f"pagination redirect retained a non-canonical query: {path} -> {destination.geturl()}"
        allowed_fragments = {"all-services"} if expected_path == "/services" else {""}
        assert destination.fragment in allowed_fragments, f"pagination redirect retained an unexpected fragment: {path} -> {destination.geturl()}"
        continue
    assert status == 200, f"paginated route status: {path} {status}"
    assert "noindex" not in headers.get("X-Robots-Tag", "").lower(), f"paginated route blocked by response header: {path}"
    parser = MetadataParser()
    parser.feed(body.decode("utf-8", errors="replace"))
    assert parser.canonical == canonical, f"paginated canonical mismatch for {path}: {parser.canonical}"
    assert "noindex" not in parser.meta.get("robots", "").lower(), f"pagination should remain indexable: {path}"

filtered_status, _, _, filtered_body, _ = fetch("/services?capability=technology")
assert filtered_status == 200, "filtered service directory unavailable"
filtered_parser = MetadataParser()
filtered_parser.feed(filtered_body.decode("utf-8", errors="replace"))
assert filtered_parser.canonical == f"{canonical_origin}/services", "service filters should canonicalize to the directory"
assert "noindex" in filtered_parser.meta.get("robots", "").lower(), "service capability filters should be noindex"
assert "nofollow" not in filtered_parser.meta.get("robots", "").lower(), "service filter links must remain followable"

home_parser = MetadataParser()
home_parser.feed(fetch("/")[3].decode("utf-8", errors="replace"))
structured_data = [json.loads(value) for value in home_parser.json_ld]
assert any(
    isinstance(value, dict) and any(
        isinstance(item, dict) and item.get("@type") in ("Organization", "WebSite")
        for item in value.get("@graph", [])
    )
    for value in structured_data
), "homepage Organization/WebSite JSON-LD missing or invalid"

print(json.dumps({
    "robots_status": robots_status,
    "robots_content_type": robots_type,
    "sitemap_status": sitemap_status,
    "sitemap_content_type": sitemap_type,
    "sitemap_seconds": round(sitemap_seconds, 3),
    "sitemap_url_count": len(locations),
    "metadata_route_count": len(route_metadata),
    "canonical_origin": canonical_origin,
}, sort_keys=True))
