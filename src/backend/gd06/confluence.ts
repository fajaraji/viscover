import { createHash } from 'node:crypto';
import type { Product } from '../../shared/contracts.ts';
import { checkPage, resolvePageId, type FactPage, type FactResult, type FactRow } from '../../domain/facts.ts';
import { rethrowConsentRequired } from '../gd02/consent.ts';

export type ApprovedFactResult =
  | { access: 'DENIED' }
  | {
      access: 'ALLOWED';
      sourceVersion?: string;
      factHash?: string;
      approvedRow?: FactRow;
      pageUrl?: string;
      factResult: FactResult;
    };

/** Canonical SHA-256 hash binding a parsed fact row to its Confluence page version. */
export function hashFact(row: FactRow, version: number): string {
  const canonical = JSON.stringify([
    version,
    row.productKey,
    row.market,
    row.topic,
    row.status,
    row.validUntil,
    row.statement,
    row.terms,
  ]);
  return createHash('sha256').update(canonical).digest('hex');
}

/**
 * Viewer-scoped Confluence fact reader. Resolves only numeric page IDs or
 * trusted same-site URLs, never fetches arbitrary URLs, and discards all
 * evidence on access loss or denial.
 */
export async function fetchApprovedFact(
  request: Pick<Product, 'productKey' | 'market' | 'topic' | 'pageId' | 'publicUrl'>,
  readPage: (pageId: string) => Promise<FactPage | null>,
  options?: { trustedOrigin?: string; expectedVersion?: number; asOf?: string },
): Promise<ApprovedFactResult> {
  const rawPageId = request.pageId?.trim();
  if (!rawPageId) return { access: 'DENIED' };

  let resolvedId: string;
  try {
    if (options?.trustedOrigin !== undefined) {
      resolvedId = resolvePageId(rawPageId, options.trustedOrigin);
    } else if (/^[1-9]\d*$/.test(rawPageId)) {
      resolvedId = resolvePageId(rawPageId, '');
    } else {
      return { access: 'DENIED' };
    }
  } catch {
    return { access: 'DENIED' };
  }

  let page: FactPage | null;
  try {
    page = await readPage(resolvedId);
  } catch (error) {
    rethrowConsentRequired(error);
    return { access: 'DENIED' };
  }

  const factResult = checkPage(
    { ...request, pageId: resolvedId },
    page,
    options?.expectedVersion,
    options?.asOf,
  );
  if (factResult.denied) return { access: 'DENIED' };

  return {
    access: 'ALLOWED',
    sourceVersion: factResult.version !== undefined ? String(factResult.version) : undefined,
    factHash: factResult.row && factResult.version !== undefined
      ? hashFact(factResult.row, factResult.version)
      : undefined,
    approvedRow: factResult.row,
    pageUrl: request.publicUrl,
    factResult,
  };
}
