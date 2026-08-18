import { useState, useEffect, useRef } from 'react'
import { useNavigate, NavLink, useLocation } from 'react-router-dom'
import useStore from '../store/useStore'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { Home, Compass, TrendingUp, User, Bell, Bot, LogOut, Palette, Check, MessageCircle } from 'lucide-react'

const Sidebar = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout, theme, setTheme } = useStore()
  const [showThemePicker, setShowThemePicker] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [unreadMessages, setUnreadMessages] = useState(0)
  const themePickerRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (themePickerRef.current && !themePickerRef.current.contains(event.target)) {
        setShowThemePicker(false)
      }
    }

    if (showThemePicker) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showThemePicker])

  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const response = await api.get('/api/notifications/unread-count')
        setUnreadCount(response.data.unread_count)
      } catch (error) {
        // silently fail
      }
    }
    fetchUnreadCount()
    const interval = setInterval(fetchUnreadCount, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const fetchUnreadMessages = async () => {
      try {
        const res = await api.get('/api/chat/conversations')
        const total = res.data.reduce(
          (sum, conv) => sum + (conv.unread_count || 0), 0)
        setUnreadMessages(total)
      } catch {}
    }
    fetchUnreadMessages()
    const interval = setInterval(fetchUnreadMessages, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (location.pathname === '/notifications') {
      setUnreadCount(0)
    }
  }, [location.pathname])

  const handleLogout = () => {
    logout()
    toast.success('Logged out successfully')
    navigate('/login')
  }

  const themes = [
    { id: 'dark-purple', label: 'Dark Purple', color: '#7c3aed' },
    { id: 'dark-blue', label: 'Dark Blue', color: '#2563eb' },
    { id: 'dark-green', label: 'Dark Green', color: '#059669' },
    { id: 'dark-rose', label: 'Dark Rose', color: '#e11d48' },
    { id: 'light', label: 'Light', color: '#7c3aed' },
  ]

  const navLinkStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 20px',
    color: 'var(--text-secondary)',
    textDecoration: 'none',
    borderRadius: '8px',
    transition: 'all 0.2s ease',
    cursor: 'pointer',
    fontSize: '15px',
    fontWeight: '500',
  }

  const activeNavLinkStyle = {
    ...navLinkStyle,
    background: 'var(--accent-primary)',
    color: '#ffffff',
  }

  const buttonStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 20px',
    color: 'var(--text-secondary)',
    background: 'transparent',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '15px',
    fontWeight: '500',
    transition: 'all 0.2s ease',
    width: '100%',
  }

  const buttonHoverStyle = {
    background: 'var(--bg-tertiary)',
    color: 'var(--text-primary)',
  }

  return (
    <aside style={{
      position: 'fixed',
      left: 0,
      top: 0,
      width: '260px',
      height: '100vh',
      background: 'var(--bg-secondary)',
      borderRight: '1px solid var(--border-color)',
      padding: '24px 16px',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 1000,
    }}>
      {/* Logo */}
      <div style={{
        marginBottom: '32px',
        padding: '0 4px',
      }}>
        <h1 style={{
          fontSize: '28px',
          fontWeight: '700',
          background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          margin: 0,
        }}>
          SocialAI
        </h1>
      </div>

      {/* Navigation Links */}
      <nav style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
      }}>
        <NavLink
          to="/"
          style={({ isActive }) => isActive ? activeNavLinkStyle : navLinkStyle}
        >
          <Home size={20} />
          Home
        </NavLink>

        <NavLink
          to="/explore"
          style={({ isActive }) => isActive ? activeNavLinkStyle : navLinkStyle}
        >
          <Compass size={20} />
          Explore
        </NavLink>

        <NavLink
          to="/trending"
          style={({ isActive }) => isActive ? activeNavLinkStyle : navLinkStyle}
        >
          <TrendingUp size={20} />
          Trending
        </NavLink>

        <NavLink
          to="/notifications"
          style={({ isActive }) => isActive ? activeNavLinkStyle : navLinkStyle}
        >
          <Bell size={20} />
          Notifications
          {unreadCount > 0 && (
            <div style={{
              background: '#ef4444',
              color: 'white',
              borderRadius: '50%',
              width: '18px',
              height: '18px',
              fontSize: '11px',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: 'auto'
            }}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </div>
          )}
        </NavLink>

        <NavLink
          to="/chat"
          style={({ isActive }) => isActive ? activeNavLinkStyle : navLinkStyle}
        >
          <MessageCircle size={20} />
          Messages
          {unreadMessages > 0 && (
            <div style={{
              background: '#ef4444',
              color: 'white',
              borderRadius: '50%',
              width: '18px',
              height: '18px',
              fontSize: '11px',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: 'auto'
            }}>
              {unreadMessages > 99 ? '99+' : unreadMessages}
            </div>
          )}
        </NavLink>

        <NavLink
          to="/ai-agents"
          style={({ isActive }) => isActive ? activeNavLinkStyle : navLinkStyle}
        >
          <Bot size={20} />
          AI Agents
        </NavLink>
      </nav>

      {/* Bottom Section */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        marginTop: 'auto',
        paddingTop: '16px',
        borderTop: '1px solid var(--border-color)',
      }}>
        {/* Profile Link */}
        {user && (
          <NavLink
            to={`/profile/${user.user_id}`}
            style={({ isActive }) => isActive ? activeNavLinkStyle : navLinkStyle}
          >
            <User size={20} />
            Profile
          </NavLink>
        )}

        {/* Theme Switcher */}
        <div style={{ position: 'relative' }} ref={themePickerRef}>
          <button
            onClick={() => setShowThemePicker(!showThemePicker)}
            style={buttonStyle}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--bg-tertiary)'
              e.currentTarget.style.color = 'var(--text-primary)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.color = 'var(--text-secondary)'
            }}
          >
            <Palette size={20} />
            Theme
          </button>

          {/* Theme Picker Popover */}
          {showThemePicker && (
            <div style={{
              position: 'absolute',
              bottom: '60px',
              left: '16px',
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '12px',
              width: '220px',
              zIndex: 1000,
              boxShadow: 'var(--card-shadow)'
            }}>
              {themes.map((t) => (
                <div
                  key={t.id}
                  onClick={() => {
                    setTheme(t.id)
                    setShowThemePicker(false)
                    toast.success('Theme changed to ' + t.label)
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'var(--bg-secondary)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent'
                  }}
                >
                  <div style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: t.color
                  }} />
                  <span style={{
                    flex: 1,
                    fontSize: '14px',
                    color: 'var(--text-primary)'
                  }}>
                    {t.label}
                  </span>
                  {theme === t.id && (
                    <Check size={16} style={{ color: 'var(--accent-primary)' }} />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          style={buttonStyle}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--bg-tertiary)'
            e.currentTarget.style.color = 'var(--text-primary)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent'
            e.currentTarget.style.color = 'var(--text-secondary)'
          }}
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
