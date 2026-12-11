// Routes — URL, <title> and meta description per page.
// Plain JS with no imports: also read at build time by scripts/prerender-routes.js,
// which writes one HTML file per route so direct visits work on GitHub Pages.

export const SITE_URL = 'https://www.onto.fi';
export const SITE_NAME = 'onto';

export const ROUTES = {
  home: {
    path: '/',
    title: 'onto — media lab for art, archives and AI',
    description: 'onto is a media lab at the intersection of art, archives and artificial intelligence, based in Helsinki and Ankara.',
  },
  bel: {
    path: '/bel',
    title: 'Beyond Easy Language — onto',
    description: 'Beyond Easy Language: designing AI-simplified Easy Finnish news with immigrant L2 learners. Read about the project and download the industry report.',
  },
  portfolio: {
    path: '/portfolio',
    title: 'Portfolio — onto',
    description: 'Research, archives and AI engineering, made with partners in culture, media, science and the public sector.',
  },
  manifesto: {
    path: '/manifesto',
    title: 'The Critical AI Engineering Manifesto — onto',
    description: 'The Critical AI Engineering Manifesto by Vertti Luostarinen, annotated by Lù Chén: what critical engineering means for AI work in practice.',
  },
  about: {
    path: '/about',
    title: 'About Us — onto',
    description: 'Founded by three artist-developers, onto builds tools and experiences that connect creative practice with structured data. Based in Helsinki and Ankara.',
  },
  contact: {
    path: '/contact',
    title: 'Contact — onto',
    description: 'Get in touch with onto (Dasein AI Oy), c/o Helsinki Think Company Kumpula, Helsinki.',
  },
};

export const NOT_FOUND = {
  title: 'Page not found — onto',
  description: 'This page does not exist on onto.fi.',
};

// Route id for a pathname ('/bel', '/bel/', …); null when nothing matches.
export function routeIdForPath(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/';
  return Object.keys(ROUTES).find(id => ROUTES[id].path === p) || null;
}
