export type Row = { id: string; name: string; value: number };
export type Column = { key: keyof Row; title: string };
export type LoadRequest = { reason: 'initial' | 'refresh'; requestId: string };
export type RowClick = { row: Row; rowIndex: number };
export type CellClick = RowClick & { columnKey: keyof Row; value: Row[keyof Row] };
export interface Inputs {
  data: Row[];
  columns: Column[];
  loading: boolean;
  error: string | null;
}
export interface Payloads {
  'load-request': LoadRequest;
  'refresh-request': LoadRequest;
  'row-click': RowClick;
  'cell-click': CellClick;
}
export type TableEvents = { [K in keyof Payloads]: CustomEvent<Payloads[K]> };
