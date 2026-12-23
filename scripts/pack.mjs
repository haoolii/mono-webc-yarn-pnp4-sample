import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const dir = await mkdtemp(join(tmpdir(), 'table-consumer-'));
const ui = resolve('packages/ui');
const archive = `pack-${process.pid}.tgz`;
function yarn(cwd, ...args) {
  const env = { ...process.env };
  for (const key of ['NODE_OPTIONS', 'INIT_CWD', 'PROJECT_CWD']) delete env[key];
  const result = spawnSync('corepack', ['yarn', ...args], {
    cwd,
    env,
    shell: process.platform === 'win32',
    stdio: 'inherit',
  });
  if (result.status !== 0) throw Error(`yarn ${args.join(' ')}: ${result.error || result.status}`);
}
try {
  yarn(ui, 'pack', '-o', archive);
  await copyFile(join(ui, archive), join(dir, 'ui.tgz'));
  const pkg = {
    name: 'packed-consumer',
    private: true,
    type: 'module',
    packageManager: 'yarn@4.9.2',
    dependencies: { '@my-library/ui': 'file:./ui.tgz' },
  };
  const save = () => writeFile(join(dir, 'package.json'), JSON.stringify(pkg));
  await save();
  await writeFile(join(dir, '.yarnrc.yml'), 'nodeLinker: pnp\n');
  yarn(dir, 'install');
  await writeFile(
    join(dir, 'wc.mjs'),
    `
    import assert from 'node:assert/strict';
    globalThis.HTMLElement = class {};
    globalThis.customElements = new Map();
    customElements.define = customElements.set;
    await import('@my-library/ui/web-component');
    assert.ok(customElements.has('my-data-table'));
    const {createRequestTracker,createRequest} = await import('@my-library/ui/core');
    const t = createRequestTracker(), a = createRequest('initial'), b = createRequest('refresh');
    t.begin(a); t.begin(b); assert.ok(!t.isCurrent(a) && t.isCurrent(b));
  `,
  );
  yarn(dir, 'node', 'wc.mjs');
  const react = await readFile(join(ui, 'dist/react/index.js'), 'utf8');
  assert.match(react, /from ["']react\/jsx-runtime["']/);
  assert.ok(react.length < 20000, 'React entry unexpectedly large');
  Object.assign(pkg.dependencies, {
    react: '19.1.1',
    'react-dom': '19.1.1',
    '@types/react': '19.1.10',
    typescript: '5.8.3',
  });
  await save();
  yarn(dir, 'install');
  await writeFile(
    join(dir, 'check.ts'),
    `
    import {DataTable, type DataTableProps} from '@my-library/ui/react';
    import {type TableElement} from '@my-library/ui/web-component';
    import {createRequest, type Row} from '@my-library/ui/core';
    declare const el: TableElement, rows: Row[], props: DataTableProps;
    el.data = rows; props.onLoadRequest(createRequest('initial')); void DataTable;
  `,
  );
  await writeFile(
    join(dir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        noEmit: true,
        strict: true,
        module: 'ESNext',
        moduleResolution: 'Bundler',
        target: 'ES2022',
      },
    }),
  );
  yarn(dir, 'tsc');
  await writeFile(
    join(dir, 'react.mjs'),
    `import {DataTable} from '@my-library/ui/react'; if(typeof DataTable !== 'function') throw Error('missing component');`,
  );
  yarn(dir, 'node', 'react.mjs');
  console.log('Packed consumer: WC without React peers, React import, core and declarations OK');
} finally {
  await rm(join(ui, archive), { force: true });
  await rm(dir, { recursive: true, force: true });
}
