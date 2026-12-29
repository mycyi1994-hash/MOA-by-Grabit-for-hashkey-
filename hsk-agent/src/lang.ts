// The language the app speaks. The home page is in English only.
export type Lang = 'en' | 'ko';

export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('moa.lang');
    if (saved === 'en' || saved === 'ko') return saved;
  } catch { /* storage unavailable */ }
  return 'en'; // English first; Korean stays one tap away in the app's top bar
}
export function saveLang(l: Lang) {
  try { localStorage.setItem('moa.lang', l); } catch { /* storage unavailable */ }
}
