import type { ProductDetailVariant } from '@/db/repositories/catalogue';

export function getDistinctOptions(variants: readonly ProductDetailVariant[]): {
  sizes: string[];
  colours: string[];
} {
  return {
    sizes: [...new Set(variants.map((variant) => variant.size))],
    colours: [...new Set(variants.map((variant) => variant.colour))],
  };
}

export function areAllVariantsOutOfStock(variants: readonly ProductDetailVariant[]): boolean {
  return variants.length === 0 || variants.every((variant) => variant.stock <= 0);
}

export function getInitialSelection(variants: readonly ProductDetailVariant[]): {
  size: string;
  colour: string;
} {
  const { sizes, colours } = getDistinctOptions(variants);
  const singleSize = sizes.length === 1 ? sizes[0]! : '';
  const singleColour = colours.length === 1 ? colours[0]! : '';
  const size = singleSize
    ? variants.some((variant) => variant.size === singleSize && variant.stock > 0)
      ? singleSize
      : ''
    : '';
  const colour = singleColour
    ? variants.some((variant) => variant.colour === singleColour && variant.stock > 0)
      ? singleColour
      : ''
    : '';
  return { size, colour };
}

export function isOptionAvailable(
  variants: readonly ProductDetailVariant[],
  dimension: 'size' | 'colour',
  option: string,
  selectedSize: string,
  selectedColour: string,
): boolean {
  if (dimension === 'size') {
    return variants.some(
      (variant) =>
        variant.size === option &&
        (selectedColour === '' || variant.colour === selectedColour) &&
        variant.stock > 0,
    );
  }
  return variants.some(
    (variant) =>
      variant.colour === option &&
      (selectedSize === '' || variant.size === selectedSize) &&
      variant.stock > 0,
  );
}

export function getSelectedVariant(
  variants: readonly ProductDetailVariant[],
  selectedSize: string,
  selectedColour: string,
): ProductDetailVariant | null {
  if (!selectedSize || !selectedColour) return null;
  return (
    variants.find(
      (variant) => variant.size === selectedSize && variant.colour === selectedColour,
    ) ?? null
  );
}

export function getVariantStatusText(
  variants: readonly ProductDetailVariant[],
  selectedSize: string,
  selectedColour: string,
): string {
  if (areAllVariantsOutOfStock(variants)) return 'Out of Stock';
  if (!selectedSize) return 'Select a size';
  if (!selectedColour) return 'Select a colour';
  const selected = getSelectedVariant(variants, selectedSize, selectedColour);
  if (!selected || selected.stock <= 0) return 'Out of Stock';
  if (selected.stock <= 3) return `Only ${selected.stock} left`;
  return 'In stock';
}
