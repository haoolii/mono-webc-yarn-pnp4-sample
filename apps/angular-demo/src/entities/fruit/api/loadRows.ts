import type { Row } from '@my-library/ui/core';
let sequence = 0;
export async function loadRows(delay: number, fail: boolean): Promise<Row[]> {
  const n = ++sequence;
  await new Promise((resolve) => setTimeout(resolve, delay));
  if (fail) throw new Error('Angular mock API 失敗');
  return [
    { id: 'A1', name: '芒果', value: 100 + n },
    { id: 'A2', name: '木瓜', value: 200 + n },
  ];
}
