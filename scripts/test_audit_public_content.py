"""Regression coverage for the bounded public content auditor."""

from __future__ import annotations

import importlib.util
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from types import SimpleNamespace


MODULE_PATH = Path(__file__).with_name("audit-public-content.py")
SPEC = importlib.util.spec_from_file_location("audit_public_content", MODULE_PATH)
assert SPEC and SPEC.loader
audit_module = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(audit_module)


class FixtureHandler(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def do_HEAD(self):
        self._respond(head=True)

    def do_GET(self):
        self._respond(head=False)

    def _respond(self, head: bool):
        path = self.path
        if path == "/robots.txt":
            body = f"Sitemap: http://127.0.0.1:{self.server.server_port}/index.xml\n".encode()
            self._send(200, "text/plain", body, head)
        elif path == "/index.xml":
            body = f'''<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
              <sitemap><loc>http://127.0.0.1:{self.server.server_port}/routes.xml</loc></sitemap>
            </sitemapindex>'''.encode()
            self._send(200, "application/xml", body, head)
        elif path == "/routes.xml":
            body = f'''<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
              <url><loc>http://127.0.0.1:{self.server.server_port}/</loc></url>
              <url><loc>http://127.0.0.1:{self.server.server_port}/page</loc></url>
              <url><loc>http://127.0.0.1:{self.server.server_port}/orphan</loc></url>
            </urlset>'''.encode()
            self._send(200, "application/xml", body, head)
        elif path == "/":
            body = b'''<html><head><title>Home - Example</title><meta name="description" content="A useful home page description."></head>
              <body><main><h1>Example home</h1><a href="/page">Page</a>
              <a href="/redirect-old">Redirect</a><a href="/missing">Missing</a>
              <img src="/image.png" alt="A useful image"><img src="/missing-image.png" alt="A missing image"></main></body></html>'''
            self._send(200, "text/html; charset=utf-8", body, head)
        elif path == "/page":
            body = b'''<html><head><title>Page - Example</title><meta name="description" content="A useful page description."></head>
              <body><main><h1>Example page</h1><a href="/">Home</a></main></body></html>'''
            self._send(200, "text/html; charset=utf-8", body, head)
        elif path == "/redirect-old":
            self.send_response(308)
            self.send_header("Location", "/page")
            self.end_headers()
        elif path == "/missing":
            self._send(404, "text/plain", b"missing", head)
        elif path == "/image.png":
            self._send(200, "image/png", b"png", head)
        elif path == "/missing-image.png":
            self._send(404, "text/plain", b"missing", head)
        else:
            self._send(404, "text/plain", b"missing", head)

    def _send(self, status: int, content_type: str, body: bytes, head: bool):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if not head:
            self.wfile.write(body)


class PublicContentAuditTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), FixtureHandler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base_url = f"http://127.0.0.1:{cls.server.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=2)

    def test_sitemap_and_already_crawled_links_are_still_checked(self):
        report = audit_module.audit(SimpleNamespace(
            base_url=self.base_url,
            timeout=2,
            max_pages=20,
            max_links=100,
            max_images=100,
            check_internal_links=True,
            check_images=True,
        ))
        summary = report["summary"]
        self.assertGreater(summary["pages_successfully_checked"], 0)
        self.assertGreater(summary["unique_internal_links_checked"], 0)
        self.assertIn("/missing", [item["url"].split(self.base_url, 1)[-1] for item in report["broken_internal_links"]])
        self.assertTrue(any(item["url"].endswith("/redirect-old") for item in report["redirect_chains"]))
        self.assertTrue(any(item["url"].endswith("/missing-image.png") for item in report["missing_images"]))
        self.assertIn(self.base_url + "/orphan", report["orphan_urls"])
        self.assertTrue(any(item["url"].endswith("/index.xml") for item in report["sitemaps"]))

    def test_link_checks_include_urls_already_seen_by_page_crawler(self):
        report = audit_module.audit(SimpleNamespace(
            base_url=self.base_url,
            timeout=2,
            max_pages=20,
            max_links=100,
            max_images=100,
            check_internal_links=True,
            check_images=False,
        ))
        checked = {item["url"] for item in report["internal_link_checks"]}
        self.assertIn(self.base_url + "/page", checked)
        self.assertGreater(len(checked), 0)


if __name__ == "__main__":
    unittest.main()
