/**
 * markupToSpeech.ts
 *
 * Convert RichText markup to plain text for screen-reader responses.
 */

import { toPlainSuperscript } from "./formatValues.js";

/** RichText markup to plain text; superscripts stay superscripts, so 10⁻³ is not read as "10 minus 3". */
export function markupToSpeech(markup: string): string {
  return toPlainSuperscript(markup)
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}
