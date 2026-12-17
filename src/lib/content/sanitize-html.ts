import sanitizeHtml from "sanitize-html";

const allowedTags = ["p", "br", "strong", "b", "em", "i", "u", "s", "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "a", "img", "figure", "figcaption", "pre", "code", "hr"];

export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags,
    allowedAttributes: { a: ["href", "name", "target", "rel"], img: ["src", "alt", "title", "width", "height"], code: ["class"], pre: ["class"] },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }, true) },
  });
}

export function articleHeadings(html: string) {
  const content = sanitizeArticleHtml(html);
  const used = new Set<string>();
  const toc: { id: string; title: string }[] = [];
  const withIds = content.replace(/<(h[2-4])([^>]*)>([\s\S]*?)<\/\1>/gi, (_match, tag: string, attrs: string, inner: string) => {
    const title = inner.replace(/<[^>]*>/g, "").trim();
    if (!title) return `<${tag}${attrs}>${inner}</${tag}>`;
    const base = title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
    let id = base; let suffix = 2;
    while (used.has(id)) id = `${base}-${suffix++}`;
    used.add(id); toc.push({ id, title });
    return `<${tag} id="${id}">${inner}</${tag}>`;
  });
  return { html: withIds, tableOfContents: toc };
}
