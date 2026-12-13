import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderOpen,
  Lock,
  Plus,
  Printer,
  Save,
  Scissors,
  Share2,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { buildCutListCsv, buildSheetSvgString } from '../lib/exports';
import { packCutList, type CutStrategy, type PartSpec, type StockSheetSpec } from '../lib/packer';
import { PART_COLORS, SAMPLE_PROJECTS, type CutProject } from '../lib/presets';
import { decodeProjectFromHash, encodeProjectToHash } from '../lib/shareUrl';
import { deleteProjectFromLocal, loadSavedProjects, saveProjectToLocal } from '../lib/storage';
import {
  formatAreaFromMm2,
  formatFromMm,
  formatInputFromMm,
  fromMm,
  parseDimensionInput,
  toMm,
  type UnitSystem,
} from '../lib/units';

export interface CutWorkbenchConfig {
  badgeText: string;
  heroTitle: string;
  heroSubtitle: string;
  defaultPresetId: string;
}

function downloadText(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function DimInput({
  valueMm,
  unit,
  ariaLabel,
  onCommitMm,
}: {
  valueMm: number;
  unit: UnitSystem;
  ariaLabel: string;
  onCommitMm: (mm: number) => void;
}) {
  const [text, setText] = useState(() => formatInputFromMm(valueMm, unit));

  useEffect(() => {
    setText(formatInputFromMm(valueMm, unit));
  }, [valueMm, unit]);

  const commit = () => {
    const parsed = parseDimensionInput(text);
    if (parsed !== null && parsed >= 0) {
      onCommitMm(toMm(parsed, unit));
    } else {
      setText(formatInputFromMm(valueMm, unit));
    }
  };

  return (
    <input
      type="text"
      aria-label={ariaLabel}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit();
          (e.target as HTMLInputElement).blur();
        }
      }}
      className="tabular-nums w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-900 focus:border-[#D97706] focus:outline-none"
    />
  );
}

export function CutListWorkbench({ config }: { config: CutWorkbenchConfig }) {
  const initialPreset = useMemo(
    () => SAMPLE_PROJECTS.find((p) => p.id === config.defaultPresetId) || SAMPLE_PROJECTS[0],
    [config.defaultPresetId]
  );

  const [projectId, setProjectId] = useState<string>(initialPreset.id);
  const [projectName, setProjectName] = useState<string>(initialPreset.name);
  const [unit, setUnit] = useState<UnitSystem>(initialPreset.unit);
  const [kerfMm, setKerfMm] = useState<number>(initialPreset.kerfMm);
  const [edgeTrimMm, setEdgeTrimMm] = useState<number>(initialPreset.edgeTrimMm);
  const [strategy, setStrategy] = useState<CutStrategy>(initialPreset.strategy);
  const [stocks, setStocks] = useState<StockSheetSpec[]>(initialPreset.stocks);
  const [parts, setParts] = useState<PartSpec[]>(initialPreset.parts);

  const [savedProjects, setSavedProjects] = useState<CutProject[]>(() => loadSavedProjects());
  const [showSavedDrawer, setShowSavedDrawer] = useState<boolean>(false);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const shared = decodeProjectFromHash(window.location.hash);
    if (shared) {
      setProjectId(shared.id);
      setProjectName(shared.name);
      setUnit(shared.unit);
      setKerfMm(shared.kerfMm);
      setEdgeTrimMm(shared.edgeTrimMm);
      setStrategy(shared.strategy);
      setStocks(shared.stocks.map((s) => ({ ...s })));
      setParts(shared.parts.map((p) => ({ ...p })));
      setStatusMessage(`Loaded shared project "${shared.name}" from URL.`);
    }
  }, []);

  const handleCopyShareLink = async () => {
    const payload: CutProject = {
      id: projectId,
      name: projectName.trim() || 'Workshop Project',
      unit,
      kerfMm,
      edgeTrimMm,
      strategy,
      stocks,
      parts,
      updatedAt: new Date().toISOString(),
    };
    const hash = encodeProjectToHash(payload);
    window.history.replaceState(null, '', hash);
    const fullUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setStatusMessage('Copied shareable cut list link to clipboard!');
    } catch {
      setStatusMessage('Updated browser address bar with shareable #share= link.');
    }
  };

  const handleExportProjectJson = () => {
    const payload: CutProject = {
      id: projectId,
      name: projectName.trim() || 'Workshop Project',
      unit,
      kerfMm,
      edgeTrimMm,
      strategy,
      stocks,
      parts,
      updatedAt: new Date().toISOString(),
    };
    downloadText(
      JSON.stringify(payload, null, 2),
      `${payload.name.replace(/[^a-zA-Z0-9_-]+/g, '_')}.kerfcraft.json`,
      'application/json'
    );
    setStatusMessage(`Exported "${payload.name}" JSON backup.`);
  };

  const handleImportProjectJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as CutProject;
      if (!parsed || !Array.isArray(parsed.stocks) || !Array.isArray(parsed.parts)) {
        throw new Error('Invalid KerfCraft JSON file');
      }
      loadProject(parsed);
      setShowSavedDrawer(false);
    } catch {
      setStatusMessage('Could not import JSON: invalid KerfCraft project format.');
    }
  };

  const loadProject = (proj: CutProject) => {
    setProjectId(proj.id);
    setProjectName(proj.name);
    setUnit(proj.unit);
    setKerfMm(proj.kerfMm);
    setEdgeTrimMm(proj.edgeTrimMm);
    setStrategy(proj.strategy);
    setStocks(proj.stocks.map((s) => ({ ...s })));
    setParts(proj.parts.map((p) => ({ ...p })));
    setStatusMessage(`Loaded "${proj.name}".`);
  };

  const result = useMemo(
    () =>
      packCutList(stocks, parts, {
        kerfMm,
        edgeTrimMm,
        strategy,
        minUsableOffcutMm: unit === 'in' ? 6 * 25.4 : 150,
      }),
    [stocks, parts, kerfMm, edgeTrimMm, strategy, unit]
  );

  const handleSaveCurrent = () => {
    const cleanId =
      projectId.startsWith('preset-') ? `proj-${Date.now()}` : projectId || `proj-${Date.now()}`;
    const toSave: CutProject = {
      id: cleanId,
      name: projectName.trim() || 'Untitled Workshop Project',
      unit,
      kerfMm,
      edgeTrimMm,
      strategy,
      stocks,
      parts,
      updatedAt: new Date().toISOString(),
    };
    const updated = saveProjectToLocal(toSave);
    setProjectId(cleanId);
    setSavedProjects(updated);
    setStatusMessage(`Saved "${toSave.name}" locally in browser storage (unlimited free saves).`);
  };

  const addQuickStock = (label: string, lMm: number, wMm: number, cost: number) => {
    setStocks((prev) => [
      ...prev,
      {
        id: `stock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label,
        lengthMm: lMm,
        widthMm: wMm,
        qty: 0,
        costPerSheet: cost,
      },
    ]);
  };

  const addEmptyPart = () => {
    const idx = parts.length;
    setParts((prev) => [
      ...prev,
      {
        id: `part-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: `Part ${idx + 1}`,
        lengthMm: unit === 'in' ? 24 * 25.4 : 600,
        widthMm: unit === 'in' ? 12 * 25.4 : 300,
        qty: 1,
        grainLocked: false,
        color: PART_COLORS[idx % PART_COLORS.length],
      },
    ]);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Compact Header */}
      <div className="no-print mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-3 py-1 text-xs font-semibold text-[#B45309]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{config.badgeText}</span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {config.heroTitle}
          </h1>
          <p className="mt-2 text-base leading-relaxed text-slate-600">{config.heroSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setUnit('in')}
              className={`cursor-pointer rounded-md px-3 py-1.5 ${
                unit === 'in' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Inches (Fractional)
            </button>
            <button
              type="button"
              onClick={() => setUnit('mm')}
              className={`cursor-pointer rounded-md px-3 py-1.5 ${
                unit === 'mm' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Millimeters (mm)
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyShareLink()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <Share2 className="h-3.5 w-3.5 text-[#D97706]" />
            <span>Copy Share Link</span>
          </button>

          <button
            type="button"
            onClick={handleSaveCurrent}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#D97706] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#B45309]"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Project</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSavedDrawer((s) => !s)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Saved ({savedProjects.length})</span>
          </button>
        </div>
      </div>

      {/* Presets + Project Name Bar */}
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500 uppercase">Project:</span>
          <input
            type="text"
            aria-label="Project Name"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            className="min-w-[140px] flex-1 rounded border border-slate-300 px-2.5 py-1 text-sm font-semibold text-slate-900 focus:border-[#D97706] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-slate-500">Presets:</span>
          {SAMPLE_PROJECTS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => loadProject(preset)}
              className="cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 hover:border-[#D97706] hover:text-[#B45309]"
            >
              {preset.name.split(' (')[0]}
            </button>
          ))}
        </div>
      </div>

      {statusMessage && (
        <div className="no-print mb-5 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <span>{statusMessage}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss status message"
            onClick={() => setStatusMessage(null)}
            className="cursor-pointer p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Saved Projects Drawer */}
      {showSavedDrawer && (
        <div className="no-print mb-6 rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BookmarkCheck className="h-4 w-4 text-[#D97706]" />
              <span>Locally Saved Projects ({savedProjects.length})</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportProjectJson}
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3 w-3" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={() => jsonImportRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3 w-3" />
                <span>Import JSON</span>
              </button>
              <input
                ref={jsonImportRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleImportProjectJson(f);
                }}
              />
              <button
                type="button"
                aria-label="Close saved projects"
                onClick={() => setShowSavedDrawer(false)}
                className="cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          {savedProjects.length === 0 ? (
            <p className="text-xs text-slate-500">
              No saved projects yet. Click &quot;Save Project&quot; anytime — stored directly in
              your browser with no account limits.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {savedProjects.map((sp) => (
                <div
                  key={sp.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F7F6F2] p-2.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      loadProject(sp);
                      setShowSavedDrawer(false);
                    }}
                    className="min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <div className="truncate text-xs font-bold text-slate-900">{sp.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {sp.parts.length} part rows • {sp.unit.toUpperCase()}
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${sp.name}`}
                    onClick={() => setSavedProjects(deleteProjectFromLocal(sp.id))}
                    className="cursor-pointer rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Split Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs */}
        <div className="no-print min-w-0 space-y-5 lg:col-span-5">
          {/* Workshop Settings */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <h2 className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
              1. Saw &amp; Cut Settings
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <label className="block text-xs font-semibold text-slate-700">
                Kerf ({unit})
                <div className="mt-1">
                  <DimInput
                    valueMm={kerfMm}
                    unit={unit}
                    ariaLabel="Blade Kerf"
                    onCommitMm={setKerfMm}
                  />
                </div>
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Edge Trim ({unit})
                <div className="mt-1">
                  <DimInput
                    valueMm={edgeTrimMm}
                    unit={unit}
                    ariaLabel="Edge Trim"
                    onCommitMm={setEdgeTrimMm}
                  />
                </div>
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Cut Strategy
                <select
                  value={strategy}
                  onChange={(e) => setStrategy(e.target.value as CutStrategy)}
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-900 focus:border-[#D97706] focus:outline-none"
                >
                  <option value="auto-best">Auto (Best)</option>
                  <option value="guillotine-rip">Rip-First</option>
                  <option value="guillotine-cross">Cross-First</option>
                </select>
              </label>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Tip: In inches mode, type mixed fractions like <code>24 3/4</code> or <code>1/8</code>.
            </p>
          </div>

          {/* Stock Sheets */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                2. Stock Sheets
              </h2>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => addQuickStock('4×8 ft Sheet', 96 * 25.4, 48 * 25.4, 65)}
                  className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-semibold text-slate-700 hover:border-[#D97706]"
                >
                  + 4×8 ft
                </button>
                <button
                  type="button"
                  onClick={() => addQuickStock('5×5 ft Baltic', 60 * 25.4, 60 * 25.4, 54)}
                  className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-semibold text-slate-700 hover:border-[#D97706]"
                >
                  + 5×5 ft
                </button>
                <button
                  type="button"
                  onClick={() => addQuickStock('2440×1220 mm', 2440, 1220, 65)}
                  className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-semibold text-slate-700 hover:border-[#D97706]"
                >
                  + 2440×1220
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {stocks.map((s) => (
                <div
                  key={s.id}
                  className="rounded-lg border border-slate-200 bg-[#F7F6F2] p-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label="Stock sheet name"
                      value={s.label}
                      onChange={(e) =>
                        setStocks((prev) =>
                          prev.map((x) => (x.id === s.id ? { ...x, label: e.target.value } : x))
                        )
                      }
                      className="flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-900"
                    />
                    <button
                      type="button"
                      disabled={stocks.length <= 1}
                      aria-label="Remove stock sheet"
                      onClick={() => setStocks((prev) => prev.filter((x) => x.id !== s.id))}
                      className="cursor-pointer rounded p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <label className="text-[11px] font-medium text-slate-600">
                      Length ({unit})
                      <DimInput
                        valueMm={s.lengthMm}
                        unit={unit}
                        ariaLabel="Stock length"
                        onCommitMm={(mm) =>
                          setStocks((prev) =>
                            prev.map((x) => (x.id === s.id ? { ...x, lengthMm: mm } : x))
                          )
                        }
                      />
                    </label>
                    <label className="text-[11px] font-medium text-slate-600">
                      Width ({unit})
                      <DimInput
                        valueMm={s.widthMm}
                        unit={unit}
                        ariaLabel="Stock width"
                        onCommitMm={(mm) =>
                          setStocks((prev) =>
                            prev.map((x) => (x.id === s.id ? { ...x, widthMm: mm } : x))
                          )
                        }
                      />
                    </label>
                    <label className="text-[11px] font-medium text-slate-600">
                      Qty (0=∞)
                      <input
                        type="number"
                        min={0}
                        value={s.qty}
                        onChange={(e) =>
                          setStocks((prev) =>
                            prev.map((x) =>
                              x.id === s.id ? { ...x, qty: Math.max(0, Number(e.target.value)) } : x
                            )
                          )
                        }
                        className="tabular-nums w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-900"
                      />
                    </label>
                    <label className="text-[11px] font-medium text-slate-600">
                      Cost ($)
                      <input
                        type="number"
                        min={0}
                        value={s.costPerSheet}
                        onChange={(e) =>
                          setStocks((prev) =>
                            prev.map((x) =>
                              x.id === s.id
                                ? { ...x, costPerSheet: Math.max(0, Number(e.target.value)) }
                                : x
                            )
                          )
                        }
                        className="tabular-nums w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-900"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Unlimited Parts List */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                3. Cut Parts ({parts.length} rows, unlimited)
              </h2>
              <button
                type="button"
                onClick={addEmptyPart}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Part</span>
              </button>
            </div>

            <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
              {parts.map((part) => (
                <div
                  key={part.id}
                  onMouseEnter={() => setHoveredPartId(part.id)}
                  onMouseLeave={() => setHoveredPartId(null)}
                  className={`rounded-lg border p-2.5 transition ${
                    hoveredPartId === part.id
                      ? 'border-[#D97706] bg-amber-50/40'
                      : 'border-slate-200 bg-[#F7F6F2]'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-xs"
                      style={{ backgroundColor: part.color }}
                    />
                    <input
                      type="text"
                      aria-label="Part label"
                      value={part.label}
                      onChange={(e) =>
                        setParts((prev) =>
                          prev.map((x) => (x.id === part.id ? { ...x, label: e.target.value } : x))
                        )
                      }
                      className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-900"
                    />
                    <button
                      type="button"
                      title={
                        part.grainLocked
                          ? 'Grain Locked (won’t rotate 90°)'
                          : 'Grain Free (auto-rotates for best fit)'
                      }
                      onClick={() =>
                        setParts((prev) =>
                          prev.map((x) =>
                            x.id === part.id ? { ...x, grainLocked: !x.grainLocked } : x
                          )
                        )
                      }
                      className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold ${
                        part.grainLocked
                          ? 'border-amber-300 bg-amber-100 text-amber-900'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      {part.grainLocked ? (
                        <>
                          <Lock className="h-3 w-3" />
                          <span>Grain</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3 w-3" />
                          <span>Rotate</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${part.label}`}
                      onClick={() => setParts((prev) => prev.filter((x) => x.id !== part.id))}
                      className="cursor-pointer rounded p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <label className="text-[11px] font-medium text-slate-600">
                      Length ({unit})
                      <DimInput
                        valueMm={part.lengthMm}
                        unit={unit}
                        ariaLabel={`${part.label} length`}
                        onCommitMm={(mm) =>
                          setParts((prev) =>
                            prev.map((x) => (x.id === part.id ? { ...x, lengthMm: mm } : x))
                          )
                        }
                      />
                    </label>
                    <label className="text-[11px] font-medium text-slate-600">
                      Width ({unit})
                      <DimInput
                        valueMm={part.widthMm}
                        unit={unit}
                        ariaLabel={`${part.label} width`}
                        onCommitMm={(mm) =>
                          setParts((prev) =>
                            prev.map((x) => (x.id === part.id ? { ...x, widthMm: mm } : x))
                          )
                        }
                      />
                    </label>
                    <label className="text-[11px] font-medium text-slate-600">
                      Qty
                      <input
                        type="number"
                        min={1}
                        max={500}
                        aria-label={`${part.label} quantity`}
                        value={part.qty}
                        onChange={(e) =>
                          setParts((prev) =>
                            prev.map((x) =>
                              x.id === part.id
                                ? { ...x, qty: Math.max(1, Number(e.target.value)) }
                                : x
                            )
                          )
                        }
                        className="tabular-nums w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-900"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Outputs */}
        <div className="min-w-0 space-y-5 lg:col-span-7">
          {/* KPI Summary */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">Sheets Needed</div>
              <div className="tabular-nums mt-1 text-2xl font-extrabold text-slate-900">
                {result.totalSheets}
              </div>
              <div className="tabular-nums text-[11px] text-slate-500">
                {result.totalPartsPlaced}/{result.totalPartsRequested} parts placed
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">Sheet Efficiency</div>
              <div className="tabular-nums mt-1 text-2xl font-extrabold text-emerald-700">
                {result.overallEfficiencyPct.toFixed(1)}%
              </div>
              <div className="tabular-nums text-[11px] text-slate-500">
                Waste: {result.wastePct.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">Total Cut Length</div>
              <div className="tabular-nums mt-1 text-2xl font-extrabold text-slate-900">
                {unit === 'in'
                  ? `${(fromMm(result.totalCutLengthMm, 'in') / 12).toFixed(1)} ft`
                  : `${(result.totalCutLengthMm / 1000).toFixed(1)} m`}
              </div>
              <div className="text-[11px] text-slate-500">
                Mode: {result.chosenStrategy === 'guillotine-rip' ? 'Rip-First' : 'Cross-First'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">Est. Material Cost</div>
              <div className="tabular-nums mt-1 text-2xl font-extrabold text-[#B45309]">
                ${result.estimatedCost.toFixed(0)}
              </div>
              <div className="text-[11px] text-slate-500">
                {result.sheets.reduce((s, x) => s + x.usableOffcuts.length, 0)} usable offcuts
              </div>
            </div>
          </div>

          {/* Export Action Strip */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <Scissors className="h-4 w-4 text-[#D97706]" />
              <span>Export Shop-Ready Cut Diagrams</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print / PDF</span>
              </button>
              <button
                type="button"
                disabled={result.sheets.length === 0}
                onClick={() => {
                  const csv = buildCutListCsv(result, unit);
                  downloadText(csv, `${projectName.replace(/[^a-zA-Z0-9_-]+/g, '_')}_CutList.csv`, 'text/csv');
                  setStatusMessage('Exported CSV cut list.');
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Download CSV</span>
              </button>
              <button
                type="button"
                disabled={result.sheets.length === 0}
                onClick={() => {
                  result.sheets.forEach((s) => {
                    const svg = buildSheetSvgString(s, unit);
                    downloadText(svg, `Sheet_${s.sheetNumber}_CutDiagram.svg`, 'image/svg+xml');
                  });
                  setStatusMessage(`Exported ${result.sheets.length} SVG cut diagram(s).`);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download SVG</span>
              </button>
            </div>
          </div>

          {/* Unplaced Alert */}
          {result.unplaced.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <span>Some parts could not fit on your trimmed stock sheets:</span>
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                {result.unplaced.map((u) => (
                  <li key={`${u.partId}-${u.lengthMm}-${u.widthMm}`}>
                    <strong>{u.label}</strong> ({formatFromMm(u.lengthMm, unit)} ×{' '}
                    {formatFromMm(u.widthMm, unit)}) × {u.qty} — {u.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* SVG Cut Diagrams per Sheet */}
          <div className="space-y-5">
            {result.sheets.map((sheet) => {
              const vbW = sheet.stockLengthMm;
              const vbH = sheet.stockWidthMm;
              return (
                <div
                  key={sheet.sheetNumber}
                  className="print-sheet-break rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-extrabold text-slate-900">
                        Sheet #{sheet.sheetNumber} — {sheet.stockLabel}
                      </span>
                      <span className="tabular-nums ml-2 text-xs text-slate-500">
                        ({formatFromMm(sheet.stockLengthMm, unit)} ×{' '}
                        {formatFromMm(sheet.stockWidthMm, unit)})
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        ↔ Grain Direction
                      </span>
                      <span className="tabular-nums rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                        {sheet.efficiencyPct.toFixed(1)}% Used
                      </span>
                      <span className="tabular-nums text-slate-500">
                        {formatAreaFromMm2(sheet.usedAreaMm2, unit)}
                      </span>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-[#F7F6F2] p-3">
                    <svg
                      viewBox={`0 0 ${vbW} ${vbH}`}
                      className="h-auto w-full max-h-[380px]"
                      role="img"
                      aria-label={`Cut diagram for Sheet ${sheet.sheetNumber}`}
                    >
                      {/* Sheet outline */}
                      <rect
                        x={0}
                        y={0}
                        width={vbW}
                        height={vbH}
                        fill="#FFFFFF"
                        stroke="#1E293B"
                        strokeWidth={Math.max(2, vbW * 0.003)}
                      />

                      {/* Edge Trim line */}
                      {sheet.edgeTrimMm > 0 && (
                        <rect
                          x={sheet.edgeTrimMm}
                          y={sheet.edgeTrimMm}
                          width={vbW - sheet.edgeTrimMm * 2}
                          height={vbH - sheet.edgeTrimMm * 2}
                          fill="none"
                          stroke="#94A3B8"
                          strokeWidth={Math.max(1, vbW * 0.0015)}
                          strokeDasharray={`${vbW * 0.008} ${vbW * 0.006}`}
                        />
                      )}

                      {/* Usable offcuts */}
                      {sheet.usableOffcuts.map((off, idx) => (
                        <g key={idx}>
                          <rect
                            x={off.xMm}
                            y={off.yMm}
                            width={off.lengthMm}
                            height={off.widthMm}
                            fill="#F1F5F9"
                            stroke="#CBD5E1"
                            strokeWidth={Math.max(1, vbW * 0.0015)}
                            strokeDasharray={`${vbW * 0.006} ${vbW * 0.004}`}
                          />
                          {off.lengthMm > vbW * 0.1 && off.widthMm > vbH * 0.1 && (
                            <text
                              x={off.xMm + off.lengthMm / 2}
                              y={off.yMm + off.widthMm / 2}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fill="#64748B"
                              fontSize={Math.max(12, vbW * 0.014)}
                            >
                              Offcut {formatFromMm(off.lengthMm, unit)}×
                              {formatFromMm(off.widthMm, unit)}
                            </text>
                          )}
                        </g>
                      ))}

                      {/* Placed Parts */}
                      {sheet.placedParts.map((p, idx) => {
                        const isHovered = hoveredPartId === p.partId;
                        const fontSize = Math.max(11, Math.min(vbW * 0.017, p.widthMm * 0.24, p.lengthMm * 0.13));
                        return (
                          <g
                            key={`${p.partId}-${p.instanceIndex}-${idx}`}
                            onMouseEnter={() => setHoveredPartId(p.partId)}
                            onMouseLeave={() => setHoveredPartId(null)}
                          >
                            <rect
                              x={p.xMm}
                              y={p.yMm}
                              width={p.lengthMm}
                              height={p.widthMm}
                              fill={p.color}
                              fillOpacity={isHovered ? 0.36 : 0.18}
                              stroke={p.color}
                              strokeWidth={
                                isHovered ? Math.max(3, vbW * 0.0045) : Math.max(1.5, vbW * 0.0022)
                              }
                            />
                            {p.lengthMm > vbW * 0.06 && p.widthMm > vbH * 0.06 && (
                              <>
                                <text
                                  x={p.xMm + p.lengthMm / 2}
                                  y={p.yMm + p.widthMm / 2 - fontSize * 0.38}
                                  textAnchor="middle"
                                  dominantBaseline="middle"
                                  fontWeight="700"
                                  fill="#0F172A"
                                  fontSize={fontSize}
                                >
                                  {p.label}
                                  {p.rotated ? ' ↻' : ''}
                                </text>
                                <text
                                  x={p.xMm + p.lengthMm / 2}
                                  y={p.yMm + p.widthMm / 2 + fontSize * 0.65}
                                  textAnchor="middle"
                                  dominantBaseline="middle"
                                  fill="#334155"
                                  fontSize={fontSize * 0.82}
                                >
                                  {formatFromMm(p.lengthMm, unit)} × {formatFromMm(p.widthMm, unit)}
                                </text>
                              </>
                            )}
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Usable Offcuts & Sheet Parts Summary */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <div>
                      <strong>{sheet.placedParts.length}</strong> parts on sheet •{' '}
                      {sheet.usableOffcuts.length > 0 ? (
                        <span>
                          Reusable offcuts:{' '}
                          {sheet.usableOffcuts
                            .map(
                              (o) => `${formatFromMm(o.lengthMm, unit)}×${formatFromMm(o.widthMm, unit)}`
                            )
                            .join(', ')}
                        </span>
                      ) : (
                        <span>No large offcuts remaining</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const svg = buildSheetSvgString(sheet, unit);
                        downloadText(svg, `Sheet_${sheet.sheetNumber}_CutDiagram.svg`, 'image/svg+xml');
                      }}
                      className="no-print inline-flex cursor-pointer items-center gap-1 font-semibold text-[#B45309] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>SVG Sheet #{sheet.sheetNumber}</span>
                    </button>
                  </div>

                  {/* Sheet-by-Sheet Printable Cut Table */}
                  <div className="mt-3 overflow-x-auto border-t border-slate-100 pt-3">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                          <th className="py-1.5 pr-3">Part</th>
                          <th className="py-1.5 pr-3">Cut Size</th>
                          <th className="py-1.5 pr-3">Qty</th>
                          <th className="py-1.5">Orientation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {Object.values(
                          sheet.placedParts.reduce<
                            Record<
                              string,
                              {
                                label: string;
                                lengthMm: number;
                                widthMm: number;
                                rotated: boolean;
                                grainLocked: boolean;
                                count: number;
                                color: string;
                              }
                            >
                          >((acc, p) => {
                            const key = `${p.label}|${p.lengthMm}|${p.widthMm}|${p.rotated}`;
                            if (!acc[key]) {
                              acc[key] = {
                                label: p.label,
                                lengthMm: p.lengthMm,
                                widthMm: p.widthMm,
                                rotated: p.rotated,
                                grainLocked: p.grainLocked,
                                count: 0,
                                color: p.color,
                              };
                            }
                            acc[key].count += 1;
                            return acc;
                          }, {})
                        ).map((row, rIdx) => (
                          <tr key={rIdx}>
                            <td className="py-1.5 pr-3 font-semibold text-slate-800">
                              <span
                                className="mr-1.5 inline-block h-2 w-2 rounded-xs"
                                style={{ backgroundColor: row.color }}
                              />
                              {row.label}
                            </td>
                            <td className="tabular-nums py-1.5 pr-3 text-slate-700">
                              {formatFromMm(row.lengthMm, unit)} × {formatFromMm(row.widthMm, unit)}
                            </td>
                            <td className="tabular-nums py-1.5 pr-3 font-bold text-slate-900">
                              ×{row.count}
                            </td>
                            <td className="py-1.5 text-slate-500">
                              {row.rotated
                                ? 'Rotated 90°'
                                : row.grainLocked
                                  ? 'Grain-Locked'
                                  : 'Standard'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
