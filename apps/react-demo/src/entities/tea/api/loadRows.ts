import type { Row } from '@my-library/ui/core';
let sequence = 0;
export async function loadRows(delay: number, fail: boolean): Promise<Row[]> {
  const n = ++sequence;
  await new Promise((resolve) => setTimeout(resolve, delay));
  if (fail) throw new Error('React mock API 失敗');
  return [
    { id: 'R1', name: '青茶', value: 10 + n },
    { id: 'R2', name: '紅茶', value: 20 + n },
  ];
}
