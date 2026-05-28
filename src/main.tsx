import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';

import App from './App.js';
import { AuthProvider } from './context/AuthContext.js';
import './styles/index.css';

const root = ReactDOM.createRoot(document.getElementById('root')!);
const Router = window.__NYOTA_TEST__ ? MemoryRouter : BrowserRouter;

root.render(
  <React.StrictMode>
    <Router>
      <AuthProvider>
        <App />
      </AuthProvider>
    </Router>
  </React.StrictMode>
);
