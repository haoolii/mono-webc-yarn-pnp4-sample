# `@my-library/ui` · 跨框架表格 MVP

**一個可發布的 library、一份 React 表格、三個 ESM 入口。** React 直接使用 component；Angular 使用原生 Custom Element。兩個 app 都透過 `workspace:*` 安裝同一個套件。`core` 是 subpath，不是另一個 package。

| 公開入口                       | 用途                                                                             |
| ------------------------------ | -------------------------------------------------------------------------------- |
| `@my-library/ui/core`          | 無框架的資料與事件型別、`createRequest`、每實例的 `createRequestTracker`         |
| `@my-library/ui/react`         | `DataTable`、`DataTableProps`；React 與 JSX runtime 由使用端提供                 |
| `@my-library/ui/web-component` | import 時註冊 `<my-data-table>`；自帶 React + ReactDOM，匯出 `TableElement` 型別 |

## 從零執行

使用 `.nvmrc` 指定的 Node 24.19.0、Corepack 和 `packageManager` 鎖定的 Yarn 4.9.2。若沒有 `yarn` shim，可將下列 `yarn` 換成 `corepack yarn`。

```sh
corepack enable
yarn install --immutable
yarn build          # 先 library，再分別建置兩個 app
yarn test           # 真實瀏覽器：預設使用已安裝的 Microsoft Edge
yarn test:pack      # 臨時 PnP consumer，不發布
yarn format         # 套用根目錄 .prettierrc.json
yarn format:check
```

也可用 `BROWSER_PATH` 指定本機 Chromium 系列瀏覽器執行檔。根目錄的 `build:lib`、`build:react`、`build:angular` 可分開執行；app build 前必須先有 library dist。版本：React 19.1.1、Angular CLI / Angular 20.3.0、TypeScript 5.8.3、Vite 6.3.6；完整解析在 `yarn.lock`。

### 開發（dist-first）

**VS Code / TypeScript：** 用 VS Code 開啟 monorepo 根目錄，執行 `yarn install --immutable`。開啟 `.tsx` 後從命令面板選 **TypeScript: Select TypeScript Version → Use Workspace Version**，使用 `.vscode/settings.json` 指定的 Yarn PnP SDK。若仍顯示 `Cannot find module 'react'`，執行 **TypeScript: Restart TS Server**。可用 `yarn workspace react-demo tsc --noEmit` 區分編輯器問題與編譯錯誤。更新根目錄 TypeScript 或 Prettier 後，可用 `yarn dlx @yarnpkg/sdks@3.3.2 vscode` 重新產生 SDK。

先 `yarn build:lib`，在不同終端執行：

```sh
yarn workspace react-demo dev      # http://localhost:5173
yarn workspace angular-demo dev    # http://localhost:4200
```

修改表格時，分別執行 `yarn workspace @my-library/ui watch:react`、`yarn workspace @my-library/ui watch:element` 監看需要的 JS 入口；改 core 或型別時可另開 `watch:core`、`watch:types`。也可一次執行 `yarn build:lib` 更新全部。沒有指向 `src` 的 alias。自訂元素同名不會覆寫註冊；要看新版 class，請完整重新載入頁面。若 dev server 快取了 dist：停止 server → `yarn build:lib` → 以 `yarn workspace react-demo dev --force` 或 `yarn workspace angular-demo dev` 重啟 → 重新載入。Angular demo 已停用預打包與磁碟快取。

## 分層與邊界（Feature-Sliced Design）

| 位置                                 | 責任                                                                   |
| ------------------------------------ | ---------------------------------------------------------------------- |
| `apps/*/src/app`                     | 啟動 React root / Angular bootstrap；Angular 在此註冊 element          |
| `apps/*/src/pages/report`            | 報表頁組合：受控狀態、模擬失敗與延遲、請求競態、事件記錄               |
| `apps/*/src/entities/{tea,fruit}`    | 各 app 自己的資料來源；slice 的 `api` 回傳新的資料陣列                 |
| `packages/ui/src/widgets/data-table` | `ui/DataTable.tsx` 唯一的表格；`ui/DataTableElement.tsx` 負責 DOM 配接 |
| `packages/ui/src/entities/table`     | 共用 domain model 與事件契約                                           |
| `packages/ui/src/shared/lib`         | 無框架的 request ID 與 latest-request 工具                             |

上層透過下層的 public API 使用 slice，不反向依賴。`src/react.ts`、`register.ts`、`core.ts` 是套件入口；widget 分開輸出 React 與 element adapter，避免 React import 意外註冊 tag。MVP 沒有需要獨立重用的 feature slice，不建立空層。

## 使用與事件

React（完整 host 見 `apps/react-demo/src/pages/report/ReportPage.tsx`）：

```tsx
import { DataTable } from '@my-library/ui/react';
import type { Column, Row } from '@my-library/ui/core';

// data: Row[], columns: Column[]；request 是 host 的 mock API handler
<DataTable
  data={data}
  columns={columns}
  loading={loading}
  error={error}
  onLoadRequest={request}
  onRefreshRequest={request}
  onRowClick={(p) => log('row-click', p)}
  onCellClick={(p) => log('cell-click', p)}
/>;
```

Angular：在啟動入口 `import '@my-library/ui/web-component'`，component 設 `schemas: [CUSTOM_ELEMENTS_SCHEMA]`，使用 template binding：

```html
<my-data-table
  [data]="data()"
  [columns]="columns"
  [loading]="loading()"
  [error]="error()"
  (load-request)="request($event)"
  (refresh-request)="request($event)"
  (cell-click)="clickEvent($event)"
  (row-click)="clickEvent($event)"
>
</my-data-table>
```

`Row = { id: string; name: string; value: number }`；`Column = { key: keyof Row; title: string }`。`loading` 為 boolean，`error` 為字串或 null。資料走 **property**，不序列化為 HTML attribute。回填新陣列後 component 重新 render。

| DOM event / React callback             | payload（React 直接收到，DOM 從 `event.detail` 讀取） |
| -------------------------------------- | ----------------------------------------------------- |
| `load-request` / `onLoadRequest`       | `{ reason: 'initial', requestId }`                    |
| `refresh-request` / `onRefreshRequest` | `{ reason: 'refresh', requestId }`                    |
| `row-click` / `onRowClick`             | `{ row, rowIndex }`                                   |
| `cell-click` / `onCellClick`           | `{ row, rowIndex, columnKey, value }`                 |

`rowIndex` 從 0 起算。資料格的按鈕只送 cell-click，「選取列」按鈕只送 row-click；沒有在 `<tr>` 再監聽 click。DOM 通知從 host dispatch，皆為 `bubbles: true, composed: true`。Angular 可用 `(event as TableEvents['cell-click']).detail` 取得型別。

首次 commit 後由 effect 通知 host，ref 防止 StrictMode effect 重跑或 callback 更新重送。一般 DOM 使用端先接 listener 再 append；Angular 在同一次同步 template 建立時綁定 listener，React effect 隨後執行。移除 element 會 unmount，重接會產生新 root，視為一次新的有效掛載。尚未 upgrade 就寫入的 property 會重新走 setter。CSS 與表格一起渲染，因此 shadow root 不依賴頁面樣式。

Host 收到請求後呼叫自己的 `tracker.begin(p)`，設 loading、清除 error，執行 mock API。成功、失敗、finally 都只在 `tracker.isCurrent(p)` 時回填；舊請求可完成但不能覆寫畫面。初始化不依賴 timeout。兩個 mock 的延遲只是模擬網路；開啟模擬失敗後按 Refresh，關閉再按 Refresh 即可復原。

## 打包與知識清單

### 本次實測（Windows、Node 24.19.0、Microsoft Edge）

- `yarn install --immutable`、`yarn format:check`、library 與兩個 app 的 production build 均成功；Angular 使用 CLI 的 `@angular/build:application`，維持 PnP。
- 在 production 產物及兩個 dev server 上執行瀏覽器測試：初次通知恰一次、回填、失敗後恢復、較慢失敗不能覆寫較新成功、row/cell payload 與清除 log 均通過。React dev 使用 StrictMode。
- wrapper fixture 驗證註冊前賦值、重複註冊、事件穿越與冒泡、多實例隔離、shadow 樣式、移除清理和重掛載。`yarn test:pack` 驗證單一 tarball 的三個入口，未發布。
- 修改 widget 後兩個 library watcher 均重建，React dev server 觸發整頁 reload。Angular 曾因 watcher 清空 dist 短暫找不到入口；目前 build 保留原輸出，已驗證重啟 `ng serve` 後讀到更新的表格、再次 build 可觸發 Angular 重建。不依賴保留元件狀態的 HMR。若要對 dev 重跑同一套測試，啟動兩個 server 後設定 `REACT_URL`、`ANGULAR_URL` 為各自網址再執行 `yarn test`。

### 名詞與發布流程

- **npm scope / workspace / subpath exports**：`@my-library` 是 scope，`ui` 是 package。三個入口由 `packages/ui/package.json#exports` 指向 dist，並非三個 workspace。`workspace:*` 要求 Yarn 選本地 workspace。
- **PnP / dependencies / peerDependencies**：`.pnp.cjs` 記錄依賴解析，沒有切換 `nodeLinker`。React app 自己宣告 React、ReactDOM；library 用 devDependencies 建置，optional peers 表示只有 React 入口需要 consumer 提供它們。Angular 不必安裝 React。Yarn 的 `YN0086` 指向間接的 rolldown WASM binding 缺少 `@emnapi/core`、`@emnapi/runtime` peers，可用 `yarn explain peer-requirements` 查詢。
- **ESM / declarations / Vite Library Mode / externals**：三次 Vite build 各寫自己的 dist 目錄；React 入口 externalize React、ReactDOM 及其子路徑，WC 入口將 runtime 打入 bundle。`tsc` 產生 `.d.ts` 給 TypeScript；`sideEffects` 保留註冊。此版以瀏覽器、localhost 或 HTTPS（`crypto.randomUUID`）為目標。
- **Shadow DOM / Custom Elements lifecycle / properties vs attributes / Custom Events**：open shadow root 擁有樣式與 mount point。connect 建 root、disconnect 清理；properties 傳陣列物件，型別化事件經 `detail` 傳回 host。
- **pack / publish**：`yarn workspace @my-library/ui pack -o ui.tgz` 產生單一 tarball。`yarn test:pack` 在臨時 consumer 安裝 tarball，先不裝 React 驗證 WC 與 core，再補上 peers 驗證原生入口與全部 declarations。正式發布時先更新同一個 package 的 semver、build、test、pack 驗收；本專案不執行公開發布。
