import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import '@fontsource-variable/schibsted-grotesk/wght.css';
import 'leaflet/dist/leaflet.css';
import './estilos/base.css';
import './estilos/cartel.css';
import './estilos/paginas.css';
import './estilos/barrio.css';
import './estilos/impresion.css';
import { App } from './App';

createRoot(document.getElementById('raiz')!).render(
  <StrictMode><HashRouter><App /></HashRouter></StrictMode>,
);
