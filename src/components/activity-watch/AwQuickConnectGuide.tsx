import React, { useMemo, useState } from 'react';
import { Check, Copy, FolderOpen, Terminal } from 'lucide-react';
import {
  AW_WINDOWS_CONFIG_DIR,
  buildAwCorsSnippet,
  buildAwWindowsPowerShellCommand,
  DEVSPACE_PRODUCTION_URL,
} from '@/src/lib/activityWatch';
import { useAppStore } from '@/src/stores/appStore';

interface AwQuickConnectGuideProps {
  compact?: boolean;
}

export const AwQuickConnectGuide: React.FC<AwQuickConnectGuideProps> = ({ compact = false }) => {
  const isAr = useAppStore((s) => (s.preferences.language ?? 'en') === 'ar');
  const addToast = useAppStore((s) => s.addToast);

  const psCommand = useMemo(() => buildAwWindowsPowerShellCommand(), []);
  const corsSnippet = useMemo(() => buildAwCorsSnippet(), []);
  const [copiedKey, setCopiedKey] = useState<'ps' | 'dir' | 'toml' | null>(null);

  const copyText = (key: 'ps' | 'dir' | 'toml', value: string, toastAr: string, toastEn: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    addToast({
      title: isAr ? toastAr : toastEn,
      variant: 'success',
    });
  };

  return (
    <div className={compact ? 'space-y-2 text-[11px]' : 'space-y-3 text-xs'}>
      {/* 1-Step PowerShell Command */}
      <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/6 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
            <Terminal className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>
              {isAr
                ? 'الأسهل على ويندوز: أمر واحد يضبط الربط تلقائياً'
                : 'Easiest on Windows: 1-step auto setup'}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              copyText(
                'ps',
                psCommand,
                'تم نسخ أمر الربط — الصقه في PowerShell ثم أعد تشغيل ActivityWatch',
                'Command copied — paste in PowerShell and restart ActivityWatch',
              )
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-95 cursor-pointer"
          >
            {copiedKey === 'ps' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copiedKey === 'ps' ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ الأمر' : 'Copy command'}
          </button>
        </div>

        <ol className="list-decimal list-inside space-y-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          {isAr ? (
            <>
              <li>
                اضغط <kbd className="rounded bg-[var(--bg-card)] px-1 py-0.5 font-mono text-[10px]" dir="ltr">Win + X</kbd> واختر <strong className="text-[var(--text-primary)]">Terminal</strong> أو <strong className="text-[var(--text-primary)]">PowerShell</strong>.
              </li>
              <li>
                الصق الأمر واضغط <kbd className="rounded bg-[var(--bg-card)] px-1 py-0.5 font-mono text-[10px]" dir="ltr">Enter</kbd> — سيضيف الموقع الأساسي (<span className="font-mono text-[10px]" dir="ltr">{DEVSPACE_PRODUCTION_URL.replace('https://', '')}</span>) تلقائياً دون الحاجة للبحث عن الملف.
              </li>
              <li>أغلق ActivityWatch وأعد تشغيله، ثم اضغط تحديث.</li>
            </>
          ) : (
            <>
              <li>
                Press <kbd className="rounded bg-[var(--bg-card)] px-1 py-0.5 font-mono text-[10px]">Win + X</kbd> and open <strong className="text-[var(--text-primary)]">Terminal</strong> or <strong className="text-[var(--text-primary)]">PowerShell</strong>.
              </li>
              <li>
                Paste the command and press <kbd className="rounded bg-[var(--bg-card)] px-1 py-0.5 font-mono text-[10px]">Enter</kbd> — it creates/updates the config with the main site (<span className="font-mono text-[10px]">{DEVSPACE_PRODUCTION_URL.replace('https://', '')}</span>) automatically.
              </li>
              <li>Restart ActivityWatch, then click Retry/Refresh.</li>
            </>
          )}
        </ol>

        <pre
          dir="ltr"
          className="max-h-20 overflow-auto rounded-lg bg-[var(--bg-card)] p-2 font-mono text-[10px] leading-relaxed text-[var(--text-secondary)] select-all"
        >
          {psCommand}
        </pre>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[10px] text-[var(--text-muted)]">
          <span>
            {isAr
              ? 'ملاحظة: إذا طلب المتصفح السماح بالوصول للشبكة المحلية اختر "سماح".'
              : 'Tip: If Chrome asks for local network access permission, click Allow.'}
          </span>
          <button
            type="button"
            onClick={() =>
              copyText(
                'dir',
                AW_WINDOWS_CONFIG_DIR,
                'تم نسخ مسار المجلد — افتح Win + R والصقه',
                'Folder path copied — press Win + R and paste',
              )
            }
            className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            {copiedKey === 'dir' ? <Check className="h-3 w-3" /> : <FolderOpen className="h-3 w-3" />}
            {isAr ? 'نسخ مسار المجلد (Win+R)' : 'Copy folder path (Win+R)'}
          </button>
        </div>
      </div>

      {/* Collapsible Manual aw-server.toml */}
      <details className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 px-3 py-2">
        <summary className="cursor-pointer select-none text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          {isAr ? 'التعديل اليدوي لملف aw-server.toml (اختياري)' : 'Manual aw-server.toml edit (optional)'}
        </summary>
        <div className="mt-2 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--text-muted)]">
            <span className="truncate font-mono" dir="ltr">
              {AW_WINDOWS_CONFIG_DIR}\aw-server.toml
            </span>
            <button
              type="button"
              onClick={() =>
                copyText('toml', corsSnippet, 'تم نسخ إعداد CORS', 'CORS snippet copied')
              }
              className="shrink-0 inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              {copiedKey === 'toml' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedKey === 'toml' ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}
            </button>
          </div>
          <pre
            dir="ltr"
            className="overflow-x-auto rounded-lg bg-[var(--bg-card)] p-2 font-mono text-[10px] leading-relaxed text-[var(--text-secondary)]"
          >
            {corsSnippet}
          </pre>
        </div>
      </details>
    </div>
  );
};
