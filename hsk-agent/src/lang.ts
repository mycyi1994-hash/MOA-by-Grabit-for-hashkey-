// The language the whole site speaks. Its own file so the home page can read it without loading every string of the app.
export type Lang = 'en' | 'ko';

export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('moa.lang');
    if (saved === 'en' || saved === 'ko') return saved;
  } catch { /* storage unavailable */ }
  return 'ko'; // Korean first; English stays one tap away in the top bar
}
export function saveLang(l: Lang) {
  try { localStorage.setItem('moa.lang', l); } catch { /* storage unavailable */ }
}
