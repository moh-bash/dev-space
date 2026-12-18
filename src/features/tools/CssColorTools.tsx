import React, { useMemo, useState } from 'react';
import { Copy } from 'lucide-react';
import { Button, Input } from '@/src/components/ui/Primitives';
import { useAppStore } from '@/src/stores/appStore';

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

function relativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(hexA: string, hexB: string): number | null {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  if (!a || !b) return null;
  const la = relativeLuminance(a.r, a.g, a.b);
  const lb = relativeLuminance(b.r, b.g, b.b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

export const CssTools: React.FC = () => {
  const addToast = useAppStore((s) => s.addToast);

  // Gradient
  const [gradAngle, setGradAngle] = useState(135);
  const [gradFrom, setGradFrom] = useState('#3B82F6');
  const [gradTo, setGradTo] = useState('#06B6D4');
  const gradientCss = `background: linear-gradient(${gradAngle}deg, ${gradFrom}, ${gradTo});`;

  // Box shadow
  const [sx, setSx] = useState(0);
  const [sy, setSy] = useState(12);
  const [blur, setBlur] = useState(28);
  const [spread, setSpread] = useState(-4);
  const [shadowOpacity, setShadowOpacity] = useState(0.35);
  const boxShadowValue = `${sx}px ${sy}px ${blur}px ${spread}px rgba(0, 0, 0, ${shadowOpacity})`;

  // Border radius
  const [tl, setTl] = useState(12);
  const [tr, setTr] = useState(12);
  const [br, setBr] = useState(12);
  const [bl, setBl] = useState(12);
  const radiusCss = `border-radius: ${tl}px ${tr}px ${br}px ${bl}px;`;

  // Unit converter
  const [pxVal, setPxVal] = useState(16);
  const [basePx, setBasePx] = useState(16);

  const copyCss = async (text: string) => {
    await navigator.clipboard.writeText(text);
    addToast({ title: 'CSS copied to clipboard', variant: 'success' });
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* CSS Gradient Generator */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-3">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">CSS Gradient Generator</h3>
        <div
          className="h-24 w-full rounded-[var(--radius-control)] border border-[var(--border-subtle)]"
          style={{ background: `linear-gradient(${gradAngle}deg, ${gradFrom}, ${gradTo})` }}
        />
        <div className="grid grid-cols-3 gap-2 text-xs">
          <label>
            <span className="text-[var(--text-muted)]">Angle ({gradAngle}°)</span>
            <input
              type="range"
              min={0}
              max={360}
              value={gradAngle}
              onChange={(e) => setGradAngle(Number(e.target.value))}
              className="mt-1 w-full"
            />
          </label>
          <label>
            <span className="text-[var(--text-muted)]">Start</span>
            <input
              type="color"
              value={gradFrom}
              onChange={(e) => setGradFrom(e.target.value)}
              className="mt-1 block h-8 w-full cursor-pointer rounded border border-[var(--border-default)] bg-transparent"
            />
          </label>
          <label>
            <span className="text-[var(--text-muted)]">End</span>
            <input
              type="color"
              value={gradTo}
              onChange={(e) => setGradTo(e.target.value)}
              className="mt-1 block h-8 w-full cursor-pointer rounded border border-[var(--border-default)] bg-transparent"
            />
          </label>
        </div>
        <div className="flex items-center justify-between gap-2 rounded bg-[var(--bg-secondary)] px-3 py-2 font-mono text-xs text-[var(--accent-cyan)]">
          <span className="truncate">{gradientCss}</span>
          <Button size="sm" variant="ghost" onClick={() => void copyCss(gradientCss)}>
            <Copy className="h-3.5 w-3.5" />
          </Button>
        </div>
      </section>

      {/* Box Shadow Generator */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-3">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Box Shadow Generator</h3>
        <div className="flex h-24 items-center justify-center rounded-[var(--radius-control)] bg-[var(--bg-secondary)]">
          <div
            className="h-14 w-32 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-surface)]"
            style={{ boxShadow: boxShadowValue }}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
          {[
            { label: 'X', val: sx, min: -40, max: 40, set: setSx },
            { label: 'Y', val: sy, min: -40, max: 40, set: setSy },
            { label: 'Blur', val: blur, min: 0, max: 80, set: setBlur },
            { label: 'Spread', val: spread, min: -20, max: 30, set: setSpread },
          ].map((ctrl) => (
            <label key={ctrl.label}>
              <span className="text-[var(--text-muted)]">
                {ctrl.label}: {ctrl.val}
              </span>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                value={ctrl.val}
                onChange={(e) => ctrl.set(Number(e.target.value))}
                className="w-full"
              />
            </label>
          ))}
          <label>
            <span className="text-[var(--text-muted)]">Alpha: {shadowOpacity}</span>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={shadowOpacity}
              onChange={(e) => setShadowOpacity(Number(e.target.value))}
              className="w-full"
            />
          </label>
        </div>
        <div className="flex items-center justify-between gap-2 rounded bg-[var(--bg-secondary)] px-3 py-2 font-mono text-xs text-[var(--accent-cyan)]">
          <span className="truncate">box-shadow: {boxShadowValue};</span>
          <Button size="sm" variant="ghost" onClick={() => void copyCss(`box-shadow: ${boxShadowValue};`)}>
            <Copy className="h-3.5 w-3.5" />
          </Button>
        </div>
      </section>

      {/* Border Radius Generator */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-3">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Border Radius Generator</h3>
        <div className="flex h-24 items-center justify-center rounded-[var(--radius-control)] bg-[var(--bg-secondary)]">
          <div
            className="h-14 w-32 border-2 border-[var(--accent-primary)] bg-[var(--accent-primary)]/15"
            style={{ borderRadius: `${tl}px ${tr}px ${br}px ${bl}px` }}
          />
        </div>
        <div className="grid grid-cols-4 gap-2 text-xs">
          {[
            { label: 'TL', val: tl, set: setTl },
            { label: 'TR', val: tr, set: setTr },
            { label: 'BR', val: br, set: setBr },
            { label: 'BL', val: bl, set: setBl },
          ].map((c) => (
            <label key={c.label}>
              <span className="text-[var(--text-muted)]">
                {c.label} ({c.val}px)
              </span>
              <input
                type="range"
                min={0}
                max={48}
                value={c.val}
                onChange={(e) => c.set(Number(e.target.value))}
                className="w-full"
              />
            </label>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 rounded bg-[var(--bg-secondary)] px-3 py-2 font-mono text-xs text-[var(--accent-cyan)]">
          <span className="truncate">{radiusCss}</span>
          <Button size="sm" variant="ghost" onClick={() => void copyCss(radiusCss)}>
            <Copy className="h-3.5 w-3.5" />
          </Button>
        </div>
      </section>

      {/* CSS Unit Converter */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-3">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">CSS Unit Converter</h3>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs">
            <span className="text-[var(--text-muted)]">Pixels (px)</span>
            <Input
              type="number"
              value={pxVal}
              onChange={(e) => setPxVal(Number(e.target.value) || 0)}
              className="mt-1 font-mono"
            />
          </label>
          <label className="text-xs">
            <span className="text-[var(--text-muted)]">Root Base (px)</span>
            <Input
              type="number"
              min={8}
              value={basePx}
              onChange={(e) => setBasePx(Math.max(8, Number(e.target.value) || 16))}
              className="mt-1 font-mono"
            />
          </label>
        </div>
        <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 font-mono text-xs tabular-nums">
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">rem / em</span>
            <span className="text-[var(--text-primary)]">{(pxVal / basePx).toFixed(4)}rem</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">pt (72dpi)</span>
            <span className="text-[var(--text-primary)]">{(pxVal * 0.75).toFixed(2)}pt</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">% of base</span>
            <span className="text-[var(--text-primary)]">{((pxVal / basePx) * 100).toFixed(1)}%</span>
          </div>
        </div>
      </section>
    </div>
  );
};

export const ColorTools: React.FC = () => {
  const addToast = useAppStore((s) => s.addToast);
  const [hex, setHex] = useState('#3B82F6');
  const [fgHex, setFgHex] = useState('#F8FAFC');
  const [bgHex, setBgHex] = useState('#080B12');

  const rgb = hexToRgb(hex);
  const hsl = rgb ? rgbToHsl(rgb.r, rgb.g, rgb.b) : null;

  const palette = useMemo(() => {
    if (!hsl) return [];
    return [
      { label: 'Lighter', hex: hslToHex(hsl.h, hsl.s, Math.min(92, hsl.l + 24)) },
      { label: 'Base', hex: hslToHex(hsl.h, hsl.s, hsl.l) },
      { label: 'Darker', hex: hslToHex(hsl.h, hsl.s, Math.max(12, hsl.l - 22)) },
      { label: 'Analogous', hex: hslToHex((hsl.h + 30) % 360, hsl.s, hsl.l) },
      { label: 'Complement', hex: hslToHex((hsl.h + 180) % 360, hsl.s, hsl.l) },
    ];
  }, [hsl]);

  const ratio = contrastRatio(fgHex, bgHex);

  const copyVal = async (val: string) => {
    await navigator.clipboard.writeText(val);
    addToast({ title: 'Copied color value', description: val, variant: 'success' });
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Color Picker, Converter & Palette */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-4">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
          Color Picker, Converter & Palette
        </h3>
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={rgb ? `#${hex.replace('#', '').padEnd(6, '0').slice(0, 6)}` : '#3B82F6'}
            onChange={(e) => setHex(e.target.value.toUpperCase())}
            className="h-10 w-16 cursor-pointer rounded border border-[var(--border-default)] bg-transparent"
          />
          <Input value={hex} onChange={(e) => setHex(e.target.value)} className="font-mono" />
        </div>

        {rgb && hsl ? (
          <div className="space-y-1.5 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] py-1.5">
              <span className="text-[var(--text-muted)]">HEX</span>
              <button
                type="button"
                onClick={() => void copyVal(hex.toUpperCase())}
                className="text-[var(--text-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                {hex.toUpperCase()}
              </button>
            </div>
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] py-1.5">
              <span className="text-[var(--text-muted)]">RGB</span>
              <button
                type="button"
                onClick={() => void copyVal(`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`)}
                className="text-[var(--text-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                rgb({rgb.r}, {rgb.g}, {rgb.b})
              </button>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[var(--text-muted)]">HSL</span>
              <button
                type="button"
                onClick={() => void copyVal(`hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`)}
                className="text-[var(--text-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                hsl({hsl.h}, {hsl.s}%, {hsl.l}%)
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[var(--status-error)]">Enter a valid 3 or 6-digit HEX color.</p>
        )}

        <div>
          <p className="mb-2 text-xs text-[var(--text-secondary)]">Generated Palette</p>
          <div className="grid grid-cols-5 gap-2">
            {palette.map((swatch) => (
              <button
                key={swatch.label}
                type="button"
                onClick={() => void copyVal(swatch.hex)}
                className="text-left cursor-pointer group"
              >
                <div
                  className="h-12 w-full rounded-[var(--radius-control)] border border-[var(--border-default)]"
                  style={{ backgroundColor: swatch.hex }}
                />
                <p className="mt-1 font-mono text-[11px] text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
                  {swatch.hex}
                </p>
                <p className="text-[10px] text-[var(--text-muted)]">{swatch.label}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* WCAG Contrast Checker */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-4">
        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
          WCAG Contrast Checker
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs">
            <span className="text-[var(--text-muted)]">Foreground</span>
            <div className="mt-1 flex gap-2">
              <input
                type="color"
                value={hexToRgb(fgHex) ? fgHex : '#F8FAFC'}
                onChange={(e) => setFgHex(e.target.value.toUpperCase())}
                className="h-9 w-10 cursor-pointer rounded border border-[var(--border-default)] bg-transparent"
              />
              <Input value={fgHex} onChange={(e) => setFgHex(e.target.value)} className="font-mono text-xs" />
            </div>
          </label>
          <label className="text-xs">
            <span className="text-[var(--text-muted)]">Background</span>
            <div className="mt-1 flex gap-2">
              <input
                type="color"
                value={hexToRgb(bgHex) ? bgHex : '#080B12'}
                onChange={(e) => setBgHex(e.target.value.toUpperCase())}
                className="h-9 w-10 cursor-pointer rounded border border-[var(--border-default)] bg-transparent"
              />
              <Input value={bgHex} onChange={(e) => setBgHex(e.target.value)} className="font-mono text-xs" />
            </div>
          </label>
        </div>

        <div
          className="rounded-[var(--radius-control)] border border-[var(--border-default)] p-5"
          style={{ backgroundColor: bgHex, color: fgHex }}
        >
          <p className="font-display text-lg font-bold">Readable Technical Typography</p>
          <p className="mt-1 text-sm">
            The quick brown fox jumps over the lazy developer console at 60fps.
          </p>
        </div>

        {ratio !== null && (
          <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs tabular-nums">
            <div>
              <span className="text-[var(--text-muted)]">Contrast Ratio</span>
              <p className="font-mono text-lg font-semibold text-[var(--text-primary)]">
                {ratio.toFixed(2)}:1
              </p>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">WCAG AA (4.5:1)</span>
              <p
                className={`font-semibold ${
                  ratio >= 4.5 ? 'text-[var(--status-success)]' : 'text-[var(--status-error)]'
                }`}
              >
                {ratio >= 4.5 ? 'Pass' : 'Fail'}
              </p>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">WCAG AAA (7.0:1)</span>
              <p
                className={`font-semibold ${
                  ratio >= 7 ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'
                }`}
              >
                {ratio >= 7 ? 'Pass' : 'Fail'}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
