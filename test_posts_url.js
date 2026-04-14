require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function testPostsUrl() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    
    // Try the /posts sub-url
    const postsUrl = process.env.TARGET_PROFILE_URL.replace(/\/$/, '') + '/posts';
    console.log(`Navigating to ${postsUrl}...`);
    
    await page.goto(postsUrl);
    await page.waitForTimeout(10000);
    
    // Scroll a bit
    for(let i=0; i<5; i++) {
        await page.evaluate(() => window.scrollBy(0, 1000));
        await page.waitForTimeout(2000);
    }

    const text = await page.evaluate(() => document.body.innerText);
    fs.writeFileSync('posts_url_debug.txt', text);
    
    const found = text.includes('লক্ষ্মীপুর');
    console.log(`Found target post text on /posts URL: ${found}`);
    
    await page.screenshot({ path: 'posts_url_screenshot.png' });
    await browser.close();
}
testPostsUrl();
