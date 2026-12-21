import { expect, test } from '@playwright/test';

const HERO_HEADING = 'Quiet pieces, made for every day.';
const HERO_CTA = 'Shop the collection';

async function expectNoHorizontalScroll(page: import('@playwright/test').Page, width: number) {
  await page.setViewportSize({ width, height: 844 });
  await expect
    .poll(
      () =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      { message: `no horizontal scroll at ${width}px` },
    )
    .toBe(true);
}

test.describe('Homepage (US2)', () => {
  test('hero call to action opens the catalogue', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_HEADING);
    const hero = page.getByRole('region', { name: HERO_HEADING });
    await expect(hero.getByText('New season edit')).toBeVisible();
    await expect(hero.locator('img')).toHaveAttribute('alt', /terracotta overshirt/i);

    await hero.getByRole('link', { name: HERO_CTA }).click();

    await expect(page).toHaveURL(/\/catalogue$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Shop All Products');
    await expect(page.getByText('16 products', { exact: true })).toBeVisible();
  });

  test('featured product card links to product details, and View All Products opens the catalogue', async ({
    page,
  }) => {
    await page.goto('/');

    const featured = page.getByRole('region', { name: 'Featured Products' });
    const productLinks = featured.locator('a[href^="/products/"]');
    await expect(productLinks).toHaveCount(6);
    await expect(productLinks.first()).toHaveAttribute('href', '/products/tailored-linen-shirt');
    await expect(productLinks.first().getByRole('heading', { level: 3 })).toHaveText(
      'Tailored Linen Shirt',
    );
    await expect(productLinks.first()).toContainText('£24.00');
    await expect(productLinks.first()).toContainText('Women');

    await productLinks.first().click();
    await expect(page).toHaveURL(/\/products\/tailored-linen-shirt$/);

    await page.goto('/');
    await page
      .getByRole('region', { name: 'Featured Products' })
      .getByRole('link', { name: 'View All Products' })
      .click();
    await expect(page).toHaveURL(/\/catalogue$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Shop All Products');
  });

  test('latest collection card opens the catalogue filtered to that collection', async ({
    page,
  }) => {
    await page.goto('/');

    const latest = page.getByRole('region', { name: 'Latest Collections' });
    const collectionLinks = latest.locator('a[href^="/catalogue?collection="]');
    await expect(collectionLinks).toHaveCount(3);
    await expect(collectionLinks.nth(0)).toHaveAttribute(
      'href',
      '/catalogue?collection=new-season-essentials',
    );
    await expect(collectionLinks.nth(1)).toHaveAttribute(
      'href',
      '/catalogue?collection=weekend-edit',
    );
    await expect(collectionLinks.nth(2)).toHaveAttribute(
      'href',
      '/catalogue?collection=timeless-basics',
    );
    await expect(collectionLinks.first().locator('img')).toHaveAttribute(
      'alt',
      /linen shirt, navy trousers and a camel cardigan/i,
    );

    await collectionLinks.first().click();

    await expect(page).toHaveURL(/\/catalogue\?collection=new-season-essentials$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Collection: New Season Essentials',
    );
    await expect(page.getByText('4 products', { exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Collection' })).toHaveValue(
      'new-season-essentials',
    );
  });

  test('category card opens the catalogue pre-filtered to that category', async ({ page }) => {
    await page.goto('/');

    const categories = page.getByRole('region', { name: 'Shop by Category' });
    const categoryLinks = categories.getByRole('link');
    await expect(categoryLinks).toHaveCount(4);
    await expect(categoryLinks.nth(0)).toHaveText('Women');
    await expect(categoryLinks.nth(0)).toHaveAttribute('href', '/catalogue?category=women');
    await expect(categoryLinks.nth(3)).toHaveText('Footwear');
    await expect(categoryLinks.nth(3)).toHaveAttribute('href', '/catalogue?category=footwear');

    await categoryLinks.nth(0).click();

    await expect(page).toHaveURL(/\/catalogue\?category=women$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Shop All Products');
    await expect(page.getByText('5 products', { exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Category' })).toHaveValue('women');
    await expect(page.getByRole('link', { name: 'Remove category filter: Women' })).toBeVisible();
  });

  test('mobile category navigation expands and collapses with touch and keyboard', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Collapsed category navigation runs on mobile.');

    await page.goto('/');

    const header = page.getByRole('banner');
    const menu = header.getByRole('button', { name: 'Menu' });
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(header.locator('#mobile-nav')).toBeHidden();

    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    const mobileNav = header.getByRole('navigation', { name: 'Mobile' });
    await expect(mobileNav).toBeVisible();
    await expect(mobileNav.getByRole('link', { name: 'Women' })).toBeVisible();
    await expect(mobileNav.getByRole('link', { name: 'All Products' })).toHaveAttribute(
      'href',
      '/catalogue',
    );

    await mobileNav.getByRole('link', { name: 'Men', exact: true }).click();
    await expect(page).toHaveURL(/\/catalogue\?category=men$/);
    await expect(page.getByRole('combobox', { name: 'Category' })).toHaveValue('men');

    await page.goto('/');
    const keyboardMenu = page.getByRole('banner').getByRole('button', { name: 'Menu' });
    await keyboardMenu.focus();
    await page.keyboard.press('Enter');
    await expect(keyboardMenu).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(keyboardMenu).toHaveAttribute('aria-expanded', 'false');
    await expect(keyboardMenu).toBeFocused();
    await expect(page.locator('#mobile-nav')).toBeHidden();
  });

  test('keeps the hero and all homepage sections readable without horizontal scrolling at 390 px and 320 px', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_HEADING);
    await expect(page.getByRole('region', { name: 'Shop by Category' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Featured Products' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Latest Collections' })).toBeVisible();

    await expectNoHorizontalScroll(page, 390);
    await expectNoHorizontalScroll(page, 320);

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Featured Products' }).locator('a[href^="/products/"]'),
    ).toHaveCount(6);
  });
});
