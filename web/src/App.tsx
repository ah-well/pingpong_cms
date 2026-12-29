import { useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar';
import { useTheme } from './hooks/useTheme';
import { api } from './api';
import type { Category, Symptom } from './types';
import HomePage from './pages/Home';
import FaultDetailPage from './pages/FaultDetail';
import TechPage from './pages/TechPage';
import SymptomPage from './pages/SymptomPage';
import SelfCheckPage from './pages/SelfCheck';
import SearchPage from './pages/Search';

export type Route =
  | { name: 'home' }
  | { name: 'fault'; param: string }
  | { name: 'tech'; param: string }
  | { name: 'sym'; param: string }
  | { name: 'check' }
  | { name: 'search'; q: string };

function parseHash(): Route {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const seg = pathPart.split('/').filter(Boolean);
  const query = new URLSearchParams(queryPart ?? '');

  if (!seg.length || seg[0] === 'home') return { name: 'home' };
  if (seg[0] === 'fault' && seg[1]) return { name: 'fault', param: decodeURIComponent(seg[1]) };
  if (seg[0] === 'tech' && seg[1]) return { name: 'tech', param: decodeURIComponent(seg[1]) };
  if (seg[0] === 'sym' && seg[1]) return { name: 'sym', param: decodeURIComponent(seg[1]) };
  if (seg[0] === 'check') return { name: 'check' };
  if (seg[0] === 'search') return { name: 'search', q: query.get('q') ?? '' };
  return { name: 'home' };
}

function activeKeyOf(route: Route): string {
  if (route.name === 'tech') return `tech:${route.param}`;
  if (route.name === 'sym') return `sym:${route.param}`;
  return route.name;
}

export default function App() {
  const { theme, toggle } = useTheme();
  const [route, setRoute] = useState<Route>(parseHash);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [techs, setTechs] = useState<Category[]>([]);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash());
      setDrawerOpen(false);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    api.categories('TECH').then(setTechs).catch(() => setTechs([]));
    api.symptoms().then(setSymptoms).catch(() => setSymptoms([]));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 1800);
    return () => clearTimeout(timer);
  }, [toast]);

  const activeKey = useMemo(() => activeKeyOf(route), [route]);

  return (
    <div className="app">
      <Sidebar
        techs={techs}
        symptoms={symptoms}
        activeKey={activeKey}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
      {drawerOpen && <div className="scrim" onClick={() => setDrawerOpen(false)} />}

      <main className="main">
        <div className="topbar">
          <button className="icon-btn hamburger" onClick={() => setDrawerOpen(true)} aria-label="打开菜单">
            ☰
          </button>
          <div className="spacer" />
          <button className="icon-btn" onClick={toggle} aria-label="切换深浅色" title="切换深浅色">
            {theme === 'dark' ? '☀︎' : '☾'}
          </button>
        </div>

        <div className="content">
          <div className="page-enter" key={activeKey}>
            {route.name === 'home' && <HomePage />}
            {route.name === 'fault' && <FaultDetailPage slug={route.param} onToast={setToast} />}
            {route.name === 'tech' && <TechPage slug={route.param} techs={techs} />}
            {route.name === 'sym' && <SymptomPage id={route.param} symptoms={symptoms} />}
            {route.name === 'check' && <SelfCheckPage />}
            {route.name === 'search' && <SearchPage initialQuery={route.q} />}
          </div>
        </div>
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
