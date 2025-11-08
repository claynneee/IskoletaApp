#!/usr/bin/env node

const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  // Capture all console messages
  page.on('console', (msg) => {
    console.log(`[${msg.type()}] ${msg.text()}`);
  });

  // Capture page errors
  page.on('pageerror', (error) => {
    console.log(`[ERROR] ${error.message}`);
    console.log(error.stack);
  });

  try {
    await page.goto('http://localhost:8081', { waitUntil: 'networkidle' });
    console.log('✓ Page loaded successfully');

    // Wait for content to appear
    await page.waitForTimeout(3000);

    // Check if Welcome text appears
    const hasWelcome = await page.locator('text=Welcome').isVisible().catch(() => false);
    const hasText = await page.locator('text=ISKOLETA').isVisible().catch(() => false);
    
    if (hasWelcome || hasText) {
      console.log('✓ Welcome screen content is visible!');
    } else {
      console.log('✗ Welcome screen content NOT visible');
    }

    // Get page content for debugging
    const content = await page.content();
    const hasRoot = content.includes('<div id="root"');
    const hasScript = content.includes('index.bundle');
    
    console.log('✓ Root element present:', hasRoot);
    console.log('✓ Script loaded:', hasScript);

    // Take a screenshot
    await page.screenshot({ path: '/tmp/app-screenshot.png', fullPage: true });
    console.log('✓ Screenshot saved to /tmp/app-screenshot.png');

  } catch (error) {
    console.error('✗ Test failed:', error.message);
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
