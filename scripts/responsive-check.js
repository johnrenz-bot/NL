/* Temporary CDP responsive measurement. Deleted after verification. */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9227;
const ROOT = path.resolve(__dirname, '..');
const targetUrl = process.argv[2] || 'http://localhost:3010/playground';
const width = Number(process.argv[3] || 390);
const height = Number(process.argv[4] || 844);
const shotName = process.argv[5] || '';
const action = process.argv[6] || '';
const viewportOnly = process.argv[7] === 'viewport';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const profile = path.join(ROOT, '.tmp', `cdp-profile-${width}-${Date.now()}`);
  const chrome = spawn(
    CHROME,
    [
      '--headless',
      '--disable-gpu',
      '--no-first-run',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  try {
    let targets = null;
    for (let attempt = 0; attempt < 80; attempt += 1) {
      try {
        const response = await fetch(`http://127.0.0.1:${PORT}/json/list`);
        targets = await response.json();
        if (targets.length) break;
      } catch {}
      await sleep(250);
    }
    if (!targets) throw new Error('Chrome debugging endpoint never became ready');

    const page = targets.find((target) => target.type === 'page');
    if (!page) throw new Error('No page target');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let nextId = 1;
    const pending = new Map();
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        const { resolve, reject } = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) reject(new Error(JSON.stringify(message.error)));
        else resolve(message.result);
      }
    };

    const send = (method, params = {}) => {
      const id = nextId++;
      ws.send(JSON.stringify({ id, method, params }));
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    };

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send('Page.navigate', { url: targetUrl });

    for (let attempt = 0; attempt < 80; attempt += 1) {
      const { result } = await send('Runtime.evaluate', {
        expression: 'document.readyState',
        returnByValue: true,
      });
      if (result.value === 'complete') break;
      await sleep(200);
    }
    await sleep(3000);

    if (action) {
      const actionExpression = `(async () => {
        const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        const buttons = () => [...document.querySelectorAll('button')];
        if (${JSON.stringify(action)} === 'play-expert') {
          buttons().find((b) => (b.getAttribute('aria-label') || '').startsWith('Expert difficulty'))?.click();
          await sleep(350);
          buttons().find((b) => b.textContent.trim().toUpperCase() === 'DEAL THE CARDS')?.click();
          await sleep(1100);
          document.getElementById('flip-match')?.scrollIntoView({ block: 'start' });
          await sleep(350);
        }
        if (${JSON.stringify(action)} === 'scoreboard') {
          [...document.querySelectorAll('section')].find((section) => (section.innerText || '').includes('THE SCOREBOARD'))?.scrollIntoView({ block: 'start' });
          await sleep(350);
        }
        return true;
      })()`;
      await send('Runtime.evaluate', {
        expression: actionExpression,
        awaitPromise: true,
        returnByValue: true,
      });
    }

    const { result } = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const vw = window.innerWidth;
        const scoreboard = [...document.querySelectorAll('section')].find((section) =>
          (section.innerText || '').toUpperCase().includes('THE SCOREBOARD')
        );
        const report = [];
        if (scoreboard) {
          for (const el of scoreboard.querySelectorAll('*')) {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.right > vw + 1) {
              const cls = el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className;
              const style = getComputedStyle(el);
              report.push({
                tag: el.tagName,
                cls: String(cls || '').slice(0, 120),
                left: Math.round(r.left),
                right: Math.round(r.right),
                width: Math.round(r.width),
                scrollWidth: el.scrollWidth,
                clientWidth: el.clientWidth,
                minWidth: style.minWidth,
                whiteSpace: style.whiteSpace,
                text: (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 50),
              });
            }
          }
        }
        const header = document.querySelector('header > div');
        const headerItems = header
          ? [...header.querySelectorAll('a, button, nav, div')]
              .filter((el) => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0 && r.right > vw - 30;
              })
              .map((el) => {
                const r = el.getBoundingClientRect();
                const cls = el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className;
                return {
                  tag: el.tagName,
                  cls: String(cls || '').slice(0, 90),
                  left: Math.round(r.left),
                  right: Math.round(r.right),
                  width: Math.round(r.width),
                  label: (el.getAttribute('aria-label') || el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 40),
                };
              })
              .slice(0, 25)
          : [];
        return {
          vw,
          scrollWidth: document.documentElement.scrollWidth,
          bodyScrollWidth: document.body.scrollWidth,
          headerWidth: header ? Math.round(header.getBoundingClientRect().width) : null,
          headerItems,
          scoreboardWidth: scoreboard ? Math.round(scoreboard.getBoundingClientRect().width) : null,
          bootVisible: Boolean(document.querySelector('.nathlee-boot')),
          scoreboardOverflow: report.slice(0, 50),
        };
      })()`,
    });

    console.log(JSON.stringify(result.value, null, 2));

    if (shotName) {
      const capture = await send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: !viewportOnly,
      });
      const output = path.join(ROOT, '.tmp', 'shots', shotName);
      fs.mkdirSync(path.dirname(output), { recursive: true });
      fs.writeFileSync(output, Buffer.from(capture.data, 'base64'));
      console.log(`screenshot: ${output}`);
    }

    ws.close();
  } finally {
    chrome.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
