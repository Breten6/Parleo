const {chromium} = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}});
    page.setDefaultTimeout(9000);
    await page.goto('http://127.0.0.1:18766/');
    await page.fill('[name=name]', 'owner');
    await page.fill('[name=password]', 'disposable-test');
    await page.click('form button');
    await page.waitForFunction(() => document.querySelector('#scope')?.options.length > 1 && textbook.current());
    async function send(prompt) {
      const count = await page.locator('#thread .answer').count();
      await page.fill('#ask', prompt);
      await page.click('#submitChat');
      await page.waitForFunction(n => document.querySelectorAll('#thread .answer').length > n, count);
      return page.locator('#thread .answer').last().innerText();
    }
    await page.selectOption('#language', 'en');
    assert.match(await send('What tense is « nous habiterons »?'), /simple future/i);
    assert.match(await send('Correct: Nous lit vite.'), /Nous lisons vite/);
    const contrast = await send('Why?');
    assert.match(contrast, /je lis/);
    assert.match(contrast, /nous lisons/i);
    await page.selectOption('#language', 'zh-CN');
    assert.match(await send('« Elles voudraient »是什么时态？'), /条件式/);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({path: process.env.SHOTS + '/inflection.png'});
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
