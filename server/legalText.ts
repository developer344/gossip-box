// Turns privacy.md and terms.md into simple pieces the app can show with its own text, so phones don't need to
// understand Markdown.

import { marked, type Token, type Tokens } from 'marked';

/** A stretch of text. `href` is a web address, a mailto: link, or /privacy or /terms for the other document. */
export type Span = { text: string; bold?: true; href?: string };

export type Block =
  | { kind: 'heading'; level: number; text: Span[] }
  | { kind: 'text'; text: Span[] }
  | { kind: 'item'; text: Span[]; box: boolean } // in a list; `box` is a box to tick on a form
  | { kind: 'row'; cells: Span[][]; head: boolean } // of a table
  | { kind: 'line' };

function spans(tokens: Token[] = [], style: Omit<Span, 'text'> = {}): Span[] {
  return tokens.flatMap((token): Span[] => {
    if (token.type === 'checkbox') return []; // the block says so already
    if (token.type === 'br') return [{ ...style, text: '\n' }];
    const inner = { ...style };
    if (token.type === 'strong') inner.bold = true;
    if (token.type === 'link') inner.href = (token as Tokens.Link).href;
    if ('tokens' in token && token.tokens?.length) return spans(token.tokens, inner);
    // Line breaks inside a paragraph only keep the file tidy.
    return [{ ...inner, text: String('text' in token ? token.text : token.raw).replace(/\n/g, ' ') }];
  });
}

export function toBlocks(markdown: string): Block[] {
  return marked.lexer(markdown).flatMap((token): Block[] => {
    switch (token.type) {
      case 'space':
        return [];
      case 'hr':
        return [{ kind: 'line' }];
      case 'heading':
        return [{ kind: 'heading', level: (token as Tokens.Heading).depth, text: spans(token.tokens) }];
      case 'list':
        return (token as Tokens.List).items.map((item) => ({ kind: 'item', text: spans(item.tokens), box: item.task }));
      case 'table': {
        const { header, rows } = token as Tokens.Table;
        return [header, ...rows].map((row, i) => ({ kind: 'row', cells: row.map((cell) => spans(cell.tokens)), head: i === 0 }));
      }
      default:
        return [{ kind: 'text', text: spans('tokens' in token && token.tokens ? token.tokens : [token]) }];
    }
  });
}
