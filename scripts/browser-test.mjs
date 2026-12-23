import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const roots = {
  react: 'apps/react-demo/dist',
  angular: 'apps/angular-demo/dist/browser',
  wrapper: 'packages/ui/dist/web-component',
};
const server = createServer(async (req, res) => {
  const [, app, ...parts] = new URL(req.url, 'http://localhost').pathname.split('/');
  try {
    if (app === 'fixture') return res.end('<!doctype html><body></body>');
    const root = resolve(roots[app]);
    const file = resolve(root, parts.join('/') || 'index.html');
    assert.ok(file.startsWith(root + sep));
    const content = await readFile(file);
    const html = file.endsWith('.html');
    res.setHeader('Content-Type', html ? 'text/html; charset=utf-8' : 'text/javascript');
    res.end(
      html
        ? content
            .toString()
            .replace('<base href="/">', `<base href="/${app}/">`)
            .replaceAll('="/assets/', '="./assets/')
        : content,
    );
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch(
    process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : { channel: 'msedge' },
  );
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const [app, id] of [
    ['react', 'R1'],
    ['angular', 'A1'],
  ]) {
    await page.goto(process.env[`${app.toUpperCase()}_URL`] || `${base}/${app}/`);
    await page.getByRole('table', { name: '資料表' }).waitFor();
    await page.getByRole('button', { name: id, exact: true }).click();
    await page.getByText('選取列', { exact: true }).first().click();
    // A zoneless Angular signal schedules the DOM update after event dispatch.
    await page.waitForFunction(() =>
      document.querySelector('pre')?.textContent.includes('row-click'),
    );
    const entries = async () =>
      (await page.locator('pre').innerText())
        .trim()
        .split('\n')
        .map((s) => {
          const [, time, name, json] = /^(\S+) (\S+) (.+)$/.exec(s);
          assert.ok(Date.parse(time));
          return [name, JSON.parse(json)];
        });
    const log = await entries();
    assert.deepEqual(
      log.map((e) => e[0]),
      ['load-request', 'cell-click', 'row-click'],
    );
    assert.equal(log[0][1].reason, 'initial');
    assert.deepEqual(log[1][1], { ...log[2][1], columnKey: 'id', value: id });
    assert.equal(log[2][1].rowIndex, 0);
    const refresh = page.getByRole('button', { name: 'Refresh' });
    const fail = page.getByRole('button', { name: /模擬失敗/ });
    await fail.click();
    await refresh.click();
    await page.getByRole('status').waitFor();
    await page.getByRole('alert').waitFor();
    // Start a slow failure, then a fast success. Observe until the slow mock settles.
    await page.getByRole('spinbutton').fill('1000');
    await refresh.click();
    await fail.click();
    await page.getByRole('spinbutton').fill('10');
    await refresh.click();
    await page.getByRole('button', { name: app === 'react' ? '14' : '104', exact: true }).waitFor();
    await new Promise((ok) => setTimeout(ok, 1100));
    assert.equal(await page.getByRole('alert').count(), 0);
    assert.equal(await page.getByRole('status').count(), 0);
    const requests = (await entries()).filter(([n]) => n.endsWith('request'));
    assert.deepEqual(
      requests.map(([n, p]) => [n, p.reason]),
      [['load-request', 'initial'], ...Array(3).fill(['refresh-request', 'refresh'])],
    );
    assert.equal(new Set(requests.map(([, p]) => p.requestId)).size, 4);
    await page.getByRole('button', { name: '清除' }).click();
    await page.waitForFunction(() => document.querySelector('pre')?.textContent === '');
    console.log(`${app}: initialization, callbacks, recovery, stale response and log OK`);
  }
  await page.goto(`${base}/fixture`);
  await page.evaluate(async () => {
    window.counts = [0, 0];
    window.tables = counts.map((_, i) => {
      const el = document.createElement('my-data-table');
      el.columns = [{ key: 'id', title: 'ID' }];
      el.data = [{ id: `test${i}`, name: '', value: i }];
      document.body.addEventListener('load-request', (e) => {
        if (e.target === el && e.composed && e.bubbles) counts[i]++;
      });
      document.body.append(el);
      return el;
    });
    await import('/wrapper/index.js');
    await import('/wrapper/index.js?duplicate');
  });
  await page.waitForFunction(() => counts.join() === '1,1');
  await page.getByRole('button', { name: 'test0' }).waitFor();
  await page.addStyleTag({ content: 'table { border-collapse: separate !important }' });
  assert.equal(
    await page
      .locator('table')
      .first()
      .evaluate((table) => getComputedStyle(table).borderCollapse),
    'collapse',
  );
  assert.equal(
    await page.evaluate(() => {
      tables[0].remove();
      return tables[0].shadowRoot.querySelector('table') === null;
    }),
    true,
  );
  await page.evaluate(() => {
    tables[0].data = [{ id: 'reconnected' }];
    document.body.append(tables[0]);
  });
  await page.waitForFunction(() => counts.join() === '2,1');
  await page.getByRole('button', { name: 'reconnected' }).waitFor();
  await page.getByRole('button', { name: 'test1' }).waitFor();
  assert.deepEqual(errors, []);
  console.log('wrapper: upgrade, duplicate registration, bubbling, isolation and reconnect OK');
} finally {
  await browser?.close();
  server.close();
}
