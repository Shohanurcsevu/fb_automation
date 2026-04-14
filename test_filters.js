require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function testFiltersClick() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: false });
    const page = await browser.newPage();
    const url = process.env.TARGET_PROFILE_URL.replace('m.facebook.com', 'www.facebook.com');
    
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(8000);
    
    // Scroll down a bit to make "Filters" visible
    for (let i = 0; i < 5; i++) {
        await page.evaluate(() => window.scrollBy(0, 500));
        await page.waitForTimeout(1000);
    }
    
    // Try to find and click the "Filters" button
    console.log('Looking for Filters button...');
    
    // Method 1: Try text-based click
    try {
        const filtersBtn = await page.locator('div[role="button"]:has-text("Filters"), span:has-text("Filters")').first();
        if (await filtersBtn.isVisible()) {
            console.log('Found "Filters" button, clicking...');
            await filtersBtn.click();
            await page.waitForTimeout(3000);
            await page.screenshot({ path: 'filters_clicked.png' });
            
            // Look for dropdown menu items
            const menuItems = await page.evaluate(() => {
                return Array.from(document.querySelectorAll('div[role="menuitem"], div[role="option"], div[role="radio"], input[type="radio"], label'))
                    .map(el => ({
                        text: el.innerText.trim(),
                        role: el.getAttribute('role'),
                        tag: el.tagName,
                        ariaChecked: el.getAttribute('aria-checked')
                    }))
                    .filter(x => x.text.length > 0 && x.text.length < 100);
            });
            console.log('Menu items found:', JSON.stringify(menuItems, null, 2));
            
            // Try clicking "Recent posts" or "All posts" 
            const recentBtn = await page.locator('div[role="menuitem"]:has-text("Recent"), div[role="option"]:has-text("Recent"), span:has-text("Recent posts")').first();
            if (await recentBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
                console.log('Found "Recent" option, clicking...');
                await recentBtn.click();
                await page.waitForTimeout(5000);
            }
            
            await page.screenshot({ path: 'after_filter_select.png' });
        }
    } catch(e) {
        console.log('Filters button interaction failed:', e.message);
    }
    
    // Now check if recent posts are visible
    const text = await page.evaluate(() => document.body.innerText);
    console.log('Has "লক্ষীপুর":', text.includes('লক্ষীপুর') || text.includes('লক্ষ্মীপুর'));
    console.log('Has "সমাজসেবা":', text.includes('সমাজসেবা'));
    console.log('Text length:', text.length);
    
    fs.writeFileSync('filters_debug.txt', text);
    
    await page.waitForTimeout(3000);
    await browser.close();
}
testFiltersClick();
