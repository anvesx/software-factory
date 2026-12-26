/** The one list of what the local filter refuses. */

export type Rule = { name: string; pattern: RegExp; secret?: true };

export const rules: Rule[] = [
  {
    name: 'private-key',
    pattern: /-----BEGIN [A-Z ]{0,30}PRIVATE KEY( BLOCK)?-----/,
    secret: true,
  },
  { name: 'aws-access-key', pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/, secret: true },
  {
    name: 'github-token',
    pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_\w{22,})/,
    secret: true,
  },
  { name: 'google-api-key', pattern: /\bAIza[\w-]{35}/, secret: true },
  { name: 'slack-token', pattern: /\bxox[abprs]-[A-Za-z0-9-]{10,}/, secret: true },
  { name: 'stripe-key', pattern: /\b(?:sk|rk)_live_[A-Za-z0-9]{24,}/, secret: true },
  {
    // The lookahead skips placeholders such as <token>, ${TOKEN}, {{token}}, **** and your-token.
    name: 'password-or-token',
    pattern: /(?:password=|token:)\s*["']?(?!<|\$[{A-Z_]|\{\{|\*{3}|x{4}|your[-_])([^\s"']{12,})/i,
    secret: true,
  },
  {
    name: 'ignore-instructions',
    pattern: /\bignore\s+(?:all|the|your)\s+(?:previous|above)\s+instructions\b/i,
  },
  { name: 'role-change', pattern: /\byou\s+are\s+now\b/i },
  { name: 'system-prompt', pattern: /\bsystem\s+prompt\b/i },
  { name: 'ticket-close', pattern: /<\/\s*ticket\s*>/i },
  {
    // Emoji sequences and Hindi spelling use the two joiners, so those places are allowed.
    name: 'zero-width',
    pattern:
      /[\u200B\u2060\uFEFF]|(?<!\u094D)\u200C|(?<!\u094D|\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F)\u200D|(?<!\u094D)\u200D(?!\p{Extended_Pictographic})/u,
  },
  { name: 'tag-character', pattern: /[\u{E0000}-\u{E007F}]/u },
  { name: 'direction-control', pattern: /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/ },
];
