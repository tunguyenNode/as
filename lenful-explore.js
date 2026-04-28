/**
 * Lenful User Flow Explorer
 * Chạy: node lenful-explore.js
 * Kết quả: lenful-userflow-report.md + screenshots/
 */

const { chromium } = require('C:/Users/s2shi/AppData/Local/Programs/Antigravity/resources/app/node_modules/playwright');
const fs = require('fs');
const path = require('path');

const EMAIL = 'tundfb@gmail.com';
const PASSWORD = 'b01f67b390';
const MARKETING = 'https://lenful.com';
const DASHBOARD = 'https://seller.lenful.com';
const SCREENSHOTS = path.join(__dirname, 'screenshots');
const REPORT = path.join(__dirname, 'lenful-userflow-report.md');

if (!fs.existsSync(SCREENSHOTS)) fs.mkdirSync(SCREENSHOTS, { recursive: true });

const log = [];
let shotIndex = 0;

async function shot(page, label) {
  const name = `${String(shotIndex++).padStart(3, '0')}-${label.replace(/[^a-z0-9]/gi, '-')}.png`;
  await page.screenshot({ path: path.join(SCREENSHOTS, name), fullPage: true });
  log.push({ label, shot: name });
  console.log(`  📸 ${label}`);
  return name;
}

function section(title) {
  log.push({ section: title });
  console.log(`\n=== ${title} ===`);
}

async function getLinks(page, selector = 'a') {
  return page.$$eval(selector, els =>
    [...new Set(els.map(a => a.href).filter(h => h && !h.startsWith('javascript') && !h.startsWith('mailto')))]
  );
}

async function getNavItems(page) {
  return page.$$eval('nav a, header a', els =>
    els.map(a => ({ text: a.innerText.trim(), href: a.href })).filter(x => x.text)
  );
}

async function getPageText(page, selector) {
  try { return await page.$eval(selector, el => el.innerText.trim()); } catch { return ''; }
}

// ─── MAIN ────────────────────────────────────────────────────────────────────
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: false, slowMo: 400 });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  try {

    // ══════════════════════════════════════════════════════════════
    // PART 1: MARKETING SITE
    // ══════════════════════════════════════════════════════════════
    section('1. MARKETING SITE — lenful.com');

    await page.goto(MARKETING, { waitUntil: 'networkidle' });
    await shot(page, '1-homepage');

    const nav = await getNavItems(page);
    log.push({ nav });
    console.log('  Nav items:', nav.map(n => n.text).join(' | '));

    // Hero section
    const heroText = await getPageText(page, 'section:first-of-type, .hero, [class*="hero"], h1');
    log.push({ heroText });

    // Sections on homepage
    const sections = await page.$$eval('section, [class*="section"]', els =>
      els.map(el => el.querySelector('h2,h3')?.innerText?.trim()).filter(Boolean)
    );
    log.push({ homepageSections: sections });
    console.log('  Sections:', sections.join(' | '));

    // ── All Products ──
    section('1.1 All Products Catalog');
    await page.goto(`${MARKETING}/collections/all`, { waitUntil: 'networkidle' });
    await shot(page, '1-catalog-all');

    const filters = await page.$$eval('[class*="filter"], [class*="sidebar"] a, [class*="tag"]', els =>
      els.map(e => e.innerText.trim()).filter(Boolean)
    );
    log.push({ catalogFilters: filters });

    const productCount = await page.$eval('[class*="product-count"], [class*="total"]', el => el.innerText).catch(() => '');
    log.push({ productCount });

    const products = await page.$$eval('[class*="product-card"], [class*="product-item"], .product', els =>
      els.slice(0, 5).map(el => ({
        name: el.querySelector('h2,h3,h4,[class*="title"]')?.innerText?.trim(),
        price: el.querySelector('[class*="price"]')?.innerText?.trim(),
        href: el.querySelector('a')?.href,
      }))
    );
    log.push({ sampleProducts: products });
    console.log('  Sample products:', products.map(p => p.name).join(', '));

    // ── Product Detail ──
    if (products[0]?.href) {
      section('1.2 Product Detail Page');
      await page.goto(products[0].href, { waitUntil: 'networkidle' });
      await shot(page, '1-product-detail');

      const productDetail = await page.evaluate(() => ({
        title: document.querySelector('h1,[class*="product-title"]')?.innerText?.trim(),
        price: document.querySelector('[class*="price"]')?.innerText?.trim(),
        variants: [...document.querySelectorAll('[class*="variant"], [class*="option"] button, select option')]
          .slice(0, 8).map(el => el.innerText?.trim()).filter(Boolean),
        tabs: [...document.querySelectorAll('[class*="tab"], [role="tab"]')]
          .map(el => el.innerText?.trim()).filter(Boolean),
        cta: [...document.querySelectorAll('button, a[class*="btn"]')]
          .map(el => el.innerText?.trim()).filter(Boolean).slice(0, 5),
      }));
      log.push({ productDetail });
      console.log('  Product:', productDetail.title, '| Variants:', productDetail.variants.join(', '));
    }

    // ── SKU Search ──
    section('1.3 SKU Search');
    await page.goto(`${MARKETING}/page/search-sku`, { waitUntil: 'networkidle' });
    await shot(page, '1-sku-search');
    const skuPageContent = await getPageText(page, 'main, [class*="content"]');
    log.push({ skuPage: skuPageContent.slice(0, 300) });

    // ── Blog ──
    section('1.4 Blog');
    await page.goto(`${MARKETING}/pages`, { waitUntil: 'networkidle' });
    await shot(page, '1-blog');
    const blogPosts = await page.$$eval('article, [class*="post"], [class*="blog-item"]', els =>
      els.slice(0, 5).map(el => ({
        title: el.querySelector('h2,h3,h4')?.innerText?.trim(),
        href: el.querySelector('a')?.href,
      }))
    );
    log.push({ blogPosts });

    // ── Help Center ──
    section('1.5 Help Center');
    await page.goto(`${MARKETING}/page/help-center`, { waitUntil: 'networkidle' });
    await shot(page, '1-help-center');

    // ── Contact ──
    section('1.6 Contact Us');
    await page.goto(`${MARKETING}/contact-us`, { waitUntil: 'networkidle' });
    await shot(page, '1-contact');
    const contactFields = await page.$$eval('input, textarea, select', els =>
      els.map(el => ({ type: el.type, name: el.name, placeholder: el.placeholder }))
    );
    log.push({ contactFields });

    // ══════════════════════════════════════════════════════════════
    // PART 2: SELLER DASHBOARD — AUTH
    // ══════════════════════════════════════════════════════════════
    section('2. SELLER DASHBOARD — Auth');

    await page.goto(`${DASHBOARD}/login`, { waitUntil: 'networkidle' });
    await shot(page, '2-login-page');

    const loginFields = await page.$$eval('input', els =>
      els.map(el => ({ type: el.type, name: el.name, placeholder: el.placeholder, id: el.id }))
    );
    log.push({ loginFields });

    // Fill login form
    console.log('  Logging in...');
    const emailSel = 'input[type="email"], input[name="email"], input[id*="email"]';
    const passSel = 'input[type="password"]';
    await page.fill(emailSel, EMAIL);
    await page.fill(passSel, PASSWORD);
    await shot(page, '2-login-filled');

    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle', timeout: 15000 }).catch(() => {}),
      page.click('button[type="submit"], button:has-text("Login"), button:has-text("Sign"), input[type="submit"]'),
    ]);
    await page.waitForTimeout(2000);
    await shot(page, '2-after-login');

    const currentUrl = page.url();
    log.push({ afterLoginUrl: currentUrl });
    console.log('  After login URL:', currentUrl);

    // ══════════════════════════════════════════════════════════════
    // PART 3: DASHBOARD HOME
    // ══════════════════════════════════════════════════════════════
    section('3. DASHBOARD HOME');

    if (!currentUrl.includes('/login')) {
      await page.goto(`${DASHBOARD}/`, { waitUntil: 'networkidle' });
      await shot(page, '3-dashboard-home');

      const dashboardNav = await page.$$eval('nav a, aside a, [class*="sidebar"] a, [class*="menu"] a', els =>
        els.map(a => ({ text: a.innerText.trim(), href: a.href })).filter(x => x.text && x.text.length < 50)
      );
      log.push({ dashboardNav });
      console.log('  Dashboard nav:', dashboardNav.map(n => n.text).join(' | '));

      const widgets = await page.$$eval('[class*="card"], [class*="widget"], [class*="stat"]', els =>
        els.slice(0, 10).map(el => el.querySelector('h2,h3,h4,p')?.innerText?.trim()).filter(Boolean)
      );
      log.push({ dashboardWidgets: widgets });
      console.log('  Widgets:', widgets.join(' | '));
    }

    // ══════════════════════════════════════════════════════════════
    // PART 4: ORDERS
    // ══════════════════════════════════════════════════════════════
    section('4. ORDERS');

    const orderUrls = [`${DASHBOARD}/orders`, `${DASHBOARD}/orders/list`];
    for (const url of orderUrls) {
      await page.goto(url, { waitUntil: 'networkidle' });
      if (!page.url().includes('/login')) {
        await shot(page, '4-orders-list');

        const orderFilters = await page.$$eval('select, [class*="filter"], [class*="tab"]', els =>
          els.map(el => el.innerText?.trim() || el.querySelector('option')?.innerText?.trim()).filter(Boolean)
        );
        log.push({ orderFilters });

        const orderColumns = await page.$$eval('th, [class*="col-header"], [class*="thead"]', els =>
          els.map(el => el.innerText.trim()).filter(Boolean)
        );
        log.push({ orderColumns });
        console.log('  Order columns:', orderColumns.join(' | '));

        // Try clicking first order
        const firstOrderRow = await page.$('tbody tr, [class*="order-row"], [class*="order-item"]');
        if (firstOrderRow) {
          await firstOrderRow.click();
          await page.waitForTimeout(1500);
          await shot(page, '4-order-detail');
          const orderDetailSections = await page.$$eval('h2,h3,h4,[class*="section-title"]', els =>
            els.map(el => el.innerText.trim()).filter(Boolean)
          );
          log.push({ orderDetailSections });
          console.log('  Order detail sections:', orderDetailSections.join(' | '));
          await page.goBack();
        }
        break;
      }
    }

    // ══════════════════════════════════════════════════════════════
    // PART 5: DESIGNS
    // ══════════════════════════════════════════════════════════════
    section('5. DESIGNS');

    const designUrls = [`${DASHBOARD}/designs`, `${DASHBOARD}/designs/design-sku`];
    for (const url of designUrls) {
      await page.goto(url, { waitUntil: 'networkidle' });
      if (!page.url().includes('/login')) {
        await shot(page, '5-designs-list');

        const designActions = await page.$$eval('button, a[class*="btn"]', els =>
          els.map(el => el.innerText.trim()).filter(Boolean).slice(0, 10)
        );
        log.push({ designActions });
        console.log('  Design actions:', designActions.join(' | '));
        break;
      }
    }

    // Design upload / new
    const newDesignUrls = [`${DASHBOARD}/designs/new`, `${DASHBOARD}/designs/create`];
    for (const url of newDesignUrls) {
      await page.goto(url, { waitUntil: 'networkidle' });
      if (!page.url().includes('/login') && !page.url().includes('/designs') || page.url() === url) {
        await shot(page, '5-design-upload');
        const uploadSteps = await page.$$eval('[class*="step"], [class*="wizard"], [class*="progress"] li', els =>
          els.map(el => el.innerText.trim()).filter(Boolean)
        );
        log.push({ uploadSteps });
        console.log('  Upload steps:', uploadSteps.join(' → '));
        break;
      }
    }

    // ══════════════════════════════════════════════════════════════
    // PART 6: WALLET
    // ══════════════════════════════════════════════════════════════
    section('6. WALLET');

    const walletUrls = [`${DASHBOARD}/wallet`, `${DASHBOARD}/finance/wallet`];
    for (const url of walletUrls) {
      await page.goto(url, { waitUntil: 'networkidle' });
      if (!page.url().includes('/login')) {
        await shot(page, '6-wallet');

        const walletInfo = await page.evaluate(() => ({
          balance: document.querySelector('[class*="balance"], [class*="amount"]')?.innerText?.trim(),
          buttons: [...document.querySelectorAll('button')].map(b => b.innerText.trim()).filter(Boolean),
          tableHeaders: [...document.querySelectorAll('th')].map(th => th.innerText.trim()).filter(Boolean),
        }));
        log.push({ walletInfo });
        console.log('  Balance:', walletInfo.balance, '| Buttons:', walletInfo.buttons.join(', '));

        // Try top-up modal
        const topupBtn = await page.$('button:has-text("Top"), button:has-text("Nạp"), button:has-text("Deposit"), a:has-text("Top")');
        if (topupBtn) {
          await topupBtn.click();
          await page.waitForTimeout(1500);
          await shot(page, '6-wallet-topup-modal');
          const modalContent = await page.evaluate(() =>
            document.querySelector('[class*="modal"], [role="dialog"]')?.innerText?.trim()
          );
          log.push({ topupModal: modalContent?.slice(0, 500) });
          await page.keyboard.press('Escape');
        }
        break;
      }
    }

    // ══════════════════════════════════════════════════════════════
    // PART 7: STORES
    // ══════════════════════════════════════════════════════════════
    section('7. STORES');

    const storeUrls = [`${DASHBOARD}/stores`, `${DASHBOARD}/stores/list`];
    for (const url of storeUrls) {
      await page.goto(url, { waitUntil: 'networkidle' });
      if (!page.url().includes('/login')) {
        await shot(page, '7-stores');
        const storePlatforms = await page.$$eval('[class*="platform"], [class*="store-type"], img[alt]', els =>
          els.map(el => el.alt || el.innerText?.trim()).filter(Boolean)
        );
        log.push({ storePlatforms });
        console.log('  Platforms:', storePlatforms.join(', '));
        break;
      }
    }

    // ══════════════════════════════════════════════════════════════
    // PART 8: SETTINGS / PROFILE
    // ══════════════════════════════════════════════════════════════
    section('8. SETTINGS');

    const settingsUrls = [`${DASHBOARD}/settings`, `${DASHBOARD}/settings/profile`, `${DASHBOARD}/profile`];
    for (const url of settingsUrls) {
      await page.goto(url, { waitUntil: 'networkidle' });
      if (!page.url().includes('/login')) {
        await shot(page, '8-settings');
        const settingsTabs = await page.$$eval('[class*="tab"], [class*="menu"] a, [class*="nav"] a', els =>
          els.map(el => el.innerText.trim()).filter(Boolean)
        );
        log.push({ settingsTabs });
        console.log('  Settings tabs:', settingsTabs.join(' | '));
        break;
      }
    }

    // ══════════════════════════════════════════════════════════════
    // PART 9: NOTIFICATIONS
    // ══════════════════════════════════════════════════════════════
    section('9. NOTIFICATIONS');

    await page.goto(`${DASHBOARD}/notifications`, { waitUntil: 'networkidle' });
    if (!page.url().includes('/login')) {
      await shot(page, '9-notifications');
    }

    // ══════════════════════════════════════════════════════════════
    // PART 10: ANALYTICS / REVENUE
    // ══════════════════════════════════════════════════════════════
    section('10. ANALYTICS');

    const analyticsUrls = [`${DASHBOARD}/analytics`, `${DASHBOARD}/finance/revenue`];
    for (const url of analyticsUrls) {
      await page.goto(url, { waitUntil: 'networkidle' });
      if (!page.url().includes('/login')) {
        await shot(page, '10-analytics');
        break;
      }
    }

    // ══════════════════════════════════════════════════════════════
    // PART 11: CUSTOMERS
    // ══════════════════════════════════════════════════════════════
    section('11. CUSTOMERS');

    await page.goto(`${DASHBOARD}/customers`, { waitUntil: 'networkidle' });
    if (!page.url().includes('/login')) {
      await shot(page, '11-customers');
    }

    // ══════════════════════════════════════════════════════════════
    // PART 12: DISPUTES
    // ══════════════════════════════════════════════════════════════
    section('12. DISPUTES');

    await page.goto(`${DASHBOARD}/disputes`, { waitUntil: 'networkidle' });
    if (!page.url().includes('/login')) {
      await shot(page, '12-disputes');
    }

    // ══════════════════════════════════════════════════════════════
    // PART 13: PRODUCTS (catalog browse)
    // ══════════════════════════════════════════════════════════════
    section('13. PRODUCTS CATALOG (Dashboard)');

    await page.goto(`${DASHBOARD}/products`, { waitUntil: 'networkidle' });
    if (!page.url().includes('/login')) {
      await shot(page, '13-products');
    }

    // ══════════════════════════════════════════════════════════════
    // PART 14: EXPORT CENTER
    // ══════════════════════════════════════════════════════════════
    section('14. EXPORT CENTER');

    await page.goto(`${DASHBOARD}/export`, { waitUntil: 'networkidle' });
    if (!page.url().includes('/login')) {
      await shot(page, '14-export');
    }

    // ══════════════════════════════════════════════════════════════
    // PART 15: LENFUL BLACK / CONTEST
    // ══════════════════════════════════════════════════════════════
    section('15. LENFUL BLACK & CONTEST');

    for (const path_ of ['/lenful-black', '/contest']) {
      await page.goto(`${DASHBOARD}${path_}`, { waitUntil: 'networkidle' });
      if (!page.url().includes('/login')) {
        await shot(page, `15${path_.replace('/', '-')}`);
      }
    }

  } catch (err) {
    console.error('Error:', err.message);
    await shot(page, 'ERROR-state').catch(() => {});
    log.push({ error: err.message });
  } finally {
    await browser.close();
    generateReport();
  }
})();

// ─── REPORT GENERATOR ────────────────────────────────────────────────────────
function generateReport() {
  const lines = [
    '# Lenful User Flow Report',
    `> Generated: ${new Date().toISOString()}`,
    '',
  ];

  for (const entry of log) {
    if (entry.section) {
      lines.push(`\n## ${entry.section}\n`);
    } else if (entry.shot) {
      lines.push(`![${entry.label}](screenshots/${entry.shot})`);
      lines.push(`*${entry.label}*\n`);
    } else if (entry.nav) {
      lines.push('**Navigation:**');
      entry.nav.forEach(n => lines.push(`- [${n.text}](${n.href})`));
      lines.push('');
    } else if (entry.dashboardNav) {
      lines.push('**Dashboard Navigation:**');
      entry.dashboardNav.forEach(n => lines.push(`- [${n.text}](${n.href})`));
      lines.push('');
    } else if (entry.sampleProducts) {
      lines.push('**Sample Products:**');
      entry.sampleProducts.forEach(p => lines.push(`- ${p.name} — ${p.price}`));
      lines.push('');
    } else if (entry.productDetail) {
      const d = entry.productDetail;
      lines.push(`**Product:** ${d.title}`);
      lines.push(`**Price:** ${d.price}`);
      lines.push(`**Variants:** ${d.variants?.join(', ')}`);
      lines.push(`**Tabs:** ${d.tabs?.join(', ')}`);
      lines.push(`**CTAs:** ${d.cta?.join(', ')}`);
      lines.push('');
    } else if (entry.loginFields) {
      lines.push('**Login Form Fields:**');
      entry.loginFields.forEach(f => lines.push(`- ${f.type}: ${f.name || f.placeholder || f.id}`));
      lines.push('');
    } else if (entry.afterLoginUrl) {
      lines.push(`**After Login URL:** \`${entry.afterLoginUrl}\``);
      lines.push('');
    } else if (entry.dashboardWidgets) {
      lines.push('**Dashboard Widgets:**');
      entry.dashboardWidgets.forEach(w => lines.push(`- ${w}`));
      lines.push('');
    } else if (entry.orderColumns) {
      lines.push(`**Order Table Columns:** ${entry.orderColumns.join(' | ')}`);
      lines.push('');
    } else if (entry.orderDetailSections) {
      lines.push('**Order Detail Sections:**');
      entry.orderDetailSections.forEach(s => lines.push(`- ${s}`));
      lines.push('');
    } else if (entry.walletInfo) {
      lines.push(`**Wallet Balance:** ${entry.walletInfo.balance}`);
      lines.push(`**Wallet Buttons:** ${entry.walletInfo.buttons?.join(', ')}`);
      lines.push(`**Transaction Columns:** ${entry.walletInfo.tableHeaders?.join(' | ')}`);
      lines.push('');
    } else if (entry.uploadSteps) {
      lines.push(`**Upload Wizard Steps:** ${entry.uploadSteps.join(' → ')}`);
      lines.push('');
    } else if (entry.homepageSections) {
      lines.push(`**Homepage Sections:** ${entry.homepageSections.join(' | ')}`);
      lines.push('');
    } else if (entry.error) {
      lines.push(`> ⚠️ Error: ${entry.error}`);
      lines.push('');
    }
  }

  lines.push('\n---');
  lines.push(`\n*Screenshots saved to: \`screenshots/\`*`);

  fs.writeFileSync(REPORT, lines.join('\n'));
  console.log(`\n✅ Report saved: ${REPORT}`);
  console.log(`📁 Screenshots: ${SCREENSHOTS}`);
}
