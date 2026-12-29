import React from 'react';
import { Globe } from 'lucide-react';

interface SearchEngineIconProps {
  engineId: string;
  className?: string;
}

export const SearchEngineIcon: React.FC<SearchEngineIconProps> = ({
  engineId,
  className = 'h-4 w-4',
}) => {
  switch (engineId) {
    case 'google':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4-3.1Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.1C6.23 6.86 8.88 4.75 12 4.75Z"
          />
        </svg>
      );
    case 'duckduckgo':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#DE5833" />
          <path
            fill="#FFF"
            d="M10.2 6.2c-1.7 0-3 1.2-3 2.8 0 1.2.8 2.1 1.7 2.4l.1 4.8c0 1.1.9 1.9 2 1.9h1.2c1.1 0 2-.8 2-1.9v-3.5l2.3-.5c.6-.1.8-.8.3-1.2l-2.3-1.7c-.2-1.9-2-3.1-4.3-3.1Z"
          />
          <circle cx="10.6" cy="9.1" r="0.85" fill="#1E293B" />
        </svg>
      );
    case 'bing':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#0EA5E9"
            d="M5 3v14.8l4.1 2.4L19 14.5v-4.2l-6.4-2.3 1.3 3.4 2.3 1-7.1 4V4.8L5 3Z"
          />
        </svg>
      );
    case 'brave':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#FB542B"
            d="M12 2 4.5 5.2 3 12l2.6 6.2L12 22l6.4-3.8L21 12l-1.5-6.8L12 2Z"
          />
          <path
            fill="#FFF"
            d="M12 6.2 8.2 8.5 7.4 12l2.1 3.7L12 17.5l2.5-1.8L16.6 12l-.8-3.5L12 6.2Zm0 3.1 1.4 1.6-.6 2.1H11.2l-.6-2.1L12 9.3Z"
          />
        </svg>
      );
    case 'ecosia':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#3C8D40" />
          <path
            fill="#FFF"
            d="M16.8 7.5c-4.5-.2-8.3 2.5-8.6 6.6 1.5-.8 3.2-1.2 4.9-1.2-1.8 1.1-3.1 2.5-3.8 4.1 3.9-.3 7.5-3.3 7.5-9.5Z"
          />
        </svg>
      );
    case 'startpage':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" fill="none" stroke="#6573FF" strokeWidth="2.4" />
          <path
            d="M16 16l4.5 4.5"
            stroke="#6573FF"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="11" cy="11" r="2.2" fill="#818CF8" />
        </svg>
      );
    default:
      return <Globe className={`${className} text-[var(--accent-primary)]`} />;
  }
};
