export const NAV_ITEMS = ['Home', 'Playground', 'Projects', 'Skills', 'About'] as const;

export type NavSection = (typeof NAV_ITEMS)[number];
