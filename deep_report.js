require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function deepDive() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    await page.goto(process.env.TARGET_PROFILE_URL);
    
    console.log('Scrolling deep...');
    for(let i=0; i<8; i++) {
        await page.evaluate(() => window.scrollBy(0, 1500));
        await page.waitForTimeout(2000);
    }

    const report = await page.evaluate(() => {
        const articles = Array.from(document.querySelectorAll('div[role="article"]'));
        return articles.map((art, index) => {
            const text = art.innerText;
            const label = art.getAttribute('aria-label') || "";
            const isNested = !!art.parentElement.closest('[role="article"]');
            
            // Look for specific post buttons
            const hasShare = text.includes('Share') || !!art.querySelector('div[aria-label*="Share"], div[aria-label*="শেয়ার"]');
            const hasCommentButton = text.includes('Comment') || !!art.querySelector('div[aria-label*="Comment"], div[aria-label*="মন্তব্য"]');
            const hasReply = text.includes('Reply') || !!art.querySelector('div[aria-label*="Reply"], div[aria-label*="প্রতিউত্তর"]');
            
            return {
                index,
                label,
                isNested,
                textLength: text.length,
                hasShare,
                hasCommentButton,
                hasReply,
                snippet: text.substring(0, 200).replace(/\n/g, ' ')
            };
        });
    });

    fs.writeFileSync('deep_report.json', JSON.stringify(report, null, 2));
    console.log(`Generated report for ${report.length} articles.`);
    await browser.close();
}
deepDive();
