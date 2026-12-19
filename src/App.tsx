import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthContext'
import { RequireAuth } from './auth/RequireAuth'
import { Layout } from './components/Layout'
import { AnalysisPage } from './pages/Analysis'
import { DepartmentPage } from './pages/Department'
import { HomePage } from './pages/Home'
import { LoginPage } from './pages/Login'
import { UploadsPage } from './pages/Uploads'

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } })

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="departments/:dept" element={<DepartmentPage />} />
          <Route path="uploads" element={<UploadsPage />} />
          <Route path="analysis" element={<AnalysisPage />} />
          <Route path="analysis/runs/:runId" element={<AnalysisPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
