require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function debugTextParsing() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    const url = process.env.TARGET_PROFILE_URL.replace('m.facebook.com', 'www.facebook.com');
    
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    
    console.log('Scrolling 12 times...');
    for (let i = 0; i < 12; i++) {
        await page.evaluate(() => window.scrollBy(0, 1500));
        await page.waitForTimeout(1500);
    }
    await page.waitForTimeout(5000);

    const debug = await page.evaluate(() => {
        const authorName = "নীল রহমান ধ্রুব";
        const fullText = document.body.innerText;
        
        // Check if target posts exist in innerText at all
        const hasLakshmipur = fullText.includes('লক্ষীপুর');
        const hasSomajseba = fullText.includes('সমাজসেবা');
        
        // Count comet messages
        const cometCount = document.querySelectorAll('[data-ad-comet-preview="message"]').length;
        
        // Split and analyze segments
        const segments = fullText.split(authorName);
        const segmentAnalysis = segments.map((seg, i) => {
            const dotIndex = seg.indexOf('·');
            const afterDot = dotIndex > -1 ? seg.substring(dotIndex + 1).trim().substring(0, 100) : 'NO_DOT';
            return {
                index: i,
                length: seg.length,
                dotIndex,
                afterDotSnippet: afterDot,
                hasLakshmipur: seg.includes('লক্ষীপুর'),
                hasSomajseba: seg.includes('সমাজসেবা')
            };
        });
        
        return {
            fullTextLength: fullText.length,
            hasLakshmipur,
            hasSomajseba,
            cometCount,
            authorOccurrences: segments.length - 1,
            segments: segmentAnalysis
        };
    });

    fs.writeFileSync('text_parse_debug.json', JSON.stringify(debug, null, 2));
    console.log(`Full text length: ${debug.fullTextLength}`);
    console.log(`Has "লক্ষীপুর": ${debug.hasLakshmipur}`);
    console.log(`Has "সমাজসেবা": ${debug.hasSomajseba}`);
    console.log(`Comet message count: ${debug.cometCount}`);
    console.log(`Author occurrences: ${debug.authorOccurrences}`);
    
    await browser.close();
}
debugTextParsing();
