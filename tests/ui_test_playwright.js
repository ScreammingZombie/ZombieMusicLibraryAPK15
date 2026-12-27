// Prueba de la app en un Chromium real (Playwright) contra build/zs_linux (versión de prueba del servidor).
// Uso:  NODE_PATH=$(npm root -g) node tests/ui_test_playwright.js <carpeta_de_capturas>   (con el servidor de prueba ya corriendo)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const shots = process.argv[2] || '/tmp/shots';
fs.mkdirSync(shots, { recursive: true });
const www = path.join(__dirname, '..', 'android', 'assets', 'www', 'index.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'OK   ' : 'FALLA') + ' ' + name + (extra ? '  ' + extra : '')); if (!ok) fails++; }

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  const reqs = [];
  page.on('request', r => reqs.push(r.url()));
  await page.goto('file://' + www + '?server=127.0.0.1:41889');
  await sleep(500);
  await page.screenshot({ path: shots + '/01_splash.png' });
  check('splash sin texto (solo imagen)', await page.$eval('#splash', e => e.textContent.trim() === '' && e.querySelectorAll('img').length === 1));
  await sleep(2600);
  await page.screenshot({ path: shots + '/02_home.png' });
  check('home: By P.V.M. debajo del nombre (no abajo de todo)', await page.evaluate(() => {
    const h = document.querySelector('h1').getBoundingClientRect(), p = document.querySelector('.pvm').getBoundingClientRect();
    return p.top >= h.bottom - 2 && p.bottom < 200 && !document.querySelector('footer');
  }));
  check('home: 2 miniaturas a los costados del nombre', await page.evaluate(() => {
    const im = [...document.querySelectorAll('h1 img.th')], t = document.querySelector('h1 span').getBoundingClientRect();
    return im.length === 2 && im[0].getBoundingClientRect().right <= t.left + 1 && im[1].getBoundingClientRect().left >= t.right - 1;
  }));
  check('home: el título entra en pantalla', await page.evaluate(() => { const r = document.querySelector('h1').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }));

  const titles = ['Power', 'Screen', 'Navigation', 'Basic Input', 'Keyboard (Function)', 'Task Manager', 'Winamp', 'Keyboard', 'VLC'];
  const tileByName = async n => { for (const t of await page.$$('.tile')) if ((await t.textContent()).trim() === n) return t; throw new Error('sin botón ' + n); };
  for (let i = 0; i < titles.length; i++) {
    await (await tileByName(titles[i])).click();
    await sleep(titles[i] === 'Screen' ? 2500 : 900);
    const name = titles[i];
    await page.screenshot({ path: shots + '/1' + i + '_' + name.replace(/[^A-Za-z]/g, '') + '.png' });
    const geo = await page.evaluate(() => {
      const t = document.querySelector('#remoteTitle'), tt = t.querySelector('.tt').getBoundingClientRect(), im = t.querySelectorAll('img.th'), tb = t.getBoundingClientRect(), bar = document.querySelector('.bar').getBoundingClientRect();
      const cx = (tt.left + tt.right) / 2;
      return { n: im.length, left: im[0].getBoundingClientRect().right <= tt.left + 1, right: im[1].getBoundingClientRect().left >= tt.right - 1,
               centered: Math.abs(cx - innerWidth / 2) < 12, fits: tb.left >= 0 && tb.right <= innerWidth && t.scrollWidth <= t.clientWidth + 1 };
    });
    check(name + ': nombre centrado con miniaturas a ambos lados', geo.n === 2 && geo.left && geo.right && geo.centered && geo.fits, JSON.stringify(geo));
    if (name === 'Navigation') {
      const labels = await page.$$eval('#remoteBody button', bs => bs.map(b => b.textContent.trim() || 'icon'));
      check('Navigation: Alt+Tab (en vez de Esc) y Space arriba, después cruceta con E', labels.join(',') === 'Alt+Tab,Space,icon,icon,E,icon,icon', labels.join(','));
      await (await page.$('#remoteBody button')).click(); await sleep(300);
    }
    // accesos directos: solo iconos, abajo, 4 botones, el actual resaltado
    {
      const sc = await page.evaluate(() => {
        const bar = document.querySelector('#shortcuts'), bs = [...bar.querySelectorAll('button')], r = bar.getBoundingClientRect();
        return { n: bs.length, txt: bs.map(b => b.textContent.trim()).join(''), small: bs.every(b => b.getBoundingClientRect().width <= 40 && b.getBoundingClientRect().height <= 34),
                 bottom: Math.abs(r.bottom - innerHeight) < 2, labels: bs.map(b => b.getAttribute('aria-label')).join(','), cur: bs.filter(b => b.classList.contains('cur')).length };
      });
      check(name + ': accesos directos abajo (4 iconos chicos, sin texto)', sc.n === 4 && sc.txt === '' && sc.small && sc.bottom && sc.labels === 'Basic Input,Keyboard,Keyboard (Function),Screen', JSON.stringify(sc));
      const expectCur = ['Basic Input', 'Keyboard', 'Keyboard (Function)', 'Screen'].includes(name) ? 1 : 0;
      check(name + ': el acceso del programa actual queda resaltado solo en esos 4', sc.cur === expectCur, 'cur=' + sc.cur);
    }
    if (name === 'Keyboard (Function)') {
      const labels = await page.$$eval('#remoteBody button', bs => bs.map(b => b.textContent.trim()));
      const want = 'F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,Ctrl,Alt,Win,Esc,Alt+Tab';
      check('Keyboard (Function): solo F1-F12, Ctrl/Alt/Win, Esc y Alt+Tab (sin PrtSc, Ins, Del, Home, End, PgUp, PgDn, Caps, NumLk, ScrLk, Pause, Shift)', labels.join(',') === want, labels.join(','));
      const abt = await page.$$('#remoteBody button'); await abt[abt.length - 1].click(); await sleep(200);
      await abt[abt.length - 1].click(); await sleep(300);
    }
    if (name === 'Keyboard') {
      const f = await page.evaluate(() => ({ focus: document.activeElement && document.activeElement.id, vis: !!document.querySelector('#typebox').offsetHeight, top: document.querySelector('#typebox').getBoundingClientRect().top < innerHeight / 2 }));
      check('Keyboard: el campo de escritura aparece enfocado de entrada (abre el teclado del sistema)', f.focus === 'typebox' && f.vis, JSON.stringify(f));
    }
    if (name === 'Basic Input') {
      check('Basic Input: sin botones', (await page.$$('#remoteBody button')).length === 0);
    }
    if (name === 'Winamp' || name === 'VLC') {
      const t = await page.$$eval('#remoteBody button', bs => bs.map(b => b.textContent.trim()).filter(x => /Winamp$|VLC$/.test(x)));
      check(name + ': botón cambia a Close al estar abierto', t.join() === 'Close ' + name, t.join());
      if (name === 'Winamp') {
        const all = await page.$$eval('#remoteBody button', bs => bs.map(b => b.textContent.trim()).join('|'));
        check('Winamp: sin Shuffle ni Repeat', !/Shuffle|Repeat/.test(all), all);
      }
    }
    if (name === 'Screen') {
      // flujo continuo: contar pedidos de fotogramas durante 3 s
      const c0 = reqs.filter(u => u.includes('/screen.jpg')).length; await sleep(3000);
      const n = reqs.filter(u => u.includes('/screen.jpg')).length - c0;
      const lastA = reqs.filter(u => u.includes('/screen.jpg')).pop(), pa = new URL(lastA).searchParams;
      const bx = await (await page.$('.screenbox')).boundingBox();
      const sa = 1920 / 1080, reqA = (parseFloat(pa.get('zw')) * sa) / parseFloat(pa.get('zh'));
      const ia = await page.$eval('.screenbox img', im => im.naturalWidth / im.naturalHeight);
      const bA = (bx.width - 4) / (bx.height - 4);
      check('Screen: la imagen llena el marco con la proporción del marco (recorte de la pantalla, sin deformar)', Math.abs(reqA - bA) / bA < 0.03 && Math.abs(ia - bA) / bA < 0.05, 'pedido ' + reqA.toFixed(3) + ' imagen ' + ia.toFixed(3) + ' marco ' + bA.toFixed(3));
      check('Screen: zoom 1 = alto completo de la pantalla', Math.abs(parseFloat(pa.get('zh')) - 1) < 0.001, 'zh=' + pa.get('zh'));
      check('Screen: flujo continuo (>= 8 fotogramas/s con el servidor de prueba)', n >= 24, n + ' pedidos en 3 s');
      // zoom con pellizco (2 dedos) usando eventos táctiles reales
      const cdp = await ctx.newCDPSession(page);
      const box = await (await page.$('.screenbox')).boundingBox();
      const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
      const T = (id, x, y) => ({ x, y, id });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [T(1, cx - 30, cy), T(2, cx + 30, cy)] });
      for (let k = 1; k <= 10; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [T(1, cx - 30 - k * 10, cy), T(2, cx + 30 + k * 10, cy)] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await sleep(1200);
      const last = reqs.filter(u => u.includes('/screen.jpg')).pop();
      const zw = parseFloat(new URL(last).searchParams.get('zw'));
      check('Screen: el pellizco acerca (zw < 0.5)', zw < 0.5, 'zw=' + zw + ' ' + last.split('?')[1]);
      await page.screenshot({ path: shots + '/20_screen_zoom.png' });
      // clic desde el zoom: tocar el centro y ver a dónde apunta el mouse
      await fetch('http://127.0.0.1:41889/api/ping');
      await page.touchscreen.tap(cx, cy);
      await sleep(600);
      const mv = reqs.filter(u => u.includes('/api/mouse/moveto')).pop();
      const q = new URL(mv).searchParams, ck = reqs.filter(u => u.includes('/api/mouse/click')).pop();
      const u = new URL(last).searchParams;
      const expX = parseFloat(u.get('x')) + 0.5 * parseFloat(u.get('zw')), expY = parseFloat(u.get('y')) + 0.5 * parseFloat(u.get('zh'));
      check('Screen: el clic con zoom cae donde corresponde', Math.abs(q.get('x') - expX) < 0.03 && Math.abs(q.get('y') - expY) < 0.03 && /btn=left/.test(ck || ''),
            'moveto x=' + q.get('x') + ' y=' + q.get('y') + ' esperado ~' + expX.toFixed(3) + ',' + expY.toFixed(3));
    }
    await page.click('#back');
    await sleep(150);
  }
  // clic en Close Winamp y Close VLC
  for (const [i, nm] of [[6, 'Winamp'], [8, 'VLC']]) {
    void i;
    await (await tileByName(nm)).click(); await sleep(900);
    const b = (await page.$$('#remoteBody button')).pop();
    const bs = await page.$$('#remoteBody button');
    for (const x of bs) { if ((await x.textContent()).trim() === 'Close ' + nm) { await x.click(); break; } }
    await sleep(400);
    await page.click('#back'); await sleep(150);
  }
  // los atajos del pie abren la pantalla correspondiente sin pasar por el inicio
  await (await tileByName('Power')).click(); await sleep(400);
  await page.click('#shortcuts button[aria-label="Keyboard (Function)"]'); await sleep(400);
  const t1 = await page.$eval('#remoteTitle .tt', e => e.textContent);
  await page.click('#shortcuts button[aria-label="Screen"]'); await sleep(600);
  const t2 = await page.$eval('#remoteTitle .tt', e => e.textContent);
  check('atajos: saltan de una pantalla a otra (Power → Keyboard (Function) → Screen)', t1 === 'Keyboard (Function)' && t2 === 'Screen', t1 + ' / ' + t2);
  await page.click('#back'); await sleep(400);
  // orden por uso: el último usado primero (hoy VLC, después Winamp, ...)
  const order = await page.$$eval('.tile', ts => ts.map(t => t.textContent.trim()));
  check('home: orden por uso (el último usado primero: Screen, Keyboard (Function), Power, VLC, Winamp...)', order.slice(0, 5).join() === 'Screen,Keyboard (Function),Power,VLC,Winamp', order.join(' > '));
  await page.reload(); await sleep(3200);
  const order2 = await page.$$eval('.tile', ts => ts.map(t => t.textContent.trim()));
  check('home: el orden se conserva al reiniciar la app', order2.join() === order.join(), order2.join(' > '));
  check('sin errores JS', errs.length === 0, JSON.stringify(errs));
  await browser.close();
  console.log(fails ? ('FALLAS: ' + fails) : 'TODO OK');
  process.exit(fails ? 1 : 0);
})();
