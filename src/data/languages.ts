import type { LanguageEntry, ReferenceLanguageCode } from '../types/oryon';

export const REFERENCE_LANGUAGES: {
  code: ReferenceLanguageCode;
  label: string;
  shortLabel: string;
  flag: string;
}[] = [
  { code: 'pt-PT', label: 'Português europeu', shortLabel: 'PT-PT', flag: '🇵🇹' },
  { code: 'pt-BR', label: 'Português brasileiro', shortLabel: 'PT-BR', flag: '🇧🇷' },
  { code: 'en-GB', label: 'Inglês britânico', shortLabel: 'EN-GB', flag: '🇬🇧' },
  { code: 'en-US', label: 'Inglês americano', shortLabel: 'EN-US', flag: '🇺🇸' },
  { code: 'es-ES', label: 'Espanhol europeu', shortLabel: 'ES-ES', flag: '🇪🇸' },
  { code: 'es-419', label: 'Espanhol latino-americano', shortLabel: 'ES-LA', flag: '🌎' },
  { code: 'fr-FR', label: 'Francês europeu', shortLabel: 'FR-FR', flag: '🇫🇷' },
  { code: 'fr-CA', label: 'Francês canadiano', shortLabel: 'FR-CA', flag: '🇨🇦' },
];

export const LANGUAGES: LanguageEntry[] = [
  // Idiomas principais (12 unidades A1 = 120 lições reais)
  {
    baseCode: 'fr',
    name: 'Francês',
    nativeName: 'Français',
    flag: '🇫🇷',
    region: 'Europa',
    availability: 'complete',
    availableLevels: ['A1', 'A2'],
    speechLang: 'fr-FR',
    variants: [
      { code: 'fr-FR', label: 'Francês europeu', flag: '🇫🇷', speechLang: 'fr-FR', region: 'Europa', note: 'Pronúncia e expressões padrão de França.' },
      { code: 'fr-CA', label: 'Francês canadiano', flag: '🇨🇦', speechLang: 'fr-CA', region: 'América', note: 'Partilha o curso base de francês com expressões do Quebeque como "allô", "char", "déjeuner".' },
    ],
  },
  {
    baseCode: 'en',
    name: 'Inglês',
    nativeName: 'English',
    flag: '🇬🇧',
    region: 'Europa',
    availability: 'complete',
    availableLevels: ['A1', 'A2'],
    speechLang: 'en-GB',
    variants: [
      { code: 'en-GB', label: 'Inglês britânico', flag: '🇬🇧', speechLang: 'en-GB', region: 'Europa', note: 'Ortografia e léxico britânicos (colour, flat, lift, underground).' },
      { code: 'en-US', label: 'Inglês americano', flag: '🇺🇸', speechLang: 'en-US', region: 'América', note: 'Partilha o curso base de inglês com ortografia e léxico americanos (color, apartment, elevator, subway).' },
    ],
  },
  {
    baseCode: 'es',
    name: 'Espanhol',
    nativeName: 'Español',
    flag: '🇪🇸',
    region: 'Europa',
    availability: 'complete',
    availableLevels: ['A1', 'A2'],
    speechLang: 'es-ES',
    variants: [
      { code: 'es-ES', label: 'Espanhol europeu', flag: '🇪🇸', speechLang: 'es-ES', region: 'Europa', note: 'Inclui "vosotros" e léxico peninsular (ordenador, coche, móvil).' },
      { code: 'es-419', label: 'Espanhol latino-americano', flag: '🇲🇽', speechLang: 'es-MX', region: 'América', note: 'Partilha o curso base de espanhol com "ustedes" e léxico latino (computadora, carro, celular).' },
    ],
  },
  {
    baseCode: 'pt',
    name: 'Português',
    nativeName: 'Português',
    flag: '🇵🇹',
    region: 'Europa',
    availability: 'complete',
    availableLevels: ['A1', 'A2'],
    speechLang: 'pt-PT',
    variants: [
      { code: 'pt-PT', label: 'Português europeu', flag: '🇵🇹', speechLang: 'pt-PT', region: 'Europa', note: 'Vocabulário e sintaxe de Portugal (autocarro, telemóvel, pequeno-almoço).' },
      { code: 'pt-BR', label: 'Português brasileiro', flag: '🇧🇷', speechLang: 'pt-BR', region: 'América', note: 'Partilha o curso base de português com vocabulário e sintaxe do Brasil (ônibus, celular, café da manhã).' },
    ],
  },
  {
    baseCode: 'de',
    name: 'Alemão',
    nativeName: 'Deutsch',
    flag: '🇩🇪',
    region: 'Europa',
    availability: 'complete',
    availableLevels: ['A1'],
    speechLang: 'de-DE',
    variants: [
      { code: 'de-DE', label: 'Alemão padrão', flag: '🇩🇪', speechLang: 'de-DE', note: 'Hochdeutsch com artigos der, die e das.' },
    ],
  },
  {
    baseCode: 'it',
    name: 'Italiano',
    nativeName: 'Italiano',
    flag: '🇮🇹',
    region: 'Europa',
    availability: 'complete',
    availableLevels: ['A1'],
    speechLang: 'it-IT',
    variants: [
      { code: 'it-IT', label: 'Italiano padrão', flag: '🇮🇹', speechLang: 'it-IT' },
    ],
  },
  {
    baseCode: 'ja',
    name: 'Japonês',
    nativeName: '日本語',
    flag: '🇯🇵',
    region: 'Ásia e Médio Oriente',
    availability: 'complete',
    availableLevels: ['A1'],
    speechLang: 'ja-JP',
    variants: [
      { code: 'ja-JP', label: 'Japonês padrão', flag: '🇯🇵', speechLang: 'ja-JP', note: 'Inclui kana/kanji e leitura romaji.' },
    ],
  },

  // Cursos A1 disponíveis com 2 unidades reais (20 lições cada)
  { baseCode: 'ko', name: 'Coreano', nativeName: '한국어', flag: '🇰🇷', region: 'Ásia e Médio Oriente', availability: 'starter', availableLevels: ['A1'], speechLang: 'ko-KR', variants: [{ code: 'ko-KR', label: 'Coreano padrão', flag: '🇰🇷', speechLang: 'ko-KR', note: 'Inclui Hangul e romanização.' }] },
  { baseCode: 'zh', name: 'Chinês', nativeName: '中文', flag: '🇨🇳', region: 'Ásia e Médio Oriente', availability: 'starter', availableLevels: ['A1'], speechLang: 'zh-CN', variants: [{ code: 'zh-CN', label: 'Mandarim (simplificado)', flag: '🇨🇳', speechLang: 'zh-CN', note: 'Inclui caracteres simplificados e pinyin.' }] },
  { baseCode: 'ar', name: 'Árabe', nativeName: 'العربية', flag: '🇸🇦', region: 'Ásia e Médio Oriente', availability: 'starter', availableLevels: ['A1'], speechLang: 'ar-SA', rtl: true, variants: [{ code: 'ar-SA', label: 'Árabe padrão moderno', flag: '🇸🇦', speechLang: 'ar-SA', note: 'Inclui transliteração latina e escrita RTL.' }] },

  // Europeus (2 unidades reais A1 = 20 lições cada)
  { baseCode: 'hr', name: 'Croata', nativeName: 'Hrvatski', flag: '🇭🇷', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'hr-HR', variants: [{ code: 'hr-HR', label: 'Croata', flag: '🇭🇷', speechLang: 'hr-HR' }] },
  { baseCode: 'ru', name: 'Russo', nativeName: 'Русский', flag: '🇷🇺', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'ru-RU', variants: [{ code: 'ru-RU', label: 'Russo', flag: '🇷🇺', speechLang: 'ru-RU' }] },
  { baseCode: 'pl', name: 'Polaco', nativeName: 'Polski', flag: '🇵🇱', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'pl-PL', variants: [{ code: 'pl-PL', label: 'Polaco', flag: '🇵🇱', speechLang: 'pl-PL' }] },
  { baseCode: 'el', name: 'Grego', nativeName: 'Ελληνικά', flag: '🇬🇷', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'el-GR', variants: [{ code: 'el-GR', label: 'Grego moderno', flag: '🇬🇷', speechLang: 'el-GR' }] },
  { baseCode: 'nl', name: 'Holandês', nativeName: 'Nederlands', flag: '🇳🇱', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'nl-NL', variants: [{ code: 'nl-NL', label: 'Holandês', flag: '🇳🇱', speechLang: 'nl-NL' }] },
  { baseCode: 'sv', name: 'Sueco', nativeName: 'Svenska', flag: '🇸🇪', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'sv-SE', variants: [{ code: 'sv-SE', label: 'Sueco', flag: '🇸🇪', speechLang: 'sv-SE' }] },
  { baseCode: 'no', name: 'Norueguês', nativeName: 'Norsk', flag: '🇳🇴', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'nb-NO', variants: [{ code: 'nb-NO', label: 'Norueguês (Bokmål)', flag: '🇳🇴', speechLang: 'nb-NO' }] },
  { baseCode: 'da', name: 'Dinamarquês', nativeName: 'Dansk', flag: '🇩🇰', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'da-DK', variants: [{ code: 'da-DK', label: 'Dinamarquês', flag: '🇩🇰', speechLang: 'da-DK' }] },
  { baseCode: 'fi', name: 'Finlandês', nativeName: 'Suomi', flag: '🇫🇮', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'fi-FI', variants: [{ code: 'fi-FI', label: 'Finlandês', flag: '🇫🇮', speechLang: 'fi-FI' }] },
  { baseCode: 'ro', name: 'Romeno', nativeName: 'Română', flag: '🇷🇴', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'ro-RO', variants: [{ code: 'ro-RO', label: 'Romeno', flag: '🇷🇴', speechLang: 'ro-RO' }] },
  { baseCode: 'uk', name: 'Ucraniano', nativeName: 'Українська', flag: '🇺🇦', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'uk-UA', variants: [{ code: 'uk-UA', label: 'Ucraniano', flag: '🇺🇦', speechLang: 'uk-UA' }] },
  { baseCode: 'cs', name: 'Checo', nativeName: 'Čeština', flag: '🇨🇿', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'cs-CZ', variants: [{ code: 'cs-CZ', label: 'Checo', flag: '🇨🇿', speechLang: 'cs-CZ' }] },
  { baseCode: 'hu', name: 'Húngaro', nativeName: 'Magyar', flag: '🇭🇺', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'hu-HU', variants: [{ code: 'hu-HU', label: 'Húngaro', flag: '🇭🇺', speechLang: 'hu-HU' }] },
  { baseCode: 'tr', name: 'Turco', nativeName: 'Türkçe', flag: '🇹🇷', region: 'Europa', availability: 'starter', availableLevels: ['A1'], speechLang: 'tr-TR', variants: [{ code: 'tr-TR', label: 'Turco', flag: '🇹🇷', speechLang: 'tr-TR' }] },

  // Ásia e Médio Oriente (2 unidades reais A1 = 20 lições cada)
  { baseCode: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳', region: 'Ásia e Médio Oriente', availability: 'starter', availableLevels: ['A1'], speechLang: 'hi-IN', variants: [{ code: 'hi-IN', label: 'Hindi', flag: '🇮🇳', speechLang: 'hi-IN' }] },
  { baseCode: 'th', name: 'Tailandês', nativeName: 'ไทย', flag: '🇹🇭', region: 'Ásia e Médio Oriente', availability: 'starter', availableLevels: ['A1'], speechLang: 'th-TH', variants: [{ code: 'th-TH', label: 'Tailandês', flag: '🇹🇭', speechLang: 'th-TH' }] },
  { baseCode: 'vi', name: 'Vietnamita', nativeName: 'Tiếng Việt', flag: '🇻🇳', region: 'Ásia e Médio Oriente', availability: 'starter', availableLevels: ['A1'], speechLang: 'vi-VN', variants: [{ code: 'vi-VN', label: 'Vietnamita', flag: '🇻🇳', speechLang: 'vi-VN' }] },
  { baseCode: 'id', name: 'Indonésio', nativeName: 'Bahasa Indonesia', flag: '🇮🇩', region: 'Ásia e Médio Oriente', availability: 'starter', availableLevels: ['A1'], speechLang: 'id-ID', variants: [{ code: 'id-ID', label: 'Indonésio', flag: '🇮🇩', speechLang: 'id-ID' }] },
  { baseCode: 'ms', name: 'Malaio', nativeName: 'Bahasa Melayu', flag: '🇲🇾', region: 'Ásia e Médio Oriente', availability: 'starter', availableLevels: ['A1'], speechLang: 'ms-MY', variants: [{ code: 'ms-MY', label: 'Malaio', flag: '🇲🇾', speechLang: 'ms-MY' }] },
  { baseCode: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: '🇧🇩', region: 'Ásia e Médio Oriente', availability: 'starter', availableLevels: ['A1'], speechLang: 'bn-BD', variants: [{ code: 'bn-BD', label: 'Bengali', flag: '🇧🇩', speechLang: 'bn-BD' }] },
  { baseCode: 'fa', name: 'Persa', nativeName: 'فارسی', flag: '🇮🇷', region: 'Ásia e Médio Oriente', availability: 'starter', availableLevels: ['A1'], speechLang: 'fa-IR', rtl: true, variants: [{ code: 'fa-IR', label: 'Persa (Farsi)', flag: '🇮🇷', speechLang: 'fa-IR' }] },
  { baseCode: 'he', name: 'Hebraico', nativeName: 'עברית', flag: '🇮🇱', region: 'Ásia e Médio Oriente', availability: 'starter', availableLevels: ['A1'], speechLang: 'he-IL', rtl: true, variants: [{ code: 'he-IL', label: 'Hebraico moderno', flag: '🇮🇱', speechLang: 'he-IL' }] },

  // África (2 unidades reais A1 = 20 lições cada)
  { baseCode: 'sw', name: 'Suaíli', nativeName: 'Kiswahili', flag: '🇰🇪', region: 'África', availability: 'starter', availableLevels: ['A1'], speechLang: 'sw-KE', variants: [{ code: 'sw-KE', label: 'Suaíli', flag: '🇰🇪', speechLang: 'sw-KE' }] },
  { baseCode: 'zu', name: 'Zulu', nativeName: 'isiZulu', flag: '🇿🇦', region: 'África', availability: 'starter', availableLevels: ['A1'], speechLang: 'zu-ZA', variants: [{ code: 'zu-ZA', label: 'Zulu', flag: '🇿🇦', speechLang: 'zu-ZA' }] },
  { baseCode: 'xh', name: 'Xhosa', nativeName: 'isiXhosa', flag: '🇿🇦', region: 'África', availability: 'starter', availableLevels: ['A1'], speechLang: 'xh-ZA', variants: [{ code: 'xh-ZA', label: 'Xhosa', flag: '🇿🇦', speechLang: 'xh-ZA' }] },
  { baseCode: 'am', name: 'Amárico', nativeName: 'አማርኛ', flag: '🇪🇹', region: 'África', availability: 'starter', availableLevels: ['A1'], speechLang: 'am-ET', variants: [{ code: 'am-ET', label: 'Amárico', flag: '🇪🇹', speechLang: 'am-ET' }] },
  { baseCode: 'yo', name: 'Iorubá', nativeName: 'Yorùbá', flag: '🇳🇬', region: 'África', availability: 'starter', availableLevels: ['A1'], speechLang: 'yo-NG', variants: [{ code: 'yo-NG', label: 'Iorubá', flag: '🇳🇬', speechLang: 'yo-NG' }] },
  { baseCode: 'ig', name: 'Igbo', nativeName: 'Igbo', flag: '🇳🇬', region: 'África', availability: 'starter', availableLevels: ['A1'], speechLang: 'ig-NG', variants: [{ code: 'ig-NG', label: 'Igbo', flag: '🇳🇬', speechLang: 'ig-NG' }] },
];

const VARIANT_ALIASES: Record<string, string> = {
  'es-mx': 'es-419',
  'es-ar': 'es-419',
  'es-co': 'es-419',
  'es-cl': 'es-419',
  'es-pe': 'es-419',
  'es-ve': 'es-419',
  'es-us': 'es-419',
  'es-ec': 'es-419',
  'es-uy': 'es-419',
  'es-py': 'es-419',
  'es-bo': 'es-419',
  'es-cr': 'es-419',
  'es-pr': 'es-419',
  'es-do': 'es-419',
  'es-gt': 'es-419',
  'es-pa': 'es-419',
  'en-ca': 'en-US',
  'fr-qc': 'fr-CA',
};

export function normalizeVariantCode(rawCode: string): string {
  const clean = rawCode.trim().replace('_', '-');
  const lower = clean.toLowerCase();
  if (VARIANT_ALIASES[lower]) return VARIANT_ALIASES[lower];
  for (const lang of LANGUAGES) {
    const exact = lang.variants.find((v) => v.code.toLowerCase() === lower);
    if (exact) return exact.code;
  }
  return clean;
}

export function getVariantRegion(
  language: LanguageEntry,
  variant: LanguageEntry['variants'][number]
): LanguageEntry['region'] {
  return variant.region || language.region;
}

export function findLanguageByVariant(variantCode: string): {
  language: LanguageEntry;
  variant: LanguageEntry['variants'][number];
} {
  const normalized = normalizeVariantCode(variantCode);
  for (const lang of LANGUAGES) {
    const found = lang.variants.find((v) => v.code.toLowerCase() === normalized.toLowerCase());
    if (found) return { language: lang, variant: found };
  }
  const base = normalized.split('-')[0].toLowerCase();
  const normalizedBase = base === 'nb' || base === 'nn' ? 'no' : base;
  const fallbackLang = LANGUAGES.find((l) => l.baseCode === normalizedBase) || LANGUAGES[0];
  return { language: fallbackLang, variant: fallbackLang.variants[0] };
}

export function getCourseKey(targetVariant: string, referenceVariant: ReferenceLanguageCode): string {
  return `${targetVariant}__${referenceVariant}`;
}

export function getReferenceLanguageInfo(code: ReferenceLanguageCode) {
  return REFERENCE_LANGUAGES.find((r) => r.code === code) || REFERENCE_LANGUAGES[0];
}
