import type { Route } from 'next';

/**
 * Next.js typed routes only accept pages that already exist in `src/app`.
 * During incremental delivery, links to routes planned for later user stories
 * (for example `/`, `/cart`, `/help`, `/products/[slug]`) still have to render
 * and navigate. Route string building stays in typed helpers such as
 * `buildCatalogueHref`; this narrow cast is the single boundary for links
 * whose target route is not implemented yet.
 */
export function routeHref(href: string): Route {
  return href as Route;
}
