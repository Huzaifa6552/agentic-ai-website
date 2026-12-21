'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { routeHref } from '@/lib/routes';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Select } from '@/components/ui/Select';
import { TextInput } from '@/components/ui/TextInput';
import {
  buildCatalogueHref,
  normalizeSort,
  type CatalogueCriteria,
  type CatalogueLookupItem,
} from '@/features/catalogue/filter';

export const SEARCH_DEBOUNCE_MS = 400;

export interface CatalogueControlsProps {
  criteria: CatalogueCriteria;
  categories: readonly CatalogueLookupItem[];
  collections?: readonly CatalogueLookupItem[];
  showCollection?: boolean;
  className?: string;
}

function normalizeCriteria(criteria: CatalogueCriteria): CatalogueCriteria {
  return {
    q: criteria.q.trim(),
    category: criteria.category,
    collection: criteria.collection,
    sort: criteria.sort,
  };
}

function sameCriteria(left: CatalogueCriteria, right: CatalogueCriteria): boolean {
  return (
    left.q === right.q &&
    left.category === right.category &&
    left.collection === right.collection &&
    left.sort === right.sort
  );
}

export function CatalogueControls({
  criteria,
  categories,
  collections = [],
  showCollection = false,
  className,
}: CatalogueControlsProps) {
  const router = useRouter();
  const [values, setValues] = useState<CatalogueCriteria>(() => normalizeCriteria(criteria));
  const [pending, setPending] = useState(false);
  const [syncedCriteria, setSyncedCriteria] = useState<CatalogueCriteria>(criteria);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // React's documented "adjust state when a prop changes" pattern keeps the
  // form in sync after the server renders new criteria, without a cascading effect.
  if (!sameCriteria(syncedCriteria, criteria)) {
    setSyncedCriteria(criteria);
    setValues(normalizeCriteria(criteria));
    setPending(false);
  }

  useEffect(() => {
    if (timerRef.current !== undefined) {
      clearTimeout(timerRef.current);
      timerRef.current = undefined;
    }
  }, [criteria.q, criteria.category, criteria.collection, criteria.sort]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== undefined) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  function commit(next: CatalogueCriteria) {
    setPending(true);
    router.push(routeHref(buildCatalogueHref(next)));
  }

  function clearTimer() {
    if (timerRef.current !== undefined) {
      clearTimeout(timerRef.current);
      timerRef.current = undefined;
    }
  }

  function handleQueryChange(value: string) {
    const next: CatalogueCriteria = { ...values, q: value };
    setValues(next);
    setPending(true);
    clearTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = undefined;
      router.push(routeHref(buildCatalogueHref(next)));
    }, SEARCH_DEBOUNCE_MS);
  }

  function handleSelectChange(field: 'category' | 'collection' | 'sort', value: string) {
    const next: CatalogueCriteria = {
      ...values,
      [field]: field === 'sort' ? normalizeSort(value) : value,
    };
    setValues(next);
    clearTimer();
    commit(next);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearTimer();
    commit({ ...values, sort: normalizeSort(values.sort) });
  }

  const showCollectionField = showCollection || values.collection !== '';
  const unknownCategory =
    values.category !== '' && !categories.some((category) => category.slug === values.category);
  const unknownCollection =
    values.collection !== '' &&
    !collections.some((collection) => collection.slug === values.collection);
  const formClasses = [
    'flex flex-col gap-md rounded-lg border border-border bg-surface p-md shadow-sm md:p-lg',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <form
      method="get"
      action="/catalogue"
      aria-label="Filter and sort products"
      onSubmit={handleSubmit}
      className={formClasses}
    >
      <div className="gap-xs flex flex-col md:flex-row md:items-end">
        <div className="min-w-0 flex-1">
          <FormField id="catalogue-search" label="Search products by name">
            {(field) => (
              <TextInput
                {...field}
                type="search"
                name="q"
                value={values.q}
                placeholder="Search by product name"
                enterKeyHint="search"
                autoComplete="off"
                onChange={(event) => handleQueryChange(event.target.value)}
              />
            )}
          </FormField>
        </div>
        <Button type="submit" variant="secondary" size="md" className="md:shrink-0">
          Search
        </Button>
      </div>

      <div className="gap-md xs:grid-cols-2 grid grid-cols-1 lg:grid-cols-4">
        <FormField id="catalogue-category" label="Category">
          {(field) => (
            <Select
              {...field}
              name="category"
              value={values.category}
              onChange={(event) => handleSelectChange('category', event.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.name}
                </option>
              ))}
              {unknownCategory ? (
                <option value={values.category} disabled>
                  Unknown category
                </option>
              ) : null}
            </Select>
          )}
        </FormField>

        {showCollectionField ? (
          <FormField id="catalogue-collection" label="Collection">
            {(field) => (
              <Select
                {...field}
                name="collection"
                value={values.collection}
                onChange={(event) => handleSelectChange('collection', event.target.value)}
              >
                <option value="">All products</option>
                {collections.map((collection) => (
                  <option key={collection.slug} value={collection.slug}>
                    {collection.name}
                  </option>
                ))}
                {unknownCollection ? (
                  <option value={values.collection} disabled>
                    Unknown collection
                  </option>
                ) : null}
              </Select>
            )}
          </FormField>
        ) : null}

        <FormField id="catalogue-sort" label="Sort by">
          {(field) => (
            <Select
              {...field}
              name="sort"
              value={values.sort}
              onChange={(event) => handleSelectChange('sort', event.target.value)}
            >
              <option value="recommended">Recommended</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </Select>
          )}
        </FormField>
      </div>

      <div className="gap-sm flex flex-wrap items-center">
        <Button type="submit" variant="primary" size="md">
          Apply
        </Button>
        <p role="status" aria-live="polite" className="text-ink-muted min-h-6 text-sm">
          {pending ? 'Updating products…' : ''}
        </p>
      </div>
    </form>
  );
}
