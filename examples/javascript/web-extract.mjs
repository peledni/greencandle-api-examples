// Web Article, Markdown & Metadata Extractor
// https://rapidapi.com/NirPeled/api/web-article-markdown-metadata-extractor-api
// Usage: RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY node examples/javascript/web-extract.mjs
const HOST = 'web-article-markdown-metadata-extractor-api.p.rapidapi.com';
const KEY = process.env.RAPIDAPI_KEY;
if (!KEY) throw new Error('Set RAPIDAPI_KEY first');

async function call(path, params = {}) {
  const url = new URL(path, `https://${HOST}`);
  url.search = new URLSearchParams(params);
  const res = await fetch(url, {
    headers: { 'x-rapidapi-key': KEY, 'x-rapidapi-host': HOST },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  return res.json();
}

// Main content as Markdown, plus author, date and word count.
const article = await call('/v1/extract/markdown', { url: 'https://blog.cloudflare.com/' });
console.log(article.title, `(${article.wordCount} words)`);
console.log(article.markdown.slice(0, 500));

// Title, description, Open Graph, Twitter Card, JSON-LD and links.
const meta = await call('/v1/extract/metadata', { url: 'https://stripe.com' });
console.log(meta.title, '|', meta.description);
console.log(meta.openGraph, meta.jsonLdTypes);
