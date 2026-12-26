// The few line icons the shell draws, copied from the design.
const PATHS = {
  logo: '<circle cx="8" cy="8" r="2.8"/><ellipse cx="8" cy="8" rx="6.6" ry="2.5" transform="rotate(-24 8 8)"/>',
  runs: '<path d="M1.5 8h3l1.5-4 3 8 1.5-4h4"/>',
  tickets: '<path d="M2 9.5 4 3h8l2 6.5V13H2z"/><path d="M2 9.5h3.2l.8 1.7h4l.8-1.7H14"/>',
  out: '<path d="M9.5 3H13v10H9.5M9 8H2.5M5 5.5 2.5 8 5 10.5"/>',
  x: '<path d="m4 4 8 8M12 4l-8 8"/>',
};

export function icon(name: keyof typeof PATHS, size = 14): string {
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 16 16" fill="none"
    stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true">${PATHS[name]}</svg>`;
}
