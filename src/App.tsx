import { CutListWorkbench, type CutWorkbenchConfig } from './components/CutListWorkbench';
import {
  CutAboutPage,
  CutFaqPage,
  CutListInfoSection,
  CutPrivacyPage,
  KerfGuidePage,
} from './components/PageSections';
import { SiteFooter, SiteNavbar, type NavKey } from './components/SiteChrome';

export type CutPageRoute =
  | 'home'
  | 'plywood'
  | 'laser'
  | 'guide'
  | 'faq'
  | 'about'
  | 'privacy'
  | 'not-found';

const PAGE_CONFIGS: Record<'home' | 'plywood' | 'laser', CutWorkbenchConfig> = {
  home: {
    badgeText: '100% Free Forever • Unlimited Parts & Saves • Fractional Inches / mm',
    heroTitle: '2D Sheet & Plywood Cut List Optimizer',
    heroSubtitle:
      'Optimize 4×8 plywood, Baltic birch, or acrylic sheets with blade kerf, edge trim, grain locks, usable offcut tracking, and shop-ready SVG/CSV/PDF exports—zero paywalls.',
    defaultPresetId: 'preset-bookshelf',
  },
  plywood: {
    badgeText: '4×8 Plywood & Cabinetry Preset',
    heroTitle: '4×8 Plywood Cut Calculator (Fractional Inches)',
    heroSubtitle:
      'Enter lumber measurements like 24 3/4" and 1/8" blade kerf, lock grain direction on visible cabinet panels, and find out exactly how many 4×8 sheets to buy.',
    defaultPresetId: 'preset-bookshelf',
  },
  laser: {
    badgeText: 'Metric 600×400 mm Laser & CNC Preset',
    heroTitle: 'Laser Cutting & Acrylic Sheet Nesting Calculator',
    heroSubtitle:
      'Nest rectangular acrylic, MDF, and birch ply parts with 0.2 mm laser kerf in metric millimeters and export clean SVG cut layouts.',
    defaultPresetId: 'preset-laser-acrylic',
  },
};

export function resolveCutRoute(pathname: string): CutPageRoute {
  const clean = pathname.toLowerCase().replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
  if (clean === '/') return 'home';
  if (clean === '/plywood-cut-calculator') return 'plywood';
  if (clean === '/laser-cutting-sheet-nesting') return 'laser';
  if (clean === '/woodworking-kerf-grain-guide') return 'guide';
  if (clean === '/faq') return 'faq';
  if (clean === '/about') return 'about';
  if (clean === '/privacy') return 'privacy';
  return 'not-found';
}

export default function App({ initialRoute }: { initialRoute?: CutPageRoute } = {}) {
  const attrPage =
    typeof document !== 'undefined'
      ? (document.documentElement.dataset.page as CutPageRoute | undefined)
      : undefined;
  const route =
    initialRoute ||
    attrPage ||
    (typeof window !== 'undefined' ? resolveCutRoute(window.location.pathname) : 'home');

  if (route === 'guide') return <KerfGuidePage />;
  if (route === 'faq') return <CutFaqPage />;
  if (route === 'about') return <CutAboutPage />;
  if (route === 'privacy') return <CutPrivacyPage />;
  if (route === 'not-found') {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteNavbar active="home" />
        <main className="mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
          <div className="text-xs font-bold tracking-widest text-[#D97706] uppercase">404</div>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">Page Not Found</h1>
          <p className="mt-2 text-sm text-slate-600">
            That workshop page does not exist. Return to the main 2D Cut List Optimizer below.
          </p>
          <a
            href="/"
            className="mt-6 rounded-lg bg-[#D97706] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#B45309]"
          >
            Open KerfCraft CutList
          </a>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const navKey: NavKey = route;
  return (
    <div className="min-h-screen flex flex-col">
      <SiteNavbar active={navKey} />
      <main className="flex-1">
        <CutListWorkbench config={PAGE_CONFIGS[route]} />
        <CutListInfoSection />
      </main>
      <SiteFooter />
    </div>
  );
}
