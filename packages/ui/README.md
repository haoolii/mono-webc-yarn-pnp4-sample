# @my-library/ui

One ESM package with a controlled data table and a framework-neutral request tracker.

- Import `DataTable` from `@my-library/ui/react` in a React 19 app.
- Import `@my-library/ui/web-component` once to register `<my-data-table>` in a browser. This entry bundles React and ReactDOM.
- Import `createRequestTracker` and types such as `Row`, `Column`, and `TableEvents` from `@my-library/ui/core`.

Pass `data`, `columns`, `loading` and `error` as props or DOM properties. The host handles loading; the table emits `load-request`, `refresh-request`, `cell-click` and `row-click` (React: `onLoadRequest`, `onRefreshRequest`, `onCellClick` and `onRowClick`). Install DOM listeners before connecting the element. Each effective mount requests data once; reconnecting starts a new mount.
