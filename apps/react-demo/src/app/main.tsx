import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Demo } from '../pages/report';
createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
