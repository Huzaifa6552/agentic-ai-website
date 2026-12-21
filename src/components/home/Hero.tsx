import Image from 'next/image';
import { ButtonLink } from '@/components/ui/ButtonLink';

export interface HeroProps {
  eyebrow?: string | null;
  headline: string;
  body: string;
  imagePath: string;
  imageAlt: string;
  ctaLabel: string;
  ctaHref?: string;
  className?: string;
}

const CONTROL_OR_SPACE = /[\u0000-\u001f\u007f\s]/;

function resolveInternalCta(href: string | undefined): string {
  const candidate = href?.trim() ?? '';
  if (
    candidate === '' ||
    !candidate.startsWith('/') ||
    candidate.startsWith('//') ||
    candidate.includes('\\') ||
    CONTROL_OR_SPACE.test(candidate) ||
    candidate
      .split(/[?#]/, 1)[0]
      ?.split('/')
      .some((segment) => segment === '.' || segment === '..')
  ) {
    return '/catalogue';
  }
  return candidate;
}

export function Hero({
  eyebrow,
  headline,
  body,
  imagePath,
  imageAlt,
  ctaLabel,
  ctaHref,
  className,
}: HeroProps) {
  const trimmedEyebrow = eyebrow?.trim();
  const sectionClasses = [
    'bg-ink text-on-brand relative isolate grid grid-cols-1 overflow-hidden lg:grid-cols-2',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section aria-labelledby="hero-heading" className={sectionClasses}>
      <div className="bg-surface-muted relative order-1 aspect-4/5 w-full overflow-hidden sm:aspect-video lg:order-2 lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:aspect-auto lg:min-h-hero">
        <Image
          src={imagePath}
          alt={imageAlt}
          fill
          priority
          fetchPriority="high"
          sizes="(min-width: 64rem) 100vw, 100vw"
          className="object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="from-ink/85 via-ink/35 to-ink/5 absolute inset-0 bg-linear-to-t lg:bg-linear-to-r lg:from-ink/75 lg:via-ink/25 lg:to-transparent"
        />
      </div>

      <div className="px-md pb-xl sm:px-lg lg:px-2xl z-10 order-2 -mt-3xl flex flex-col items-start gap-sm text-on-brand lg:order-1 lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:my-auto lg:max-w-3xl lg:gap-md lg:pb-0">
        {trimmedEyebrow ? (
          <p className="gap-xs text-champagne flex items-center text-xs font-semibold tracking-label uppercase">
            <span aria-hidden="true" className="bg-champagne inline-block h-px w-8" />
            {trimmedEyebrow}
          </p>
        ) : null}
        <h1 id="hero-heading" className="font-display text-on-brand text-4xl">
          {headline}
        </h1>
        <p className="text-on-brand/85 max-w-prose text-base leading-relaxed">{body}</p>
        <div className="gap-sm pt-xs xs:flex-row xs:items-center xs:w-auto flex w-full flex-col items-stretch">
          <ButtonLink
            href={resolveInternalCta(ctaHref)}
            variant="primary"
            size="lg"
            className="tracking-label uppercase"
          >
            {ctaLabel}
          </ButtonLink>
          <ButtonLink
            href="/catalogue"
            variant="secondary"
            size="lg"
            className="tracking-label uppercase"
          >
            Browse All Products
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
