require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const axios = require('axios');
const fs = require('fs');
const path = require('path');

chromium.use(stealth);

const DATA_FILE = path.join(__dirname, 'data.json');
const USER_DATA_DIR = path.join(__dirname, 'user_data');

// Load state
let state = { seenPosts: [] };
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
            parse_mode: 'HTML',
            disable_web_page_preview: false
        });
        console.log('Telegram alert sent!');
    } catch (error) {
        console.error('Error sending Telegram message:', error.response?.data || error.message);
    }
}

function escapeHTML(str) {
    if (!str) return "";
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function monitor() {
    // Use mbasic URL for chronological feed — no scrolling needed
    const profilePath = process.env.TARGET_PROFILE_URL
        .replace('https://www.facebook.com/', '')
        .replace('https://m.facebook.com/', '')
        .replace('https://mbasic.facebook.com/', '')
        .replace(/\/$/, '');
    
    const mbasicUrl = `https://mbasic.facebook.com/${profilePath}`;
    const desktopUrl = `https://www.facebook.com/${profilePath}`;
    const authorName = "নীল রহমান ধ্রুব";

    console.log(`[${new Date().toLocaleString()}] Scanning MBasic Feed: ${mbasicUrl}...`);
    
    if (!fs.existsSync(USER_DATA_DIR)) {
        console.error('ERROR: run "node login.js" first.');
        return;
    }

    const browser = await chromium.launchPersistentContext(USER_DATA_DIR, {
        headless: true,
        viewport: { width: 1280, height: 900 },
        args: ['--disable-blink-features=AutomationControlled']
    });

    const page = await browser.newPage();

    try {
        await page.goto(mbasicUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
        
        // MBasic loads content statically — just wait for render
        console.log('Waiting for MBasic page to render...');
        await page.waitForTimeout(8000);

        // Get full page text
        const fullText = await page.evaluate(() => document.body.innerText);
        console.log(`Page text length: ${fullText.length} chars`);

        // === EXTRACT POSTS using text parsing ===
        // Pattern in innerText:
        //   [Author Name]
        //   [scrambled timestamp chars on separate lines]
        //   ·
        //   [POST BODY]
        //   [reaction count]
        //   [comment count]
        
        const segments = fullText.split(authorName);
        const posts = [];
        
        for (let i = 1; i < segments.length; i++) {
            const seg = segments[i];
            
            // Find the "·" separator after the scrambled timestamp
            const dotIndex = seg.indexOf('·');
            if (dotIndex === -1 || dotIndex > 500) continue;
            
            // Extract post body after "·"
            const afterDot = seg.substring(dotIndex + 1).trim();
            const lines = afterDot.split('\n');
            const bodyLines = [];
            
            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                
                // Stop conditions — these mark end of the post body
                if (/^\d[\d,.]*[KkMm]?$/.test(trimmed)) break;       // reaction count: "581", "1.1K"
                if (trimmed === 'Facebook') break;
                if (trimmed.startsWith('Comment as')) break;
                if (trimmed.startsWith('View more')) break;
                if (trimmed === 'Like') break;
                if (trimmed === 'Reply') break;
                if (trimmed === 'Share') break;
                if (trimmed === 'Edited') break;
                if (/^\d+[hdwm]$/.test(trimmed)) break;              // time markers: "2d", "1h"
                if (trimmed === 'Other posts') break;                  // section header
                if (trimmed === 'Pinned post') break;                  // section header
                if (trimmed.startsWith('Author')) continue;            // skip "Author" label
                if (trimmed === 'Filters') continue;                   // skip UI elements
                if (trimmed === 'Posts') continue;
                
                bodyLines.push(trimmed);
            }
            
            const body = bodyLines.join('\n').trim();
            
            // Must be substantial and not UI noise
            if (body.length > 20 && !body.includes("content isn't available") && !body.includes("isn't available")) {
                // Dedup within this extraction
                const norm = body.replace(/\s+/g, ' ').substring(0, 80);
                const isDuplicate = posts.some(p => {
                    const pNorm = p.body.replace(/\s+/g, ' ').substring(0, 80);
                    return norm === pNorm || norm.includes(pNorm) || pNorm.includes(norm);
                });
                if (!isDuplicate) {
                    posts.push({ body });
                }
            }
        }

        console.log(`Identified ${posts.length} posts from MBasic feed.`);

        for (let i = 0; i < posts.length; i++) {
            const cleanBody = posts[i].body;
            console.log(`Post ${i + 1}: ${cleanBody.substring(0, 60).replace(/\n/g, ' ')}...`);

            const postId = Buffer.from(cleanBody.substring(0, 150)).toString('base64');

            if (!state.seenPosts.includes(postId)) {
                console.log('>>> NEW POST! Sending to Telegram...');
                
                let msg = `<b>📣 New Facebook Post:</b>\n\n`;
                msg += `${escapeHTML(cleanBody.substring(0, 3000))}\n\n`;
                msg += `🔗 <a href="${desktopUrl}">View on Facebook</a>`;

                await sendTelegram(msg);
                state.seenPosts.push(postId);
            }
        }

        // Keep state manageable
        if (state.seenPosts.length > 200) {
            state.seenPosts = state.seenPosts.slice(-100);
        }

        fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2));

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await browser.close();
        console.log('Session finished.');
    }
}

monitor();
