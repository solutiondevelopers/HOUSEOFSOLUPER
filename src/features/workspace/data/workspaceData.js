export const WORKSPACE_NAV_MENUS = [
  {
    id: 'articles',
    label: 'Articles',
    defaultPath: '/',
    items: [
      { label: "Soluper's Blogs (Coming Soon)", targetPath: '/' },
    ],
  },
  {
    id: 'studio',
    label: 'Studio',
    defaultPath: '/studio',
    items: [
      { label: "Soluper's Studio (Coming Soon)", targetPath: '/studio' },
    ],
  },
  {
    id: 'tracks',
    label: 'Tracks',
    defaultPath: '/joining-portal',
    items: [],
  },
  {
    id: 'community',
    label: 'Community',
    defaultPath: '/community',
    items: [
      { label: 'Solupers Portfolio', actionPath: '/about' },
      { label: 'Meet the Squad', actionPath: '/team' },
      { label: 'Project Arsenal', actionPath: '/projects' },
      { label: 'Memory Gallery', actionPath: '/gallery' },
      { label: 'Legacy Map', actionPath: '/legacy' },
      { label: 'Events & Summits', actionPath: '/events' },
      { label: 'Collaborations', actionPath: '/collabs' },
    ],
  },
];

export const WORKSPACE_SECTIONS = {
  blogs: {
    id: 'blogs',
    title: "Soluper's Blogs — Coming Soon",
    description:
      'We are wiring real-time engineering articles and technical dispatches so every post reflects live club work. Until then, visit Solupers Portfolio or jump straight into our active Community.',
  },
  studio: {
    id: 'studio',
    title: "Soluper's Studio — Coming Soon",
    description:
      'We are wiring real-time studio builds, interactive toolkits, and live lab releases so every showcase reflects active club work. Until then, visit Solupers Portfolio or jump straight into our active Community.',
  },
  joining: {
    id: 'joining',
    title: 'Joining Portal & Tracks — Coming Soon',
    description:
      'We are wiring real-time cohort onboarding and live builder track intake for upcoming Solupers. Until then, visit Solupers Portfolio or jump straight into our active Community.',
  },
  community: {
    id: 'community',
    title: 'Community Hub — Coming Soon',
    description:
      'We are wiring real-time community feeds and live updates across our builder pods. Until then, visit Solupers Portfolio or explore Squad, Projects, and Events from the menu.',
  },
  signin: {
    id: 'signin',
    title: 'Sign In — Work In Progress',
    description:
      "Public reader and studio Sign In is currently in progress and separate from the existing Solupers Member/Admin Portal. Until this launches, visit Solupers Portfolio for the existing portal.",
  },
};
