import { createRequestTracker } from '@my-library/ui/core';
import { useState } from 'react';
import { DataTable, type Column, type LoadRequest, type Row } from '@my-library/ui/react';
import { loadRows } from '../../entities/tea';

const columns: Column[] = [
  { key: 'id', title: 'ID' },
  { key: 'name', title: '名稱' },
  { key: 'value', title: '數值' },
];
export function Demo() {
  const [data, setData] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [delay, setDelay] = useState(300);
  const [fail, setFail] = useState(false);
  const [events, setEvents] = useState<string[]>([]);
  const [tracker] = useState(createRequestTracker);
  const log = (name: string, payload: unknown) =>
    setEvents((lines) => [
      ...lines,
      `${new Date().toISOString()} ${name} ${JSON.stringify(payload)}`,
    ]);
  async function request(p: LoadRequest) {
    log(p.reason === 'initial' ? 'load-request' : 'refresh-request', p);
    tracker.begin(p);
    setError(null);
    setLoading(true);
    try {
      const rows = await loadRows(delay, fail);
      if (tracker.isCurrent(p)) setData(rows);
    } catch (e) {
      if (tracker.isCurrent(p)) setError(String(e));
    } finally {
      if (tracker.isCurrent(p)) setLoading(false);
    }
  }
  return (
    <main>
      <h1>React · 茶品報表</h1>
      <label>
        延遲 (ms){' '}
        <input
          type="number"
          min="0"
          value={delay}
          onChange={(e) => setDelay(Math.max(0, +e.target.value))}
        />
      </label>
      <button aria-pressed={fail} onClick={() => setFail(!fail)}>
        模擬失敗：{fail ? '開' : '關'}
      </button>
      <DataTable
        {...{ data, columns, loading, error }}
        onLoadRequest={request}
        onRefreshRequest={request}
        onRowClick={(p) => log('row-click', p)}
        onCellClick={(p) => log('cell-click', p)}
      />
      <h2>Event Log</h2>
      <button onClick={() => setEvents([])}>清除</button>
      <pre>{events.join('\n')}</pre>
    </main>
  );
}
