import type { CutStrategy, PartSpec, StockSheetSpec } from './packer';
import type { UnitSystem } from './units';

export interface CutProject {
  id: string;
  name: string;
  unit: UnitSystem;
  kerfMm: number;
  edgeTrimMm: number;
  strategy: CutStrategy;
  stocks: StockSheetSpec[];
  parts: PartSpec[];
  updatedAt: string;
}

export const PART_COLORS = [
  '#D97706',
  '#2563EB',
  '#059669',
  '#7C3AED',
  '#DC2626',
  '#0891B2',
  '#CA8A04',
  '#4F46E5',
];

const IN = 25.4;

export const SAMPLE_PROJECTS: CutProject[] = [
  {
    id: 'preset-bookshelf',
    name: 'Garage Plywood Bookshelf (4×8 ft, 3/4" Ply)',
    unit: 'in',
    kerfMm: 0.125 * IN, // 1/8" table saw kerf
    edgeTrimMm: 0.25 * IN, // 1/4" factory edge trim
    strategy: 'auto-best',
    updatedAt: '2026-12-13T00:00:00Z',
    stocks: [
      {
        id: 'stock-4x8',
        label: '3/4" Birch Plywood (4×8 ft)',
        lengthMm: 96 * IN,
        widthMm: 48 * IN,
        qty: 0,
        costPerSheet: 68,
      },
    ],
    parts: [
      { id: 'p1', label: 'Side Upright', lengthMm: 72 * IN, widthMm: 11.5 * IN, qty: 2, grainLocked: true, color: PART_COLORS[0] },
      { id: 'p2', label: 'Center Divider', lengthMm: 70.5 * IN, widthMm: 11.5 * IN, qty: 1, grainLocked: true, color: PART_COLORS[1] },
      { id: 'p3', label: 'Fixed Shelf', lengthMm: 22.5 * IN, widthMm: 11.5 * IN, qty: 10, grainLocked: true, color: PART_COLORS[2] },
      { id: 'p4', label: 'Top / Bottom Cap', lengthMm: 46.5 * IN, widthMm: 12 * IN, qty: 2, grainLocked: true, color: PART_COLORS[3] },
      { id: 'p5', label: 'Toe Kick', lengthMm: 45 * IN, widthMm: 4 * IN, qty: 2, grainLocked: false, color: PART_COLORS[4] },
    ],
  },
  {
    id: 'preset-baltic-drawers',
    name: 'Kitchen Drawer Boxes (5×5 ft Baltic Birch)',
    unit: 'in',
    kerfMm: 0.125 * IN,
    edgeTrimMm: 0.25 * IN,
    strategy: 'auto-best',
    updatedAt: '2026-12-13T00:00:00Z',
    stocks: [
      {
        id: 'stock-5x5',
        label: '1/2" Baltic Birch (5×5 ft)',
        lengthMm: 60 * IN,
        widthMm: 60 * IN,
        qty: 0,
        costPerSheet: 54,
      },
    ],
    parts: [
      { id: 'd1', label: 'Drawer Side', lengthMm: 21 * IN, widthMm: 6.5 * IN, qty: 8, grainLocked: true, color: PART_COLORS[0] },
      { id: 'd2', label: 'Drawer Front/Back', lengthMm: 16.5 * IN, widthMm: 6.5 * IN, qty: 8, grainLocked: true, color: PART_COLORS[1] },
      { id: 'd3', label: 'Shallow Side', lengthMm: 21 * IN, widthMm: 4.25 * IN, qty: 4, grainLocked: true, color: PART_COLORS[2] },
      { id: 'd4', label: 'Shallow Front/Back', lengthMm: 16.5 * IN, widthMm: 4.25 * IN, qty: 4, grainLocked: true, color: PART_COLORS[5] },
    ],
  },
  {
    id: 'preset-laser-acrylic',
    name: 'Laser Cutter Acrylic Desk Organizer (mm)',
    unit: 'mm',
    kerfMm: 0.2,
    edgeTrimMm: 3,
    strategy: 'auto-best',
    updatedAt: '2026-12-13T00:00:00Z',
    stocks: [
      {
        id: 'stock-laser',
        label: 'Cast Acrylic Sheet (600×400 mm)',
        lengthMm: 600,
        widthMm: 400,
        qty: 0,
        costPerSheet: 18,
      },
    ],
    parts: [
      { id: 'l1', label: 'Base Tray', lengthMm: 260, widthMm: 180, qty: 2, grainLocked: false, color: PART_COLORS[1] },
      { id: 'l2', label: 'Long Wall', lengthMm: 260, widthMm: 85, qty: 4, grainLocked: false, color: PART_COLORS[0] },
      { id: 'l3', label: 'Short Wall', lengthMm: 174, widthMm: 85, qty: 4, grainLocked: false, color: PART_COLORS[2] },
      { id: 'l4', label: 'Pen Cup Side', lengthMm: 95, widthMm: 110, qty: 8, grainLocked: false, color: PART_COLORS[3] },
      { id: 'l5', label: 'Divider Tab', lengthMm: 82, widthMm: 78, qty: 6, grainLocked: false, color: PART_COLORS[6] },
    ],
  },
];
