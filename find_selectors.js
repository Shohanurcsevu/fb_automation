require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function findSelectors() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    await page.goto(process.env.TARGET_PROFILE_URL);
    
    console.log('Scrolling for data...');
    for(let i=0; i<10; i++) {
        await page.evaluate(() => window.scrollBy(0, 1500));
        await page.waitForTimeout(3000);
    }

    const report = await page.evaluate(() => {
        const results = [];
        
        // Strategy A: Find by data-ad-comet-preview
        const messages = Array.from(document.querySelectorAll('[data-ad-comet-preview="message"]'));
        messages.forEach(m => {
            const art = m.closest('[role="article"]');
            results.push({
                type: 'comet-message',
                text: m.innerText.substring(0, 100),
                label: art ? art.getAttribute('aria-label') : 'NO_ARTICLE'
            });
        });

        // Strategy B: Find all articles and check buttons
        const articles = Array.from(document.querySelectorAll('div[role="article"]'));
        articles.forEach(art => {
            const text = art.innerText;
            const hasShare = !!art.querySelector('div[aria-label*="Share"], div[aria-label*="শেয়ার"]');
            const hasComment = !!art.querySelector('div[aria-label*="Comment"], div[aria-label*="মন্তব্য"]');
            const label = art.getAttribute('aria-label') || "";
            
            if (hasShare && hasComment) {
                results.push({
                    type: 'post-with-buttons',
                    text: text.substring(0, 100),
                    label: label
                });
            }
        });

        return results;
    });

    fs.writeFileSync('selector_test.json', JSON.stringify(report, null, 2));
    console.log(`Found ${report.length} potential matches.`);
    await browser.close();
}
findSelectors();
