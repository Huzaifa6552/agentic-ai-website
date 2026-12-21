'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';

export interface ProductGalleryImage {
  path: string;
  altText: string;
  width: number;
  height: number;
}

export interface ProductGalleryProps {
  images: readonly ProductGalleryImage[];
  sizes?: string;
  className?: string;
}

const DEFAULT_SIZES = '(min-width: 64rem) 52vw, 100vw';

export function ProductGallery({ images, sizes = DEFAULT_SIZES, className }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [failedPaths, setFailedPaths] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState('');

  const total = images.length;
  const safeIndex = total > 0 && selectedIndex < total ? selectedIndex : 0;
  const current = images[safeIndex];
  const currentFailed = current ? failedPaths.includes(current.path) : true;
  const classes = [
    'gap-sm flex flex-col lg:flex-row-reverse lg:items-start lg:gap-md',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  function selectImage(index: number) {
    setSelectedIndex(index);
    setAnnouncement(`Showing image ${index + 1} of ${total}`);
  }

  return (
    <div className={classes}>
      <div className="bg-surface-muted relative aspect-4/5 w-full min-w-0 flex-1 overflow-hidden rounded-md">
        {current && !currentFailed ? (
          <Image
            key={current.path}
            src={current.path}
            alt={current.altText}
            fill
            priority={safeIndex === 0}
            sizes={sizes}
            className="object-cover object-center"
            onError={() => {
              setFailedPaths((paths) =>
                paths.includes(current.path) ? paths : [...paths, current.path],
              );
            }}
          />
        ) : (
          <div className="text-ink-muted p-md gap-xs flex h-full w-full flex-col items-center justify-center text-center text-sm">
            <Icon name="info" className="h-6 w-6" />
            <span>{current?.altText ?? 'Image unavailable'}</span>
          </div>
        )}
      </div>

      {total > 1 ? (
        <ul
          className="gap-xs flex shrink-0 flex-row flex-wrap lg:flex-col"
          aria-label="Product images"
        >
          {images.map((image, index) => {
            const isSelected = index === safeIndex;
            return (
              <li key={`${image.path}-${index}`}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`Show image ${index + 1} of ${total}: ${image.altText}`}
                  onClick={() => selectImage(index)}
                  className={[
                    'touch-target bg-surface-muted focus-visible:outline-focus relative aspect-4/5 w-20 overflow-hidden rounded-sm border-2 transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 motion-safe:duration-150 lg:w-24',
                    isSelected
                      ? 'border-ink'
                      : 'border-transparent hover:border-border-strong',
                  ].join(' ')}
                >
                  <Image src={image.path} alt="" fill sizes="96px" className="object-cover" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
