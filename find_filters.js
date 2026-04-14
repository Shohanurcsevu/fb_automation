require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function findFilters() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    await page.goto(process.env.TARGET_PROFILE_URL);
    await page.waitForTimeout(10000);
    
    console.log('Searching for Filters button...');
    const buttons = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('div[role="button"], span')).map(b => ({
            text: b.innerText,
            role: b.getAttribute('role'),
            label: b.getAttribute('aria-label')
        })).filter(b => b.text && (b.text.includes('Filters') || b.text.includes('ফিল্টার')));
    });
    
    console.log('Found buttons:', buttons);
    
    if (buttons.length > 0) {
        console.log('Attempting to click first filter button...');
        await page.click(`div:has-text("${buttons[0].text}")`);
        await page.waitForTimeout(3000);
        await page.screenshot({ path: 'filter_menu.png' });
        
        const menuItems = await page.evaluate(() => {
            return Array.from(document.querySelectorAll('div[role="menuitem"], span')).map(m => m.innerText).filter(t => t);
        });
        console.log('Menu items:', menuItems);
    }

    await browser.close();
}
findFilters();
