require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function testMBasicPagination() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    
    await page.goto('https://mbasic.facebook.com/fahmid.islam.7509', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(8000);

    // Check for "See more posts" or pagination links
    const pageInfo = await page.evaluate(() => {
        const text = document.body.innerText;
        const links = Array.from(document.querySelectorAll('a')).map(a => ({
            text: a.innerText.trim().substring(0, 80),
            href: a.href
        })).filter(l => l.text && (
            l.text.includes('more') || l.text.includes('See') || l.text.includes('Show') || 
            l.text.includes('আরো') || l.text.includes('next') || l.text.includes('পরবর্তী')
        ));
        
        return { textLength: text.length, paginationLinks: links };
    });
    
    console.log('Pagination links:', JSON.stringify(pageInfo.paginationLinks, null, 2));
    
    // Try scrolling a tiny bit to see if there's a "See more" button
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(3000);
    
    const bottomLinks = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('a')).map(a => ({
            text: a.innerText.trim().substring(0, 80),
            href: a.href
        })).filter(l => l.text.length > 2 && l.text.length < 50);
    });
    console.log('All bottom links:', JSON.stringify(bottomLinks.slice(-15), null, 2));
    
    await browser.close();
}
testMBasicPagination();
