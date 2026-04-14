require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function findSpecificPost() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    await page.goto(process.env.TARGET_PROFILE_URL);
    
    console.log('Searching for "লক্ষ্মীপুর" post...');
    
    // Slow deep scroll to ensure hydration
    for(let i=0; i<20; i++) {
        await page.evaluate(() => window.scrollBy(0, 1000));
        await page.waitForTimeout(2000);
        
        const found = await page.evaluate(() => {
            return document.body.innerText.includes('লক্ষ্মীপুর');
        });
        
        if (found) {
            console.log(`FOUND TARGET TEXT at scroll ${i}!`);
            const details = await page.evaluate(() => {
                const el = Array.from(document.querySelectorAll('*')).find(e => e.innerText && e.innerText.includes('লক্ষ্মীপুর') && e.children.length === 0);
                if (!el) return null;
                
                let current = el;
                const path = [];
                while(current && current !== document.body) {
                    path.push({
                        tag: current.tagName,
                        role: current.getAttribute('role'),
                        label: current.getAttribute('aria-label'),
                        innerTextSnippet: current.innerText.substring(0, 50)
                    });
                    current = current.parentElement;
                }
                return path;
            });
            fs.writeFileSync('found_post_path.json', JSON.stringify(details, null, 2));
            break;
        }
    }
    
    if (!fs.existsSync('found_post_path.json')) {
        console.log('STILL NOT FOUND. Dumping all innerText to full_body_debug.txt');
        const text = await page.evaluate(() => document.body.innerText);
        fs.writeFileSync('full_body_debug.txt', text);
    }

    await browser.close();
}
findSpecificPost();
