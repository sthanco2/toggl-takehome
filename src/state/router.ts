import { useCallback, useEffect, useState } from 'react';

/**
 * Hash routing, hand-rolled. A router dependency would buy nothing here — there are
 * four routes and no nested layouts.
 */
export type ProjectTab = 'overview' | 'tasks' | 'board' | 'timeline' | 'dashboard' | 'members';

export type Route =
  | { name: 'timer' }
  | { name: 'projects' }
  | { name: 'project'; id: string; tab: ProjectTab }
  | { name: 'reports' }
  | { name: 'stub'; page: string };

function parse(hash: string): Route {
  const path = hash.replace(/^#\/?/, '');
  // The timer is where the real product opens, so it's where this one opens too.
  if (path === '' || path === 'timer') return { name: 'timer' };
  if (path === 'projects') return { name: 'projects' };
  if (path === 'reports') return { name: 'reports' };
  if (path.startsWith('projects/')) {
    const [id, tab] = path.slice('projects/'.length).split('/');
    return { name: 'project', id, tab: (tab as ProjectTab) || 'dashboard' };
  }
  return { name: 'stub', page: path };
}

export function toPath(route: Route): string {
  switch (route.name) {
    case 'timer':
      return '#/timer';
    case 'projects':
      return '#/projects';
    case 'project':
      return `#/projects/${route.id}/${route.tab}`;
    case 'reports':
      return '#/reports';
    case 'stub':
      return `#/${route.page}`;
  }
}

export function useRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((next: Route) => {
    window.location.hash = toPath(next);
    // Route changes are full page swaps; landing mid-scroll would feel broken.
    window.scrollTo({ top: 0 });
  }, []);

  return [route, navigate];
}
