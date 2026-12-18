import React, { useEffect, useRef, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import { oneDark } from '@codemirror/theme-one-dark';
import { AlertCircle, Copy, Play, Plus, Save, Square, Trash2 } from 'lucide-react';
import { apiRequestRepo } from '@/src/database/repositories';
import { generateId, validateApiExplorerUrl } from '@/src/lib/security';
import { useAppStore } from '@/src/stores/appStore';
import { Button, EmptyState, Input } from '@/src/components/ui/Primitives';
import type { HttpMethod, KeyValuePair, SavedApiRequest } from '@/src/types';

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'];

export const ApiExplorerView: React.FC = () => {
  const theme = useAppStore((s) => s.preferences.theme);
  const addToast = useAppStore((s) => s.addToast);
  const cmTheme = theme === 'light' ? 'light' : oneDark;

  const [savedRequests, setSavedRequests] = useState<SavedApiRequest[]>([]);
  const [activeId, setActiveId] = useState<string | undefined>();
  const [name, setName] = useState('GitHub Repo Search');
  const [method, setMethod] = useState<HttpMethod>('GET');
  const [url, setUrl] = useState('https://api.github.com/repos/vitejs/vite');
  const [params, setParams] = useState<KeyValuePair[]>([]);
  const [headers, setHeaders] = useState<KeyValuePair[]>([
    { id: 'h_init', key: 'Accept', value: 'application/json', enabled: true },
  ]);
  const [body, setBody] = useState('{\n  "example": true\n}');
  const [reqTab, setReqTab] = useState<'params' | 'headers' | 'body'>('params');

  const [resTab, setResTab] = useState<'pretty' | 'raw' | 'headers'>('pretty');
  const [sending, setSending] = useState(false);
  const [responseState, setResponseState] = useState<{
    status: number;
    statusText: string;
    timeMs: number;
    headers: Array<[string, string]>;
    bodyText: string;
    prettyJson: string | null;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const activeControllerRef = useRef<AbortController | null>(null);

  const loadSaved = async () => {
    setSavedRequests(await apiRequestRepo.list());
  };

  useEffect(() => {
    void loadSaved();
    return () => {
      activeControllerRef.current?.abort();
    };
  }, []);

  const loadIntoEditor = (req: SavedApiRequest) => {
    setActiveId(req.id);
    setName(req.name);
    setMethod(req.method);
    setUrl(req.url);
    setHeaders(req.headers);
    setParams(req.params);
    setBody(req.body);
    setErrorMsg(null);
  };

  const buildFinalUrl = (): string => {
    const enabledParams = params.filter((p) => p.enabled && p.key.trim());
    if (enabledParams.length === 0) return url.trim();
    const u = new URL(url.trim());
    for (const p of enabledParams) {
      u.searchParams.set(p.key.trim(), p.value);
    }
    return u.toString();
  };

  const handleCancel = () => {
    activeControllerRef.current?.abort();
    activeControllerRef.current = null;
    setSending(false);
    setErrorMsg('Request canceled.');
  };

  const handleSend = async () => {
    setErrorMsg(null);
    let targetUrl: string;
    try {
      targetUrl = buildFinalUrl();
    } catch {
      setErrorMsg('Invalid URL format. Include https:// or http://.');
      return;
    }

    const validation = validateApiExplorerUrl(targetUrl);
    if (!validation.valid || !validation.normalizedUrl) {
      setErrorMsg(validation.reason ?? 'Blocked target URL.');
      return;
    }

    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 15_000);

    setSending(true);
    const start = performance.now();
    try {
      const reqHeaders: Record<string, string> = {};
      for (const h of headers) {
        if (h.enabled && h.key.trim()) {
          reqHeaders[h.key.trim()] = h.value;
        }
      }

      const init: RequestInit = {
        method,
        headers: reqHeaders,
        signal: controller.signal,
      };
      if (!['GET', 'HEAD'].includes(method) && body.trim()) {
        init.body = body;
      }

      const resp = await fetch(validation.normalizedUrl, init);
      const elapsed = Math.round(performance.now() - start);
      const text = await resp.text();

      let prettyJson: string | null = null;
      try {
        prettyJson = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        prettyJson = null;
      }

      const respHeaders: Array<[string, string]> = [];
      resp.headers.forEach((v, k) => respHeaders.push([k, v]));

      setResponseState({
        status: resp.status,
        statusText: resp.statusText,
        timeMs: elapsed,
        headers: respHeaders,
        bodyText: text,
        prettyJson,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMsg('Request canceled or timed out.');
      } else {
        const msg = err instanceof Error ? err.message : 'Request failed';
        setErrorMsg(
          `Request could not complete in the browser (${msg}). Public APIs without Access-Control-Allow-Origin headers are blocked by browser CORS policy.`,
        );
      }
    } finally {
      clearTimeout(timeoutId);
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null;
      }
      setSending(false);
    }
  };

  const handleSaveRequest = async () => {
    const saved = await apiRequestRepo.save({
      id: activeId,
      name,
      method,
      url,
      headers,
      params,
      body,
    });
    setActiveId(saved.id);
    await loadSaved();
    addToast({ title: 'Request saved locally', description: saved.name, variant: 'success' });
  };

  const handleDeleteSaved = async (id: string) => {
    await apiRequestRepo.remove(id);
    if (activeId === id) setActiveId(undefined);
    await loadSaved();
  };

  const renderKvEditor = (
    rows: KeyValuePair[],
    setRows: React.Dispatch<React.SetStateAction<KeyValuePair[]>>,
    label: string,
  ) => (
    <div className="space-y-2">
      {rows.map((row) => (
        <div key={row.id} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={row.enabled}
            onChange={(e) =>
              setRows((prev) =>
                prev.map((r) => (r.id === row.id ? { ...r, enabled: e.target.checked } : r)),
              )
            }
          />
          <Input
            value={row.key}
            placeholder={`${label} key`}
            onChange={(e) =>
              setRows((prev) =>
                prev.map((r) => (r.id === row.id ? { ...r, key: e.target.value } : r)),
              )
            }
            className="font-mono text-xs"
          />
          <Input
            value={row.value}
            placeholder="Value"
            onChange={(e) =>
              setRows((prev) =>
                prev.map((r) => (r.id === row.id ? { ...r, value: e.target.value } : r)),
              )
            }
            className="font-mono text-xs"
          />
          <button
            type="button"
            onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      <Button
        size="sm"
        variant="ghost"
        onClick={() =>
          setRows((prev) => [...prev, { id: generateId('kv'), key: '', value: '', enabled: true }])
        }
      >
        <Plus className="h-3.5 w-3.5" />
        Add {label}
      </Button>
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">API Explorer</h1>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          Inspect CORS-enabled HTTP & HTTPS APIs directly from your browser. Requests to private/local networks are restricted.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        {/* Saved requests sidebar */}
        <aside className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-3 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[var(--text-secondary)]">Saved Requests</h2>
            <button
              type="button"
              onClick={() => {
                setActiveId(undefined);
                setName('New Request');
                setMethod('GET');
                setUrl('https://');
                setParams([]);
                setHeaders([]);
                setBody('');
              }}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              + New
            </button>
          </div>
          {savedRequests.length === 0 ? (
            <EmptyState title="No saved requests" description="Save requests to reuse them offline." />
          ) : (
            <div className="space-y-1.5">
              {savedRequests.map((req) => (
                <div
                  key={req.id}
                  className={`group flex items-center justify-between gap-2 rounded-[var(--radius-control)] border px-2.5 py-2 ${
                    activeId === req.id
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => loadIntoEditor(req)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <p className="truncate text-xs font-medium text-[var(--text-primary)]">{req.name}</p>
                    <p className="font-mono text-[11px] text-[var(--accent-cyan)]">{req.method}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteSaved(req.id)}
                    aria-label={`Delete ${req.name}`}
                    className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Request & Response pane */}
        <div className="lg:col-span-3 space-y-4">
          <div className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Request name"
                className="max-w-xs text-xs font-medium"
              />
              <Button size="sm" variant="secondary" onClick={() => void handleSaveRequest()}>
                <Save className="h-3.5 w-3.5" />
                Save
              </Button>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as HttpMethod)}
                aria-label="HTTP method"
                className="h-9 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 font-mono text-xs font-semibold text-[var(--accent-cyan)]"
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://api.example.com/v1/resource"
                className="flex-1 font-mono text-xs"
              />
              {sending ? (
                <Button variant="danger" onClick={handleCancel}>
                  <Square className="h-3.5 w-3.5" />
                  Cancel
                </Button>
              ) : (
                <Button variant="primary" onClick={() => void handleSend()}>
                  <Play className="h-3.5 w-3.5" />
                  Send
                </Button>
              )}
            </div>

            <div className="flex items-center gap-1 border-b border-[var(--border-subtle)] pb-2">
              {(['params', 'headers', 'body'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setReqTab(t)}
                  className={`rounded px-2.5 py-1 text-xs font-medium capitalize cursor-pointer ${
                    reqTab === t
                      ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {reqTab === 'params' && renderKvEditor(params, setParams, 'Param')}
            {reqTab === 'headers' && renderKvEditor(headers, setHeaders, 'Header')}
            {reqTab === 'body' && (
              <div className="overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-default)]">
                <CodeMirror
                  value={body}
                  height="160px"
                  extensions={[json()]}
                  theme={cmTheme}
                  onChange={setBody}
                />
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-[var(--status-error)]/40 bg-[var(--status-error)]/10 p-4 text-xs text-[var(--text-primary)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-error)]" />
              <p className="leading-relaxed">{errorMsg}</p>
            </div>
          )}

          {responseState && (
            <div className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                  <span
                    className={`font-semibold ${
                      responseState.status < 300
                        ? 'text-[var(--status-success)]'
                        : responseState.status < 400
                          ? 'text-[var(--status-warning)]'
                          : 'text-[var(--status-error)]'
                    }`}
                  >
                    {responseState.status} {responseState.statusText}
                  </span>
                  <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                  <span className="text-[var(--text-secondary)]">{responseState.timeMs} ms</span>
                  <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                  <span className="text-[var(--text-secondary)]">
                    {new Blob([responseState.bodyText]).size.toLocaleString()} bytes
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex rounded bg-[var(--bg-secondary)] p-0.5">
                    {(['pretty', 'raw', 'headers'] as const).map((rt) => (
                      <button
                        key={rt}
                        type="button"
                        onClick={() => setResTab(rt)}
                        className={`rounded px-2 py-1 text-xs capitalize cursor-pointer ${
                          resTab === rt
                            ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {rt}
                      </button>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await navigator.clipboard.writeText(
                        responseState.prettyJson ?? responseState.bodyText,
                      );
                      addToast({ title: 'Response copied', variant: 'success' });
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </Button>
                </div>
              </div>

              {resTab === 'headers' ? (
                <div className="max-h-72 overflow-y-auto font-mono text-xs">
                  {responseState.headers.map(([k, v]) => (
                    <div
                      key={k}
                      className="grid grid-cols-3 gap-2 border-b border-[var(--border-subtle)] py-1.5"
                    >
                      <span className="truncate text-[var(--text-muted)]">{k}</span>
                      <span className="col-span-2 break-all text-[var(--text-primary)]">{v}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <pre className="max-h-96 overflow-auto rounded-[var(--radius-control)] bg-[var(--bg-main)] p-3 font-mono text-xs text-[var(--text-primary)]">
                  <code>
                    {resTab === 'pretty' && responseState.prettyJson
                      ? responseState.prettyJson
                      : responseState.bodyText}
                  </code>
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
