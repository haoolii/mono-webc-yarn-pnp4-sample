import { createRoot, type Root } from 'react-dom/client';
import { DataTable } from './DataTable';
import type { Inputs, Payloads } from '../../../entities/table';

export class DataTableElement extends HTMLElement implements Inputs {
  private root?: Root;
  private mount = this.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'));
  private inputs: Inputs = { data: [], columns: [], loading: false, error: null };

  constructor() {
    super();
    for (const key of Object.keys(this.inputs) as (keyof Inputs)[]) {
      if (Object.hasOwn(this, key)) {
        const value = this[key];
        Reflect.deleteProperty(this, key);
        Reflect.set(this, key, value);
      }
    }
  }
  get data() {
    return this.inputs.data;
  }
  set data(value: Inputs['data']) {
    this.inputs.data = value;
    this.render();
  }
  get columns() {
    return this.inputs.columns;
  }
  set columns(value: Inputs['columns']) {
    this.inputs.columns = value;
    this.render();
  }
  get loading() {
    return this.inputs.loading;
  }
  set loading(value: boolean) {
    this.inputs.loading = value;
    this.render();
  }
  get error() {
    return this.inputs.error;
  }
  set error(value: string | null) {
    this.inputs.error = value;
    this.render();
  }

  connectedCallback() {
    this.root ??= createRoot(this.mount);
    this.render();
  }
  disconnectedCallback() {
    this.root?.unmount();
    this.root = undefined;
  }
  private emit<K extends keyof Payloads>(name: K, detail: Payloads[K]) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }
  private render() {
    this.root?.render(
      <DataTable
        {...this.inputs}
        onLoadRequest={(p) => this.emit('load-request', p)}
        onRefreshRequest={(p) => this.emit('refresh-request', p)}
        onRowClick={(p) => this.emit('row-click', p)}
        onCellClick={(p) => this.emit('cell-click', p)}
      />,
    );
  }
}
