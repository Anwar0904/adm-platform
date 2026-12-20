#!/usr/bin/env python3
"""Read-only audit of public sitemap routes and same-origin links.

The auditor performs bounded GET/HEAD requests only. It never submits forms,
uses credentials, follows cross-origin redirects, or writes to the CMS.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
from collections import deque
from html.parser import HTMLParser
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlencode, urljoin, urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from xml.etree import ElementTree


USER_AGENT = "ADM-public-content-audit/1.0"
DEFAULT_ORIGIN = "https://www.arazidigitalmedia.com"
SITEMAPS = ("/sitemap.xml", "/cms-sitemap.xml")
PRIVATE_PREFIXES = ("/admin", "/api", "/auth", "/checkout")
MAX_RESPONSE_BYTES = 2_000_000
MAX_LINKS = 200
MAX_IMAGES = 200
REMOTE_IMAGE_HOSTS = (
    "encrypted-tbn0.gstatic.com",
    "images.unsplash.com",
    "randomuser.me",
)

# These patterns target unmistakable editorial placeholders or instructions.
# General terms such as API, test, testing, dummy dataset, or placeholder API
# are deliberately not sufficient on their own.
PLACEHOLDER_PATTERNS = (
    ("high", re.compile(r"\blorem\s+ipsum\b", re.I)),
    ("high", re.compile(r"\[(?:insert|add|replace|todo|placeholder)\b[^\]]{0,160}\]", re.I)),
    ("high", re.compile(r"\b(?:insert|replace)\s+(?:your|the|a|an)?\s*(?:title|heading|description|text|content|copy|name|date|link|image|client|company|service|role)\s+here\b", re.I)),
    ("high", re.compile(r"\badd\s+enough\s+words?\b.{0,120}\breading[ -]?time\b", re.I)),
    ("high", re.compile(r"\b(?:this|these)\s+(?:is|are)?\s*(?:just\s+)?(?:temporary\s+)?(?:qa|preview|staging|test)\s+(?:article|service|content|record|profile|copy)\b", re.I)),
    ("high", re.compile(r"\b(?:for testing purposes only|temporary qa content|developer test record|test record for preview)\b", re.I)),
    ("high", re.compile(r"\bdummy data for checking an api\b.{0,140}\b(?:please don't mind|please ignore|testing only)\b", re.I)),
    ("medium", re.compile(r"\b(?:sample|dummy|placeholder)\s+(?:content|copy|record|service|article|profile)\b", re.I)),
)
PLACEHOLDER_REDACT = re.compile(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?:\+?\d[\d ()-]{7,}\d)")
TITLE_STOP_WORDS = {"a", "an", "and", "as", "at", "by", "for", "from", "in", "of", "on", "or", "the", "to", "with", "why"}


class SameOriginRedirectHandler(HTTPRedirectHandler):
    def __init__(self, origin: str):
        super().__init__()
        self.origin = origin
        self.history: list[dict[str, object]] = []

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        resolved = urljoin(req.full_url, newurl)
        self.history.append({"status": code, "from": req.full_url, "to": resolved})
        if origin_of(resolved) != self.origin:
            raise HTTPError(req.full_url, code, "Cross-origin redirect not followed", headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, resolved)


def origin_of(url: str) -> str:
    parts = urlsplit(url)
    return f"{parts.scheme.lower()}://{parts.netloc.lower()}"


def canonicalize_url(url: str, origin: str) -> str | None:
    parts = urlsplit(url)
    if origin_of(url) != origin or parts.username or parts.password:
        return None
    path = parts.path or "/"
    if any(path.lower().startswith(prefix) for prefix in PRIVATE_PREFIXES):
        return None
    query = parse_qs(parts.query, keep_blank_values=False)
    allowed_query = {"page": query["page"][:1]} if "page" in query and query["page"][:1] else {}
    return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), path, urlencode(allowed_query, doseq=True), ""))


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title_parts: list[str] = []
        self.description = ""
        self.canonical = ""
        self.robots = ""
        self.meta: dict[str, str] = {}
        self.h1: list[str] = []
        self.headings: list[tuple[int, str]] = []
        self.main_count = 0
        self.anchors: list[dict[str, str]] = []
        self.images: list[dict[str, str]] = []
        self.text_parts: list[str] = []
        self._title_depth = 0
        self._skip_depth = 0
        self._heading_level = 0
        self._heading_parts: list[str] = []
        self._anchor: dict[str, str] | None = None
        self._button: dict[str, str] | None = None
        self.buttons: list[dict[str, str]] = []
        self.ids: list[str] = []
        self.jsonld: list[str] = []
        self._jsonld_parts: list[str] = []
        self._jsonld_depth = 0

    def handle_starttag(self, tag: str, attrs):
        values = dict(attrs)
        name = tag.lower()
        if values.get("id"):
            self.ids.append(values["id"])
        if name == "script" and values.get("type", "").lower() == "application/ld+json":
            self._jsonld_depth += 1
            self._jsonld_parts = []
        if name in {"script", "style", "noscript", "svg"}:
            self._skip_depth += 1
        if name == "title":
            self._title_depth += 1
        if name == "meta":
            key = (values.get("name") or values.get("property") or "").lower()
            content = values.get("content", "")
            if key: self.meta[key] = content
            if key == "description": self.description = content
            if key == "robots": self.robots = content
        if name == "link" and "canonical" in values.get("rel", "").lower().split():
            self.canonical = values.get("href", "")
        if name == "main": self.main_count += 1
        if name in {"h1", "h2", "h3", "h4", "h5", "h6"}:
            self._heading_level = int(name[1])
            self._heading_parts = []
        if name == "a":
            self._anchor = {"href": values.get("href", ""), "text": "", "aria_label": values.get("aria-label", ""), "title": values.get("title", ""), "image_alt": ""}
        if name == "img":
            image = {"src": values.get("src", "").strip(), "alt": values.get("alt", "").strip()}
            if image["src"]: self.images.append(image)
            for candidate in values.get("srcset", "").split(","):
                candidate_url = candidate.strip().split(" ", 1)[0]
                if candidate_url: self.images.append({"src": candidate_url, "alt": image["alt"]})
            if self._anchor is not None: self._anchor["image_alt"] += image["alt"]
        if name == "source":
            for candidate in values.get("srcset", "").split(","):
                candidate_url = candidate.strip().split(" ", 1)[0]
                if candidate_url: self.images.append({"src": candidate_url, "alt": ""})
            if values.get("src", "").strip(): self.images.append({"src": values["src"].strip(), "alt": ""})
        if name == "button":
            self._button = {"text": "", "aria_label": values.get("aria-label", ""), "title": values.get("title", "")}

    def handle_endtag(self, tag: str):
        name = tag.lower()
        if name == "title" and self._title_depth:
            self._title_depth -= 1
        if name in {"h1", "h2", "h3", "h4", "h5", "h6"} and self._heading_level:
            heading = " ".join("".join(self._heading_parts).split())
            self.headings.append((self._heading_level, heading))
            if self._heading_level == 1: self.h1.append(heading)
            self._heading_level = 0
            self._heading_parts = []
        if name == "a" and self._anchor is not None:
            self.anchors.append(self._anchor)
            self._anchor = None
        if name == "button" and self._button is not None:
            self.buttons.append(self._button)
            self._button = None
        if name == "script" and self._jsonld_depth:
            raw = "".join(self._jsonld_parts).strip()
            if raw: self.jsonld.append(raw)
            self._jsonld_depth = 0
            self._jsonld_parts = []
        if name in {"script", "style", "noscript", "svg"} and self._skip_depth:
            self._skip_depth -= 1

    def handle_data(self, data: str):
        if self._title_depth: self.title_parts.append(data)
        if self._heading_level: self._heading_parts.append(data)
        if self._anchor is not None: self._anchor["text"] += data
        if self._button is not None: self._button["text"] += data
        if self._jsonld_depth: self._jsonld_parts.append(data)
        if not self._skip_depth and data.strip(): self.text_parts.append(data)

    @property
    def title(self) -> str:
        return " ".join("".join(self.title_parts).split())

    @property
    def text(self) -> str:
        return " ".join(" ".join(self.text_parts).split())


def fetch(url: str, opener, timeout: int, method: str = "GET") -> dict:
    request = Request(url, headers={"User-Agent": USER_AGENT, "Accept": "text/html,application/xml,text/plain,*/*"}, method=method)
    started = time.monotonic()
    handler = next((item for item in opener.handlers if isinstance(item, SameOriginRedirectHandler)), None)
    history_start = len(handler.history) if handler else 0
    try:
        with opener.open(request, timeout=timeout) as response:
            body = response.read(MAX_RESPONSE_BYTES + 1)
            truncated = len(body) > MAX_RESPONSE_BYTES
            if truncated: body = body[:MAX_RESPONSE_BYTES]
            return {"status": response.status, "final_url": response.geturl(), "content_type": response.headers.get("Content-Type", ""), "body": body, "seconds": round(time.monotonic() - started, 3), "truncated": truncated, "redirect_chain": handler.history[history_start:] if handler else []}
    except HTTPError as error:
        error.close()
        return {"status": error.code, "final_url": error.geturl(), "content_type": error.headers.get("Content-Type", "") if error.headers else "", "body": b"", "seconds": round(time.monotonic() - started, 3), "truncated": False, "error": "http_error", "redirect_chain": handler.history[history_start:] if handler else []}
    except (URLError, TimeoutError, OSError) as error:
        reason = getattr(error, "reason", error)
        return {"status": None, "final_url": url, "content_type": "", "body": b"", "seconds": round(time.monotonic() - started, 3), "truncated": False, "error": type(reason).__name__, "redirect_chain": handler.history[history_start:] if handler else []}


def parse_sitemap(body: bytes, base: str) -> list[str]:
    return [entry["url"] for entry in parse_sitemap_entries(body, base)]


def parse_sitemap_entries(body: bytes, base: str) -> list[dict[str, str]]:
    try:
        root = ElementTree.fromstring(body)
    except ElementTree.ParseError:
        return []
    root_type = root.tag.rsplit("}", 1)[-1]
    entry_type = "sitemap" if root_type == "sitemapindex" else "url"
    entries = []
    for url_node in root:
        if url_node.tag.rsplit("}", 1)[-1] not in {"url", "sitemap"}:
            continue
        values = {element.tag.rsplit("}", 1)[-1]: (element.text or "").strip() for element in url_node}
        canonical = canonicalize_url(values.get("loc", ""), origin_of(base))
        if canonical:
            entries.append({"url": canonical, "lastmod": values.get("lastmod", ""), "type": entry_type})
    return entries


def text_words(value: str) -> set[str]:
    return {word for word in re.findall(r"[a-z0-9]+", value.lower()) if len(word) > 2 and word not in TITLE_STOP_WORDS}


def image_opener(url: str, same_origin_opener, site_origin: str):
    parts = urlsplit(url)
    hostname = (parts.hostname or "").lower().rstrip(".")
    if parts.username or parts.password:
        return None
    if origin_of(url) == site_origin:
        return same_origin_opener
    if parts.scheme != "https":
        return None
    if hostname not in REMOTE_IMAGE_HOSTS and not hostname.endswith(".public.blob.vercel-storage.com"):
        return None
    return build_opener(SameOriginRedirectHandler(origin_of(url)))


def inspect_page(url: str, opener, timeout: int, origin: str) -> tuple[dict, list[str], list[str]]:
    response = fetch(url, opener, timeout)
    page = {key: response[key] for key in ("status", "final_url", "content_type", "seconds", "truncated", "redirect_chain")}
    page["url"] = url
    page["issues"] = []
    if response.get("error"): page["issues"].append({"severity": "medium", "code": "request-failed", "evidence": response["error"]})
    if response["status"] != 200 or "html" not in response["content_type"].lower():
        if response["status"] == 200: page["issues"].append({"severity": "medium", "code": "not-html", "evidence": response["content_type"]})
        return page, [], []

    parser = PageParser()
    parser.feed(response["body"].decode("utf-8", errors="replace"))
    page.update({"title": parser.title, "description": parser.description.strip(), "canonical": urljoin(url, parser.canonical) if parser.canonical else "", "robots": parser.robots, "h1": parser.h1, "main_count": parser.main_count})
    issues = page["issues"]
    if not parser.canonical: issues.append({"severity": "medium", "code": "missing-canonical"})
    if not parser.meta.get("og:title"): issues.append({"severity": "low", "code": "missing-og-title"})
    if not parser.meta.get("og:description"): issues.append({"severity": "low", "code": "missing-og-description"})
    if not parser.meta.get("og:image"): issues.append({"severity": "low", "code": "missing-og-image"})
    if not parser.meta.get("twitter:card"): issues.append({"severity": "low", "code": "missing-twitter-card"})
    elif parser.meta.get("twitter:card") not in {"summary", "summary_large_image", "app", "player"}:
        issues.append({"severity": "medium", "code": "invalid-twitter-card", "evidence": parser.meta.get("twitter:card", "")[:80]})
    jsonld_types = []
    for raw in parser.jsonld:
        try:
            data = json.loads(raw)
            nodes = data if isinstance(data, list) else [data]
            for node in list(nodes):
                if isinstance(node, dict) and isinstance(node.get("@graph"), list):
                    nodes.extend(item for item in node["@graph"] if isinstance(item, dict))
                if isinstance(node, dict) and node.get("@type"):
                    jsonld_types.extend(node["@type"] if isinstance(node["@type"], list) else [node["@type"]])
        except (json.JSONDecodeError, TypeError):
            issues.append({"severity": "medium", "code": "invalid-jsonld"})
    page["jsonld_types"] = sorted(set(jsonld_types))
    if not parser.jsonld: issues.append({"severity": "info", "code": "no-jsonld"})
    duplicate_ids = sorted({identifier for identifier in parser.ids if parser.ids.count(identifier) > 1})
    page["duplicate_ids"] = duplicate_ids
    for identifier in duplicate_ids: issues.append({"severity": "medium", "code": "duplicate-id", "evidence": identifier[:120]})
    unnamed_links = [a for a in parser.anchors if not (a["text"].strip() or a["aria_label"].strip() or a["title"].strip() or a["image_alt"].strip())]
    unnamed_buttons = [b for b in parser.buttons if not (b["text"].strip() or b["aria_label"].strip() or b["title"].strip())]
    for _ in unnamed_links[:5]: issues.append({"severity": "medium", "code": "link-missing-accessible-name"})
    for _ in unnamed_buttons[:5]: issues.append({"severity": "medium", "code": "button-missing-accessible-name"})
    if not parser.title: issues.append({"severity": "high", "code": "missing-title"})
    if not parser.description: issues.append({"severity": "medium", "code": "missing-description"})
    if len(parser.h1) == 0: issues.append({"severity": "medium", "code": "missing-h1"})
    if len(parser.h1) > 1: issues.append({"severity": "high", "code": "duplicate-h1", "evidence": parser.h1[:4]})
    if parser.main_count != 1: issues.append({"severity": "high", "code": "main-landmark-count", "evidence": parser.main_count})
    if parser.canonical:
        canonical_parts = urlsplit(page["canonical"])
        if canonical_parts.scheme != "https" or origin_of(page["canonical"]) != origin:
            # Public editorial external canonicals remain visible for owner review.
            issues.append({"severity": "info", "code": "external-or-nonhttps-canonical", "evidence": page["canonical"]})
        elif parser.meta.get("og:url") and urljoin(url, parser.meta["og:url"]) != page["canonical"]:
            issues.append({"severity": "medium", "code": "og-url-canonical-mismatch", "evidence": {"og_url": parser.meta["og:url"], "canonical": page["canonical"]}})
    if "noindex" in parser.robots.lower():
        issues.append({"severity": "medium", "code": "public-route-noindex", "evidence": parser.robots})

    route_path = urlsplit(url).path
    if route_path.startswith("/blogs/") and parser.h1 and parser.title:
        slug_words = text_words(route_path.rstrip("/").split("/")[-1].replace("-", " "))
        match_words = text_words(parser.title + " " + parser.h1[0])
        if slug_words and len(slug_words & match_words) / len(slug_words) < 0.35:
            issues.append({"severity": "medium", "code": "title-route-mismatch", "evidence": {"title": parser.title, "h1": parser.h1[0], "slug": route_path.rsplit("/", 1)[-1]}})

    text = parser.text
    for severity, pattern in PLACEHOLDER_PATTERNS:
        match = pattern.search(text)
        if match:
            evidence = PLACEHOLDER_REDACT.sub("[redacted]", match.group(0))[:180]
            issues.append({"severity": severity, "code": "suspected-placeholder-content", "evidence": evidence})

    previous_level = None
    for level, heading in parser.headings:
        if previous_level is not None and heading and level > previous_level + 1:
            issues.append({"severity": "medium", "code": "heading-level-skip", "evidence": {"previous_level": previous_level, "level": level, "heading": heading[:120]}})
            break
        if heading: previous_level = level

    if route_path.startswith("/blogs/") and len(parser.h1) == 1 and parser.title:
        title_words = text_words(parser.title)
        heading_words = text_words(parser.h1[0])
        if len(title_words) >= 4 and len(heading_words) >= 4:
            overlap = len(title_words & heading_words) / min(len(title_words), len(heading_words))
            if overlap < 0.2:
                issues.append({"severity": "high", "code": "title-h1-mismatch", "evidence": {"title": parser.title, "h1": parser.h1[0]}})

    if re.search(r"\b(?:no articles|no services|content is being reviewed|temporarily unavailable|not available yet)\b", text, re.I):
        issues.append({"severity": "medium", "code": "possibly-empty-or-unavailable-public-section"})

    links = []
    for anchor in parser.anchors:
        href = anchor.get("href", "").strip()
        if not href or href.startswith(("#", "mailto:", "tel:", "javascript:")):
            continue
        resolved = urljoin(url, href)
        normalized = canonicalize_url(resolved, origin)
        if normalized: links.append(normalized)
    images = []
    for image in parser.images:
        resolved = urljoin(url, image["src"])
        if urlsplit(resolved).scheme in {"http", "https"} and not urlsplit(resolved).username and not urlsplit(resolved).password:
            images.append(resolved)
    return page, links, images


def audit(args) -> dict:
    base = args.base_url.rstrip("/")
    parts = urlsplit(base)
    if parts.scheme != "https" and not (parts.hostname in {"localhost", "127.0.0.1"} and parts.scheme == "http"):
        raise ValueError("Base URL must use HTTPS, except local HTTP testing.")
    if parts.username or parts.password or parts.query or parts.fragment:
        raise ValueError("Base URL must be an origin or path without credentials, query, or fragment.")
    origin = origin_of(base)
    opener = build_opener(SameOriginRedirectHandler(origin))
    started = time.monotonic()

    robots = fetch(urljoin(base + "/", "robots.txt"), opener, args.timeout)
    robots_text = robots["body"].decode("utf-8", errors="replace")
    robots_sitemaps = [
        canonicalize_url(urljoin(base + "/", match.group(1).strip()), origin)
        for match in re.finditer(r"(?im)^\s*sitemap:\s*(\S+)", robots_text)
    ]
    sitemap_queue = deque(dict.fromkeys(
        [urljoin(base + "/", path.lstrip("/")) for path in SITEMAPS]
        + [url for url in robots_sitemaps if url]
    ))
    sitemap_urls: list[str] = []
    sitemap_results = []
    sitemap_entries = []
    visited_sitemaps: set[str] = set()
    while sitemap_queue and len(visited_sitemaps) < 20:
        sitemap_url = sitemap_queue.popleft()
        if sitemap_url in visited_sitemaps: continue
        visited_sitemaps.add(sitemap_url)
        result = fetch(sitemap_url, opener, args.timeout)
        sitemap_results.append({"url": sitemap_url, "status": result["status"], "content_type": result["content_type"], "seconds": result["seconds"], "redirect_chain": result.get("redirect_chain", [])})
        if result["status"] == 200:
            for entry in parse_sitemap_entries(result["body"], base):
                if entry["type"] == "sitemap":
                    sitemap_queue.append(entry["url"])
                else:
                    sitemap_entries.append(entry | {"source_sitemap": sitemap_url})
                    sitemap_urls.append(entry["url"])

    seed_urls = [urlunsplit((parts.scheme, parts.netloc, parts.path or "/", "", ""))]
    seed_urls.extend(sitemap_urls)
    queue = deque(dict.fromkeys(seed_urls))
    visited: set[str] = set()
    pages = []
    discovered_links: set[str] = set()
    discovered_images: set[str] = set()
    while queue and len(pages) < args.max_pages:
        url = queue.popleft()
        if url in visited: continue
        visited.add(url)
        page, links, images = inspect_page(url, opener, args.timeout, origin)
        pages.append(page)
        discovered_images.update(images)
        for link in links:
            discovered_links.add(link)
            if link not in visited and link not in queue and len(visited) + len(queue) < args.max_pages:
                queue.append(link)

    link_checks = []
    if args.check_internal_links:
        candidates = sorted(discovered_links)[:args.max_links]
        for url in candidates:
            response = fetch(url, opener, args.timeout, method="HEAD")
            method_used = "HEAD"
            status = response["status"]
            if status in (405, 501):
                response = fetch(url, opener, args.timeout, method="GET")
                method_used = "GET"
                status = response["status"]
            link_checks.append({"url": url, "status": status, "final_url": response["final_url"], "method": method_used, "ok": status is not None and 200 <= status < 400, "redirect_chain": response.get("redirect_chain", []), **({"error": response["error"]} if response.get("error") else {})})

    image_checks = []
    skipped_images = []
    if args.check_images:
        for url in sorted(discovered_images)[:args.max_images]:
            resource_opener = image_opener(url, opener, origin)
            if resource_opener is None:
                skipped_images.append({"url": url, "reason": "origin_not_in_public_image_allowlist"})
                continue
            response = fetch(url, resource_opener, args.timeout, method="HEAD")
            method_used = "HEAD"
            status = response["status"]
            if status in (405, 501):
                response = fetch(url, resource_opener, args.timeout, method="GET")
                method_used = "GET"
                status = response["status"]
            image_checks.append({"url": url, "status": status, "final_url": response["final_url"], "method": method_used, "ok": status is not None and 200 <= status < 400, "redirect_chain": response.get("redirect_chain", []), **({"error": response["error"]} if response.get("error") else {})})

    issues = [issue | {"url": page["url"]} for page in pages for issue in page["issues"]]
    suspected_codes = {"suspected-placeholder-content", "title-route-mismatch", "title-h1-mismatch", "possibly-empty-or-unavailable-public-section"}
    for issue in issues:
        if issue["code"] in suspected_codes:
            issue["classification"] = "suspected-content"
        elif issue["severity"] == "info":
            issue["classification"] = "review"
        else:
            issue["classification"] = "observed-defect"
    suspected_content = [issue for issue in issues if issue["classification"] == "suspected-content"]
    confirmed_defects = [issue for issue in issues if issue["classification"] == "observed-defect"]
    review_items = [issue for issue in issues if issue["classification"] == "review"]
    orphan_urls = sorted(set(sitemap_urls) - discovered_links - {seed_urls[0]})
    broken_links = [check for check in link_checks if not check["ok"]]
    missing_images = [check for check in image_checks if check["status"] in (404, 410)]
    unavailable_images = [check for check in image_checks if not check["ok"] and check not in missing_images]
    redirect_chains = [
        {"scope": scope, "url": item.get("url", ""), "hops": item.get("redirect_chain", [])}
        for scope, items in (("page", pages), ("internal_link", link_checks), ("image", image_checks))
        for item in items if item.get("redirect_chain")
    ]
    unexpected_server_errors = [
        {"url": page["url"], "status": page["status"], "final_url": page["final_url"]}
        for page in pages if isinstance(page["status"], int) and page["status"] >= 500
    ]
    discovered_page_urls = set(seed_urls) | set(sitemap_urls) | discovered_links
    successful_pages = [page for page in pages if page["status"] == 200 and "html" in page["content_type"].lower()]
    return {
        "base_url": base,
        "started_at_epoch": int(time.time()),
        "elapsed_seconds": round(time.monotonic() - started, 3),
        "limits": {"max_pages": args.max_pages, "max_links": args.max_links if args.check_internal_links else 0, "max_images": args.max_images if args.check_images else 0, "timeout_seconds": args.timeout, "response_bytes": MAX_RESPONSE_BYTES},
        "robots": {"status": robots["status"], "content_type": robots["content_type"]},
        "robots_sitemaps": [url for url in robots_sitemaps if url],
        "sitemaps": sitemap_results,
        "sitemap_entries": sitemap_entries,
        "summary": {"pages_discovered": len(discovered_page_urls), "pages_audited": len(pages), "pages_successfully_checked": len(successful_pages), "sitemap_urls": len(set(sitemap_urls)), "internal_links_discovered": len(discovered_links), "unique_internal_links_checked": len(link_checks), "internal_links_unchecked_due_to_limit": max(0, len(discovered_links) - len(link_checks)), "broken_internal_links": len(broken_links), "images_discovered": len(discovered_images), "images_checked": len(image_checks), "images_unchecked": max(0, len(discovered_images) - len(image_checks)), "missing_images": len(missing_images), "unavailable_images": len(unavailable_images), "orphan_pages": len(orphan_urls), "redirect_chains": len(redirect_chains), "unexpected_server_errors": len(unexpected_server_errors), "issues": len(issues), "observed_defects": len(confirmed_defects), "suspected_content": len(suspected_content), "review_items": len(review_items), "high": sum(issue["severity"] == "high" for issue in issues), "medium": sum(issue["severity"] == "medium" for issue in issues), "low": sum(issue["severity"] == "low" for issue in issues)},
        "pages": pages,
        "issues": issues,
        "observed_defects": confirmed_defects,
        "suspected_content": suspected_content,
        "review_items": review_items,
        "internal_link_checks": link_checks,
        "broken_internal_links": broken_links,
        "image_checks": image_checks,
        "missing_images": missing_images,
        "unavailable_images": unavailable_images,
        "skipped_images": skipped_images,
        "orphan_urls": orphan_urls,
        "redirect_chains": redirect_chains,
        "unexpected_server_errors": unexpected_server_errors,
        "network_policy": "bounded GET/HEAD only; same-origin pages and links; images limited to site origin and configured public image hosts; no credentials, forms, or writes",
    }


def render_text(report: dict) -> str:
    summary = report["summary"]
    lines = [f"Public content audit: {report['base_url']}", f"Pages discovered/audited/successfully checked: {summary['pages_discovered']}/{summary['pages_audited']}/{summary['pages_successfully_checked']}; unique internal links checked: {summary['unique_internal_links_checked']} ({summary['broken_internal_links']} broken); images discovered/checked/missing/unavailable: {summary['images_discovered']}/{summary['images_checked']}/{summary['missing_images']}/{summary['unavailable_images']}; orphans: {summary['orphan_pages']}; redirect chains: {summary['redirect_chains']}; unexpected server errors: {summary['unexpected_server_errors']}; issues: {summary['issues']} (observed {summary['observed_defects']}, suspected content {summary['suspected_content']}, review {summary['review_items']}; high {summary['high']}, medium {summary['medium']}, low {summary['low']})."]
    for issue in report["issues"]:
        evidence = f" — {issue['evidence']}" if "evidence" in issue else ""
        classification = issue.get("classification", "observed-defect")
        lines.append(f"[{issue['severity'].upper()} · {classification}] {issue['code']} {issue['url']}{evidence}")
    for issue in report["broken_internal_links"]:
        lines.append(f"[MEDIUM] broken-internal-link {issue['url']} — HTTP {issue['status']}")
    for image in report["missing_images"]:
        lines.append(f"[MEDIUM] missing-image {image['url']} — HTTP {image['status']}")
    for chain in report["redirect_chains"]:
        lines.append(f"[INFO] redirect-chain {chain['scope']} {chain['url']} — {len(chain['hops'])} hop(s)")
    for url in report["orphan_urls"]:
        lines.append(f"[INFO] sitemap-orphan {url}")
    if len(lines) == 2: lines.append("No rule-based issues were found; review source-specific and editorial accuracy separately.")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default=DEFAULT_ORIGIN, help="Public site origin or local test URL (HTTPS required except localhost).")
    parser.add_argument("--max-pages", type=int, default=100, help="Maximum same-origin HTML pages to fetch (1-500).")
    parser.add_argument("--timeout", type=int, default=8, help="Per-request timeout in seconds (1-30).")
    parser.add_argument("--check-internal-links", action="store_true", help="HEAD-check discovered same-origin links only; falls back to bounded GET if HEAD is unsupported.")
    parser.add_argument("--max-links", type=int, default=MAX_LINKS, help="Maximum discovered same-origin links to check (1-200).")
    parser.add_argument("--check-images", action="store_true", help="Check same-origin and configured public image URLs using HEAD, with bounded GET fallback.")
    parser.add_argument("--max-images", type=int, default=MAX_IMAGES, help="Maximum discovered images to check (1-200).")
    parser.add_argument("--format", choices=("text", "json", "both"), default="both", help="Output a readable summary, structured JSON, or both.")
    args = parser.parse_args()
    if not 1 <= args.max_pages <= 500 or not 1 <= args.timeout <= 30 or not 1 <= args.max_links <= MAX_LINKS or not 1 <= args.max_images <= MAX_IMAGES:
        parser.error("Limits out of range: pages 1-500, timeout 1-30 seconds, max links 1-200, max images 1-200.")
    try:
        report = audit(args)
    except ValueError as error:
        parser.error(str(error))
    if args.format in ("text", "both"):
        print(render_text(report))
    if args.format == "both": print("\n--- JSON ---")
    if args.format in ("json", "both"):
        print(json.dumps(report, ensure_ascii=False, indent=2))
    return 1 if report["summary"]["high"] or report["summary"]["broken_internal_links"] else 0


if __name__ == "__main__":
    sys.exit(main())
