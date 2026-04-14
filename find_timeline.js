require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function findRecentTimeline() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    await page.goto(process.env.TARGET_PROFILE_URL);
    
    console.log('Aggressive scrolling for Recent Timeline...');
    for(let i=0; i<15; i++) {
        await page.evaluate(() => window.scrollBy(0, 1500));
        await page.waitForTimeout(1000);
    }

    const report = await page.evaluate(() => {
        const results = [];
        // Look for the "Other posts" or "Posts" header
        const headers = Array.from(document.querySelectorAll('h2, h3, span')).filter(h => 
            h.innerText.includes('Other posts') || h.innerText.includes('অন্যান্য পোস্ট') || h.innerText.includes('Posts')
        );
        
        // Find all articles and their text to see if we reached 1h/3h
        const articles = Array.from(document.querySelectorAll('div[role="article"]'));
        
        return {
            headerFound: headers.length > 0,
            headerText: headers.map(h => h.innerText),
            articleCount: articles.length,
            sampleContents: articles.slice(-5).map(a => a.innerText.substring(0, 100))
        };
    });

    fs.writeFileSync('timeline_search.json', JSON.stringify(report, null, 2));
    console.log('Search complete.');
    await browser.close();
}
findRecentTimeline();
