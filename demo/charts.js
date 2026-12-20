// Interactive, crisp SVG Charts (zero external dependencies) with hover tooltips
import { formatINR } from './finance.js';

export function probabilityRingSVG(result, size = 140) {
  const stroke = 11;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - result.score / 100);
  const color = result.score >= 80 ? '#20B67A' : result.score >= 65 ? '#F20A83' : result.score >= 45 ? '#FF9B54' : '#E11D48';

  return `
    <div style="display:flex;flex-direction:column;align-items:center;">
      <div style="position:relative;width:${size}px;height:${size}px;">
        <svg width="${size}" height="${size}" style="transform:rotate(-90deg);">
          <circle cx="${size/2}" cy="${size/2}" r="${r}" stroke="#EDE9F2" stroke-width="${stroke}" fill="none"/>
          <circle cx="${size/2}" cy="${size/2}" r="${r}" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
            fill="none" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"/>
        </svg>
        <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;">
          <div style="font-size:27px;font-weight:800;letter-spacing:-0.03em;color:#24212A;">${result.score}%</div>
          <span style="margin-top:2px;background:${color}1a;color:${color};font-size:10px;font-weight:800;padding:2px 8px;border-radius:9999px;text-transform:uppercase;">${result.band}</span>
        </div>
      </div>
      <div class="muted" style="font-size:11px;font-weight:600;margin-top:8px;text-align:center;">Illustrative model · Not guaranteed</div>
    </div>`;
}

export function areaLineChartSVG({ series, labels, targetLine, width = 620, height = 240, masked = false, yFormat = 'inr' }) {
  const pad = { t: 18, r: 18, b: 28, l: 54 };
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;

  const allVals = series.flatMap((s) => s.values);
  if (targetLine != null) allVals.push(targetLine);
  const maxV = Math.max(...allVals, yFormat === 'pct' ? 100 : 1000) * (yFormat === 'pct' ? 1 : 1.08);
  const minV = 0;

  const xOf = (i) => pad.l + (i / Math.max(1, labels.length - 1)) * iw;
  const yOf = (v) => pad.t + ih - ((v - minV) / Math.max(1, maxV - minV)) * ih;

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const val = minV + (maxV - minV) * t;
    const y = yOf(val);
    const lbl = yFormat === 'pct' ? `${Math.round(val)}%` : (masked ? '₹••' : `₹${Math.round(val / 1000)}k`);
    return `<line x1="${pad.l}" y1="${y}" x2="${width - pad.r}" y2="${y}" stroke="#ECE8F1" stroke-dasharray="3 3"/>
      <text x="${pad.l - 8}" y="${y + 4}" font-size="11" fill="#6E6878" text-anchor="end" font-weight="600">${lbl}</text>`;
  }).join('');

  const xStep = Math.max(1, Math.ceil(labels.length / 6));
  const xLabels = labels.map((l, i) => {
    if (i !== 0 && i !== labels.length - 1 && i % xStep !== 0) return '';
    return `<text x="${xOf(i)}" y="${height - 8}" font-size="11" fill="#6E6878" text-anchor="middle" font-weight="600">${l}</text>`;
  }).join('');

  const defs = series.map((s, idx) => s.fill ? `
    <linearGradient id="cg_${idx}_${width}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="5%" stop-color="${s.color}" stop-opacity="${s.fillOpacity ?? 0.26}"/>
      <stop offset="95%" stop-color="${s.color}" stop-opacity="0.02"/>
    </linearGradient>` : '').join('');

  const paths = series.map((s, idx) => {
    const d = s.values.map((v, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
    const area = s.fill ? `<path d="${d} L${xOf(s.values.length - 1).toFixed(1)},${(pad.t + ih).toFixed(1)} L${pad.l},${(pad.t + ih).toFixed(1)} Z" fill="url(#cg_${idx}_${width})"/>` : '';
    const dash = s.dash ? `stroke-dasharray="${s.dash}"` : '';
    return `${area}<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.8}" ${dash} stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('');

  const targetSvg = targetLine != null ? `
    <line x1="${pad.l}" y1="${yOf(targetLine)}" x2="${width - pad.r}" y2="${yOf(targetLine)}" stroke="#FF9B54" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="${width - pad.r - 4}" y="${Math.max(14, yOf(targetLine) - 6)}" font-size="10.5" fill="#B95712" font-weight="800" text-anchor="end">Target ${yFormat === 'pct' ? targetLine + '%' : formatINR(targetLine, masked)}</text>` : '';

  const hitBands = labels.map((l, i) => {
    const bw = iw / Math.max(1, labels.length);
    const tipLines = series.map((s) => `${s.name}: ${yFormat === 'pct' ? s.values[i] + '%' : formatINR(s.values[i], masked)}`).join(' | ');
    return `<rect x="${xOf(i) - bw / 2}" y="${pad.t}" width="${Math.max(bw, 10)}" height="${ih}" fill="transparent"
      data-tip="${l} — ${tipLines}"/>`;
  }).join('');

  return `<svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;display:block;">
    <defs>${defs}</defs>
    ${gridLines}${xLabels}${targetSvg}${paths}${hitBands}
  </svg>`;
}

export function barChartSVG({ items, width = 620, height = 210, masked = false }) {
  const pad = { t: 22, r: 24, b: 36, l: 56 };
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const maxV = Math.max(...items.map((d) => d.value), 1000) * 1.15;
  const slot = iw / items.length;
  const barW = Math.min(82, slot * 0.56);

  const grid = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const val = maxV * t;
    const y = pad.t + ih - t * ih;
    return `<line x1="${pad.l}" y1="${y}" x2="${width - pad.r}" y2="${y}" stroke="#ECE8F1" stroke-dasharray="3 3"/>
      <text x="${pad.l - 8}" y="${y + 4}" font-size="11" fill="#6E6878" text-anchor="end" font-weight="600">${masked ? '₹••' : '₹' + Math.round(val / 1000) + 'k'}</text>`;
  }).join('');

  const bars = items.map((d, i) => {
    const x = pad.l + i * slot + (slot - barW) / 2;
    const h = (d.value / maxV) * ih;
    const y = pad.t + ih - h;
    return `<g data-tip="${d.label}: ${formatINR(d.value, masked)}">
      <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="12" fill="${d.color}"/>
      <text x="${x + barW / 2}" y="${y - 6}" font-size="11.5" font-weight="800" fill="#24212A" text-anchor="middle">${formatINR(d.value, masked)}</text>
      <text x="${x + barW / 2}" y="${height - 12}" font-size="12" font-weight="700" fill="#6E6878" text-anchor="middle">${d.label}</text>
    </g>`;
  }).join('');

  return `<svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;display:block;">${grid}${bars}</svg>`;
}

export function donutChartSVG({ safeValue, growthValue, size = 210, masked = false }) {
  const total = Math.max(1, safeValue + growthValue);
  const safePct = safeValue / total;
  const r = 74;
  const c = 2 * Math.PI * r;
  const safeLen = safePct * c;
  const growthLen = c - safeLen;

  return `<svg viewBox="0 0 ${size} ${size}" style="width:${size}px;height:${size}px;margin:0 auto;display:block;">
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="#EFEBF3" stroke-width="24"/>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="#20B67A" stroke-width="24"
      stroke-dasharray="${safeLen.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size/2} ${size/2})"
      data-tip="Safe Bucket: ${formatINR(safeValue, masked)} (${Math.round(safePct * 100)}%)"/>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="#F20A83" stroke-width="24"
      stroke-dasharray="${growthLen.toFixed(1)} ${c.toFixed(1)}" stroke-dashoffset="${(-safeLen).toFixed(1)}" transform="rotate(-90 ${size/2} ${size/2})"
      data-tip="Growth Bucket: ${formatINR(growthValue, masked)} (${Math.round((1 - safePct) * 100)}%)"/>
    <text x="${size/2}" y="${size/2 - 4}" text-anchor="middle" font-size="11" fill="#6E6878" font-weight="700">PROJECTED</text>
    <text x="${size/2}" y="${size/2 + 16}" text-anchor="middle" font-size="17" fill="#24212A" font-weight="800">${formatINR(total, masked)}</text>
  </svg>`;
}
