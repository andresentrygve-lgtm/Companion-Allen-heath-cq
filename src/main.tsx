import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { requestPersistence } from './data/db';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Be om vedvarende lagring i bakgrunnen (lydløst hvis nettleseren sier nei).
void requestPersistence();
