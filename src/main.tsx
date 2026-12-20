import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { setFavicon } from './app/Logo';
import { setupPwa } from './app/pwa';
import { ThemeProvider } from './themes';
import './app/global.css';

setupPwa();
setFavicon();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider><App /></ThemeProvider>
  </StrictMode>,
);
