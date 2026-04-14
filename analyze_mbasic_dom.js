require('dotenv').config();
const { chromium } = require('playwright-extra');
const stealth = require('puppeteer-extra-plugin-stealth')();
const fs = require('fs');

chromium.use(stealth);

async function analyzeMBasicDOM() {
    const browser = await chromium.launchPersistentContext(__dirname + '/user_data', { headless: true });
    const page = await browser.newPage();
    
    const mbasicUrl = 'https://mbasic.facebook.com/fahmid.islam.7509';
    console.log(`Navigating to ${mbasicUrl}...`);
    await page.goto(mbasicUrl);
    await page.waitForTimeout(5000);

    const domAnalysis = await page.evaluate(() => {
        // Try multiple possible selectors for mbasic stories
        const selectors = [
            'div.story_body_container',
            'article',
            'div[data-ft]',
            'div[id*="story"]',
            'div.bx',    // mbasic often uses short class names
            'div._55wo',  // another common mbasic class
            'section',
        ];
        
        const results = {};
        for (const sel of selectors) {
            const els = document.querySelectorAll(sel);
            results[sel] = {
                count: els.length,
                samples: Array.from(els).slice(0, 3).map(e => ({
                    id: e.id,
                    className: e.className,
                    tagName: e.tagName,
                    textSnippet: e.innerText.substring(0, 120).replace(/\n/g, ' ')
                }))
            };
        }
        
        // Also dump the raw HTML of the main content area
        const mainContent = document.querySelector('#structured_composer_async_container') || 
                           document.querySelector('#recent_capsule_container') ||
                           document.querySelector('#tlFeed') ||
                           document.querySelector('#timeline_tab_content') ||
                           document.querySelector('#profile_timeline_tab') ||
                           document.querySelector('div[data-referrer="timeline"]');
        
        results['_mainContentFound'] = !!mainContent;
        if (mainContent) {
            results['_mainContentId'] = mainContent.id;
            results['_mainContentClass'] = mainContent.className;
        }
        
        // Get all direct children of body to find the main content area
        const bodyChildren = Array.from(document.body.children).map(c => ({
            tag: c.tagName,
            id: c.id,
            className: c.className?.substring(0, 50),
            childCount: c.children.length
        }));
        results['_bodyChildren'] = bodyChildren;
        
        return results;
    });

    fs.writeFileSync('mbasic_dom_analysis.json', JSON.stringify(domAnalysis, null, 2));
    
    // Also get the raw HTML for deeper inspection
    const html = await page.content();
    fs.writeFileSync('mbasic_raw.html', html);
    
    console.log('Analysis complete.');
    console.log('Selectors found:', Object.keys(domAnalysis).filter(k => !k.startsWith('_')).map(k => `${k}: ${domAnalysis[k].count}`));
    
    await browser.close();
}
analyzeMBasicDOM();
