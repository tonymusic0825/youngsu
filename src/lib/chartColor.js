// Chart series colours are written as hex (dark-theme values). chartColor() swaps
// the common ones for CSS variables that index.css darkens in light mode, so lines
// keep their contrast on a white background. Unknown colours pass through as-is.
const VARS = {
  '#5cc8ff': '--chart-cyan',
  '#1795dd': '--chart-blue',
  '#8b7cff': '--chart-violet',
  '#a78bfa': '--chart-violet',
  '#f2b35b': '--chart-amber',
  '#fbbf24': '--chart-amber',
  '#94a3b8': '--chart-slate',
}

export function chartColor(hex) {
  const v = VARS[hex?.toLowerCase()]
  return v ? `var(${v}, ${hex})` : hex
}
