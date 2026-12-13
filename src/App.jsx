import React from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AppProvider, useApp } from './store/store.jsx'
import Shell from './components/Shell.jsx'
import { Toasts } from './components/ui.jsx'
import { SignIn, SignUp } from './pages/Auth.jsx'
import Dashboard from './pages/Dashboard.jsx'
import { IdpList, IdpForm, IdpDetail } from './pages/Idp.jsx'
import Apply from './pages/Apply.jsx'
import { AppList, AppDetail } from './pages/Applications.jsx'
import Permit from './pages/Permit.jsx'
import CalendarPage from './pages/CalendarPage.jsx'
import Records from './pages/Records.jsx'
import Profile from './pages/Profile.jsx'
import Review from './pages/Review.jsx'
import Admin from './pages/Admin.jsx'
import { PrintIdp, PrintPermit, PrintTranscript } from './pages/PrintDocs.jsx'

export const homeFor = (role) => (role === 'Admin' ? '/admin' : role === 'Employee' ? '/' : '/review')

function RequireAuth({ children, roles }) {
  const { account } = useApp()
  const location = useLocation()
  if (!account) return <Navigate to="/signin" state={{ from: location.pathname }} replace />
  if (roles && !roles.includes(account.role)) return <Navigate to={homeFor(account.role)} replace />
  return children
}

function Protected({ children, roles }) {
  return (
    <RequireAuth roles={roles}>
      <Shell>{children}</Shell>
    </RequireAuth>
  )
}

function PublicOnly({ children }) {
  const { account } = useApp()
  if (account) return <Navigate to={homeFor(account.role)} replace />
  return children
}

const REVIEW_ROLES = ['OfficeHead', 'LDUnit', 'OVCAA_OVCFA', 'Chancellor']
const EMP = ['Employee']

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/signin" element={<PublicOnly><SignIn /></PublicOnly>} />
          <Route path="/signup" element={<PublicOnly><SignUp /></PublicOnly>} />

          <Route path="/" element={<Protected roles={EMP}><Dashboard /></Protected>} />
          <Route path="/idp" element={<Protected roles={EMP}><IdpList /></Protected>} />
          <Route path="/idp/new" element={<Protected roles={EMP}><IdpForm /></Protected>} />
          <Route path="/idp/:id" element={<Protected roles={EMP}><IdpDetail /></Protected>} />
          <Route path="/idp/:id/edit" element={<Protected roles={EMP}><IdpForm /></Protected>} />
          <Route path="/apply" element={<Protected roles={EMP}><Apply /></Protected>} />
          <Route path="/apply/confirmation/:appId" element={<Protected roles={EMP}><Apply mode="confirmation" /></Protected>} />
          <Route path="/applications" element={<Protected roles={EMP}><AppList /></Protected>} />
          <Route path="/applications/:id" element={<Protected roles={[...EMP, ...REVIEW_ROLES]}><AppDetail /></Protected>} />
          <Route path="/permit/:appId" element={<Protected roles={EMP}><Permit /></Protected>} />
          <Route path="/calendar" element={<Protected><CalendarPage /></Protected>} />
          <Route path="/records" element={<Protected roles={EMP}><Records /></Protected>} />
          <Route path="/profile" element={<Protected><Profile /></Protected>} />
          <Route path="/review" element={<Protected roles={REVIEW_ROLES}><Review /></Protected>} />
          <Route path="/admin" element={<Protected roles={['Admin']}><Admin /></Protected>} />

          <Route path="/print/idp/:id" element={<RequireAuth><PrintIdp /></RequireAuth>} />
          <Route path="/print/permit/:appId" element={<RequireAuth><PrintPermit /></RequireAuth>} />
          <Route path="/print/transcript" element={<RequireAuth roles={EMP}><PrintTranscript /></RequireAuth>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toasts />
      </BrowserRouter>
    </AppProvider>
  )
}