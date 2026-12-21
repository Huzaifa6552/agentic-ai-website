import { expect, test } from '@playwright/test';

const PRODUCT_LINK = 'main a[href^="/products/"]';
const GRID = 'main ul.grid';

async function productNames(page: import('@playwright/test').Page): Promise<string[]> {
  return page.locator(`${PRODUCT_LINK} h2`).allTextContents();
}

test.describe('Product catalogue (US1)', () => {
  test('shows the default grid, result count, card details, out-of-stock marking, and no active chips', async ({
    page,
  }) => {
    await page.goto('/catalogue');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Shop All Products');
    await expect(page.getByText('16 products', { exact: true })).toBeVisible();
    await expect(page.locator(PRODUCT_LINK)).toHaveCount(16);

    const firstCard = page.locator(PRODUCT_LINK).first();
    await expect(firstCard).toHaveAttribute('href', '/products/tailored-linen-shirt');
    await expect(firstCard.getByRole('heading', { level: 2 })).toHaveText('Tailored Linen Shirt');
    await expect(firstCard).toContainText('Women');
    await expect(firstCard).toContainText('£24.00');
    await expect(firstCard.locator('img')).toHaveAttribute('alt', /linen shirt/i);

    const scarfCard = page.locator(`${PRODUCT_LINK}[href="/products/heritage-knit-scarf"]`);
    await expect(scarfCard).toContainText('Out of Stock');
    await expect(scarfCard).toHaveAttribute('href', '/products/heritage-knit-scarf');

    await expect(page.getByRole('link', { name: /^Remove .* filter:/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Clear all' })).toHaveCount(0);

    const category = page.getByRole('combobox', { name: 'Category' });
    await expect(category).toHaveValue('');
    await expect(page.getByRole('combobox', { name: 'Collection' })).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Sort by' })).toHaveValue('recommended');
    await expect(page.getByRole('searchbox', { name: 'Search products by name' })).toHaveValue('');
  });

  test('filters by category, reflects it in the URL, and removes the active chip', async ({
    page,
  }) => {
    await page.goto('/catalogue?category=women');

    await expect(page.getByText('5 products', { exact: true })).toBeVisible();
    await expect(page.locator(PRODUCT_LINK)).toHaveCount(5);
    await expect(page.getByRole('combobox', { name: 'Category' })).toHaveValue('women');
    const womenNames = await productNames(page);
    expect(womenNames).toContain('Tailored Linen Shirt');
    expect(womenNames).not.toContain('Relaxed Oxford Shirt');

    const chip = page.getByRole('link', { name: 'Remove category filter: Women' });
    await expect(chip).toBeVisible();
    await expect(chip).toContainText('Category: Women');

    await chip.click();
    await expect(page).toHaveURL(/\/catalogue$/);
    await expect(page.getByText('16 products', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: /Remove category filter/ })).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Category' })).toHaveValue('');
  });

  test('supports keyboard search with case-insensitive partial matching and preserves URL state', async ({
    page,
  }) => {
    await page.goto('/catalogue');

    const search = page.getByRole('searchbox', { name: 'Search products by name' });
    await search.focus();
    await page.keyboard.type('SHIRT');
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/catalogue\?q=SHIRT$/);
    await expect(page.getByText('3 products', { exact: true })).toBeVisible();
    await expect(page.locator(PRODUCT_LINK)).toHaveCount(3);
    expect(await productNames(page)).toEqual([
      'Tailored Linen Shirt',
      'Relaxed-Fit Organic Cotton Overshirt with Contrast Stitching',
      'Relaxed Oxford Shirt',
    ]);

    const searchChip = page.getByRole('link', { name: 'Remove search filter: "SHIRT"' });
    await expect(searchChip).toBeVisible();
    await searchChip.click();
    await expect(page).toHaveURL(/\/catalogue$/);
    await expect(page.getByText('16 products', { exact: true })).toBeVisible();
  });

  test('sorts by price ascending and descending with an A-Z tie-break for equal prices', async ({
    page,
  }) => {
    await page.goto('/catalogue?sort=price-asc');
    await expect(page.getByText('16 products', { exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Sort by' })).toHaveValue('price-asc');
    const ascending = await productNames(page);
    expect(ascending[0]).toBe('Ribbed Wool Beanie');
    expect(ascending[ascending.length - 1]).toBe('Suede Chelsea Boots');
    expect(ascending.indexOf('Classic Crew Tee')).toBeGreaterThan(-1);
    expect(ascending.indexOf('Classic Crew Tee')).toBeLessThan(
      ascending.indexOf('Essential Cotton Tee'),
    );
    // Both equal-price tees appear after cheaper products and before £24.00 shirts.
    expect(ascending.indexOf('Classic Crew Tee')).toBe(
      ascending.indexOf('Essential Cotton Tee') - 1,
    );
    expect(ascending[ascending.indexOf('Classic Crew Tee') - 1]).toBe('Canvas Tote Bag');

    await page.goto('/catalogue?sort=price-desc');
    await expect(page.getByRole('combobox', { name: 'Sort by' })).toHaveValue('price-desc');
    const descending = await productNames(page);
    expect(descending[0]).toBe('Suede Chelsea Boots');
    expect(descending[1]).toBe('Leather Loafers');
    expect(descending.indexOf('Classic Crew Tee')).toBeGreaterThan(-1);
    expect(descending.indexOf('Tailored Linen Shirt')).toBeLessThan(
      descending.indexOf('Classic Crew Tee'),
    );
    expect(descending.indexOf('Classic Crew Tee')).toBeLessThan(
      descending.indexOf('Essential Cotton Tee'),
    );
  });

  test('combines category, collection, search, and sort with removable chips and Clear all', async ({
    page,
  }) => {
    await page.goto('/catalogue?category=men&collection=weekend-edit&q=shirt&sort=price-asc');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Collection: Weekend Edit');
    await expect(page.getByText('1 product', { exact: true })).toBeVisible();
    await expect(page.locator(PRODUCT_LINK)).toHaveCount(1);
    expect(await productNames(page)).toEqual(['Relaxed Oxford Shirt']);
    await expect(page.getByRole('combobox', { name: 'Category' })).toHaveValue('men');
    await expect(page.getByRole('combobox', { name: 'Collection' })).toHaveValue('weekend-edit');
    await expect(page.getByRole('combobox', { name: 'Sort by' })).toHaveValue('price-asc');
    await expect(page.getByRole('searchbox', { name: 'Search products by name' })).toHaveValue(
      'shirt',
    );

    await expect(page.getByRole('link', { name: 'Remove search filter: "shirt"' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Remove category filter: Men' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Remove collection filter: Weekend Edit' }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Remove category filter: Men' }).click();
    await expect(page).not.toHaveURL(/category=/);
    await expect(page).toHaveURL(/collection=weekend-edit/);
    await expect(page).toHaveURL(/q=shirt/);
    await expect(page).toHaveURL(/sort=price-asc/);
    await expect(page.getByText('2 products', { exact: true })).toBeVisible();
    await expect(page.locator(PRODUCT_LINK)).toHaveCount(2);

    await page.getByRole('link', { name: 'Clear all' }).click();
    await expect(page).toHaveURL(/\/catalogue$/);
    await expect(page.getByText('16 products', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Shop All Products');
    await expect(page.getByRole('combobox', { name: 'Collection' })).toHaveCount(0);
  });

  test('shows a plain-language no-results state with a clear action and treats special characters literally', async ({
    page,
  }) => {
    await page.goto('/catalogue?q=.*');

    await expect(page.getByText('0 products', { exact: true })).toBeVisible();
    await expect(page.locator(PRODUCT_LINK)).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: 'No products found' })).toBeVisible();
    await expect(page.getByText('No products match your search and filters.')).toBeVisible();

    const clear = page.getByRole('link', { name: 'Clear search and filters' });
    await expect(clear).toHaveAttribute('href', '/catalogue');
    await clear.click();
    await expect(page).toHaveURL(/\/catalogue$/);
    await expect(page.getByText('16 products', { exact: true })).toBeVisible();
    await expect(page.locator(PRODUCT_LINK)).toHaveCount(16);

    // Whitespace-only search is treated as absent.
    await page.goto('/catalogue?q=%20%20%20');
    await expect(page.getByText('16 products', { exact: true })).toBeVisible();
    await expect(page.getByRole('searchbox', { name: 'Search products by name' })).toHaveValue('');
  });

  test('keeps a responsive 1/2/3/4-column grid without horizontal scrolling at 320 px', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Breakpoint sweep runs once on desktop.');

    await page.goto('/catalogue');
    await expect(page.locator(PRODUCT_LINK)).toHaveCount(16);

    const breakpoints: Array<[number, number]> = [
      [320, 1],
      [480, 2],
      [768, 3],
      [1024, 4],
      [1440, 4],
    ];

    for (const [width, expectedColumns] of breakpoints) {
      await page.setViewportSize({ width, height: 900 });
      await expect
        .poll(
          async () =>
            page.locator(GRID).evaluate((element) => {
              const columns = getComputedStyle(element).gridTemplateColumns;
              return columns.split(' ').filter(Boolean).length;
            }),
          { message: `grid columns at ${width}px` },
        )
        .toBe(expectedColumns);

      const hasHorizontalScroll = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasHorizontalScroll, `horizontal scroll at ${width}px`).toBe(false);
    }
  });
});
