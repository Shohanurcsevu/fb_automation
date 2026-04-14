require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Use stealth plugin
chromium.use(stealth);

const DATA_FILE = path.join(__dirname, 'data.json');
const USER_DATA_DIR = path.join(__dirname, 'user_data');

// Load state
let state = { seenPosts: [], seenComments: {} };
if (fs.existsSync(DATA_FILE)) {
    state = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

async function sendTelegram(message) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    const url = `https://api.telegram.org/bot${token}/sendMessage`;

    try {
        await axios.post(url, {
            chat_id: chatId,
            text: message,
            parse_mode: 'HTML'
        });
        console.log('Telegram alert sent!');
    } catch (error) {
        console.error('Error sending Telegram message:', error.response?.data || error.message);
    }
}

async function monitor() {
    console.log(`[${new Date().toLocaleString()}] Starting scan for ${process.env.TARGET_PROFILE_URL}...`);
    
    if (!fs.existsSync(USER_DATA_DIR)) {
        console.error('ERROR: No session found. Please run "node login.js" first.');
        return;
    }

    const browser = await chromium.launchPersistentContext(USER_DATA_DIR, {
        headless: true,
        args: ['--disable-blink-features=AutomationControlled']
    });

    const page = await browser.newPage();
    
    try {
        await page.goto(process.env.TARGET_PROFILE_URL, { 
            waitUntil: 'domcontentloaded', 
            timeout: 60000 
        });
        
        // Wait for page to settle slightly
        await page.waitForTimeout(10000);

        const posts = await page.locator('div[role="article"]').all();
        console.log(`Found ${posts.length} potential posts.`);

        for (let i = 0; i < Math.min(posts.length, 5); i++) {
            const post = posts[i];
            
            // 1. Try to find the specific Post Text container
            const messageEl = post.locator('[data-ad-comet-preview="message"], [data-ad-preview="message"], div[dir="auto"] >> nth=0');
            const postText = (await messageEl.count()) > 0 ? await messageEl.first().innerText() : "";

            if (!postText || postText.length < 5) continue;

            // 2. Try to find the post URL (usually in the timestamp link)
            const linkEl = post.locator('a[role="link"][tabindex="0"]').filter({ hasText: /([0-9]|hr|min|day)/ });
            let postLink = process.env.TARGET_PROFILE_URL;
            if (await linkEl.count() > 0) {
                const href = await linkEl.first().getAttribute('href');
                if (href) postLink = href.split('?')[0]; // Clean URL
            }

            // Unique ID based on sanitized post text
            const postId = Buffer.from(postText.substring(0, 50)).toString('base64');

            if (!state.seenPosts.includes(postId)) {
                console.log('NEW POST DETECTED!');
                
                // Escape HTML characters
                const escapedText = postText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

                let telegramMsg = `<b>📝 New Post:</b>\n\n`;
                telegramMsg += `${escapedText}\n\n`;
                telegramMsg += `🔗 <a href="${postLink}">View Post on Facebook</a>`;

                await sendTelegram(telegramMsg);
                state.seenPosts.push(postId);
            }
        }

        fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2));

    } catch (error) {
        console.error('Error during monitoring:', error);
    } finally {
        await browser.close();
        console.log('Monitoring session finished.');
    }
}

monitor();
