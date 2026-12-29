import React from 'react';
import {
  Binary,
  Braces,
  Compass,
  Fingerprint,
  KeyRound,
  Regex,
  Terminal,
} from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import { t } from '@/src/lib/i18n';

export const QuickToolsStrip: React.FC = () => {
  const lang = useAppStore((s) => s.preferences.language ?? 'en');
  const setSection = useAppStore((s) => s.setSection);
  const setActiveToolsTab = useAppStore((s) => s.setActiveToolsTab);
  const copy = t(lang);

  const launchers: Array<{
    id: string;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    section: 'tools' | 'api-explorer' | 'developer-hub';
    toolTab?: string;
  }> = [
    { id: 'json', label: copy.jsonFormatter, Icon: Braces, section: 'tools', toolTab: 'json' },
    { id: 'regex', label: copy.regexTester, Icon: Regex, section: 'tools', toolTab: 'regex' },
    { id: 'base64', label: copy.base64Tool, Icon: Binary, section: 'tools', toolTab: 'base64' },
    { id: 'uuid', label: copy.uuidGenerator, Icon: Fingerprint, section: 'tools', toolTab: 'uuid' },
    { id: 'jwt', label: copy.jwtDecoder, Icon: KeyRound, section: 'tools', toolTab: 'jwt' },
    { id: 'api', label: copy.apiExplorerLauncher, Icon: Terminal, section: 'api-explorer' },
    { id: 'hub', label: copy.navHub, Icon: Compass, section: 'developer-hub' },
  ];

  return (
    <section aria-label="Quick developer tools" className="mx-auto w-full max-w-5xl">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {launchers.map(({ id, label, Icon, section, toolTab }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              if (toolTab) setActiveToolsTab(toolTab);
              setSection(section);
            }}
            className="ds-glass inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[var(--text-primary)]/90 hover:border-[var(--accent-primary)]/45 hover:text-[var(--text-primary)] cursor-pointer transition-all"
          >
            <Icon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </section>
  );
};
