import { Marked, type Tokens } from "marked";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const safeHref = (href: string) => (/^(https?:|mailto:)/i.test(href.trim()) ? href.trim() : null);

// User-written Markdown -> HTML. Raw HTML in the source is shown as text, images are not embedded,
// and only http(s)/mailto links survive, so the output is safe to inject.
const md = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    html({ text }: Tokens.HTML | Tokens.Tag) {
      return esc(text);
    },
    link({ href, tokens }: Tokens.Link) {
      const label = this.parser.parseInline(tokens);
      const h = safeHref(href);
      return h ? `<a href="${esc(h)}" rel="nofollow noopener" target="_blank">${label}</a>` : label;
    },
    image({ href, text }: Tokens.Image) {
      const h = safeHref(href);
      return h ? `<a href="${esc(h)}" rel="nofollow noopener" target="_blank">${esc(text || h)}</a>` : esc(text);
    },
  },
});

export function renderMarkdown(src: string | null | undefined): string {
  if (!src) return "";
  return md.parse(src, { async: false }) as string;
}
