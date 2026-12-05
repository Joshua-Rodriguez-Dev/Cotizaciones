import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { useSesion } from './sesion.jsx';
import Layout from './components/Layout.jsx';
import { ObservadorDeRuta } from './components/Enlace.jsx';
import { Cargando } from './components/Estados.jsx';
import Login from './pages/Login.jsx';
import Cotizaciones from './pages/Cotizaciones.jsx';
import CotizacionEditor from './pages/CotizacionEditor.jsx';
import CotizacionDetalle from './pages/CotizacionDetalle.jsx';
import Clientes from './pages/Clientes.jsx';
import ClienteForm from './pages/ClienteForm.jsx';
import Servicios from './pages/Servicios.jsx';
import ServicioForm from './pages/ServicioForm.jsx';

// La landing (y en bloques siguientes su 3D y animaciones) va en un chunk aparte:
// la app nunca descarga ese código.
const Landing = lazy(() => import('./pages/landing/Landing.jsx'));

function RutaProtegida({ children }) {
  const { estado } = useSesion();
  const ubicacion = useLocation();
  if (estado === 'verificando') return <Cargando texto="Verificando sesión…" />;
  if (estado === 'inactiva') return <Navigate to="/login" replace state={{ desde: ubicacion }} />;
  return children;
}

export default function App() {
  return (
    <>
      <ObservadorDeRuta />
      <Routes>
        <Route
          path="/"
          element={
            <Suspense fallback={<div className="landing-cargando" aria-hidden="true" />}>
              <Landing />
            </Suspense>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route
          element={
            <RutaProtegida>
              <Layout />
            </RutaProtegida>
          }
        >
          <Route path="/cotizaciones" element={<Cotizaciones />} />
          <Route path="/cotizaciones/nueva" element={<CotizacionEditor />} />
          <Route path="/cotizaciones/:id" element={<CotizacionDetalle />} />
          <Route path="/cotizaciones/:id/editar" element={<CotizacionEditor />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/clientes/nuevo" element={<ClienteForm />} />
          <Route path="/clientes/:id/editar" element={<ClienteForm />} />
          <Route path="/servicios" element={<Servicios />} />
          <Route path="/servicios/nuevo" element={<ServicioForm />} />
          <Route path="/servicios/:id/editar" element={<ServicioForm />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
