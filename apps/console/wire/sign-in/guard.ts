/** Marks words that people wrote, so the wording rules leave them alone. */
/** An invisible character that no demo sentence contains, so no wording rule matches across it. */
const SEAL = '\u2060';

/** Real words from a ticket or a plan. The wording rules leave them exactly as people wrote them. */
export const guard = (text: string) => text.replace(/\S/gu, `$&${SEAL}`);

/** Takes the marks out again, right before the text is shown. */
export const unguard = (text: string) => text.replaceAll(SEAL, '');
