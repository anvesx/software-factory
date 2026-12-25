/** Looks for hidden orders and secrets in text that came from outside. Cloud: Model Armor. */

export type TextFinding = { rule: string; excerpt: string };

export interface TextFilter {
  /** An empty list means nothing was found. It does not mean the text is safe. */
  check(text: string): Promise<TextFinding[]>;
}
