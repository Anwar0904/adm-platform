import importlib.util
import unittest
from pathlib import Path


MODULE_PATH = Path(__file__).with_name("audit-public-content.py")
SPEC = importlib.util.spec_from_file_location("audit_public_content", MODULE_PATH)
audit = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(audit)


class PublicAuditTests(unittest.TestCase):
    def test_placeholder_rules_are_contextual(self):
        self.assertTrue(any(pattern.search("Add enough words here so reading time is calculated properly") for _, pattern in audit.PLACEHOLDER_PATTERNS))
        self.assertTrue(any(pattern.search("This is dummy data for checking an API so please don't mind") for _, pattern in audit.PLACEHOLDER_PATTERNS))
        self.assertFalse(any(pattern.search("Technical article uses API tests and dummy datasets") for _, pattern in audit.PLACEHOLDER_PATTERNS))

    def test_parser_records_landmarks_accessible_labels_and_structured_data(self):
        parser = audit.PageParser()
        parser.feed('<main id="content"><h1>Title</h1><a href="/x" aria-label="Read more"></a><button>Open</button><script type="application/ld+json">{"@type":"Article"}</script></main>')
        self.assertEqual(parser.main_count, 1)
        self.assertEqual(parser.anchors[0]["aria_label"], "Read more")
        self.assertEqual(parser.buttons[0]["text"], "Open")
        self.assertEqual(parser.jsonld, ['{"@type":"Article"}'])

    def test_url_policy_keeps_same_origin_and_excludes_private_paths(self):
        origin = "https://www.example.com"
        self.assertEqual(audit.canonicalize_url("https://www.example.com/blogs?page=2&utm_source=x", origin), "https://www.example.com/blogs?page=2")
        self.assertIsNone(audit.canonicalize_url("https://evil.example/path", origin))
        self.assertIsNone(audit.canonicalize_url("https://www.example.com/admin/users", origin))


if __name__ == "__main__":
    unittest.main()
