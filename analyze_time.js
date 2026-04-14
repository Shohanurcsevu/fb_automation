require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function analyzeTimeAndOrder() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    await page.goto(process.env.TARGET_PROFILE_URL);
    
    console.log('Scrolling for recent posts...');
    for(let i=0; i<8; i++) {
        await page.evaluate(() => window.scrollBy(0, 1500));
        await page.waitForTimeout(2000);
    }

    const report = await page.evaluate(() => {
        const results = [];
        const articles = Array.from(document.querySelectorAll('div[role="article"]'));
        
        articles.forEach((art, index) => {
            const label = art.getAttribute('aria-label') || "";
            // Find the time element - typically a link with a globe icon or specific time text
            const timeEl = art.querySelector('a[href*="posts"], a[href*="videos"], a[href*="photo"], a[href*="story"]');
            const timeText = timeEl ? timeEl.innerText : "UNKNOWN_TIME";
            
            const messageEl = art.querySelector('[data-ad-comet-preview="message"]');
            const body = messageEl ? messageEl.innerText : "NO_BODY";
            
            results.push({
                index,
                label,
                timeText,
                bodySnippet: body.substring(0, 100).replace(/\n/g, ' '),
                hasShare: !!art.querySelector('div[aria-label*="Share"], div[aria-label*="শেয়ার"]'),
                hasComment: !!art.querySelector('div[aria-label*="Comment"], div[aria-label*="মন্তব্য"]')
            });
        });

        return results;
    });

    fs.writeFileSync('time_analysis.json', JSON.stringify(report, null, 2));
    console.log(`Analyzed ${report.length} articles.`);
    await browser.close();
}
analyzeTimeAndOrder();
