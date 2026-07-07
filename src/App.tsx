import { useState, useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { ThemeProvider } from './hooks/useTheme'
import { AuthProvider, useAuth } from './api/auth'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Modules from './pages/Modules'
import Lab from './pages/Lab'
import Profile from './pages/Profile'
import PublicProfile from './pages/PublicProfile'
import PracticeTerminal from './pages/PracticeTerminal'
import Leaderboard from './pages/Leaderboard'
import Community from './pages/Community'
import CommunityDetail from './pages/CommunityDetail'
import CreateContent from './pages/CreateContent'
import MyAssignments from './pages/MyAssignments'
import SubmissionReview from './pages/SubmissionReview'
import TechHub from './pages/TechHub'
import RecruiterDashboard from './pages/RecruiterDashboard'
import CompanyDashboard from './pages/CompanyDashboard'
import Jobs from './pages/Jobs'
import JobDetail from './pages/JobDetail'
import MyApplications from './pages/MyApplications'
import ExamRegister from './pages/ExamRegister'
import ExamSession from './pages/ExamSession'
import Incidents from './pages/Incidents'
import IncidentArena from './pages/IncidentArena'
import SQLPlayground from './pages/SQLPlayground'
import CodePlayground from './pages/CodePlayground'
import ToastContainer from './components/Toast'
import SearchModal from './components/SearchModal'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="p-8 text-center text-muted">Memuat...</div>
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

function AppContent() {
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
      if (e.key === 'Escape') setSearchOpen(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/modules/:trackSlug" element={<ProtectedRoute><Modules /></ProtectedRoute>} />
        <Route path="/lab/:scenarioId" element={<ProtectedRoute><Lab /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/profile/:userId" element={<ProtectedRoute><PublicProfile /></ProtectedRoute>} />
        <Route path="/terminal" element={<ProtectedRoute><PracticeTerminal /></ProtectedRoute>} />
        <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
        <Route path="/community" element={<Community />} />
        <Route path="/community/create" element={<ProtectedRoute><CreateContent /></ProtectedRoute>} />
        <Route path="/community/:id/edit" element={<ProtectedRoute><CreateContent /></ProtectedRoute>} />
        <Route path="/community/:id" element={<CommunityDetail />} />
        <Route path="/community/:scenarioId/submissions" element={<ProtectedRoute><SubmissionReview /></ProtectedRoute>} />
        <Route path="/assignments" element={<ProtectedRoute><MyAssignments /></ProtectedRoute>} />
        <Route path="/tech-hub" element={<ProtectedRoute><TechHub /></ProtectedRoute>} />
        <Route path="/recruiter" element={<ProtectedRoute><RecruiterDashboard /></ProtectedRoute>} />
        <Route path="/company/manage" element={<ProtectedRoute><CompanyDashboard /></ProtectedRoute>} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/jobs/:id" element={<JobDetail />} />
        <Route path="/profile/applications" element={<ProtectedRoute><MyApplications /></ProtectedRoute>} />
        <Route path="/exam/join/:token" element={<ExamRegister />} />
        <Route path="/exam/session/:candidateId" element={<ProtectedRoute><ExamSession /></ProtectedRoute>} />
        <Route path="/incidents" element={<ProtectedRoute><Incidents /></ProtectedRoute>} />
        <Route path="/incidents/:slug" element={<ProtectedRoute><IncidentArena /></ProtectedRoute>} />
        <Route path="/playground/sql" element={<ProtectedRoute><SQLPlayground /></ProtectedRoute>} />
        <Route path="/playground/code" element={<ProtectedRoute><CodePlayground /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      <ToastContainer />
      {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} />}
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  )
}
