// The door: the bare address is the home page, and every address that names a screen is the app (src/routes.ts). The two
// load apart, so the home page does not wait for the charts and the app does not carry the home page.
import { lazy, Suspense, useEffect, useState } from 'react';
import { atHome } from './routes.ts';

const App = lazy(() => import('./App.tsx'));
const Home = lazy(() => import('./home/Home.tsx'));
const here = () => atHome(window.location.search, window.location.hash);

export default function Root() {
  const [home, setHome] = useState(here);
  useEffect(() => {
    // A link to #trade, and the browser's Back and Forward. The app's own moves between its screens never lead here.
    const on = () => setHome((was) => { const is = here(); if (is !== was) window.scrollTo(0, 0); return is; });
    window.addEventListener('popstate', on);
    window.addEventListener('hashchange', on);
    return () => { window.removeEventListener('popstate', on); window.removeEventListener('hashchange', on); };
  }, []);
  return <Suspense fallback={null}>{home ? <Home /> : <App />}</Suspense>;
}
