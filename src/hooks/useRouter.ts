import { useCallback, useEffect, useState } from 'react';

export type AppRoute =
  | '/'
  | '/funcionalidades'
  | '/privacidade'
  | '/termos'
  | '/entrar'
  | '/criar-conta'
  | '/aprender';

const VALID_ROUTES = new Set<AppRoute>([
  '/',
  '/funcionalidades',
  '/privacidade',
  '/termos',
  '/entrar',
  '/criar-conta',
  '/aprender',
]);

function normalizePath(raw: string): AppRoute {
  const clean = raw.replace(/\/+$/, '') || '/';
  if (VALID_ROUTES.has(clean as AppRoute)) {
    return clean as AppRoute;
  }
  return '/';
}

export interface NavigateOptions {
  replace?: boolean;
  hash?: string;
  query?: Record<string, string | undefined>;
}

export function useRouter() {
  const [location, setLocation] = useState<{ route: AppRoute; search: string; hash: string }>(() => {
    if (typeof window === 'undefined') {
      return { route: '/', search: '', hash: '' };
    }
    return {
      route: normalizePath(window.location.pathname),
      search: window.location.search,
      hash: window.location.hash,
    };
  });

  useEffect(() => {
    const onPopState = () => {
      setLocation({
        route: normalizePath(window.location.pathname),
        search: window.location.search,
        hash: window.location.hash,
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: AppRoute, options: NavigateOptions = {}) => {
    const params = new URLSearchParams();
    if (options.query) {
      for (const [k, v] of Object.entries(options.query)) {
        if (v) params.set(k, v);
      }
    }
    const qs = params.toString();
    const search = qs ? `?${qs}` : '';
    const hash = options.hash ? (options.hash.startsWith('#') ? options.hash : `#${options.hash}`) : '';
    const targetUrl = `${to}${search}${hash}`;

    if (typeof window !== 'undefined') {
      if (options.replace) {
        window.history.replaceState({}, '', targetUrl);
      } else {
        window.history.pushState({}, '', targetUrl);
      }
    }

    setLocation({ route: to, search, hash });

    if (typeof window !== 'undefined') {
      if (hash) {
        const elId = hash.slice(1);
        window.requestAnimationFrame(() => {
          window.setTimeout(() => {
            const target = document.getElementById(elId);
            if (target) {
              target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }, 40);
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, []);

  return {
    route: location.route,
    search: location.search,
    hash: location.hash,
    navigate,
  };
}
