import { describe, expect, it } from 'vitest';
import { packCutList } from './packer';
import { SAMPLE_PROJECTS } from './presets';
import { decodeProjectFromHash, encodeProjectToHash } from './shareUrl';
import { formatInches, parseDimensionInput } from './units';

describe('fractional inch parser & formatter', () => {
  it('parses whole, fractional, mixed fractional, and decimal dimensions', () => {
    expect(parseDimensionInput('24')).toBe(24);
    expect(parseDimensionInput('1/8')).toBeCloseTo(0.125, 5);
    expect(parseDimensionInput('24 3/4"')).toBeCloseTo(24.75, 5);
    expect(parseDimensionInput('18-1/2')).toBeCloseTo(18.5, 5);
    expect(parseDimensionInput('12.375')).toBeCloseTo(12.375, 5);
    expect(parseDimensionInput('')).toBeNull();
    expect(parseDimensionInput('abc')).toBeNull();
  });

  it('formats inches into clean workshop fractions', () => {
    expect(formatInches(24.75)).toBe('24 3/4"');
    expect(formatInches(0.125)).toBe('1/8"');
    expect(formatInches(48)).toBe('48"');
  });
});

describe('2D Guillotine Bin-Packer', () => {
  it('respects grain direction locks and never rotates locked parts', () => {
    const res = packCutList(
      [
        {
          id: 's1',
          label: 'Sheet',
          lengthMm: 1000,
          widthMm: 500,
          qty: 0,
          costPerSheet: 50,
        },
      ],
      [
        {
          id: 'p1',
          label: 'GrainLocked',
          lengthMm: 400,
          widthMm: 600, // taller than 500mm width! Would only fit if rotated, which is forbidden.
          qty: 1,
          grainLocked: true,
          color: '#D97706',
        },
        {
          id: 'p2',
          label: 'Rotatable',
          lengthMm: 400,
          widthMm: 600,
          qty: 1,
          grainLocked: false,
          color: '#2563EB',
        },
      ],
      {
        kerfMm: 3,
        edgeTrimMm: 0,
        strategy: 'auto-best',
        minUsableOffcutMm: 100,
      }
    );

    expect(res.totalSheets).toBe(1);
    expect(res.totalPartsPlaced).toBe(1);
    expect(res.sheets[0].placedParts[0].label).toBe('Rotatable');
    expect(res.sheets[0].placedParts[0].rotated).toBe(true);
    expect(res.unplaced.length).toBe(1);
    expect(res.unplaced[0].label).toBe('GrainLocked');
  });

  it('accounts for saw kerf and edge trim without overlapping placed rectangles', () => {
    const res = packCutList(
      [
        {
          id: 's1',
          label: 'Sheet 4x8',
          lengthMm: 1000,
          widthMm: 500,
          qty: 0,
          costPerSheet: 40,
        },
      ],
      [
        {
          id: 'p1',
          label: 'Panel',
          lengthMm: 495,
          widthMm: 480,
          qty: 2,
          grainLocked: true,
          color: '#059669',
        },
      ],
      {
        kerfMm: 5,
        edgeTrimMm: 10, // usable length = 980 -> 495 + 5 + 495 = 995 > 980 -> needs 2 sheets!
        strategy: 'auto-best',
        minUsableOffcutMm: 100,
      }
    );

    expect(res.totalSheets).toBe(2);
    expect(res.totalPartsPlaced).toBe(2);

    // Check zero-overlap invariant on every sheet
    for (const s of res.sheets) {
      for (let i = 0; i < s.placedParts.length; i++) {
        const a = s.placedParts[i];
        expect(a.xMm).toBeGreaterThanOrEqual(s.edgeTrimMm - 0.001);
        expect(a.yMm).toBeGreaterThanOrEqual(s.edgeTrimMm - 0.001);
        expect(a.xMm + a.lengthMm).toBeLessThanOrEqual(s.stockLengthMm - s.edgeTrimMm + 0.001);
        expect(a.yMm + a.widthMm).toBeLessThanOrEqual(s.stockWidthMm - s.edgeTrimMm + 0.001);
      }
    }
  });

  it('round-trips a full project cleanly through #share= URL hash', () => {
    const sample = { ...SAMPLE_PROJECTS[0], name: 'Workshop Bookshelf — Copy #1' };
    const hash = encodeProjectToHash(sample);
    expect(hash.startsWith('#share=')).toBe(true);
    const decoded = decodeProjectFromHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded!.name).toBe(sample.name);
    expect(decoded!.parts.length).toBe(sample.parts.length);
    expect(decoded!.stocks.length).toBe(sample.stocks.length);
    expect(decodeProjectFromHash('#share=invalid!!!')).toBeNull();
  });
});
