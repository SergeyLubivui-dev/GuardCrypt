import { useEffect, useCallback } from 'react';

interface ShortcutMap {
  [key: string]: () => void;
}

/**
 * Encode a keyboard event into a shortcut string for matching.
 * Format: "ctrl+shift+k", "ctrl+s", "escape", etc.
 */
function encodeEvent(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('ctrl');
  if (e.shiftKey) parts.push('shift');
  if (e.altKey) parts.push('alt');
  parts.push(e.key.toLowerCase());
  return parts.join('+');
}

/**
 * Register global keyboard shortcuts.
 * The shortcut map keys should be strings like "ctrl+s", "ctrl+shift+c", "escape".
 * Automatically cleans up on unmount.
 *
 * @param shortcuts Map of shortcut strings to callback functions.
 * @param enabled Optional flag to enable/disable shortcuts (default: true).
 */
export function useKeyboardShortcuts(
  shortcuts: ShortcutMap,
  enabled: boolean = true
): void {
  const handler = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled) return;

      // Don't capture shortcuts while typing in inputs, unless it's Escape
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      const isInput = tag === 'input' || tag === 'textarea';

      const encoded = encodeEvent(e);

      for (const [shortcut, callback] of Object.entries(shortcuts)) {
        if (encoded === shortcut.toLowerCase()) {
          // Allow Escape even in inputs
          if (isInput && shortcut.toLowerCase() !== 'escape') continue;

          e.preventDefault();
          e.stopPropagation();
          callback();
          return;
        }
      }
    },
    [shortcuts, enabled]
  );

  useEffect(() => {
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
    };
  }, [handler]);
}
