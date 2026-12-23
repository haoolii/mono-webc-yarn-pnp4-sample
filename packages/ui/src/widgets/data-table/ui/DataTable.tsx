import { createRequest } from '../../../shared/lib/request';
import { useEffect, useRef } from 'react';
import type { CellClick, Inputs, LoadRequest, RowClick } from '../../../entities/table';
import css from './styles.css?inline';

export interface DataTableProps extends Inputs {
  onLoadRequest: (request: LoadRequest) => void;
  onRefreshRequest: (request: LoadRequest) => void;
  onRowClick: (click: RowClick) => void;
  onCellClick: (click: CellClick) => void;
}

export function DataTable({
  data,
  columns,
  loading,
  error,
  onLoadRequest,
  onRefreshRequest,
  onRowClick,
  onCellClick,
}: DataTableProps) {
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    onLoadRequest(createRequest('initial'));
  }, [onLoadRequest]);

  return (
    <section className="my-dt">
      <style>{css}</style>
      <button onClick={() => onRefreshRequest(createRequest('refresh'))}>Refresh</button>
      {loading && <p role="status">Loading…</p>}
      {error && <p role="alert">{error}</p>}
      <table aria-label="資料表" aria-busy={loading}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key}>{c.title}</th>
            ))}
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr key={row.id}>
              {columns.map(({ key }) => (
                <td
                  key={key}
                  onClick={() => onCellClick({ row, rowIndex, columnKey: key, value: row[key] })}
                >
                  <button type="button">{row[key]}</button>
                </td>
              ))}
              <td>
                <button onClick={() => onRowClick({ row, rowIndex })}>選取列</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
