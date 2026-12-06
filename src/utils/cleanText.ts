const NAMED_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#039;': "'",
  '&#038;': '&',
  '&apos;': "'",
  '&nbsp;': ' ',
  '&mdash;': '—',
  '&ndash;': '–',
  '&lsquo;': '‘',
  '&rsquo;': '’',
  '&ldquo;': '“',
  '&rdquo;': '”',
  '&hellip;': '…',
};

function decodeEntitiesOnce(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&[a-zA-Z0-9#]+;/g, (entity) => NAMED_ENTITIES[entity.toLowerCase()] ?? entity);
}

export function cleanArticleText(raw?: string): string {
  if (!raw) return '';
  if (!/[<>]|&[a-zA-Z0-9#]+;/.test(raw)) {
    return raw.trim();
  }

  let text = decodeEntitiesOnce(decodeEntitiesOnce(raw));
  text = text
    .replace(/<a\b[^>]*>\s*Continue reading\.{0,3}\s*<\/a>/gi, ' ')
    .replace(/<\/(p|div|li|blockquote|h\d)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/<\/?[a-zA-Z][^>]*$/g, ' ');

  return decodeEntitiesOnce(text)
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, ' ')
    .replace(/\s*Continue reading\.{0,3}\s*$/i, '')
    .trim();
}

export function cleanArticleParagraphs(rawParagraphs: string[]): string[] {
  const result: string[] = [];
  for (const p of rawParagraphs) {
    const cleaned = decodeEntitiesOnce(decodeEntitiesOnce(p))
      .replace(/<a\b[^>]*>\s*Continue reading\.{0,3}\s*<\/a>/gi, ' ')
      .replace(/<\/(p|div|li|blockquote|h\d)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/<\/?[a-zA-Z][^>]*$/g, ' ');

    for (const part of decodeEntitiesOnce(cleaned).split('\n')) {
      const trimmed = part
        .replace(/[ \t]+/g, ' ')
        .replace(/\s*Continue reading\.{0,3}\s*$/i, '')
        .trim();
      if (trimmed.length > 0) {
        result.push(trimmed);
      }
    }
  }
  return result;
}
