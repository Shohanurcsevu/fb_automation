const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const path = require('path');

// Use stealth plugin
chromium.use(stealth);

async function login() {
    console.log('--- FACEBOOK LOGIN SESSION (FIXED) ---');
    console.log('1. A browser window will open.');
    console.log('2. Please log in to your Facebook account manually.');
    console.log('3. After logging in, check that you can see the target profile.');
    console.log('4. Close the browser window when you are done.');
    
    const userDataDir = path.join(__dirname, 'user_data');
    
    // Launch persistent context with stealth
    const context = await chromium.launchPersistentContext(userDataDir, {
        headless: false,
        args: ['--disable-blink-features=AutomationControlled']
    });

    const page = await context.newPage();
    await page.goto('https://www.facebook.com');

    console.log('Waiting for you to finish and close the browser...');

    await new Promise(resolve => {
        context.on('close', () => {
            console.log('Browser closed. Session saved to ./user_data');
            resolve();
        });
    });
}

login().catch(err => console.error('Error during login:', err));
