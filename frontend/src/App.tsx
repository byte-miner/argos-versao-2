
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Contacts from './pages/Contacts';
import ContactDetail from './pages/ContactDetail';
import Cases from './pages/Cases';
import CaseDetail from './pages/CaseDetail';
import Financial from './pages/Financial';
import PlaceholderPage from './pages/PlaceholderPage';
import NewCaseForm from './pages/NewCaseForm';
import Login from './pages/Login';
import Agenda from './pages/Agenda';
import Attendimentos from './pages/Attendimentos';
import AttendanceDetail from './pages/AttendanceDetail';
import Documentos from './pages/Documentos';
import Indicadores from './pages/Indicadores';
import Notifications from './pages/Notifications';
import TaskDetail from './pages/TaskDetail';
import MyTasks from './pages/MyTasks';
import Settings from './pages/Settings';
import AuditLogs from './pages/AuditLogs';
import UiCampaignsAdmin from './pages/UiCampaignsAdmin';
import { ThemeProvider } from './components/ThemeProvider';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

// Fix: Removed React.FC to avoid potential type conflicts with components that have explicitly required children props.
const App = () => {
  return (
    <ThemeProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Navigate to="/login" replace />} />
          
          <Route 
            path="/app" 
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="agenda" element={<Agenda />} />
            <Route path="contatos" element={<Contacts />} />
            <Route path="contatos/:id" element={<ContactDetail />} />
            <Route path="atendimentos" element={<Attendimentos />} />
            <Route path="atendimentos/:id" element={<AttendanceDetail />} />
            <Route path="processos" element={<Cases />} />
            <Route path="processos/novo" element={<NewCaseForm />} />
            <Route path="processos/:id" element={<CaseDetail />} />
            <Route path="tarefas" element={<MyTasks />} />
            <Route path="tarefas/:id" element={<TaskDetail />} />
            <Route path="financeiro" element={<Financial />} />
            <Route path="documentos" element={<Documentos />} />
            <Route path="indicadores" element={<Indicadores />} />
            <Route path="notificacoes" element={<Notifications />} />
            <Route path="configuracoes" element={<AdminRoute><Settings /></AdminRoute>} />
            <Route path="configuracoes/campanhas" element={<AdminRoute><UiCampaignsAdmin /></AdminRoute>} />
            <Route path="auditoria" element={<AdminRoute><AuditLogs /></AdminRoute>} />
            <Route path="suporte" element={<PlaceholderPage title="Suporte" />} />
          </Route>
        </Routes>
      </HashRouter>
    </ThemeProvider>
  );
}

export default App;
