const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const path = require('path');

chromium.use(stealth);

async function login() {
    console.log('--- FACEBOOK DESKTOP LOGIN ---');
    console.log('1. A desktop browser window will open.');
    console.log('2. Log in to your Facebook account.');
    console.log('3. Close the window when you see your Home Feed.');
    
    const userDataDir = path.join(__dirname, 'user_data');
    
    const context = await chromium.launchPersistentContext(userDataDir, {
        headless: false,
        viewport: { width: 1280, height: 720 },
        args: ['--disable-blink-features=AutomationControlled']
    });

    const page = await context.newPage();
    await page.goto('https://www.facebook.com');

    console.log('Waiting for browser to close...');

    await new Promise(resolve => {
        context.on('close', () => {
            console.log('Session saved for www.facebook.com!');
            resolve();
        });
    });
}

login().catch(err => console.error(err));
