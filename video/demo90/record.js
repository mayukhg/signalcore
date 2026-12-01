// Records the 90-second "bottom-up backlog -> C-suite portfolio health" demo from the real app (replay mode).
// Scenes are paced by timing.json (written by synth.py); spotlight boxes name each element as it is discussed.
//   node video/demo90/record.js <outdir> [baseUrl]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2];
const BASE = process.argv[3] || 'http://localhost:8000/';
const TIMING = JSON.parse(fs.readFileSync(process.env.DEMO_TIMING || path.join(__dirname, 'timing.json')));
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
  await page.waitForSelector('#matrix svg'); await page.waitForTimeout(2500);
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

  await scene('intro', async () => {
    await at(0, 0.05); await spot('.brand', 'SignalCore · clean-room prototype');
    await at(0, 0.55); await spot('#runinfo', 'Synthetic tenant: 1,421 voices · 336K events · 570 deals'); await hover('#runinfo', 900, .3, .5);
    await at(1, 0.0); await spot('nav.tabs a[href="#prioritize"]', 'Bottom-up: the PM backlog'); await hover('nav.tabs a[href="#prioritize"]', 900);
    await at(1, 0.5); await spot('nav.tabs a[href="#executive"]', 'Top-down: C-suite portfolio health'); await hover('nav.tabs a[href="#executive"]', 900);
    await at(1, 0.8); await spot('[data-view="prioritize"] h1', 'What to build next, and why'); await hover('[data-view="prioritize"] h1', 600, .3, .5);
  });

  await scene('kpis', async () => {
    const k = i => `[data-view="prioritize"] .kpis .kpi:nth-child(${i})`;
    await spot(k(1), 'Themes scored'); await hover(k(1), 800, .4, .45);
    await at(1, 0.0); await spot(k(2), 'Cost of Delay, before confidence'); await hover(k(2), 800, .4, .45);
    await at(1, 0.5); await spot(k(3), 'What the evidence actually supports'); await hover(k(3), 800, .4, .45);
    await at(1, 0.88); await spot([k(4), k(5), k(6)], 'Do now · Validate fast · Blocked by other teams');
  });

  await scene('matrix', async () => {
    await spot(null); await scrollToEl('#matrix', 150, 900);
    await spot('#matrix svg', 'Evidence Score (x) × Cost of Delay per week (y)');
    const b = await box('#matrix svg');
    await moveTo(b.x + b.width * .5, b.y + b.height * .93, 700); await moveTo(b.x + b.width * .08, b.y + b.height * .5, 800);
    await at(1, 0.0); await spot('#matrix svg > rect:nth-of-type(1)', 'DO NOW: strong evidence, high cost'); await moveTo(b.x + b.width * .82, b.y + b.height * .2, 800);
    await at(1, 0.4); await spot('#matrix svg > rect:nth-of-type(2)', 'VALIDATE FAST: high cost, weak evidence'); await moveTo(b.x + b.width * .35, b.y + b.height * .2, 800);
  });

  await scene('detail', async () => {
    await hover('#matrix .bub[data-id="TH-14"]', 700); await sleep(100);
    await page.mouse.down(); await sleep(80); await page.mouse.up(); await sleep(300);
    await spot(['#detail .eyebrow', '#detail h2'], 'Rank #1 · TH-14 · silent churn risk'); await hover('#detail h2', 800, .4, .5);
    await at(1, 0.0); await spot(['#detail .chain .n:nth-child(1)', '#detail .chain .n:nth-child(3)'], 'Evidence × Cost of Delay'); await hover('#detail .chain .n:nth-child(3)', 700);
    await at(1, 0.38); await spot('#detail .chain .n:nth-child(5)', 'Confidence-adjusted CoD'); await hover('#detail .chain .n:nth-child(5)', 600);
    await at(1, 0.65); await spot('#detail .chain .n:nth-child(7)', '4 weeks build + 4 weeks blocked'); await hover('#detail .chain .n:nth-child(7)', 600);
    await at(2, 0.0); await spot('#detail .chain .n.final', 'CD3 → rank #1'); await hover('#detail .chain .n.final', 600);
    await at(2, 0.42);
    const py = await page.evaluate(() => { const d = document.querySelector('#detail'), p = d.querySelector('.pillars'); return p.offsetTop - 210; });
    await spot('#detail .pillars', 'Say · Do · Pay triangulation'); await scrollInside('#detail', Math.max(0, py), 900); await hover('#detail .pillars', 700, .5, .4);
  });

  await scene('bridge', async () => {
    await spot('nav.tabs a[href="#executive"]', 'Executive · Portfolio health'); await hover('nav.tabs a[href="#executive"]', 1000);
    await sleep(250);
    await page.evaluate(() => { const m = document.querySelector('#main'); m.style.transition = 'opacity .38s ease, transform .38s ease'; m.style.transformOrigin = '50% 0'; m.style.opacity = '0'; m.style.transform = 'scale(.985)'; });
    await sleep(400);
    await spot(null);
    await page.mouse.down(); await sleep(80); await page.mouse.up();
    await page.waitForSelector('[data-view="executive"] .lc'); await page.evaluate(() => scrollTo(0, 0));
    await sleep(120);
    await page.evaluate(() => { const m = document.querySelector('#main'); m.style.transition = 'opacity .55s ease, transform .55s ease'; m.style.opacity = '1'; m.style.transform = 'none'; });
    await sleep(600);
    await page.evaluate(() => { const m = document.querySelector('#main'); m.style.transition = ''; m.style.transform = ''; });
  });

  await scene('health', async () => {
    const k = i => `[data-view="executive"] .kpis .kpi:nth-child(${i})`;
    await spot(k(1), 'Customer ARR'); await hover(k(1), 800, .4, .45);
    await at(0, 0.5); await spot(k(2), 'The same $540K adjusted Cost of Delay'); await hover(k(2), 800, .4, .45);
    await at(1, 0.0); await spot(k(3), 'Capacity misallocation'); await hover(k(3), 800, .4, .45);
  });

  await scene('lifecycle', async () => {
    await spot(null); await scrollToEl('[data-view="executive"] .lc', 150, 1000);
    await spot('[data-view="executive"] .lc', 'Lifecycle & PMF matrix: stage × adoption velocity');
    const b = await box('[data-view="executive"] .lc');
    await moveTo(b.x + b.width * .12, b.y + 8, 600); await moveTo(b.x + b.width * .88, b.y + 8, 1200);
    await at(1, 0.0); await spot({ sel: '[data-view="executive"] .mod', text: 'AI Agent Access' }, '0→1 Discovery · velocity +19.1%'); await hover('[data-view="executive"] .lc .col:nth-child(1) .mod', 800, .8, .5);
    await at(1, 0.4); await spot({ sel: '[data-view="executive"] .mod', text: 'Patch Management' }, 'Mature · home of #1 theme TH-14');
    const pm = await page.evaluate(() => { const e = [...document.querySelectorAll('[data-view="executive"] .mod')].find(m => m.textContent.includes('Patch Management')).getBoundingClientRect(); return { x: e.left + e.width * .85, y: e.top + e.height * .85 }; });
    await moveTo(pm.x, pm.y, 900);
  });

  await scene('close', async () => {
    await spot(null); await scrollToEl('.alloc', 230, 1000);
    await spot({ sel: '.alloc .ar', text: 'Patch Management' }, 'Underfunded vs its Cost of Delay');
    await hover('.alloc .ar:nth-child(2)', 800, .6, .5);
    await at(0, 0.55); await spot('[data-view="executive"] .grid.g-2 > .panel:nth-child(2)', 'Portfolio PBR · every claim grounded');
    await hover('[data-view="executive"] .grid.g-2 > .panel:nth-child(2) h2', 900, .5, .5);
    await at(1, 0.0); await spot(null); await moveTo(1490, 830, 1200);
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
