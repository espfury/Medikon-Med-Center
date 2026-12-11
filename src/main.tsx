import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './context/ThemeContext';
import { loadSavedFont } from './utils/font';
import './index.css';

loadSavedFont();

const syncDocVisibility = () => {
  document.documentElement.classList.toggle('is-doc-hidden', document.hidden);
};
syncDocVisibility();
document.addEventListener('visibilitychange', syncDocVisibility);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>,
);
