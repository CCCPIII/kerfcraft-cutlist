import { StaticPageShell } from './SiteChrome';

export const CUTLIST_FAQS: Array<{ q: string; a: string }> = [
  {
    q: 'Are there any limits on parts, stock sheets, or daily calculations?',
    a: 'No. Unlike tools that cap free users at a handful of parts or daily optimizations, KerfCraft CutList runs 100% locally in your browser with unlimited parts, unlimited stock sheets, and unlimited saved projects.',
  },
  {
    q: 'How do I enter US fractional inches like 24 3/4" or 1/8"?',
    a: 'Select "Inches (Fractional)" at the top and type natural fractions such as 24 3/4, 18-1/2, or 1/8 directly into any length, width, kerf, or trim box. You can switch to millimeters anytime without losing measurements.',
  },
  {
    q: 'What does Grain Lock vs Rotate do?',
    a: 'Plywood and veneered panels have wood grain running along the sheet length. Locking a part’s grain prevents the optimizer from rotating it 90 degrees so all cabinet doors and shelves stay grain-matched.',
  },
  {
    q: 'Why does Edge Trim matter on 4×8 plywood?',
    a: 'Factory sheet edges often have small dings or splintering from transport. Setting a 1/4" (6 mm) edge trim reserves a clean squaring cut around all four sides before parts are nested.',
  },
  {
    q: 'Are these true guillotine cuts for a table saw or track saw?',
    a: 'Yes. Every placement splits the remaining sheet edge-to-edge (guillotine cuts) in either Rip-First or Cross-First orientation, so you can actually make every cut cleanly on a table saw, panel saw, or track saw.',
  },
];

export function CutListInfoSection() {
  return (
    <section className="no-print mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h2 className="text-xl font-extrabold text-slate-900">
            Built Around Real Workshop Constraints
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-600">
            <li>
              <strong>Saw Blade Kerf:</strong> Subtracts your exact blade thickness (e.g., 1/8&quot;
              full kerf or 3/32&quot; thin-kerf) between adjacent parts so final boards aren’t short.
            </li>
            <li>
              <strong>Grain Direction Control:</strong> Lock grain per part for walnut/oak veneer
              panels, while leaving hidden cleats or drawer bottoms free to rotate.
            </li>
            <li>
              <strong>Reusable Offcut Tracking:</strong> Highlights remaining rectangles larger than
              6×6&quot; (150×150 mm) so you know what shop scrap is worth keeping.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h2 className="text-xl font-extrabold text-slate-900">Frequently Asked Questions</h2>
          <div className="mt-4 space-y-4">
            {CUTLIST_FAQS.slice(0, 4).map((item) => (
              <div key={item.q}>
                <h3 className="text-sm font-bold text-slate-900">{item.q}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function KerfGuidePage() {
  return (
    <StaticPageShell
      active="guide"
      eyebrow="Workshop Manual"
      title="Plywood Kerf, Edge Trim & Grain Direction Guide"
      description="How to set blade kerf, factory edge trim, and grain direction so your cut list matches reality in the woodshop."
    >
      <section className="space-y-3 text-sm leading-relaxed text-slate-700">
        <h2 className="text-xl font-extrabold text-slate-900">1. Choosing the Right Kerf Width</h2>
        <p>
          Standard 10-inch table saw blades typically remove <strong>1/8&quot; (3.175 mm)</strong>{' '}
          per cut, while thin-kerf blades and track saws remove closer to{' '}
          <strong>3/32&quot; (2.2–2.4 mm)</strong>. For CO₂ or diode laser cutters, enter{' '}
          <strong>0.15–0.25 mm</strong>.
        </p>
      </section>
      <section className="space-y-3 text-sm leading-relaxed text-slate-700">
        <h2 className="text-xl font-extrabold text-slate-900">2. Why 1/4&quot; Edge Trim Saves Projects</h2>
        <p>
          Sheet goods from big-box lumber yards rarely arrive dead square or chip-free on all four
          factory edges. Reserving a 1/4&quot; (6 mm) trim allowance lets you establish a clean
          reference edge before breaking down final cabinet panels.
        </p>
      </section>
      <section className="space-y-3 text-sm leading-relaxed text-slate-700">
        <h2 className="text-xl font-extrabold text-slate-900">3. Rip-First vs. Cross-First</h2>
        <p>
          Full 4×8 sheets are awkward to crosscut first on a small cabinet saw. Using{' '}
          <strong>Rip-First</strong> prioritizes long strips you can handle safely, while{' '}
          <strong>Auto (Best)</strong> compares both guillotine directions and picks the layout
          needing fewer sheets.
        </p>
      </section>
    </StaticPageShell>
  );
}

export function CutFaqPage() {
  return (
    <StaticPageShell
      active="faq"
      eyebrow="Help Center"
      title="Frequently Asked Questions"
      description="Everything about KerfCraft CutList’s unlimited local 2D optimizer, fractional inches, and exports."
    >
      <div className="space-y-4">
        {CUTLIST_FAQS.map((item) => (
          <article key={item.q} className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">{item.q}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.a}</p>
          </article>
        ))}
      </div>
    </StaticPageShell>
  );
}

export function CutAboutPage() {
  return (
    <StaticPageShell
      active="about"
      eyebrow="About"
      title="A Cut List Optimizer Without Paywalls or Daily Caps"
      description="Built for weekend woodworkers, cabinetmakers, and laser-cutting hobbyists who just want clean cut diagrams without subscriptions."
    >
      <p className="text-sm leading-relaxed text-slate-700">
        KerfCraft CutList runs the entire 2D guillotine nesting engine directly inside your browser
        so there are no server costs—and no reason to lock project saves, part counts, or SVG
        exports behind monthly paywalls.
      </p>
    </StaticPageShell>
  );
}

export function CutPrivacyPage() {
  return (
    <StaticPageShell
      active="privacy"
      eyebrow="Privacy Policy"
      title="Local-First Workshop Privacy Policy"
      description="Effective Date: December 13, 2026"
    >
      <section className="space-y-4 text-sm leading-relaxed text-slate-700">
        <div>
          <h2 className="text-base font-bold text-slate-900">1. Local Browser Execution</h2>
          <p className="mt-1">
            All cut calculations, SVG diagrams, and CSV exports run locally in your browser. Saved
            projects are written only to your browser’s <code>localStorage</code> on your device.
          </p>
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">2. Static Hosting</h2>
          <p className="mt-1">
            This application is hosted as static files on Cloudflare Pages. Standard HTTP access logs
            may be processed by Cloudflare for security and reliability.
          </p>
        </div>
      </section>
    </StaticPageShell>
  );
}
