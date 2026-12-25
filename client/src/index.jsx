import React from 'react';
import ReactDOM from 'react-dom/client';
// O CSS global vem antes do App, para os CSS Modules dos componentes
// (carregados depois) poderem sobrescrever as classes globais.
import './index.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
