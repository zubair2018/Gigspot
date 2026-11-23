import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'

import { AuthProvider, useAuth } from './context/AuthContext'
import { SavedListingsProvider } from './context/SavedListingsContext'
import Navbar from './components/Navbar'
import BottomNav from './components/BottomNav'
import SiteBanner from './components/SiteBanner'
import Home from './pages/Home'

// Every page except Home is loaded only when the visitor opens it.
const AuthPage = lazy(() => import('./pages/AuthPage'))
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'))
const PostJob = lazy(() => import('./pages/PostJob'))
const PostSkill = lazy(() => import('./pages/PostSkill'))
const EditJob = lazy(() => import('./pages/EditJob'))
const EditSkill = lazy(() => import('./pages/EditSkill'))
const JobDetail = lazy(() => import('./pages/JobDetail'))
const MyJobs = lazy(() => import('./pages/MyJobs'))
const MySkills = lazy(() => import('./pages/MySkills'))
const SavedJobs = lazy(() => import('./pages/SavedJobs'))
const Messages = lazy(() => import('./pages/Messages'))
const Chat = lazy(() => import('./pages/Chat'))
const Explore = lazy(() => import('./pages/Explore'))
const PostChooser = lazy(() => import('./pages/PostChooser'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Applicants = lazy(() => import('./pages/Applicants'))
const ProfileEdit = lazy(() => import('./pages/ProfileEdit'))
const PublicProfile = lazy(() => import('./pages/PublicProfile'))
const Notifications = lazy(() => import('./pages/Notifications'))
const Legal = lazy(() => import('./pages/Legal'))

import './gigspot.css'
import './marketplace.css'

// The admin console is code-split: regular visitors never download it.
const Admin = lazy(() => import('./pages/Admin'))

export default function App() {
  return (
    <AuthProvider>
      <SavedListingsProvider>
        <BrowserRouter>
          <Shell />
        </BrowserRouter>
      </SavedListingsProvider>
    </AuthProvider>
  )
}

function Shell() {
  const { pathname } = useLocation()
  const inAdmin = pathname.startsWith('/admin')

  return (
    <>
      {!inAdmin && <SiteBanner />}
      {!inAdmin && <Navbar />}
      {!inAdmin && <BottomNav />}

      <Suspense fallback={<p style={{ padding: 32 }}>Loading…</p>}>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/signin" element={<AuthPage mode="signin" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="/forgot-password" element={<AuthPage mode="reset" />} />
        <Route path="/verify-email" element={<VerifyEmail />} />

        <Route path="/explore" element={<Explore />} />
        <Route path="/talent" element={<Navigate to="/explore?tab=talent" replace />} />
        <Route path="/u/:uid" element={<PublicProfile />} />
        <Route path="/business/:uid" element={<PublicProfile />} />

        <Route path="/terms" element={<Legal page="terms" />} />
        <Route path="/privacy" element={<Legal page="privacy" />} />
        <Route path="/safety" element={<Legal page="safety" />} />

        <Route path="/post" element={<RequireUser><PostChooser /></RequireUser>} />
        <Route path="/dashboard" element={<RequireUser><Dashboard /></RequireUser>} />
        <Route path="/notifications" element={<RequireUser><Notifications /></RequireUser>} />
        <Route path="/profile" element={<RequireUser><ProfileEdit /></RequireUser>} />
        <Route path="/gig/:id/applicants" element={<RequireUser verified><Applicants /></RequireUser>} />

        <Route path="/post-job" element={<RequireUser verified><PostJob /></RequireUser>} />
        <Route path="/post-skill" element={<RequireUser verified><PostSkill /></RequireUser>} />

        <Route path="/edit/:id" element={<RequireUser verified><EditJob /></RequireUser>} />
        <Route path="/edit-skill/:id" element={<RequireUser verified><EditSkill /></RequireUser>} />

        <Route path="/job/:id" element={<JobDetail />} />

        <Route path="/my-jobs" element={<RequireUser><MyJobs /></RequireUser>} />
        <Route path="/my-skills" element={<RequireUser><MySkills /></RequireUser>} />

        <Route path="/saved" element={<RequireUser><SavedJobs /></RequireUser>} />
        <Route path="/messages" element={<RequireUser><Messages /></RequireUser>} />
        <Route path="/chat/:chatId" element={<RequireUser verified><Chat /></RequireUser>} />

        <Route
          path="/admin/*"
          element={
            <RequireUser>
              <Suspense fallback={<p style={{ padding: 32 }}>Loading admin…</p>}>
                <Admin />
              </Suspense>
            </RequireUser>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </>
  )
}

function RequireUser({ children, verified = false }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  const returnTo = `${location.pathname}${location.search}${location.hash}`

  // Public pages render immediately; only protected pages wait for the login check.
  if (loading) return <p style={{ padding: 32 }}>Loading…</p>

  if (!user) {
    return (
      <Navigate
        to={`/signin?returnTo=${encodeURIComponent(returnTo)}`}
        replace
      />
    )
  }

  if (verified && !user.emailVerified) {
    return (
      <Navigate
        to={`/verify-email?returnTo=${encodeURIComponent(returnTo)}`}
        replace
      />
    )
  }

  return children
}