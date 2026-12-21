import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';

export interface SearchFormProps {
  id?: string;
  query?: string;
  placeholder?: string;
  preservedParams?: Record<string, string | number | boolean | null | undefined>;
  className?: string;
}

export function SearchForm({
  id = 'site-search',
  query = '',
  placeholder = 'Search products',
  preservedParams,
  className,
}: SearchFormProps) {
  const hiddenParams = Object.entries(preservedParams ?? {}).filter(
    ([name, value]) =>
      name !== 'q' && value !== undefined && value !== null && String(value) !== '',
  );

  return (
    <form
      role="search"
      method="get"
      action="/catalogue"
      className={['gap-2xs flex w-full min-w-0 items-center', className].filter(Boolean).join(' ')}
    >
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <input
        id={id}
        type="search"
        name="q"
        defaultValue={query}
        placeholder={placeholder}
        enterKeyHint="search"
        autoComplete="off"
        className="touch-target border-border-strong bg-surface px-xs text-ink placeholder:text-ink-muted focus-visible:outline-focus min-h-11 w-full min-w-0 flex-1 rounded-sm border-b text-base focus-visible:outline-3 focus-visible:outline-offset-2"
      />
      <Button
        type="submit"
        variant="ghost"
        size="icon"
        aria-label="Search"
        className="text-ink shrink-0"
      >
        <Icon name="search" />
      </Button>
      {hiddenParams.map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={String(value)} />
      ))}
    </form>
  );
}
