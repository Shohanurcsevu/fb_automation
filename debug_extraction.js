require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function debugExtraction() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    await page.goto(process.env.TARGET_PROFILE_URL);
    await page.reload({ waitUntil: 'domcontentloaded' });
    
    console.log('Scrolling...');
    for(let i=0; i<8; i++) {
        await page.evaluate(() => window.scrollBy(0, 1000));
        await page.waitForTimeout(2000);
    }

    const debugData = await page.evaluate(() => {
        const authorName = "নীল রহমান ধ্রুব";
        const articles = Array.from(document.querySelectorAll('[role="article"]'));
        
        return articles.map((article, i) => {
            const label = article.getAttribute('aria-label') || "";
            const artText = article.innerText;
            const messageEl = article.querySelector('[data-ad-comet-preview="message"]');
            
            return {
                index: i,
                label,
                textSnippet: artText.substring(0, 100).replace(/\n/g, ' '),
                hasMessageEl: !!messageEl,
                includesAuthor: artText.includes(authorName),
                isComment: /Comment|Reply|মন্তব্য|প্রতিউত্তর/i.test(label)
            };
        });
    });

    fs.writeFileSync('extraction_debug.json', JSON.stringify(debugData, null, 2));
    console.log(`Debugged ${debugData.length} articles.`);
    await browser.close();
}
debugExtraction();
