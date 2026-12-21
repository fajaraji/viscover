import type { Product } from '../shared/contracts.ts';

type Request = Pick<Product, 'productKey' | 'market' | 'topic' | 'pageId'>;
export type FactRow = Omit<Request, 'pageId'> & {
  status: 'PUBLIC_OK' | 'DRAFT'; validUntil: string; statement: string; terms: string[];
};
export type FactResult = {
  status: 'VALID' | 'VALID_WITH_DRAFT_WARNING' | 'VERIFY_FACT' | 'CONFLICT';
  reason: string; row?: FactRow; version?: number; denied?: boolean;
};
export type FactPage = { id: string; version: number; status: string; storage: string };
const columns = ['productKey', 'market', 'topic', 'status', 'validUntil', 'statement', 'terms'];
const pageId = /^[1-9]\d*$/;

// Only the extracted ID leaves this boundary. Never request the proposed URL.
export function resolvePageId(input: string, trustedOrigin: string): string {
  const value = input.trim();
  if (pageId.test(value)) return value;
  const invalid = new Error('Enter a numeric page ID or a Confluence page URL on this site.');
  let url: URL;
  try { url = new URL(value); } catch { throw invalid; }
  if (url.protocol !== 'https:' || url.origin !== trustedOrigin || url.username || url.password ||
      /^https:\/\/[^/?#]*@/i.test(value) || /[\\\u0000-\u001f]/.test(value)) throw invalid;
  const ids = url.searchParams.getAll('pageId');
  const path = /^\/wiki\/spaces\/[^/]+\/pages\/([1-9]\d*)(?:\/[^/]*)?\/?$/.exec(url.pathname);
  if (path && !ids.length) return path[1];
  if (url.pathname === '/wiki/pages/viewpage.action' && ids.length === 1 && pageId.test(ids[0])) return ids[0];
  throw invalid;
}

class FormatError extends Error {}
const malformed = 'Use well-formed Confluence storage with plain text cells.';
const entities = new Map(Object.entries({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }));

function decode(value: string): string {
  return value.replace(/&(?:(#x[\da-fA-F]+|#\d+|[a-z]+);)?/g, (_, key?: string) => {
    if (!key) throw new FormatError('Remove unsupported entities or escape ampersands.');
    const known = entities.get(key);
    if (known) return known;
    const code = key.startsWith('#x') ? parseInt(key.slice(2), 16) : Number(key.slice(1));
    if (!Number.isInteger(code) || code < 32 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff))
      throw new FormatError('Use plain text or a valid numeric character entity.');
    return String.fromCodePoint(code);
  });
}

type Tag = { name: string; attrs: Map<string,string>; children: (Tag | string)[] };
const node = (name: string): Tag => ({ name, attrs: new Map(), children: [] });

// Restricted fragment grammar. No DOM, network, DTD, scripts or macro execution.
function fragment(source: string): Tag {
  if (source.length > 1024 * 1024) throw new FormatError('Move Product facts to a smaller page.');
  if (/<!|<\?|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(source))
    throw new FormatError('Remove declarations, comments and control characters from the fact page.');
  const stack = [node('root')];
  const token = /([^<]+)|<(\/?)([A-Za-z][\w:.-]*)/y;
  const attribute = /\s+([A-Za-z_:][\w:.-]*)\s*=\s*(?:"([^"<]*)"|'([^'<]*)')/y;
  const end = /\s*(\/?)>/y;
  let count = 0;
  while (token.lastIndex < source.length) {
    const match = token.exec(source);
    if (!match || ++count > 50000 || stack.length > 64) throw new FormatError(malformed);
    const parent = stack[stack.length - 1];
    if (match[1]) { parent.children.push(decode(match[1])); continue; }
    const tag = node(match[3]);
    if (!match[2]) {
      attribute.lastIndex = token.lastIndex;
      let pair;
      while ((pair = attribute.exec(source))) {
        if (tag.attrs.has(pair[1])) throw new FormatError(malformed);
        tag.attrs.set(pair[1], decode(pair[2] ?? pair[3]));
        token.lastIndex = attribute.lastIndex;
      }
    }
    end.lastIndex = token.lastIndex;
    const closing = end.exec(source);
    if (!closing) throw new FormatError(malformed);
    token.lastIndex = end.lastIndex;
    if (match[2]) {
      if (stack.length === 1 || closing[1] || parent.name !== tag.name) throw new FormatError(malformed);
      stack.pop();
    } else {
      if (tag.name === 'table' && stack.length !== 1)
        throw new FormatError('Place one table directly under Product facts, outside other elements.');
      if (tag.attrs.has('hidden') || tag.attrs.get('aria-hidden') === 'true' ||
          /(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(tag.attrs.get('style') ?? ''))
        throw new FormatError('Remove hidden elements from the fact page.');
      parent.children.push(tag);
      if (!closing[1]) stack.push(tag);
    }
  }
  if (stack.length !== 1) throw new FormatError(malformed);
  return stack[0];
}

function tags(parent: Tag): Tag[] {
  const children: Tag[] = [];
  for (const child of parent.children) {
    if (typeof child !== 'string') children.push(child);
    else if (child.trim()) throw new FormatError(malformed);
  }
  return children;
}

function plain(tag: Tag, column: string): string {
  return tag.children.map(child => {
    if (typeof child === 'string') return child;
    if (child.name === 'ac:structured-macro' && column === 'status' && child.attrs.get('ac:name') === 'status') {
      const parameters = tags(child);
      const titles = parameters.filter(p => p.attrs.get('ac:name') === 'title');
      if (titles.length !== 1 || parameters.some(p => p.name !== 'ac:parameter'))
        throw new FormatError('Supply exactly one title for the status macro.');
      return plain(titles[0], 'title');
    }
    if (child.name === 'time' && column === 'validUntil' && !child.children.length)
      return child.attrs.get('datetime') ?? '';
    if (child.name === 'br' && !child.children.length) return '\n';
    if (!['span','em','strong','b','i','p'].includes(child.name) || child.attrs.has('style') || child.attrs.has('hidden'))
      throw new FormatError('Use plain text in ' + column + '.');
    const body = plain(child, column);
    return child.name === 'p' ? '\n' + body + '\n' : body;
  }).join('');
}

function calendar(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0,10) === value;
}

function readRow(row: Tag, index: number): string[] {
  const cells = tags(row);
  if (row.name !== 'tr' || cells.length !== columns.length)
    throw new FormatError('Row ' + index + ' requires seven columns in order: ' + columns.join(', ') + '.');
  return cells.map((cell, i) => {
    const column = columns[i];
    if (cell.name !== (index === 1 ? 'th' : 'td') || cell.attrs.has('colspan') || cell.attrs.has('rowspan'))
      throw new FormatError('Use an unmerged ' + (index === 1 ? 'header' : 'data') + ' cell for ' + column + ' in row ' + index + '.');
    const value = plain(cell, index === 1 ? 'heading' : column).trim();
    if (!value || (index === 1 && value !== column))
      throw new FormatError('Row ' + index + ', column ' + (i+1) + ' requires ' + column + '.');
    return value;
  });
}

export function parseFactTable(storage: string): FactRow[] {
  const top = tags(fragment(storage));
  const heading = top.filter(tag => /^h[1-6]$/.test(tag.name) && plain(tag, 'heading').trim() === 'Product facts');
  if (heading.length !== 1) throw new FormatError('Add one heading named Product facts.');
  const tables = top.filter(tag => tag.name === 'table');
  if (tables.length !== 1 || top.indexOf(tables[0]) !== top.indexOf(heading[0]) + 1)
    throw new FormatError('Place exactly one table immediately after Product facts.');
  const rows = tags(tables[0]).flatMap(group => {
    if (group.name === 'colgroup' && tags(group).every(t => t.name === 'col' && !t.children.length)) return [];
    return ['thead','tbody'].includes(group.name) ? tags(group) : [group];
  });
  if (rows.length < 2) throw new FormatError('Include a header row and at least one fact.');
  readRow(rows[0], 1);
  return rows.slice(1).map((row, i) => {
    const [productKey,market,topic,status,validUntil,statement,rawTerms] = readRow(row, i+2);
    const prefix = 'Row ' + (i+2) + ' requires ';
    if (!calendar(validUntil)) throw new FormatError(prefix + 'a valid YYYY-MM-DD date in validUntil.');
    if (status !== 'PUBLIC_OK' && status !== 'DRAFT') throw new FormatError(prefix + 'PUBLIC_OK or DRAFT in status.');
    const terms = rawTerms.split(',').map(term => term.trim());
    if (terms.includes('')) throw new FormatError(prefix + 'nonempty comma-separated terms.');
    return { productKey,market,topic,status,validUntil,statement,terms };
  });
}

const verify = (reason: string): FactResult => ({ status: 'VERIFY_FACT', reason });
function choose(request: Request, rows: FactRow[], version: number, asOf: string): FactResult {
  if (!calendar(asOf)) return verify('Check the UTC review date.');
  const matching = rows.filter(row => row.productKey === request.productKey &&
    row.market === request.market && row.topic === request.topic);
  const active = matching.filter(row => row.status === 'PUBLIC_OK' && row.validUntil >= asOf);
  if (!active.length) return verify(!matching.length ? 'Check product key, market and topic.' :
    'Ask the owner to supply a current PUBLIC_OK statement for this topic.');
  if (new Set(active.map(item => item.statement)).size > 1)
    return { status: 'CONFLICT', reason: 'Ask the owner to reconcile conflicting active statements.', version };
  const draft = matching.some(row => row.status === 'DRAFT');
  return {
    status: draft ? 'VALID_WITH_DRAFT_WARNING' : 'VALID',
    reason: draft ? 'An inactive draft was excluded. Use only the current approved wording.' : 'Current PUBLIC_OK approval.',
    row: active[0], version
  };
}

// Call with a fresh viewer-scoped read. Absence or denied access must discard any previous evidence.
export function checkPage(request: Request, page: FactPage | null, expectedVersion?: number,
  asOf = new Date().toISOString().slice(0,10)): FactResult {
  if (!page || !request.pageId || !pageId.test(request.pageId) || request.pageId !== page.id)
    return { ...verify('Check page selection and viewer access.'), denied: true };
  if (page.status !== 'current' || !Number.isSafeInteger(page.version) || page.version < 1)
    return verify('Select a current, published page.');
  if (expectedVersion !== undefined && expectedVersion !== page.version)
    return verify('The page version changed. Refresh and review the current facts.');
  try {
    return choose(request, parseFactTable(page.storage), page.version, asOf);
  } catch (error) {
    return verify(error instanceof FormatError ? error.message : malformed);
  }
}

// Fictional §25 data only. The caller must isolate simulated runs from connected approvals.
export function sampleFact(request: Request, asOf = new Date().toISOString().slice(0,10)): FactResult {
  return choose(request, [
    { productKey: 'RX42', market: 'ID', topic: 'Wide fit', status: 'PUBLIC_OK', validUntil: '2027-12-31',
      statement: 'Runner X has a Wide option in EU 42 in Indonesia at IDR 799,000.', terms: ['wide','extra wide','lebar'] },
    { productKey: 'DL8', market: 'ID', topic: 'USB-C charging', status: 'PUBLIC_OK', validUntil: '2027-12-31',
      statement: 'Desk Eight is a rechargeable desk lamp with USB-C charging in Indonesia at IDR 399,000.', terms: ['USB-C','Type C'] }
  ], 3, asOf);
}
