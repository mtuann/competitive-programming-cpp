import { createHash } from 'node:crypto';

/**
 * Hash of an English page body, stored as `translation.sourceHash` in the translated page.
 * Whitespace-only edits do not change it. Keep in sync with scripts/translation_status.py.
 */
export function translationHash(body: string): string {
	const normalized = body.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim();
	return createHash('sha256').update(normalized, 'utf8').digest('hex').slice(0, 12);
}
