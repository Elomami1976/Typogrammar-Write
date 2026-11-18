const puppeteer = require('puppeteer-core');
const fs = require('fs'), path = require('path');
const [,, mode] = process.argv; // "stills" or "all"
(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: 'new', args: ['--allow-file-access-from-files', '--hide-scrollbars'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1.5 });
  await page.goto('file:///' + path.join(__dirname, 'scene.html').replace(/\\/g, '/'), { waitUntil: 'load' });
  const out = path.join(__dirname, mode === 'stills' ? 'stills' : 'frames');
  fs.mkdirSync(out, { recursive: true });
  const FPS = 30, dur = await page.evaluate(() => window.DUR);
  const times = mode === 'stills' ? [1.5, 7, 11.5, 12.8, 15.1, 18.4, 20, 24]
                                  : Array.from({ length: dur * FPS }, (_, i) => i / FPS);
  for (let i = 0; i < times.length; i++) {
    await page.evaluate(t => render(t), times[i]);
    const name = mode === 'stills' ? `t${times[i]}.png` : `f${String(i).padStart(5, '0')}.png`;
    await page.screenshot({ path: path.join(out, name) });
  }
  await browser.close();
})();
