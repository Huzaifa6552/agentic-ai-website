'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '@/components/ui/Icon';
import { CategoryNavList, type CategoryNavItem } from './CategoryNavList';
import { SearchForm } from './SearchForm';

export interface MobileNavProps {
  categories: readonly CategoryNavItem[];
}

export function MobileNav({ categories }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelId = 'mobile-nav';

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
      toggleRef.current?.focus();
    }
  }

  return (
    <div className="lg:hidden" onKeyDown={handleKeyDown}>
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Menu"
        onClick={() => setOpen((value) => !value)}
        className="touch-target text-ink hover:bg-surface-muted hover:text-brand focus-visible:outline-focus inline-flex h-11 min-h-11 w-11 min-w-11 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 motion-safe:duration-150"
      >
        <Icon name={open ? 'close' : 'menu'} className="h-5 w-5" />
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="border-border bg-surface shadow-editorial absolute inset-x-0 top-full z-overlay max-h-128 overflow-y-auto border-y px-md pt-md pb-xl"
      >
        <div className="gap-lg mx-auto flex max-w-page flex-col">
          <SearchForm id="mobile-search" placeholder="Search the collection" />
          <nav aria-label="Mobile">
            <p className="text-ink-muted mb-xs text-xs font-semibold tracking-label uppercase">
              Shop
            </p>
            <CategoryNavList
              categories={categories}
              includeAllProducts
              onNavigate={() => setOpen(false)}
              linkClassName="w-full justify-between border-border border-b px-0 tracking-label uppercase"
            />
          </nav>
          <p className="text-ink-muted text-xs tracking-label uppercase">
            Cash on Delivery — pay when your order arrives
          </p>
        </div>
      </div>
    </div>
  );
}
