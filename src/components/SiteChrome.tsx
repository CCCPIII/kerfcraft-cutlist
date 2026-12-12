import type { ReactNode } from 'react';
import { Ruler, ShieldCheck } from 'lucide-react';

export type NavKey =
  | 'home'
  | 'plywood'
  | 'laser'
  | 'guide'
  | 'faq'
  | 'about'
  | 'privacy';

const NAV_LINKS: Array<{ key: NavKey; label: string; href: string }> = [
  { key: 'home', label: 'Cut Optimizer', href: '/' },
  { key: 'plywood', label: '4×8 Plywood', href: '/plywood-cut-calculator/' },
  { key: 'laser', label: 'Laser Nesting', href: '/laser-cutting-sheet-nesting/' },
  { key: 'guide', label: 'Kerf & Grain Guide', href: '/woodworking-kerf-grain-guide/' },
  { key: 'faq', label: 'FAQ', href: '/faq/' },
];

export function SiteNavbar({ active }: { active: NavKey }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-[#F7F6F2]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a href="/" className="flex items-center gap-2.5 text-slate-900 no-underline">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D97706] text-white shadow-xs">
            <Ruler className="h-5 w-5" />
          </span>
          <div>
            <span className="text-lg font-extrabold tracking-tight">KerfCraft CutList</span>
            <span className="hidden text-xs text-slate-500 sm:block">
              Free Unlimited 2D Sheet &amp; Plywood Cut Optimizer
            </span>
          </div>
        </a>

        <nav className="flex flex-wrap items-center gap-1 text-sm">
          {NAV_LINKS.map((item) => {
            const isActive = active === item.key;
            return (
              <a
                key={item.key}
                href={item.href}
                className={`rounded-md px-2.5 py-1.5 font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 lg:flex">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Unlimited Parts &amp; Saves • No Paywall</span>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-[#EFEDE6]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="text-base font-extrabold text-slate-900">KerfCraft CutList</div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Unlimited 2D guillotine sheet nesting for plywood, cabinetry, and laser cutting.
              Runs 100% locally in your browser with fractional inches and millimeters.
            </p>
          </div>
          <div>
            <div className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Calculators
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/" className="text-slate-700 hover:text-[#D97706]">
                  2D Cut List Optimizer
                </a>
              </li>
              <li>
                <a href="/plywood-cut-calculator/" className="text-slate-700 hover:text-[#D97706]">
                  4×8 Plywood Cut Calculator
                </a>
              </li>
              <li>
                <a href="/laser-cutting-sheet-nesting/" className="text-slate-700 hover:text-[#D97706]">
                  Laser Cutting Sheet Nesting
                </a>
              </li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Workshop Guides
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/woodworking-kerf-grain-guide/" className="text-slate-700 hover:text-[#D97706]">
                  Kerf, Trim &amp; Grain Guide
                </a>
              </li>
              <li>
                <a href="/faq/" className="text-slate-700 hover:text-[#D97706]">
                  Frequently Asked Questions
                </a>
              </li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Trust &amp; Legal
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/about/" className="text-slate-700 hover:text-[#D97706]">
                  About KerfCraft
                </a>
              </li>
              <li>
                <a href="/privacy/" className="text-slate-700 hover:text-[#D97706]">
                  Privacy Policy
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-slate-300/70 pt-6 text-xs text-slate-500">
          © {new Date().getFullYear()} KerfCraft CutList. Free forever for woodworkers and makers.
        </div>
      </div>
    </footer>
  );
}

export function StaticPageShell({
  active,
  title,
  eyebrow,
  description,
  children,
}: {
  active: NavKey;
  title: string;
  eyebrow: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteNavbar active={active} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <div className="border-b border-slate-200 pb-6">
          <div className="text-xs font-bold tracking-wider text-[#D97706] uppercase">{eyebrow}</div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">{description}</p>
        </div>
        <div className="mt-8 space-y-8 text-slate-800">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
