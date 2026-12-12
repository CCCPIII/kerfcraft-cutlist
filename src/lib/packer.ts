export type CutStrategy = 'auto-best' | 'guillotine-rip' | 'guillotine-cross';

export interface StockSheetSpec {
  id: string;
  label: string;
  lengthMm: number; // X axis (grain direction)
  widthMm: number;  // Y axis
  qty: number;      // 0 or Infinity means unlimited sheets of this type
  costPerSheet: number;
}

export interface PartSpec {
  id: string;
  label: string;
  lengthMm: number;
  widthMm: number;
  qty: number;
  grainLocked: boolean;
  color: string;
}

export interface PackerOptions {
  kerfMm: number;
  edgeTrimMm: number;
  strategy: CutStrategy;
  minUsableOffcutMm: number;
}

export interface PlacedPart {
  partId: string;
  instanceIndex: number;
  label: string;
  xMm: number;
  yMm: number;
  lengthMm: number; // along sheet X
  widthMm: number;  // along sheet Y
  rotated: boolean;
  grainLocked: boolean;
  color: string;
}

export interface RectMm {
  xMm: number;
  yMm: number;
  lengthMm: number;
  widthMm: number;
}

export interface PackedSheetResult {
  sheetNumber: number;
  stockId: string;
  stockLabel: string;
  stockLengthMm: number;
  stockWidthMm: number;
  costPerSheet: number;
  edgeTrimMm: number;
  placedParts: PlacedPart[];
  usableOffcuts: RectMm[];
  usedAreaMm2: number;
  grossAreaMm2: number;
  efficiencyPct: number;
  cutLengthMm: number;
}

export interface UnplacedPart {
  partId: string;
  label: string;
  lengthMm: number;
  widthMm: number;
  qty: number;
  reason: string;
}

export interface PackResult {
  chosenStrategy: 'guillotine-rip' | 'guillotine-cross';
  sheets: PackedSheetResult[];
  unplaced: UnplacedPart[];
  totalSheets: number;
  totalPartsPlaced: number;
  totalPartsRequested: number;
  overallEfficiencyPct: number;
  wastePct: number;
  totalCutLengthMm: number;
  estimatedCost: number;
}

interface ExpandedPart {
  partId: string;
  instanceIndex: number;
  label: string;
  lengthMm: number;
  widthMm: number;
  grainLocked: boolean;
  color: string;
}

type SplitRule = 'rip-first' | 'cross-first';
type SortMode = 'area-desc' | 'max-side-desc' | 'length-desc' | 'width-desc';

const EPS = 0.001;

function sortExpandedParts(items: ExpandedPart[], mode: SortMode): ExpandedPart[] {
  const arr = [...items];
  arr.sort((a, b) => {
    const areaA = a.lengthMm * a.widthMm;
    const areaB = b.lengthMm * b.widthMm;
    const maxA = Math.max(a.lengthMm, a.widthMm);
    const maxB = Math.max(b.lengthMm, b.widthMm);
    if (mode === 'area-desc') return areaB - areaA || maxB - maxA;
    if (mode === 'max-side-desc') return maxB - maxA || areaB - areaA;
    if (mode === 'length-desc') return b.lengthMm - a.lengthMm || b.widthMm - a.widthMm;
    return b.widthMm - a.widthMm || b.lengthMm - a.lengthMm;
  });
  return arr;
}

function fitInRect(
  part: ExpandedPart,
  rect: RectMm,
  splitRule: SplitRule
): { fits: boolean; rotated: boolean; wX: number; wY: number; score: number } {
  const canNormal =
    part.lengthMm <= rect.lengthMm + EPS && part.widthMm <= rect.widthMm + EPS;
  const canRotated =
    !part.grainLocked &&
    part.widthMm <= rect.lengthMm + EPS &&
    part.lengthMm <= rect.widthMm + EPS;

  if (!canNormal && !canRotated) {
    return { fits: false, rotated: false, wX: 0, wY: 0, score: Infinity };
  }

  const scoreCandidate = (wX: number, wY: number) => {
    const remX = rect.lengthMm - wX;
    const remY = rect.widthMm - wY;
    // Best-short-side-fit with tie-break matching split direction
    const shortRem = Math.min(remX, remY);
    const longRem = Math.max(remX, remY);
    const dirBias = splitRule === 'rip-first' ? remY * 0.01 : remX * 0.01;
    return shortRem * 1000 + longRem + dirBias;
  };

  if (canNormal && !canRotated) {
    return {
      fits: true,
      rotated: false,
      wX: part.lengthMm,
      wY: part.widthMm,
      score: scoreCandidate(part.lengthMm, part.widthMm),
    };
  }
  if (!canNormal && canRotated) {
    return {
      fits: true,
      rotated: true,
      wX: part.widthMm,
      wY: part.lengthMm,
      score: scoreCandidate(part.widthMm, part.lengthMm),
    };
  }

  const sNormal = scoreCandidate(part.lengthMm, part.widthMm);
  const sRot = scoreCandidate(part.widthMm, part.lengthMm);
  if (sNormal <= sRot) {
    return {
      fits: true,
      rotated: false,
      wX: part.lengthMm,
      wY: part.widthMm,
      score: sNormal,
    };
  }
  return {
    fits: true,
    rotated: true,
    wX: part.widthMm,
    wY: part.lengthMm,
    score: sRot,
  };
}

function splitGuillotineRect(
  rect: RectMm,
  wX: number,
  wY: number,
  kerfMm: number,
  splitRule: SplitRule
): RectMm[] {
  const rightW = rect.lengthMm - wX - kerfMm;
  const bottomH = rect.widthMm - wY - kerfMm;
  const out: RectMm[] = [];

  if (splitRule === 'rip-first') {
    // Horizontal rip cut spans full rect length: top-right next to part, full-width bottom strip
    if (rightW > 1) {
      out.push({
        xMm: rect.xMm + wX + kerfMm,
        yMm: rect.yMm,
        lengthMm: rightW,
        widthMm: wY,
      });
    }
    if (bottomH > 1) {
      out.push({
        xMm: rect.xMm,
        yMm: rect.yMm + wY + kerfMm,
        lengthMm: rect.lengthMm,
        widthMm: bottomH,
      });
    }
  } else {
    // Vertical cross cut spans full rect height: full-height right strip, bottom-left below part
    if (rightW > 1) {
      out.push({
        xMm: rect.xMm + wX + kerfMm,
        yMm: rect.yMm,
        lengthMm: rightW,
        widthMm: rect.widthMm,
      });
    }
    if (bottomH > 1) {
      out.push({
        xMm: rect.xMm,
        yMm: rect.yMm + wY + kerfMm,
        lengthMm: wX,
        widthMm: bottomH,
      });
    }
  }

  return out;
}

interface SheetRuntime {
  spec: StockSheetSpec;
  freeRects: RectMm[];
  placedParts: PlacedPart[];
  cutLengthMm: number;
}

function runSinglePass(
  stockSpecs: StockSheetSpec[],
  expandedParts: ExpandedPart[],
  options: PackerOptions,
  splitRule: SplitRule,
  sortMode: SortMode
): PackResult {
  const sorted = sortExpandedParts(expandedParts, sortMode);
  const trim = Math.max(0, options.edgeTrimMm);
  const kerf = Math.max(0, options.kerfMm);

  const openSheets: SheetRuntime[] = [];
  const usedCounts = new Map<string, number>();
  const unplacedList: ExpandedPart[] = [];

  for (const part of sorted) {
    // Try fitting into an existing open sheet
    let bestChoice: {
      sheetIdx: number;
      rectIdx: number;
      rotated: boolean;
      wX: number;
      wY: number;
      score: number;
    } | null = null;

    for (let s = 0; s < openSheets.length; s++) {
      const sheet = openSheets[s];
      for (let r = 0; r < sheet.freeRects.length; r++) {
        const fit = fitInRect(part, sheet.freeRects[r], splitRule);
        if (fit.fits && (!bestChoice || fit.score < bestChoice.score)) {
          bestChoice = {
            sheetIdx: s,
            rectIdx: r,
            rotated: fit.rotated,
            wX: fit.wX,
            wY: fit.wY,
            score: fit.score,
          };
        }
      }
    }

    if (!bestChoice) {
      // Open a new stock sheet that can accommodate this part
      const candidateSpec = stockSpecs.find((spec) => {
        const used = usedCounts.get(spec.id) || 0;
        const cap = spec.qty <= 0 ? Infinity : spec.qty;
        if (used >= cap) return false;
        const usableL = spec.lengthMm - trim * 2;
        const usableW = spec.widthMm - trim * 2;
        if (usableL <= 0 || usableW <= 0) return false;
        const dummyRect: RectMm = { xMm: trim, yMm: trim, lengthMm: usableL, widthMm: usableW };
        return fitInRect(part, dummyRect, splitRule).fits;
      });

      if (!candidateSpec) {
        unplacedList.push(part);
        continue;
      }

      const usableL = candidateSpec.lengthMm - trim * 2;
      const usableW = candidateSpec.widthMm - trim * 2;
      const newSheet: SheetRuntime = {
        spec: candidateSpec,
        freeRects: [{ xMm: trim, yMm: trim, lengthMm: usableL, widthMm: usableW }],
        placedParts: [],
        cutLengthMm: trim > 0 ? (candidateSpec.lengthMm + candidateSpec.widthMm) * 2 : 0,
      };
      openSheets.push(newSheet);
      usedCounts.set(candidateSpec.id, (usedCounts.get(candidateSpec.id) || 0) + 1);

      const fit = fitInRect(part, newSheet.freeRects[0], splitRule);
      bestChoice = {
        sheetIdx: openSheets.length - 1,
        rectIdx: 0,
        rotated: fit.rotated,
        wX: fit.wX,
        wY: fit.wY,
        score: fit.score,
      };
    }

    const targetSheet = openSheets[bestChoice.sheetIdx];
    const targetRect = targetSheet.freeRects.splice(bestChoice.rectIdx, 1)[0];

    targetSheet.placedParts.push({
      partId: part.partId,
      instanceIndex: part.instanceIndex,
      label: part.label,
      xMm: targetRect.xMm,
      yMm: targetRect.yMm,
      lengthMm: bestChoice.wX,
      widthMm: bestChoice.wY,
      rotated: bestChoice.rotated,
      grainLocked: part.grainLocked,
      color: part.color,
    });

    // Estimate guillotine cut distance added by this placement
    const needsRightCut = bestChoice.wX < targetRect.lengthMm - EPS;
    const needsBottomCut = bestChoice.wY < targetRect.widthMm - EPS;
    if (splitRule === 'rip-first') {
      if (needsBottomCut) targetSheet.cutLengthMm += targetRect.lengthMm;
      if (needsRightCut) targetSheet.cutLengthMm += bestChoice.wY;
    } else {
      if (needsRightCut) targetSheet.cutLengthMm += targetRect.widthMm;
      if (needsBottomCut) targetSheet.cutLengthMm += bestChoice.wX;
    }

    const splits = splitGuillotineRect(
      targetRect,
      bestChoice.wX,
      bestChoice.wY,
      kerf,
      splitRule
    );
    targetSheet.freeRects.push(...splits);
  }

  // Group unplaced parts
  const unplacedMap = new Map<string, UnplacedPart>();
  for (const u of unplacedList) {
    const key = `${u.partId}:${u.lengthMm}:${u.widthMm}`;
    const existing = unplacedMap.get(key);
    if (existing) {
      existing.qty += 1;
    } else {
      unplacedMap.set(key, {
        partId: u.partId,
        label: u.label,
        lengthMm: u.lengthMm,
        widthMm: u.widthMm,
        qty: 1,
        reason: 'Exceeds remaining trimmed stock sheet size or stock quantity cap',
      });
    }
  }

  const sheets: PackedSheetResult[] = openSheets.map((s, idx) => {
    const grossAreaMm2 = s.spec.lengthMm * s.spec.widthMm;
    const usedAreaMm2 = s.placedParts.reduce((sum, p) => sum + p.lengthMm * p.widthMm, 0);
    const efficiencyPct = grossAreaMm2 > 0 ? (usedAreaMm2 / grossAreaMm2) * 100 : 0;
    const usableOffcuts = s.freeRects.filter(
      (r) =>
        r.lengthMm >= options.minUsableOffcutMm && r.widthMm >= options.minUsableOffcutMm
    );
    return {
      sheetNumber: idx + 1,
      stockId: s.spec.id,
      stockLabel: s.spec.label,
      stockLengthMm: s.spec.lengthMm,
      stockWidthMm: s.spec.widthMm,
      costPerSheet: s.spec.costPerSheet,
      edgeTrimMm: trim,
      placedParts: s.placedParts,
      usableOffcuts,
      usedAreaMm2,
      grossAreaMm2,
      efficiencyPct,
      cutLengthMm: s.cutLengthMm,
    };
  });

  const totalUsedArea = sheets.reduce((sum, s) => sum + s.usedAreaMm2, 0);
  const totalGrossArea = sheets.reduce((sum, s) => sum + s.grossAreaMm2, 0);
  const overallEfficiencyPct = totalGrossArea > 0 ? (totalUsedArea / totalGrossArea) * 100 : 0;
  const totalPartsPlaced = sheets.reduce((sum, s) => sum + s.placedParts.length, 0);
  const totalCutLengthMm = sheets.reduce((sum, s) => sum + s.cutLengthMm, 0);
  const estimatedCost = sheets.reduce((sum, s) => sum + s.costPerSheet, 0);

  return {
    chosenStrategy: splitRule === 'rip-first' ? 'guillotine-rip' : 'guillotine-cross',
    sheets,
    unplaced: [...unplacedMap.values()],
    totalSheets: sheets.length,
    totalPartsPlaced,
    totalPartsRequested: expandedParts.length,
    overallEfficiencyPct,
    wastePct: totalGrossArea > 0 ? Math.max(0, 100 - overallEfficiencyPct) : 0,
    totalCutLengthMm,
    estimatedCost,
  };
}

export function packCutList(
  stocks: StockSheetSpec[],
  parts: PartSpec[],
  options: PackerOptions
): PackResult {
  const validStocks = stocks.filter((s) => s.lengthMm > 0 && s.widthMm > 0);
  const expanded: ExpandedPart[] = [];
  for (const p of parts) {
    if (p.lengthMm <= 0 || p.widthMm <= 0 || p.qty <= 0) continue;
    const count = Math.min(500, Math.floor(p.qty));
    for (let i = 1; i <= count; i++) {
      expanded.push({
        partId: p.id,
        instanceIndex: i,
        label: p.label || 'Part',
        lengthMm: p.lengthMm,
        widthMm: p.widthMm,
        grainLocked: p.grainLocked,
        color: p.color,
      });
    }
  }

  const splitRules: SplitRule[] =
    options.strategy === 'guillotine-rip'
      ? ['rip-first']
      : options.strategy === 'guillotine-cross'
        ? ['cross-first']
        : ['rip-first', 'cross-first'];

  const sortModes: SortMode[] = ['area-desc', 'max-side-desc', 'length-desc', 'width-desc'];

  let best: PackResult | null = null;
  for (const rule of splitRules) {
    for (const sortMode of sortModes) {
      const candidate = runSinglePass(validStocks, expanded, options, rule, sortMode);
      if (!best) {
        best = candidate;
        continue;
      }
      const candUnplaced = candidate.unplaced.reduce((s, u) => s + u.qty, 0);
      const bestUnplaced = best.unplaced.reduce((s, u) => s + u.qty, 0);
      if (candUnplaced < bestUnplaced) {
        best = candidate;
      } else if (candUnplaced === bestUnplaced) {
        if (candidate.totalSheets < best.totalSheets) {
          best = candidate;
        } else if (
          candidate.totalSheets === best.totalSheets &&
          candidate.overallEfficiencyPct > best.overallEfficiencyPct + 0.01
        ) {
          best = candidate;
        }
      }
    }
  }

  return (
    best || {
      chosenStrategy: 'guillotine-rip',
      sheets: [],
      unplaced: [],
      totalSheets: 0,
      totalPartsPlaced: 0,
      totalPartsRequested: 0,
      overallEfficiencyPct: 0,
      wastePct: 0,
      totalCutLengthMm: 0,
      estimatedCost: 0,
    }
  );
}
