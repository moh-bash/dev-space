import React from 'react';
import {
  BookOpen,
  Cloud,
  Code2,
  Cpu,
  Database,
  Figma,
  FileCode2,
  FolderGit2,
  Globe,
  Layers,
  MessageSquare,
  Package,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';

export const SHORTCUT_ICON_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'github', label: 'GitHub' },
  { value: 'github-repos', label: 'Repositories' },
  { value: 'vercel', label: 'Vercel' },
  { value: 'npm', label: 'npm' },
  { value: 'stackoverflow', label: 'Stack Overflow' },
  { value: 'mdn', label: 'MDN' },
  { value: 'react', label: 'React' },
  { value: 'nextjs', label: 'Next.js' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'discord', label: 'Discord' },
  { value: 'figma', label: 'Figma' },
  { value: 'chatgpt', label: 'ChatGPT' },
  { value: 'globe', label: 'Globe' },
  { value: 'code', label: 'Code' },
  { value: 'terminal', label: 'Terminal' },
  { value: 'book', label: 'Docs' },
  { value: 'cloud', label: 'Cloud' },
  { value: 'database', label: 'Database' },
  { value: 'package', label: 'Package' },
  { value: 'sparkles', label: 'AI / Spark' },
];

export const ShortcutIcon: React.FC<{ icon: string; name?: string; className?: string }> = ({
  icon,
  name,
  className = 'h-5 w-5',
}) => {
  switch (icon) {
    case 'github':
      return (
        <svg viewBox="0 0 24 24" className={`${className} fill-current text-[var(--text-primary)]`} aria-hidden="true">
          <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.02 1.75 2.69 1.25 3.34.95.1-.74.4-1.25.73-1.53-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
        </svg>
      );
    case 'github-repos':
      return <FolderGit2 className={`${className} text-sky-400`} />;
    case 'vercel':
      return (
        <svg viewBox="0 0 24 24" className={`${className} fill-current text-[var(--text-primary)]`} aria-hidden="true">
          <path d="M12 3 22 20H2L12 3Z" />
        </svg>
      );
    case 'npm':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="2" fill="#CB3837" />
          <path fill="#FFF" d="M6 8.5h4.5v7H8.8v-5.2H7.7v5.2H6v-7Zm5.6 0H18v5.2h-1.8V10.3h-1.1v5.2h-3.5V8.5Zm1.7 1.8v3.4h1.1v-3.4h-1.1Z" />
        </svg>
      );
    case 'stackoverflow':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#BCBBBB" d="M17.5 19.5v-5h1.8V21H4.5v-6.5h1.8v5h11.2Z" />
          <path fill="#F48024" d="m8.2 15.8 7.5 1.6.4-1.7-7.5-1.6-.4 1.7Zm1-3.6 7 3.2.7-1.6-7-3.2-.7 1.6Zm1.9-3.4 5.9 4.9 1.1-1.4-5.9-4.9-1.1 1.4ZM14.6 5l-1.4 1.1 4.6 6.2 1.4-1.1L14.6 5ZM8 17.7h7.7V16H8v1.7Z" />
        </svg>
      );
    case 'mdn':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" d="M7.5 4.5 3.5 19.5M12.5 4.5l-4 15M15.5 5.5v13M20.5 5.5v13" />
        </svg>
      );
    case 'react':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="2.1" fill="#61DAFB" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.7" fill="none" stroke="#61DAFB" strokeWidth="1.4" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.7" fill="none" stroke="#61DAFB" strokeWidth="1.4" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.7" fill="none" stroke="#61DAFB" strokeWidth="1.4" transform="rotate(120 12 12)" />
        </svg>
      );
    case 'nextjs':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#0F172A" stroke="currentColor" strokeWidth="1.2" className="text-[var(--border-default)]" />
          <path fill="#FFF" d="M8.3 8h1.5v8H8.3V8Zm1.5 0 7.6 10.2-1.2.9L9.8 10.5V8Zm4.4 0h1.5v5.6l-1.5-2V8Z" />
        </svg>
      );
    case 'typescript':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#3178C6" />
          <path fill="#FFF" d="M12.6 12.6H9.9V19H8.1v-6.4H5.4V11h7.2v1.6Zm5.9 4.2c0 1.4-1.1 2.4-2.9 2.4-1.2 0-2.2-.4-2.9-1l.9-1.3c.6.5 1.2.8 2 .8.7 0 1.2-.3 1.2-.8 0-.5-.4-.7-1.4-1-1.5-.4-2.4-1-2.4-2.4 0-1.4 1.1-2.4 2.8-2.4 1.1 0 1.9.3 2.5.8l-.8 1.3c-.5-.4-1.1-.6-1.7-.6-.7 0-1.1.3-1.1.7 0 .5.4.7 1.4 1 1.6.4 2.4 1.1 2.4 2.5Z" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#5865F2" d="M19.3 5.3A16 16 0 0 0 15.3 4l-.5 1a14 14 0 0 0-5.6 0L8.7 4a16 16 0 0 0-4 1.3C2.2 9.1 1.5 12.8 1.9 16.4A16.5 16.5 0 0 0 6.8 19l1-1.6a10 10 0 0 1-1.6-.8l.4-.3a11.3 11.3 0 0 0 10.8 0l.4.3-1.6.8 1 1.6a16.5 16.5 0 0 0 4.9-2.6c.4-4.2-.7-7.8-2.8-11.1ZM9 14.3c-.9 0-1.7-.9-1.7-1.9 0-1 .7-1.9 1.7-1.9s1.7.9 1.7 1.9c0 1-.8 1.9-1.7 1.9Zm6 0c-.9 0-1.7-.9-1.7-1.9 0-1 .7-1.9 1.7-1.9s1.7.9 1.7 1.9c0 1-.8 1.9-1.7 1.9Z" />
        </svg>
      );
    case 'figma':
      return <Figma className={`${className} text-violet-400`} />;
    case 'chatgpt':
      return <Sparkles className={`${className} text-emerald-400`} />;
    case 'code':
      return <Code2 className={`${className} text-blue-400`} />;
    case 'terminal':
      return <Terminal className={`${className} text-emerald-400`} />;
    case 'book':
      return <BookOpen className={`${className} text-amber-400`} />;
    case 'cloud':
      return <Cloud className={`${className} text-sky-400`} />;
    case 'database':
      return <Database className={`${className} text-indigo-400`} />;
    case 'package':
      return <Package className={`${className} text-rose-400`} />;
    case 'sparkles':
      return <Cpu className={`${className} text-violet-400`} />;
    case 'file':
      return <FileCode2 className={`${className} text-cyan-400`} />;
    case 'zap':
      return <Zap className={`${className} text-yellow-400`} />;
    case 'layers':
      return <Layers className={`${className} text-blue-400`} />;
    case 'chat':
      return <MessageSquare className={`${className} text-indigo-400`} />;
    default:
      if (name && name.trim().length > 0 && icon === 'initial') {
        return (
          <span className="font-display text-sm font-bold text-[var(--accent-primary)]">
            {name.trim().charAt(0).toUpperCase()}
          </span>
        );
      }
      return <Globe className={`${className} text-[var(--accent-primary)]`} />;
  }
};
