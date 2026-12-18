import React, { useMemo, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { oneDark } from '@codemirror/theme-one-dark';
import { Check, Copy, Download } from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import { Button, Input, Textarea } from '@/src/components/ui/Primitives';
import { SafeMarkdown } from '@/src/components/ui/SafeMarkdown';

type CodeToolTab = 'json' | 'markdown' | 'regex' | 'diff';

export const CodeTools: React.FC = () => {
  const theme = useAppStore((s) => s.preferences.theme);
  const cmTheme = theme === 'light' ? 'light' : oneDark;

  const [tab, setTab] = useState<CodeToolTab>('json');
  const [copied, setCopied] = useState(false);

  // JSON Formatter & Validator
  const [jsonInput, setJsonInput] = useState(
    '{\n  "product": "DevSpace",\n  "localFirst": true,\n  "widgets": ["todo-list", "github-trending", "pomodoro-timer"]\n}',
  );
  const [jsonStatus, setJsonStatus] = useState<{ ok: boolean; msg: string }>({
    ok: true,
    msg: 'Valid JSON',
  });

  // Markdown Editor
  const [mdInput, setMdInput] = useState(
    '# Architecture Notes\n\nWrite Markdown locally with **live preview**.\n\n- Zero external backend\n- IndexedDB local storage\n- `Ctrl/Cmd + K` Command Palette',
  );

  // Regex Tester
  const [regexPattern, setRegexPattern] = useState('\\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}\\b');
  const [regexFlags, setRegexFlags] = useState('g');
  const [regexTestStr, setRegexTestStr] = useState(
    'Contact engineering@devspace.dev or support@example.org for details.',
  );

  // Text Diff
  const [diffLeft, setDiffLeft] = useState('const port = 3000;\nconst host = "localhost";\nconst mode = "dev";');
  const [diffRight, setDiffRight] = useState('const port = 3000;\nconst host = "0.0.0.0";\nconst mode = "production";\nconst pwa = true;');

  const copyText = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const formatJson = (indent: number) => {
    try {
      const parsed = JSON.parse(jsonInput);
      const formatted = indent === 0 ? JSON.stringify(parsed) : JSON.stringify(parsed, null, indent);
      setJsonInput(formatted);
      setJsonStatus({ ok: true, msg: indent === 0 ? 'Minified & valid JSON' : 'Formatted & valid JSON' });
    } catch (err) {
      setJsonStatus({ ok: false, msg: err instanceof Error ? err.message : 'Invalid JSON syntax' });
    }
  };

  const regexEvaluation = useMemo(() => {
    if (!regexPattern) return { matches: [] as string[], error: null as string | null };
    try {
      const re = new RegExp(regexPattern, regexFlags);
      const matches: string[] = [];
      if (regexFlags.includes('g')) {
        let m: RegExpExecArray | null;
        let guard = 0;
        while ((m = re.exec(regexTestStr)) !== null && guard < 200) {
          matches.push(m[0]);
          if (m[0] === '') re.lastIndex++;
          guard++;
        }
      } else {
        const m = re.exec(regexTestStr);
        if (m) matches.push(m[0]);
      }
      return { matches, error: null };
    } catch (err) {
      return { matches: [], error: err instanceof Error ? err.message : 'Invalid regex' };
    }
  }, [regexPattern, regexFlags, regexTestStr]);

  const diffLines = useMemo(() => {
    const a = diffLeft.split('\n');
    const b = diffRight.split('\n');
    const maxLen = Math.max(a.length, b.length);
    const rows: Array<{ lineNum: number; status: 'same' | 'removed' | 'added' | 'changed'; left: string; right: string }> = [];
    for (let i = 0; i < maxLen; i++) {
      const l = a[i];
      const r = b[i];
      if (l === r) {
        rows.push({ lineNum: i + 1, status: 'same', left: l ?? '', right: r ?? '' });
      } else if (l === undefined) {
        rows.push({ lineNum: i + 1, status: 'added', left: '', right: r ?? '' });
      } else if (r === undefined) {
        rows.push({ lineNum: i + 1, status: 'removed', left: l, right: '' });
      } else {
        rows.push({ lineNum: i + 1, status: 'changed', left: l, right: r });
      }
    }
    return rows;
  }, [diffLeft, diffRight]);

  const downloadMarkdown = () => {
    const blob = new Blob([mdInput], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'devspace-note.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 self-start w-fit">
        {(
          [
            { id: 'json', label: 'JSON Formatter & Validator' },
            { id: 'markdown', label: 'Markdown Editor' },
            { id: 'regex', label: 'Regex Tester' },
            { id: 'diff', label: 'Text Diff' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
              tab === item.id
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'json' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button size="sm" variant="primary" onClick={() => formatJson(2)}>
                Format (2 spaces)
              </Button>
              <Button size="sm" variant="secondary" onClick={() => formatJson(0)}>
                Minify
              </Button>
              <Button size="sm" variant="secondary" onClick={() => void copyText(jsonInput)}>
                {copied ? <Check className="h-3.5 w-3.5 text-[var(--status-success)]" /> : <Copy className="h-3.5 w-3.5" />}
                Copy
              </Button>
            </div>
            <span
              className={`text-xs font-medium ${
                jsonStatus.ok ? 'text-[var(--status-success)]' : 'text-[var(--status-error)]'
              }`}
            >
              {jsonStatus.msg}
            </span>
          </div>
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-default)]">
            <CodeMirror
              value={jsonInput}
              height="360px"
              extensions={[json()]}
              theme={cmTheme}
              onChange={(val) => {
                setJsonInput(val);
                try {
                  JSON.parse(val);
                  setJsonStatus({ ok: true, msg: 'Valid JSON' });
                } catch (err) {
                  setJsonStatus({
                    ok: false,
                    msg: err instanceof Error ? err.message : 'Invalid JSON',
                  });
                }
              }}
            />
          </div>
        </div>
      )}

      {tab === 'markdown' && (
        <div className="space-y-3">
          <div className="flex items-center justify-end gap-2">
            <Button size="sm" variant="secondary" onClick={() => void copyText(mdInput)}>
              <Copy className="h-3.5 w-3.5" />
              Copy Markdown
            </Button>
            <Button size="sm" variant="primary" onClick={downloadMarkdown}>
              <Download className="h-3.5 w-3.5" />
              Download .md
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-default)]">
              <CodeMirror
                value={mdInput}
                height="380px"
                extensions={[markdown()]}
                theme={cmTheme}
                onChange={setMdInput}
              />
            </div>
            <div className="h-[380px] overflow-y-auto rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4">
              <SafeMarkdown content={mdInput} />
            </div>
          </div>
        </div>
      )}

      {tab === 'regex' && (
        <div className="space-y-3 rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Pattern</label>
              <Input
                value={regexPattern}
                onChange={(e) => setRegexPattern(e.target.value)}
                className="font-mono"
                placeholder="Enter regular expression..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Flags</label>
              <Input
                value={regexFlags}
                onChange={(e) => setRegexFlags(e.target.value)}
                className="font-mono"
                placeholder="gim"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Test String</label>
            <Textarea
              rows={4}
              value={regexTestStr}
              onChange={(e) => setRegexTestStr(e.target.value)}
              className="font-mono text-xs"
            />
          </div>

          {regexEvaluation.error ? (
            <p className="text-xs text-[var(--status-error)]">{regexEvaluation.error}</p>
          ) : (
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <p className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                Matches found: {regexEvaluation.matches.length}
              </p>
              <div className="flex flex-wrap gap-2">
                {regexEvaluation.matches.map((m, idx) => (
                  <code
                    key={`${m}-${idx}`}
                    className="rounded border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 py-1 font-mono text-xs text-[var(--accent-cyan)]"
                  >
                    {m}
                  </code>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'diff' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Original Text</label>
              <Textarea
                rows={6}
                value={diffLeft}
                onChange={(e) => setDiffLeft(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Modified Text</label>
              <Textarea
                rows={6}
                value={diffRight}
                onChange={(e) => setDiffRight(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)]">
            <table className="w-full text-left font-mono text-xs">
              <tbody>
                {diffLines.map((row) => (
                  <tr
                    key={row.lineNum}
                    className={`border-b border-[var(--border-subtle)] last:border-b-0 ${
                      row.status === 'changed'
                        ? 'bg-[var(--status-warning)]/10'
                        : row.status === 'added'
                          ? 'bg-[var(--status-success)]/10'
                          : row.status === 'removed'
                            ? 'bg-[var(--status-error)]/10'
                            : ''
                    }`}
                  >
                    <td className="w-10 px-3 py-1.5 text-[var(--text-muted)] tabular-nums">{row.lineNum}</td>
                    <td className="w-1/2 px-3 py-1.5 text-[var(--text-secondary)]">{row.left}</td>
                    <td className="w-1/2 px-3 py-1.5 text-[var(--text-primary)]">{row.right}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
