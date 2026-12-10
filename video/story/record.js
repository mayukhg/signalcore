// Records the one-story demo (top theme as scored -> what the skeptic caught -> it drops -> the decision) from the real app (replay mode).
// DEMO_CUT=90 (default) or 120; the 120 cut adds the skeptic's checked rows and the blocked theme's maths.
// Scenes are paced by timing.json (written by synth.py); spotlight boxes name each element as it is discussed.
//   node video/demo90/record.js <outdir> [baseUrl]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2];
const BASE = process.argv[3] || 'http://localhost:8000/';
const CUT = process.env.DEMO_CUT || '90';
const TIMING = JSON.parse(fs.readFileSync(process.env.DEMO_TIMING || path.join(__dirname, `timing-${CUT}.json`)));
const T = Object.fromEntries(TIMING.map(s => [s.id, s]));
const END_HOLD = 1.8;
fs.mkdirSync(path.join(OUT, 'frames'), { recursive: true });

// Cursor + spotlight overlay, injected into every page.
const OVERLAY = `
(() => {
  if (window.__ov) return; window.__ov = 1;
  const add = () => {
    const c = document.createElement('div'); c.id = '__c';
    c.style.cssText = 'position:fixed;left:0;top:0;width:22px;height:22px;margin:-3px 0 0 -3px;z-index:2147483647;pointer-events:none';
    c.innerHTML = '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2 L3 18 L7.5 13.8 L10.5 20 L13 18.8 L10.2 12.8 L16 12.8 Z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
    addEventListener('mousemove', e => { c.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; }, true);
    addEventListener('mousedown', e => {
      const r = document.createElement('div');
      r.style.cssText = 'position:fixed;z-index:2147483646;pointer-events:none;border-radius:50%;border:3px solid #45C1E6;left:' + (e.clientX - 18) + 'px;top:' + (e.clientY - 18) + 'px;width:36px;height:36px;opacity:.9;transition:all .45s ease-out';
      document.documentElement.appendChild(r);
      requestAnimationFrame(() => { r.style.transform = 'scale(1.8)'; r.style.opacity = '0'; });
      setTimeout(() => r.remove(), 500);
    }, true);

    const s = document.createElement('div'); s.id = '__spot';
    s.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483640;pointer-events:none;opacity:0;border:2px solid #45C1E6;border-radius:12px;' +
      'box-shadow:0 0 0 9999px rgba(4,6,10,.46),0 0 26px rgba(69,193,230,.55);transition:left .55s cubic-bezier(.4,0,.2,1),top .55s cubic-bezier(.4,0,.2,1),width .55s cubic-bezier(.4,0,.2,1),height .55s cubic-bezier(.4,0,.2,1),opacity .4s';
    const l = document.createElement('div');
    l.style.cssText = 'position:absolute;left:-2px;bottom:calc(100% + 8px);white-space:nowrap;background:#45C1E6;color:#071018;font:600 13px/1 "IBM Plex Sans",sans-serif;padding:6px 10px;border-radius:6px;letter-spacing:.01em;transition:opacity .3s';
    s.appendChild(l); document.documentElement.appendChild(s);
    let spec = null, jump = false;
    const els = sp => [].concat(sp).flatMap(t => typeof t === 'string' ? [...document.querySelectorAll(t)].slice(0, 1)
      : [...document.querySelectorAll(t.sel)].filter(e => e.textContent.includes(t.text)).slice(0, 1));
    window.__spot = (targets, label) => {
      spec = targets;
      if (!targets) { s.style.opacity = '0'; return; }
      if (s.style.opacity !== '1') jump = true;   // appearing: place it at once instead of sliding from its old spot
      l.textContent = label || ''; l.style.opacity = label ? '1' : '0'; s.style.opacity = '1';
    };
    const tick = () => {
      if (spec) {
        const rs = els(spec).map(e => e.getBoundingClientRect());
        if (rs.length) {
          const x0 = Math.min(...rs.map(r => r.left)) - 6, y0 = Math.min(...rs.map(r => r.top)) - 6;
          const x1 = Math.max(...rs.map(r => r.right)) + 6, y1 = Math.max(...rs.map(r => r.bottom)) + 6;
          if (jump) { const tr = s.style.transition; s.style.transition = 'opacity .4s'; s.style.left = x0 + 'px'; s.style.top = y0 + 'px'; s.style.width = (x1 - x0) + 'px'; s.style.height = (y1 - y0) + 'px'; s.offsetWidth; s.style.transition = tr; jump = false; }
          s.style.left = x0 + 'px'; s.style.top = y0 + 'px'; s.style.width = (x1 - x0) + 'px'; s.style.height = (y1 - y0) + 'px';
          // keep the label on screen: flip below the box when there is no room above
          if (y0 < 40) { l.style.bottom = ''; l.style.top = 'calc(100% + 8px)'; } else { l.style.top = ''; l.style.bottom = 'calc(100% + 8px)'; }
          if (x0 + 420 > innerWidth) { l.style.left = ''; l.style.right = '-2px'; } else { l.style.right = ''; l.style.left = '-2px'; }
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', add) : add();
})();`;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25 });
  await ctx.addInitScript(OVERLAY);
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let mx = 900, my = 500;
  async function moveTo(x, y, ms = 700) {
    const steps = Math.max(8, Math.round(ms / 16));
    for (let i = 1; i <= steps; i++) { const k = i / steps, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; await page.mouse.move(mx + (x - mx) * e, my + (y - my) * e); await sleep(ms / steps); }
    mx = x; my = y;
  }
  async function box(sel) { const el = await page.waitForSelector(sel, { timeout: 15000 }); return el.boundingBox(); }
  async function hover(sel, ms = 700, dx = .5, dy = .5) { const b = await box(sel); await moveTo(b.x + b.width * dx, b.y + b.height * dy, ms); return b; }
  async function click(sel, ms = 700) { await hover(sel, ms); await sleep(120); await page.mouse.down(); await sleep(80); await page.mouse.up(); await sleep(200); }
  async function scrollTo(y, ms = 1200) {
    await page.evaluate(([y, ms]) => new Promise(res => { const s = scrollY, t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; scrollTo(0, s + (y - s) * e); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); }), [y, ms]);
  }
  async function scrollToEl(sel, offset = 90, ms = 1200) { const y = await page.evaluate(([s, o]) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY - o : 0; }, [sel, offset]); await scrollTo(y, ms); }
  async function scrollInside(sel, top, ms = 1200) {
    await page.evaluate(([s, top, ms]) => new Promise(res => { const el = document.querySelector(s); const s0 = el.scrollTop, t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; el.scrollTop = s0 + (top - s0) * e; k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); }), [sel, top, ms]);
  }
  const spot = (targets, label) => page.evaluate(([t, l]) => window.__spot(t, l), [targets, label || '']);

  // scene runner: `at(i, frac)` waits until line i of the scene is `frac` of the way through
  let sceneT0 = 0, cur = null;
  const at = async (i, frac = 0) => { const ln = cur.lines[i]; const t = ln.start + (ln.end - ln.start) * frac; const left = sceneT0 + t * 1000 - Date.now(); if (left > 0) await sleep(left); };
  const marks = [];
  async function scene(id, fn) {
    cur = T[id]; sceneT0 = Date.now(); marks.push({ id, t: sceneT0 / 1000 });
    console.log('scene', id, cur.dur);
    await fn();
    const left = cur.dur * 1000 - (Date.now() - sceneT0);
    if (left > 0) await sleep(left); else console.log('  overran by', -left, 'ms');
  }

  await page.goto(BASE + '#prioritize');
  await page.waitForSelector('#matrix svg'); await page.click('tr[data-id="TH-14"]'); await page.evaluate(() => { scrollTo(0, 0); document.querySelector('#detail').scrollTop = 0; }); await page.waitForTimeout(2500);
  await page.mouse.move(mx, my);
  const cdp = await ctx.newCDPSession(page);
  const frames = []; let n = 0;
  cdp.on('Page.screencastFrame', async f => {
    const file = `f${String(++n).padStart(6, '0')}.jpg`;
    fs.writeFileSync(path.join(OUT, 'frames', file), Buffer.from(f.data, 'base64'));
    frames.push({ file, t: f.metadata.timestamp });
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {}
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  await sleep(400);

  // keep the frame alive (screencast only emits on change): a 1px invisible ticker
  await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;z-index:2147483647;pointer-events:none'; document.documentElement.appendChild(d); let k = 0; setInterval(() => { d.style.background = (k ^= 1) ? 'rgba(10,13,18,.01)' : 'rgba(10,13,18,.02)'; }, 33); });


  // scroll the detail panel so `sel` sits `off` px below its top
  async function inside(sel, off = 60, ms = 900) {
    const top = await page.evaluate(([s, o]) => { const d = document.querySelector('#detail'), e = d.querySelector(s) || [...d.querySelectorAll('.callout')].find(c => c.textContent.includes(s)); return e.getBoundingClientRect().top - d.getBoundingClientRect().top + d.scrollTop - o; }, [sel, off]);
    await scrollInside('#detail', Math.max(0, top), ms);
  }
  const SKEP = { sel: '#detail .callout', text: 'Skeptic Agent' };
  const tableY = async () => page.evaluate(() => { const t = [...document.querySelectorAll('[data-view="prioritize"] .panel h2')].find(h => h.textContent.includes('Backlog')); return t.getBoundingClientRect().top + scrollY - 100; });

  await scene('setup', async () => {
    await at(0, 0.0); await spot('#demobar', 'Demo tenant · fictional company · made-up data'); await hover('#demobar', 1000, .5, .5);
    await at(1, 0.0); await spot('[data-view="prioritize"] .viewhead', 'Ranks what to build next'); await hover('[data-view="prioritize"] h1', 900, .4, .5);
  });

  await scene('top', async () => {
    await spot(null); await scrollTo(await tableY(), 1100);
    await spot('tr[data-id="TH-14"]', '#1 as scored · TH-14'); await hover('tr[data-id="TH-14"] td:nth-child(2)', 800, .3, .5);
    await at(0, 0.6); await spot(['#detail .eyebrow', '#detail h2'], 'Patch policies stop after OS upgrades'); await hover('#detail h2', 900, .4, .5);
    await at(1, 0.0); await inside('.pillars', 120); await spot(['#detail .pillar.p-say', '#detail .pillar.p-do'], 'Say: tickets + advisory board · Do: usage falling'); await hover('#detail .pillar.p-do', 800, .5, .5);
  });

  await scene('skeptic', async () => {
    await spot({ sel: '#detail .pillar.p-pay dt', text: '$ influenced' }, '$9M tied to it, on paper'); await hover('#detail .pillar.p-pay', 800, .5, .25);
    await at(1, 0.0); await inside('Skeptic Agent', 160); await spot(SKEP, 'Skeptic Agent audits every theme');
    await at(1, 0.4); await inside('#paysplit', 120); await spot('#paysplit', 'Complaining accounts: $0.7M · the rest never raised it'); await hover('#paysplit', 800, .4, .5);
  });

  if (T.rows) await scene('rows', async () => {
    await inside('Skeptic Agent', 160); await spot(SKEP, 'Its questions and cited rows');
    const sum = await page.evaluate(() => { const c = [...document.querySelectorAll('#detail .callout')].find(c => c.textContent.includes('Skeptic Agent')); const s = c.querySelector('summary'); const r = s.getBoundingClientRect(); return { x: r.left + 60, y: r.top + r.height / 2 }; });
    await moveTo(sum.x, sum.y, 800); await page.mouse.down(); await sleep(80); await page.mouse.up(); await sleep(400);
    await inside('Skeptic Agent', 40, 1200);
    await at(1, 0.0); await spot(SKEP, 'It can only lower confidence, never raise it');
  });

  await scene('drop', async () => {
    await spot(null); await page.evaluate(() => { const d = [...document.querySelectorAll('#detail details[open]')]; d.forEach(x => x.open = false); });
    await scrollInside('#detail', 0, 900);
    await spot('#tworank', 'Quiet accounts at 25%: patching drops #1 → #4'); await hover('#tworank .q', 900, .3, .5);
    await at(0, 0.75); await spot('tr[data-id="TH-14"] td:nth-child(9)', 'Rank, quiet at 25%: #4'); await hover('tr[data-id="TH-14"] td:nth-child(9)', 800, .5, .5);
  });

  await scene('decision', async () => {
    await spot('tr[data-id="TH-04"]', 'Workday sync: #1 at 25% · 5 weeks · not blocked'); await hover('tr[data-id="TH-04"] td:nth-child(2)', 800, .3, .5);
    await at(0, 0.45); await click('tr[data-id="TH-04"] td:nth-child(2)', 600); await page.evaluate(() => { document.querySelector('#detail').scrollTop = 0; }); await sleep(300);
    await spot('#detail .chain', 'Strong evidence · 5 weeks to deliver · nothing blocking'); await hover('#detail .chain .n.weeks', 700, .5, .5);
    await at(1, 0.0); await spot('tr[data-id="TH-14"]', 'Check the quiet accounts before patching'); await hover('tr[data-id="TH-14"] td:nth-child(2)', 900, .3, .5);
  });

  if (T.unblock) await scene('unblock', async () => {
    await click('tr[data-id="TH-02"] td:nth-child(2)', 700); await page.evaluate(() => { document.querySelector('#detail').scrollTop = 0; }); await sleep(300);
    await spot('#detail .chain', 'TH-02 · AI agent permissions: 10 build + 13 blocked weeks'); await hover('#detail .chain .n.weeks', 700, .5, .5);
    await at(1, 0.0); await spot('#ifunblocked', 'Unblocked: #1'); await hover('#ifunblocked', 700, .5, .5);
    await at(1, 0.45);
    await page.evaluate(() => { const h = [...document.querySelectorAll('#detail h3')].find(h => h.textContent.includes('Delivery dependencies')); h.id = '__deps'; h.nextElementSibling.id = '__path'; });
    await inside('#__deps', 120); await spot(['#__deps', '#__path'], 'Blocked by the policy engine (SSO-88) → ACL API (DIR-41)'); await hover('#__path', 800, .3, .5);
  });

  await scene('close', async () => {
    await spot(null); await moveTo(1440, 800, 1200);
  });

  marks.push({ id: 'hold', t: Date.now() / 1000 });
  await sleep(END_HOLD * 1000);
  marks.push({ id: 'end', t: Date.now() / 1000 });
  await cdp.send('Page.stopScreencast');
  await sleep(300);
  fs.writeFileSync(path.join(OUT, 'timeline.json'), JSON.stringify({ frames, marks }, null, 0));
  console.log('frames', frames.length, 'errors', JSON.stringify(errors));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
