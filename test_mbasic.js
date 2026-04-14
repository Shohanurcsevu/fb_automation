require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function testMBasic() {
    // We might need to handle login for mbasic specifically if the desktop cookies don't carry over well, 
    // but usually they do in the same context.
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    
    // Convert desktop profile URL to mbasic
    const mbasicUrl = 'https://mbasic.facebook.com/fahmid.islam.7509';
    console.log(`Navigating to ${mbasicUrl}...`);
    
    await page.goto(mbasicUrl);
    await page.waitForTimeout(5000);
    
    const text = await page.evaluate(() => document.body.innerText);
    fs.writeFileSync('mbasic_debug.txt', text);
    
    const posts = await page.evaluate(() => {
        // In mbasic, posts are often in div#static_templates or inside a specific story container
        return Array.from(document.querySelectorAll('div[id^="sub_story_"], div[role="article"], div.story_body_container'))
            .map(d => d.innerText.substring(0, 200).replace(/\n/g, ' '));
    });
    
    console.log('MBasic Post Excerpts:', posts);
    console.log('Found "লক্ষ্মীপুর":', text.includes('লক্ষ্মীপুর'));
    
    await page.screenshot({ path: 'mbasic_screenshot.png' });
    await browser.close();
}
testMBasic();
