import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import '@fontsource-variable/rubik';
import 'leaflet/dist/leaflet.css';
import './estilos/base.css';
import './estilos/social.css';
import './estilos/cartel.css';
import './estilos/impresion.css';
import { App } from './App.tsx';

createRoot(document.getElementById('raiz')!).render(
  <StrictMode><HashRouter><App /></HashRouter></StrictMode>,
);
