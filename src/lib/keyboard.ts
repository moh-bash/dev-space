/**
 * Layout-independent keyboard shortcut helpers so shortcuts work seamlessly
 * whether the user's keyboard is switched to Arabic (RTL) or English (LTR).
 */

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as HTMLElement;
  const tag = el.tagName?.toUpperCase();
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    Boolean(el.isContentEditable)
  );
}

/**
 * Matches Ctrl+K / Cmd+K regardless of keyboard layout (English 'k', Arabic 'ن', or physical KeyK).
 */
export function isCommandPaletteShortcut(e: Pick<KeyboardEvent, 'metaKey' | 'ctrlKey' | 'altKey' | 'key' | 'code'>): boolean {
  if (!(e.metaKey || e.ctrlKey) || e.altKey) return false;
  if (e.code === 'KeyK') return true;
  const key = (e.key ?? '').toLowerCase();
  return key === 'k' || key === 'ن';
}

/**
 * Matches the '/' search focus shortcut regardless of keyboard layout
 * (physical Slash / NumpadDivide, or literal '/' key). Ignores Shift+'/' ('?' / '؟').
 */
export function isSearchFocusShortcut(
  e: Pick<KeyboardEvent, 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'key' | 'code'>,
): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return false;
  return e.key === '/' || e.code === 'Slash' || e.code === 'NumpadDivide';
}

/**
 * Matches Escape across layouts.
 */
export function isEscapeShortcut(e: Pick<KeyboardEvent, 'key' | 'code'>): boolean {
  return e.key === 'Escape' || e.code === 'Escape';
}

/**
 * Matches Ctrl/Cmd + , (Settings shortcut) across Arabic ('و') and English (',').
 */
export function isSettingsShortcut(e: Pick<KeyboardEvent, 'metaKey' | 'ctrlKey' | 'altKey' | 'key' | 'code'>): boolean {
  if (!(e.metaKey || e.ctrlKey) || e.altKey) return false;
  return e.code === 'Comma' || e.key === ',' || e.key === 'و';
}
