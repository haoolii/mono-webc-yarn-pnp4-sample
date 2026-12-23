import { createRequestTracker } from '@my-library/ui/core';
import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import type { Column, LoadRequest, Row, TableEvents } from '@my-library/ui/core';
import { loadRows } from '../../entities/fruit';

@Component({
  selector: 'demo-app',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<main>
    <h1>Angular · 水果報表</h1>
    <label
      >延遲 (ms) <input #ms type="number" min="0" [value]="delay" (input)="delay = +ms.value"
    /></label>
    <button [attr.aria-pressed]="fail" (click)="fail = !fail">
      模擬失敗：{{ fail ? '開' : '關' }}
    </button>
    <my-data-table
      [data]="data()"
      [columns]="columns"
      [loading]="loading()"
      [error]="error()"
      (load-request)="request($event)"
      (refresh-request)="request($event)"
      (row-click)="clickEvent($event)"
      (cell-click)="clickEvent($event)"
    ></my-data-table>
    <h2>Event Log</h2>
    <button (click)="events.set([])">清除</button>
    <pre>{{ events().join('\\n') }}</pre>
  </main>`,
})
export class Demo {
  columns: Column[] = [
    { key: 'id', title: 'ID' },
    { key: 'name', title: '名稱' },
    { key: 'value', title: '數值' },
  ];
  data = signal<Row[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  events = signal<string[]>([]);
  delay = 300;
  fail = false;
  private tracker = createRequestTracker();
  private log(name: string, payload: unknown) {
    this.events.update((lines) => [
      ...lines,
      `${new Date().toISOString()} ${name} ${JSON.stringify(payload)}`,
    ]);
  }
  clickEvent(e: Event) {
    this.log(e.type, (e as TableEvents['cell-click' | 'row-click']).detail);
  }
  async request(e: Event) {
    const p: LoadRequest = (e as TableEvents['load-request']).detail;
    this.log(e.type, p);
    this.tracker.begin(p);
    this.loading.set(true);
    this.error.set(null);
    try {
      const rows = await loadRows(this.delay, this.fail);
      if (this.tracker.isCurrent(p)) this.data.set(rows);
    } catch (err) {
      if (this.tracker.isCurrent(p)) this.error.set(String(err));
    } finally {
      if (this.tracker.isCurrent(p)) this.loading.set(false);
    }
  }
}
