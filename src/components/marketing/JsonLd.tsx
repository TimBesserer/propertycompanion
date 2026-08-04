/**
 * Renders a schema.org JSON-LD block. Only ever pass static, author-controlled
 * objects from lib/seo — no user input may reach this.
 */
export function JsonLd({ data }: { data: object }) {
  // Escape `<` so no string value can ever close the script tag.
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
