
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Contacts from './pages/Contacts';
import Cases from './pages/Cases';
import CaseDetail from './pages/CaseDetail';
import Financial from './pages/Financial';
import PlaceholderPage from './pages/PlaceholderPage';
import NewCaseForm from './pages/NewCaseForm';
import Login from './pages/Login';
import Agenda from './pages/Agenda';
import Attendimentos from './pages/Attendimentos';
import Documentos from './pages/Documentos';
import Indicadores from './pages/Indicadores';
import Notifications from './pages/Notifications';
import { ThemeProvider } from './components/ThemeProvider';

// Fix: Changed the component declaration to use React.FC to potentially resolve subtle type inference issues.
const App: React.FC = () => {
  return (
    // Fix: Pass an empty object to the ThemeProvider component to resolve the type error related to the 'children' prop.
    <ThemeProvider {...{}}>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/app" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="agenda" element={<Agenda />} />
            <Route path="contatos" element={<Contacts />} />
            <Route path="atendimentos" element={<Attendimentos />} />
            <Route path="processos" element={<Cases />} />
            <Route path="processos/novo" element={<NewCaseForm />} />
            <Route path="processos/:id" element={<CaseDetail />} />
            <Route path="financeiro" element={<Financial />} />
            <Route path="documentos" element={<Documentos />} />
            <Route path="indicadores" element={<Indicadores />} />
            <Route path="notificacoes" element={<Notifications />} />
            <Route path="suporte" element={<PlaceholderPage title="Suporte" />} />
          </Route>
        </Routes>
      </HashRouter>
    </ThemeProvider>
  );
}

export default App;