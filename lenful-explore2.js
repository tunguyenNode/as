/**
 * Crop screenshots to viewport size for reading
 */
const { createCanvas, loadImage } = (() => {
  try { return require('canvas'); } catch { return null; }
})() || {};

const sharp = (() => {
  try { return require('sharp'); } catch { return null; }
})();

const { chromium } = require('C:/Users/s2shi/AppData/Local/Programs/Antigravity/resources/app/node_modules/playwright');
const fs = require('fs');
const path = require('path');

const EMAIL = 'tundfb@gmail.com';
const PASSWORD = 'b01f67b390';
const DASHBOARD = 'https://seller.lenful.com';
const MARKETING = 'https://lenful.com';
const OUT = path.join(__dirname, 'screenshots2');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const data = {};

async function shot(page, name) {
  const p = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: p, fullPage: false }); // viewport only
  console.log(`  📸 ${name}`);
}

async function extract(page) {
  return page.evaluate(() => {
    const getText = sel => document.querySelector(sel)?.innerText?.trim() || '';
    const getAll = sel => [...document.querySelectorAll(sel)].map(e => e.innerText?.trim()).filter(Boolean);
    const getLinks = sel => [...document.querySelectorAll(sel)].map(e => ({ text: e.innerText?.trim(), href: e.href })).filter(x => x.text);

    return {
      url: location.href,
      title: document.title,
      h1: getText('h1'),
      h2s: getAll('h2').slice(0, 10),
      navLinks: getLinks('nav a, header a, [class*="navbar"] a, [class*="menu"] a').slice(0, 40),
      buttons: getAll('button, [class*="btn"]').filter(t => t.length < 60).slice(0, 20),
      inputs: [...document.querySelectorAll('input, select, textarea')].map(e => ({
        type: e.type, name: e.name, placeholder: e.placeholder, label: e.labels?.[0]?.innerText?.trim()
      })),
      tableHeaders: getAll('th, [class*="th"], [class*="col-header"]').slice(0, 20),
      cards: getAll('[class*="card"] h3, [class*="card"] h4, [class*="widget"] h3, [class*="stat"] p').slice(0, 15),
      tabs: getAll('[class*="tab"], [role="tab"], [class*="nav-item"]').slice(0, 15),
      sidebarItems: getLinks('[class*="sidebar"] a, [class*="sidenav"] a, aside a').slice(0, 40),
      mainContent: getText('main, [class*="main-content"], [class*="content"]').slice(0, 800),
      forms: [...document.querySelectorAll('form')].map(f => ({
        action: f.action,
        fields: [...f.querySelectorAll('input,select,textarea')].map(i => ({ type: i.type, name: i.name, placeholder: i.placeholder }))
      })),
      alerts: getAll('[class*="alert"], [class*="toast"], [class*="notification"], [role="alert"]').slice(0, 5),
      statusBadges: getAll('[class*="badge"], [class*="status"], [class*="tag"]').slice(0, 20),
    };
  });
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: false, slowMo: 300 });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  // ── 1. HOMEPAGE ──
  console.log('\n=== MARKETING SITE ===');
  await page.goto(MARKETING, { waitUntil: 'networkidle' });
  await shot(page, '01-homepage');
  data.homepage = await extract(page);

  // ── 2. CATALOG ──
  await page.goto(`${MARKETING}/collections/all`, { waitUntil: 'networkidle' });
  await shot(page, '02-catalog');
  data.catalog = await extract(page);
  // Get product list
  data.catalog.products = await page.$$eval(
    '[class*="product"] a, [class*="card"] a',
    els => [...new Set(els.map(a => ({ name: a.innerText?.trim(), href: a.href })).filter(x => x.name && x.href.includes('/products/')))].slice(0, 8)
  );

  // ── 3. PRODUCT DETAIL ──
  if (data.catalog.products?.[0]?.href) {
    await page.goto(data.catalog.products[0].href, { waitUntil: 'networkidle' });
    await shot(page, '03-product-detail');
    data.productDetail = await extract(page);
    data.productDetail.variants = await page.$$eval(
      '[class*="variant"] button, [class*="option"] button, [class*="swatch"], select option',
      els => els.map(e => e.innerText?.trim() || e.value).filter(Boolean).slice(0, 20)
    );
    data.productDetail.specs = await page.$$eval(
      '[class*="spec"], [class*="detail"] li, table tr',
      els => els.map(e => e.innerText?.trim()).filter(Boolean).slice(0, 15)
    );
  }

  // ── 4. SKU SEARCH ──
  await page.goto(`${MARKETING}/page/search-sku`, { waitUntil: 'networkidle' });
  await shot(page, '04-sku-search');
  data.skuSearch = await extract(page);

  // ── 5. BLOG ──
  await page.goto(`${MARKETING}/pages`, { waitUntil: 'networkidle' });
  await shot(page, '05-blog');
  data.blog = await extract(page);
  data.blog.posts = await page.$$eval(
    'article, [class*="post"], [class*="blog"]',
    els => els.slice(0, 6).map(el => ({
      title: el.querySelector('h2,h3,h4')?.innerText?.trim(),
      date: el.querySelector('[class*="date"], time')?.innerText?.trim(),
      excerpt: el.querySelector('p')?.innerText?.trim()?.slice(0, 100),
    })).filter(x => x.title)
  );

  // ── 6. HELP CENTER ──
  await page.goto(`${MARKETING}/page/help-center`, { waitUntil: 'networkidle' });
  await shot(page, '06-help-center');
  data.helpCenter = await extract(page);

  // ── 7. CONTACT ──
  await page.goto(`${MARKETING}/contact-us`, { waitUntil: 'networkidle' });
  await shot(page, '07-contact');
  data.contact = await extract(page);

  // ── 8. PRICING / HOW IT WORKS ──
  await page.goto(`${MARKETING}/page/how-it-work`, { waitUntil: 'networkidle' });
  await shot(page, '08-how-it-works');
  data.howItWorks = await extract(page);

  // ══════════════════════════════════════════════════════════════
  // SELLER DASHBOARD
  // ══════════════════════════════════════════════════════════════
  console.log('\n=== SELLER DASHBOARD ===');

  // ── 9. LOGIN ──
  await page.goto(`${DASHBOARD}/login`, { waitUntil: 'networkidle' });
  await shot(page, '09-login');
  data.login = await extract(page);

  await page.fill('input[type="email"], input[name="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle', timeout: 15000 }).catch(() => {}),
    page.click('button[type="submit"], button:has-text("Login"), button:has-text("Sign In")'),
  ]);
  await page.waitForTimeout(2000);
  await shot(page, '10-dashboard-home');
  data.dashboardHome = await extract(page);

  // ── 10. ORDERS LIST ──
  console.log('\n--- Orders ---');
  await page.goto(`${DASHBOARD}/orders`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await shot(page, '11-orders-list');
  data.ordersList = await extract(page);
  // Try to get order statuses from filter/tabs
  data.ordersList.statusTabs = await page.$$eval(
    '[class*="tab"], [class*="status-filter"], [class*="nav-pills"] a',
    els => els.map(e => e.innerText?.trim()).filter(Boolean)
  );
  // Try clicking first order
  const firstOrder = await page.$('tbody tr td a, [class*="order-row"], [class*="order-item"] a');
  if (firstOrder) {
    await firstOrder.click();
    await page.waitForTimeout(1500);
    await shot(page, '12-order-detail');
    data.orderDetail = await extract(page);
    await page.goBack({ waitUntil: 'networkidle' });
  }

  // ── 11. IMPORT ORDERS ──
  await page.goto(`${DASHBOARD}/orders/import`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await shot(page, '13-orders-import');
  data.ordersImport = await extract(page);

  // ── 12. TRACKING ──
  await page.goto(`${DASHBOARD}/tracking`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await shot(page, '14-tracking');
  data.tracking = await extract(page);

  // ── 13. DESIGNS ──
  console.log('\n--- Designs ---');
  await page.goto(`${DASHBOARD}/designs/design-sku`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await shot(page, '15-designs-sku');
  data.designsSku = await extract(page);

  await page.goto(`${DASHBOARD}/designs/gallery`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await shot(page, '16-designs-gallery');
  data.designsGallery = await extract(page);

  // ── 14. WALLET ──
  console.log('\n--- Wallet ---');
  await page.goto(`${DASHBOARD}/finance/wallet`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await shot(page, '17-wallet');
  data.wallet = await extract(page);
  data.wallet.balanceText = await page.$eval(
    '[class*="balance"], [class*="amount"], [class*="wallet-balance"]',
    el => el.innerText?.trim()
  ).catch(() => '');
  // Top-up button
  const topupBtn = await page.$('button:has-text("Top"), button:has-text("Nạp"), a:has-text("Top Up"), a:has-text("Deposit")');
  if (topupBtn) {
    await topupBtn.click();
    await page.waitForTimeout(1500);
    await shot(page, '17b-wallet-topup');
    data.walletTopup = await extract(page);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }

  // ── 15. REVENUE ──
  await page.goto(`${DASHBOARD}/finance/revenue`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await shot(page, '18-revenue');
  data.revenue = await extract(page);

  // ── 16. PRODUCTS ──
  console.log('\n--- Products ---');
  await page.goto(`${DASHBOARD}/products`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await shot(page, '19-products');
  data.products = await extract(page);

  // ── 17. STORES ──
  console.log('\n--- Stores ---');
  await page.goto(`${DASHBOARD}/stores`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await shot(page, '20-stores-all');
  data.storesAll = await extract(page);

  for (const platform of ['shopify', 'woocommerce', 'tiktok-shop']) {
    await page.goto(`${DASHBOARD}/stores/${platform}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    await shot(page, `20b-stores-${platform}`);
  }
  data.storeShopify = await extract(page);

  // ── 18. EXPORT CENTER ──
  await page.goto(`${DASHBOARD}/export`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await shot(page, '21-export');
  data.export = await extract(page);

  // ── 19. CUSTOMERS ──
  await page.goto(`${DASHBOARD}/customers`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await shot(page, '22-customers');
  data.customers = await extract(page);

  // ── 20. LENFUL BLACK ──
  await page.goto(`${DASHBOARD}/lenful-black`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await shot(page, '23-lenful-black');
  data.lenfulBlack = await extract(page);

  // ── 21. CONTEST ──
  await page.goto(`${DASHBOARD}/contest`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await shot(page, '24-contest');
  data.contest = await extract(page);

  // ── 22. UPLOAD CENTER ──
  await page.goto(`${DASHBOARD}/upload-center`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await shot(page, '25-upload-center');
  data.uploadCenter = await extract(page);

  // ── 23. PROFILE / ACCOUNT ──
  await page.goto(`${DASHBOARD}/account`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await shot(page, '26-account');
  data.account = await extract(page);

  // ── 24. API DOCS ──
  await page.goto(`${DASHBOARD}/api-docs`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await shot(page, '27-api-docs');
  data.apiDocs = await extract(page);

  await browser.close();

  // Save raw data
  fs.writeFileSync(path.join(__dirname, 'lenful-data.json'), JSON.stringify(data, null, 2));
  console.log('\n✅ Data saved: lenful-data.json');
  console.log(`📁 Screenshots: ${OUT}`);
})();
