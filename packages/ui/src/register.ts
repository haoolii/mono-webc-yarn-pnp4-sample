import { DataTableElement } from './widgets/data-table/element';
import type { Inputs } from './entities/table';
export type * from './entities/table';
export interface TableElement extends HTMLElement, Inputs {}
declare global {
  interface HTMLElementTagNameMap {
    'my-data-table': TableElement;
  }
}
if (!customElements.get('my-data-table')) customElements.define('my-data-table', DataTableElement);
