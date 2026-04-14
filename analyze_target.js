require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function analyzeTargetPosts() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    await page.goto(process.env.TARGET_PROFILE_URL);
    
    console.log('Scrolling to find target posts...');
    for(let i=0; i<5; i++) {
        await page.evaluate(() => window.scrollBy(0, 1000));
        await page.waitForTimeout(2000);
    }

    const targetText = "লক্ষ্মীপুর পল্লী বিদ্যুৎ";
    
    const analysis = await page.evaluate((text) => {
        const results = [];
        const elements = Array.from(document.querySelectorAll('*'));
        const matches = elements.filter(el => el.innerText && el.innerText.includes(text) && el.children.length === 0);
        
        matches.forEach(m => {
            let current = m;
            const path = [];
            while(current && current !== document.body) {
                path.push({
                    tag: current.tagName,
                    role: current.getAttribute('role'),
                    label: current.getAttribute('aria-label'),
                    classList: Array.from(current.classList),
                    id: current.id,
                    dataAttributes: Object.keys(current.dataset)
                });
                current = current.parentElement;
            }
            results.push({ text: m.innerText, path });
        });
        return results;
    }, targetText);

    fs.writeFileSync('target_analysis.json', JSON.stringify(analysis, null, 2));
    console.log(`Analyzed ${analysis.length} occurrences.`);
    await browser.close();
}
analyzeTargetPosts();
