import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useEffect } from 'react'
import useStore from './store/useStore'

// Pages (create as empty placeholders for now)
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import Explore from './pages/Explore'
import Trending from './pages/Trending'
import Profile from './pages/Profile'
import Notifications from './pages/Notifications'
import AIAgents from './pages/AIAgents'
import Chat from './pages/Chat'

// Layout
import Layout from './components/Layout'

function ProtectedRoute({ children }) {
  const isAuthenticated = useStore((s) => s.isAuthenticated)
  return isAuthenticated ? children : <Navigate to="/login" />
}

function App() {
  const { theme, setTheme } = useStore()
  
  useEffect(() => {
    // Apply saved theme on app load
    setTheme(theme)
  }, [])

  return (
    <BrowserRouter>
      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--bg-secondary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-color)',
          },
        }}
      />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={<Home />} />
          <Route path="explore" element={<Explore />} />
          <Route path="trending" element={<Trending />} />
          <Route path="profile/:userId" element={<Profile />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="ai-agents" element={<AIAgents />} />
          <Route path="chat" element={<Chat />} />
          <Route path="chat/:userId" element={<Chat />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
