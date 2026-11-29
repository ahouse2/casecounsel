import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from './hooks/useAuth'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import CaseView from './pages/CaseView'
import Timeline from './pages/Timeline'
import Documents from './pages/Documents'
import Exhibits from './pages/Exhibits'
import Courtroom from './pages/Courtroom'
import Settings from './pages/Settings'
import Auth from './pages/Auth'
import Pricing from './pages/Pricing'
import RequireSubscription from './components/RequireSubscription'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/auth" element={<Auth />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route
        element={
          <RequireSubscription>
            <Layout />
          </RequireSubscription>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/case/:caseId" element={<CaseView />}>
          <Route index element={<Timeline />} />
          <Route path="documents" element={<Documents />} />
          <Route path="exhibits" element={<Exhibits />} />
          <Route path="courtroom" element={<Courtroom />} />
        </Route>
        <Route path="/settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster position="top-right" />
      </AuthProvider>
    </BrowserRouter>
  )
}