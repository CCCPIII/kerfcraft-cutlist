import type { PackResult, PackedSheetResult } from './packer';
import { formatFromMm, type UnitSystem } from './units';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildSheetSvgString(sheet: PackedSheetResult, unit: UnitSystem): string {
  const pad = 44;
  const maxW = 900;
  const scale = maxW / Math.max(1, sheet.stockLengthMm);
  const drawW = sheet.stockLengthMm * scale;
  const drawH = sheet.stockWidthMm * scale;
  const svgW = Math.round(drawW + pad * 2);
  const svgH = Math.round(drawH + pad * 2 + 24);

  const lines: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" font-family="system-ui, -apple-system, sans-serif">`,
    `<rect width="${svgW}" height="${svgH}" fill="#F7F6F2"/>`,
    `<text x="${pad}" y="26" font-size="14" font-weight="700" fill="#1E293B">Sheet #${sheet.sheetNumber}: ${escapeXml(sheet.stockLabel)} (${escapeXml(formatFromMm(sheet.stockLengthMm, unit))} × ${escapeXml(formatFromMm(sheet.stockWidthMm, unit))}) — ${sheet.efficiencyPct.toFixed(1)}% Used • ↔ Grain Direction</text>`,
    `<rect x="${pad}" y="${pad}" width="${drawW.toFixed(2)}" height="${drawH.toFixed(2)}" fill="#FFFFFF" stroke="#1E293B" stroke-width="2"/>`,
  ];

  if (sheet.edgeTrimMm > 0) {
    const t = sheet.edgeTrimMm * scale;
    lines.push(
      `<rect x="${(pad + t).toFixed(2)}" y="${(pad + t).toFixed(2)}" width="${(drawW - t * 2).toFixed(2)}" height="${(drawH - t * 2).toFixed(2)}" fill="none" stroke="#94A3B8" stroke-width="1" stroke-dasharray="5 4"/>`
    );
  }

  for (const off of sheet.usableOffcuts) {
    const ox = pad + off.xMm * scale;
    const oy = pad + off.yMm * scale;
    const ow = off.lengthMm * scale;
    const oh = off.widthMm * scale;
    lines.push(
      `<rect x="${ox.toFixed(2)}" y="${oy.toFixed(2)}" width="${ow.toFixed(2)}" height="${oh.toFixed(2)}" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1" stroke-dasharray="3 3"/>`
    );
    if (ow > 64 && oh > 28) {
      lines.push(
        `<text x="${(ox + ow / 2).toFixed(1)}" y="${(oy + oh / 2 + 4).toFixed(1)}" text-anchor="middle" font-size="10" fill="#64748B">Offcut ${escapeXml(formatFromMm(off.lengthMm, unit))}×${escapeXml(formatFromMm(off.widthMm, unit))}</text>`
      );
    }
  }

  for (const p of sheet.placedParts) {
    const px = pad + p.xMm * scale;
    const py = pad + p.yMm * scale;
    const pw = p.lengthMm * scale;
    const ph = p.widthMm * scale;
    lines.push(
      `<rect x="${px.toFixed(2)}" y="${py.toFixed(2)}" width="${pw.toFixed(2)}" height="${ph.toFixed(2)}" fill="${p.color}" fill-opacity="0.18" stroke="${p.color}" stroke-width="1.5"/>`
    );
    if (pw > 45 && ph > 24) {
      const dimTxt = `${formatFromMm(p.lengthMm, unit)} × ${formatFromMm(p.widthMm, unit)}`;
      lines.push(
        `<text x="${(px + pw / 2).toFixed(1)}" y="${(py + ph / 2 - 2).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#0F172A">${escapeXml(p.label)}${p.rotated ? ' (R)' : ''}</text>`
      );
      lines.push(
        `<text x="${(px + pw / 2).toFixed(1)}" y="${(py + ph / 2 + 12).toFixed(1)}" text-anchor="middle" font-size="10" fill="#334155">${escapeXml(dimTxt)}</text>`
      );
    }
  }

  lines.push('</svg>');
  return lines.join('\n');
}

export function buildCutListCsv(result: PackResult, unit: UnitSystem): string {
  const rows: string[] = [
    ['Sheet #', 'Stock Sheet', 'Part Label', 'Length', 'Width', 'X Pos', 'Y Pos', 'Rotated 90', 'Grain Locked'].join(','),
  ];
  for (const s of result.sheets) {
    for (const p of s.placedParts) {
      rows.push(
        [
          s.sheetNumber,
          `"${s.stockLabel.replace(/"/g, '""')}"`,
          `"${p.label.replace(/"/g, '""')}"`,
          `"${formatFromMm(p.lengthMm, unit).replace(/"/g, '""')}"`,
          `"${formatFromMm(p.widthMm, unit).replace(/"/g, '""')}"`,
          `"${formatFromMm(p.xMm, unit).replace(/"/g, '""')}"`,
          `"${formatFromMm(p.yMm, unit).replace(/"/g, '""')}"`,
          p.rotated ? 'Yes' : 'No',
          p.grainLocked ? 'Locked' : 'Free',
        ].join(',')
      );
    }
  }
  return rows.join('\r\n');
}
