import type { ThemePreferences } from '../types/oryon';

export const DEFAULT_ACCENT_HEX = '#7862C6';

export interface HSL {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

export interface TextContrastStatus {
  hex: string;
  requestedHex?: string;
  contrast: number;
  adjusted: boolean;
}

export interface GeneratedThemePalette {
  accent: string;
  accentLight: string;
  accentDark: string;
  accentHover: string;
  accentActive: string;
  accentText: string;
  accentSecondary: string;
  accentSecondaryLight: string;
  accentSoft: string;
  accentSubtle: string;
  accentBorder: string;
  focusRing: string;
  btnBg: string;
  btnBgEnd: string;
  btnText: string;
  bg: string;
  surface: string;
  surfaceElevated: string;
  glassBg: string;
  glassBorder: string;
  glassHighlight: string;
  specularColor: string;
  border: string;
  heading: string;
  text: string;
  textMuted: string;
  headingStatus: TextContrastStatus;
  textStatus: TextContrastStatus;
  mutedTextStatus: TextContrastStatus;
  accentTextStatus: TextContrastStatus;
  progressTrack: string;
  orbPrimary: string;
  orbSecondary: string;
  metaThemeColor: string;
}

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function normalizeHexColor(raw?: string | null, fallback = DEFAULT_ACCENT_HEX): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!HEX_RE.test(trimmed)) return fallback;
  if (trimmed.length === 4) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return trimmed.toUpperCase();
}

export function normalizeOptionalHex(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || !HEX_RE.test(trimmed)) return undefined;
  return normalizeHexColor(trimmed);
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHexColor(hex).slice(1);
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function hexToHsl(hex: string): HSL {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = clamp(s, 0, 100) / 100;
  const ll = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const chan = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Ensures any user-chosen text color stays comfortably legible against the active surface.
 * Preserves the exact choice whenever contrast >= minAcceptedContrast (default 3.2:1).
 * Only adjusts lightness minimally (keeping the user's hue) if readability would break.
 */
export function resolveReadableTextColor(
  requestedRaw: string | undefined,
  surfaceHex: string,
  defaultHex: string,
  isDark: boolean,
  minAcceptedContrast = 3.2,
  targetContrast = 4.6
): TextContrastStatus {
  const requested = normalizeOptionalHex(requestedRaw);
  if (!requested) {
    return {
      hex: defaultHex,
      contrast: contrastRatio(defaultHex, surfaceHex),
      adjusted: false,
    };
  }

  const initialRatio = contrastRatio(requested, surfaceHex);
  if (initialRatio >= minAcceptedContrast) {
    return {
      hex: requested,
      requestedHex: requested,
      contrast: initialRatio,
      adjusted: false,
    };
  }

  // Gently adjust lightness while preserving the chosen hue
  const base = hexToHsl(requested);
  let l = base.l;
  let candidate = requested;
  const step = isDark ? 4 : -4;
  for (let i = 0; i < 24; i++) {
    l = clamp(l + step, 6, 96);
    candidate = hslToHex(base.h, clamp(base.s, 0, 90), l);
    if (contrastRatio(candidate, surfaceHex) >= targetContrast) break;
  }

  // Final safety fallback if hue sits in an extreme band
  const finalContrast = contrastRatio(candidate, surfaceHex);
  if (finalContrast < minAcceptedContrast) {
    candidate = isDark ? '#F2F4FF' : '#141729';
  }

  return {
    hex: candidate,
    requestedHex: requested,
    contrast: contrastRatio(candidate, surfaceHex),
    adjusted: candidate !== requested,
  };
}

/**
 * Generates a coordinated, WCAG-conscious global palette from a single chosen accent color
 * combined with optional user text colors, active theme mode (dark / light) and background style.
 */
export function buildThemePalette(
  theme: Pick<
    ThemePreferences,
    | 'mode'
    | 'accentColor'
    | 'backgroundStyle'
    | 'headingColor'
    | 'textColor'
    | 'mutedTextColor'
    | 'accentTextColor'
  >
): GeneratedThemePalette {
  const rawHex = normalizeHexColor(theme.accentColor);
  const base = hexToHsl(rawHex);
  const isDark = theme.mode === 'dark';

  const hue = base.h;
  const sat = base.s;

  // Harmonized analogous secondary hue (+28deg shift, or -26deg for warm amber/orange to avoid neon yellow)
  const hueShift = hue >= 18 && hue <= 68 ? -26 : 28;
  const secondaryHue = (hue + hueShift + 360) % 360;
  const secondarySat = clamp(Math.round(sat * 0.88), sat > 6 ? 24 : 0, 82);
  const accentSecondary = hslToHex(
    secondaryHue,
    secondarySat,
    clamp(base.l + (isDark ? 6 : -2), isDark ? 48 : 38, isDark ? 68 : 56)
  );
  const accentSecondaryLight = hslToHex(secondaryHue, clamp(secondarySat, 0, 80), isDark ? 72 : 44);

  // Subtle surface hue tint keeps every page feeling cohesive with the chosen accent
  const surfaceSat = sat < 6 ? 4 : isDark ? 18 : 16;

  let bg = isDark ? hslToHex(hue, surfaceSat, 5) : hslToHex(hue, surfaceSat, 97.5);
  let surface = isDark ? hslToHex(hue, surfaceSat + 2, 9) : '#FFFFFF';
  let surfaceElevated = isDark
    ? hslToHex(hue, surfaceSat + 4, 13.5)
    : hslToHex(hue, surfaceSat + 6, 94.5);

  if (isDark) {
    if (theme.backgroundStyle === 'midnight') {
      bg = hslToHex(hue, clamp(surfaceSat + 10, 12, 32), 7.5);
      surface = hslToHex(hue, clamp(surfaceSat + 10, 12, 30), 11.5);
      surfaceElevated = hslToHex(hue, clamp(surfaceSat + 10, 12, 30), 16);
    } else if (theme.backgroundStyle === 'slate') {
      bg = hslToHex(hue, 10, 7.5);
      surface = hslToHex(hue, 10, 11);
      surfaceElevated = hslToHex(hue, 10, 15.5);
    }
  } else {
    if (theme.backgroundStyle === 'mist') {
      bg = hslToHex(hue, clamp(surfaceSat + 14, 10, 36), 96);
      surface = hslToHex(hue, clamp(surfaceSat + 6, 4, 16), 99.2);
      surfaceElevated = hslToHex(hue, clamp(surfaceSat + 16, 10, 34), 92.5);
    }
  }

  const defaultHeading = isDark ? hslToHex(hue, 10, 97) : hslToHex(hue, 28, 9);
  const defaultText = isDark ? hslToHex(hue, 12, 95) : hslToHex(hue, 26, 11);
  const defaultTextMuted = isDark ? hslToHex(hue, 10, 69) : hslToHex(hue, 14, 38);
  const border = isDark ? rgba('#F4F2FF', 0.11) : rgba(hslToHex(hue, 30, 14), 0.12);

  // Glassmorphism / depth material tokens adapted to theme mode
  const glassBg = isDark ? rgba(surface, 0.72) : rgba('#FFFFFF', 0.76);
  const glassBorder = isDark ? rgba('#FFFFFF', 0.12) : rgba(hslToHex(hue, 28, 16), 0.12);
  const glassHighlight = isDark ? rgba('#FFFFFF', 0.08) : rgba('#FFFFFF', 0.78);
  const specularColor = rgba(rawHex, isDark ? 0.14 : 0.08);

  // Light & dark accent steps
  const accentLight = hslToHex(hue, clamp(sat + 2, 0, 95), clamp(base.l + 14, 52, 84));
  const accentDark = hslToHex(hue, clamp(sat + 4, 0, 95), clamp(base.l - 14, 18, 52));
  const accentHover = isDark
    ? hslToHex(hue, clamp(sat + 2, 0, 95), clamp(base.l + 7, 25, 76))
    : hslToHex(hue, clamp(sat + 4, 0, 95), clamp(base.l - 7, 20, 68));
  const accentActive = hslToHex(hue, clamp(sat + 4, 0, 95), clamp(base.l - 12, 16, 56));

  // Default readable accent text derived automatically from accentColor
  let defaultAccentText = rawHex;
  if (isDark) {
    let l = base.l;
    while (contrastRatio(defaultAccentText, surface) < 4.6 && l < 84) {
      l += 3;
      defaultAccentText = hslToHex(hue, clamp(sat, 0, 92), l);
    }
  } else {
    let l = base.l;
    while (contrastRatio(defaultAccentText, surface) < 4.6 && l > 20) {
      l -= 3;
      defaultAccentText = hslToHex(hue, clamp(sat + 4, 0, 92), l);
    }
  }

  // Independent user-chosen text colors with gentle readability safeguard
  const headingStatus = resolveReadableTextColor(
    theme.headingColor,
    surface,
    defaultHeading,
    isDark,
    3.0,
    4.6
  );
  const textStatus = resolveReadableTextColor(
    theme.textColor,
    surface,
    defaultText,
    isDark,
    3.2,
    4.8
  );
  const mutedTextStatus = resolveReadableTextColor(
    theme.mutedTextColor,
    surface,
    defaultTextMuted,
    isDark,
    3.0,
    4.2
  );
  const accentTextStatus = resolveReadableTextColor(
    theme.accentTextColor,
    surface,
    defaultAccentText,
    isDark,
    3.2,
    4.6
  );

  // Primary button foreground picks white or deep ink automatically for legibility
  const whiteContrast = contrastRatio('#FFFFFF', rawHex);
  const darkInk = '#0D1020';
  const darkContrast = contrastRatio(darkInk, rawHex);
  const btnText = whiteContrast >= darkContrast ? '#FFFFFF' : darkInk;

  // Progress track blends cleanly against current surface
  const progressTrack = isDark ? rgba('#F4F2FF', 0.1) : rgba(hslToHex(hue, 28, 18), 0.1);

  return {
    accent: rawHex,
    accentLight,
    accentDark,
    accentHover,
    accentActive,
    accentText: accentTextStatus.hex,
    accentSecondary,
    accentSecondaryLight,
    accentSoft: rgba(rawHex, isDark ? 0.18 : 0.12),
    accentSubtle: rgba(rawHex, isDark ? 0.09 : 0.06),
    accentBorder: rgba(rawHex, isDark ? 0.42 : 0.34),
    focusRing: rgba(rawHex, 0.45),
    btnBg: rawHex,
    btnBgEnd: accentSecondary,
    btnText,
    bg,
    surface,
    surfaceElevated,
    glassBg,
    glassBorder,
    glassHighlight,
    specularColor,
    border,
    heading: headingStatus.hex,
    text: textStatus.hex,
    textMuted: mutedTextStatus.hex,
    headingStatus,
    textStatus,
    mutedTextStatus,
    accentTextStatus,
    progressTrack,
    orbPrimary: rgba(rawHex, isDark ? 0.24 : 0.14),
    orbSecondary: rgba(accentSecondary, isDark ? 0.18 : 0.11),
    metaThemeColor: bg,
  };
}

export function applyThemePaletteToRoot(theme: ThemePreferences): GeneratedThemePalette {
  const palette = buildThemePalette(theme);
  if (typeof document === 'undefined') return palette;

  const root = document.documentElement;
  if (theme.mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  root.style.setProperty('--oryon-accent', palette.accent);
  root.style.setProperty('--oryon-accent-light', palette.accentLight);
  root.style.setProperty('--oryon-accent-dark', palette.accentDark);
  root.style.setProperty('--oryon-accent-hover', palette.accentHover);
  root.style.setProperty('--oryon-accent-active', palette.accentActive);
  root.style.setProperty('--oryon-accent-text', palette.accentText);
  root.style.setProperty('--oryon-accent-secondary', palette.accentSecondary);
  root.style.setProperty('--oryon-accent-secondary-light', palette.accentSecondaryLight);
  root.style.setProperty('--oryon-accent-soft', palette.accentSoft);
  root.style.setProperty('--oryon-accent-subtle', palette.accentSubtle);
  root.style.setProperty('--oryon-accent-border', palette.accentBorder);
  root.style.setProperty('--oryon-focus-ring', palette.focusRing);
  root.style.setProperty('--oryon-btn-bg', palette.btnBg);
  root.style.setProperty('--oryon-btn-bg-end', palette.btnBgEnd);
  root.style.setProperty('--oryon-btn-text', palette.btnText);
  root.style.setProperty('--oryon-bg', palette.bg);
  root.style.setProperty('--oryon-surface', palette.surface);
  root.style.setProperty('--oryon-surface-elevated', palette.surfaceElevated);
  root.style.setProperty('--oryon-glass-bg', palette.glassBg);
  root.style.setProperty('--oryon-glass-border', palette.glassBorder);
  root.style.setProperty('--oryon-glass-highlight', palette.glassHighlight);
  root.style.setProperty('--oryon-specular', palette.specularColor);
  root.style.setProperty('--oryon-border', palette.border);
  root.style.setProperty('--oryon-heading', palette.heading);
  root.style.setProperty('--oryon-text', palette.text);
  root.style.setProperty('--oryon-text-muted', palette.textMuted);
  root.style.setProperty('--oryon-progress-track', palette.progressTrack);
  root.style.setProperty('--oryon-orb-primary', palette.orbPrimary);
  root.style.setProperty('--oryon-orb-secondary', palette.orbSecondary);

  if (theme.reducedMotion) {
    root.classList.add('reduced-motion');
  } else {
    root.classList.remove('reduced-motion');
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', palette.metaThemeColor);
  }

  return palette;
}

export function sanitizeThemePreferences(
  raw: unknown,
  fallback: ThemePreferences
): ThemePreferences {
  if (!raw || typeof raw !== 'object') return fallback;
  const r = raw as Partial<ThemePreferences>;
  const mode: 'dark' | 'light' = r.mode === 'light' ? 'light' : 'dark';
  const validBgs: ThemePreferences['backgroundStyle'][] = [
    'obsidian',
    'midnight',
    'slate',
    'paper',
    'mist',
  ];
  const bg = validBgs.includes(r.backgroundStyle as ThemePreferences['backgroundStyle'])
    ? (r.backgroundStyle as ThemePreferences['backgroundStyle'])
    : mode === 'dark'
    ? 'obsidian'
    : 'paper';
  const accent = normalizeHexColor(r.accentColor, fallback.accentColor);
  const headingColor = normalizeOptionalHex(r.headingColor);
  const textColor = normalizeOptionalHex(r.textColor);
  const mutedTextColor = normalizeOptionalHex(r.mutedTextColor);
  const accentTextColor = normalizeOptionalHex(r.accentTextColor);
  const generated = buildThemePalette({
    mode,
    accentColor: accent,
    backgroundStyle: bg,
    headingColor,
    textColor,
    mutedTextColor,
    accentTextColor,
  });

  return {
    mode,
    accentColor: accent,
    buttonColor: accent,
    buttonStyle: r.buttonStyle === 'solid' ? 'solid' : 'gradient',
    buttonGradientEnd: generated.accentSecondary,
    backgroundStyle: bg,
    audioAutoPlay: typeof r.audioAutoPlay === 'boolean' ? r.audioAutoPlay : fallback.audioAutoPlay,
    audioSpeed:
      typeof r.audioSpeed === 'number' && Number.isFinite(r.audioSpeed)
        ? clamp(r.audioSpeed, 0.65, 1.25)
        : fallback.audioSpeed,
    notificationsEnabled:
      typeof r.notificationsEnabled === 'boolean'
        ? r.notificationsEnabled
        : fallback.notificationsEnabled,
    reminderTime:
      typeof r.reminderTime === 'string' && r.reminderTime.length <= 10
        ? r.reminderTime
        : fallback.reminderTime,
    soundEffects: typeof r.soundEffects === 'boolean' ? r.soundEffects : fallback.soundEffects,
    soundEffectsVolume:
      typeof r.soundEffectsVolume === 'number' && Number.isFinite(r.soundEffectsVolume)
        ? clamp(r.soundEffectsVolume, 0, 1)
        : fallback.soundEffectsVolume,
    reducedMotion: typeof r.reducedMotion === 'boolean' ? r.reducedMotion : fallback.reducedMotion,
    showPronunciationHints:
      typeof r.showPronunciationHints === 'boolean'
        ? r.showPronunciationHints
        : fallback.showPronunciationHints,
    ...(headingColor ? { headingColor } : {}),
    ...(textColor ? { textColor } : {}),
    ...(mutedTextColor ? { mutedTextColor } : {}),
    ...(accentTextColor ? { accentTextColor } : {}),
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt.slice(0, 40) : undefined,
  };
}
