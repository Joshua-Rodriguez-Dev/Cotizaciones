import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { ProveedorSesion } from './sesion.jsx';
import App from './App.jsx';
import './styles.css';
import fuenteTitulo from './pages/landing/fuentes/big-shoulders-900.woff2?url';
import fuenteTexto from './pages/landing/fuentes/plex-sans-400.woff2?url';

// En la landing, pedir ya las fuentes del hero (antes de que llegue su chunk). Si llegan tarde,
// el titular cambia de alto al sustituir la fuente y el bloque se mueve (CLS).
if (`${window.location.pathname}/`.replace(/\/\/$/, '/') === import.meta.env.BASE_URL) {
  for (const href of [fuenteTitulo, fuenteTexto]) {
    const enlace = Object.assign(document.createElement('link'), { rel: 'preload', as: 'font', type: 'font/woff2', href, crossOrigin: 'anonymous' });
    document.head.append(enlace);
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* basename: "/" en local y Vercel, "/Cotizaciones" en GitHub Pages */}
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <ProveedorSesion>
        <App />
      </ProveedorSesion>
    </BrowserRouter>
  </StrictMode>,
);
