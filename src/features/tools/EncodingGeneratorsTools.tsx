import React, { useState } from 'react';
import { Copy, RefreshCw } from 'lucide-react';
import { Button, Input, Textarea } from '@/src/components/ui/Primitives';
import { useAppStore } from '@/src/stores/appStore';

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = atob(b64.trim());
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function encodeHtmlEntities(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function generateSecureString(length: number, charset: string): string {
  const arr = new Uint32Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (x) => charset[x % charset.length]).join('');
}

const LOREM_WORDS =
  'system architecture modular interface latency storage query schema component workspace protocol pipeline router layout state buffer'.split(
    ' ',
  );

export const EncodingTools: React.FC = () => {
  const addToast = useAppStore((s) => s.addToast);
  const [mode, setMode] = useState<'base64' | 'url' | 'html'>('base64');
  const [input, setInput] = useState('Hello DevSpace & <World>');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const encode = () => {
    setError(null);
    try {
      if (mode === 'base64') setOutput(utf8ToBase64(input));
      else if (mode === 'url') setOutput(encodeURIComponent(input));
      else setOutput(encodeHtmlEntities(input));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Encoding failed');
    }
  };

  const decode = () => {
    setError(null);
    try {
      if (mode === 'base64') setOutput(base64ToUtf8(input));
      else if (mode === 'url') setOutput(decodeURIComponent(input));
      else setOutput(decodeHtmlEntities(input));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid encoded input');
    }
  };

  const copyOut = async () => {
    await navigator.clipboard.writeText(output);
    addToast({ title: 'Copied output', variant: 'success' });
  };

  return (
    <div className="space-y-4 rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-[var(--radius-control)] bg-[var(--bg-secondary)] p-0.5">
          {(
            [
              { id: 'base64', label: 'Base64' },
              { id: 'url', label: 'URL' },
              { id: 'html', label: 'HTML Entities' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`rounded px-3 py-1 text-xs font-medium cursor-pointer ${
                mode === m.id
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <Button size="sm" variant="primary" onClick={encode}>
            Encode
          </Button>
          <Button size="sm" variant="secondary" onClick={decode}>
            Decode
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-[var(--text-secondary)]">Input</label>
          <Textarea
            rows={6}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="font-mono text-xs"
          />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs text-[var(--text-secondary)]">Output</label>
            <button
              type="button"
              onClick={() => void copyOut()}
              className="inline-flex items-center gap-1 text-xs text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              <Copy className="h-3 w-3" />
              Copy
            </button>
          </div>
          <Textarea readOnly rows={6} value={output} className="font-mono text-xs" />
        </div>
      </div>
      {error && <p className="text-xs text-[var(--status-error)]">{error}</p>}
    </div>
  );
};

export const GeneratorTools: React.FC = () => {
  const addToast = useAppStore((s) => s.addToast);

  const [uuidCount, setUuidCount] = useState(5);
  const [uuids, setUuids] = useState<string[]>(() =>
    Array.from({ length: 5 }, () => crypto.randomUUID()),
  );

  const [strLength, setStrLength] = useState(24);
  const [includeSymbols, setIncludeSymbols] = useState(false);
  const [randomStr, setRandomStr] = useState(() =>
    generateSecureString(24, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'),
  );

  const [loremCount, setLoremCount] = useState(2);
  const [loremText, setLoremText] = useState('');

  const [tsInput, setTsInput] = useState(String(Math.floor(Date.now() / 1000)));

  const regenerateUuids = () => {
    setUuids(Array.from({ length: Math.min(25, Math.max(1, uuidCount)) }, () => crypto.randomUUID()));
  };

  const regenerateString = () => {
    const base = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const charset = includeSymbols ? `${base}!@#$%^&*-_` : base;
    setRandomStr(generateSecureString(Math.min(128, Math.max(4, strLength)), charset));
  };

  const generateLorem = () => {
    const paras: string[] = [];
    for (let p = 0; p < Math.min(10, Math.max(1, loremCount)); p++) {
      const words: string[] = [];
      for (let w = 0; w < 24; w++) {
        words.push(LOREM_WORDS[(p * 7 + w * 3) % LOREM_WORDS.length]);
      }
      const line = words.join(' ');
      paras.push(line.charAt(0).toUpperCase() + line.slice(1) + '.');
    }
    setLoremText(paras.join('\n\n'));
  };

  const parsedTs = (() => {
    const trimmed = tsInput.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    const date = Number.isFinite(num)
      ? new Date(trimmed.length >= 13 ? num : num * 1000)
      : new Date(trimmed);
    if (Number.isNaN(date.getTime())) return null;
    return {
      unixSeconds: Math.floor(date.getTime() / 1000),
      unixMs: date.getTime(),
      iso: date.toISOString(),
      local: date.toLocaleString(),
    };
  })();

  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    addToast({ title: 'Copied to clipboard', variant: 'success' });
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* UUID Generator */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">UUID v4 Generator</h3>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={1}
              max={25}
              value={uuidCount}
              onChange={(e) => setUuidCount(Number(e.target.value) || 1)}
              className="w-16 font-mono text-xs"
            />
            <Button size="sm" variant="primary" onClick={regenerateUuids}>
              <RefreshCw className="h-3.5 w-3.5" />
              Generate
            </Button>
          </div>
        </div>
        <Textarea readOnly rows={4} value={uuids.join('\n')} className="font-mono text-xs" />
        <Button size="sm" variant="secondary" onClick={() => void copy(uuids.join('\n'))}>
          <Copy className="h-3.5 w-3.5" />
          Copy All
        </Button>
      </section>

      {/* Random String */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Random String Generator</h3>
          <Button size="sm" variant="primary" onClick={regenerateString}>
            <RefreshCw className="h-3.5 w-3.5" />
            Generate
          </Button>
        </div>
        <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
          <label className="flex items-center gap-2">
            <span>Length:</span>
            <Input
              type="number"
              min={4}
              max={128}
              value={strLength}
              onChange={(e) => setStrLength(Number(e.target.value) || 16)}
              className="w-16 font-mono text-xs"
            />
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSymbols}
              onChange={(e) => setIncludeSymbols(e.target.checked)}
            />
            <span>Symbols</span>
          </label>
        </div>
        <div className="flex gap-2">
          <Input readOnly value={randomStr} className="font-mono text-xs" />
          <Button size="sm" variant="secondary" onClick={() => void copy(randomStr)}>
            <Copy className="h-3.5 w-3.5" />
          </Button>
        </div>
      </section>

      {/* Timestamp Converter */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Timestamp Converter</h3>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setTsInput(String(Math.floor(Date.now() / 1000)))}
          >
            Now
          </Button>
        </div>
        <Input
          value={tsInput}
          onChange={(e) => setTsInput(e.target.value)}
          placeholder="Unix timestamp (sec/ms) or ISO string..."
          className="font-mono text-xs"
        />
        {parsedTs ? (
          <div className="space-y-1.5 text-xs font-mono">
            <div className="flex justify-between border-b border-[var(--border-subtle)] py-1">
              <span className="text-[var(--text-muted)]">Unix (s)</span>
              <span className="text-[var(--text-primary)] tabular-nums">{parsedTs.unixSeconds}</span>
            </div>
            <div className="flex justify-between border-b border-[var(--border-subtle)] py-1">
              <span className="text-[var(--text-muted)]">Unix (ms)</span>
              <span className="text-[var(--text-primary)] tabular-nums">{parsedTs.unixMs}</span>
            </div>
            <div className="flex justify-between border-b border-[var(--border-subtle)] py-1">
              <span className="text-[var(--text-muted)]">ISO 8601</span>
              <span className="text-[var(--accent-cyan)]">{parsedTs.iso}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[var(--text-muted)]">Local</span>
              <span className="text-[var(--text-primary)]">{parsedTs.local}</span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[var(--status-error)]">Invalid timestamp or date string</p>
        )}
      </section>

      {/* Lorem Ipsum */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Lorem Ipsum Generator</h3>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={1}
              max={10}
              value={loremCount}
              onChange={(e) => setLoremCount(Number(e.target.value) || 1)}
              className="w-16 font-mono text-xs"
            />
            <Button size="sm" variant="primary" onClick={generateLorem}>
              Generate
            </Button>
          </div>
        </div>
        <Textarea
          readOnly
          rows={4}
          value={loremText || 'Click Generate to produce placeholder technical prose.'}
          className="text-xs"
        />
        {loremText && (
          <Button size="sm" variant="secondary" onClick={() => void copy(loremText)}>
            <Copy className="h-3.5 w-3.5" />
            Copy Text
          </Button>
        )}
      </section>
    </div>
  );
};
