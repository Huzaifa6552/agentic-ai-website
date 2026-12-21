'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export interface AnnouncerContextValue {
  announce(message: string): void;
}

const AnnouncerContext = createContext<AnnouncerContextValue | null>(null);

const REANNOUNCE_SUFFIX = '\u200B';

export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  const lastRenderedRef = useRef('');

  const announce = useCallback((raw: string) => {
    const text = typeof raw === 'string' ? raw : String(raw ?? '');

    if (text === '') {
      lastRenderedRef.current = '';
      setMessage('');
      return;
    }

    let next: string;
    if (lastRenderedRef.current === text) {
      next = `${text}${REANNOUNCE_SUFFIX}`;
    } else if (lastRenderedRef.current === `${text}${REANNOUNCE_SUFFIX}`) {
      next = text;
    } else {
      next = text;
    }

    lastRenderedRef.current = next;
    setMessage(next);
  }, []);

  const value = useMemo(() => ({ announce }), [announce]);

  return (
    <AnnouncerContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </div>
    </AnnouncerContext.Provider>
  );
}

export function useAnnouncer(): AnnouncerContextValue {
  const context = useContext(AnnouncerContext);
  if (!context) {
    throw new Error('useAnnouncer must be used within an AnnouncerProvider.');
  }
  return context;
}
