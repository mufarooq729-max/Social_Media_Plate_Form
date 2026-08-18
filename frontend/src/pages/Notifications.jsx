import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Heart, MessageCircle, UserPlus, Check } from 'lucide-react'
import { toast } from 'react-hot-toast'
import api from '../api/axios'

const Notifications = () => {
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchNotifications()
  }, [])

  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const response = await api.get('/api/notifications/')
      setNotifications(response.data)
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await api.put('/api/notifications/mark-read')
      setNotifications(prev => prev.map(n => ({...n, is_read: 1})))
      toast.success('All notifications marked as read')
    } catch (error) {
      toast.error('Failed to mark as read')
    }
  }

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'like':
        return <Heart size={20} style={{ color: '#ef4444' }} />
      case 'comment':
        return <MessageCircle size={20} style={{ color: '#3b82f6' }} />
      case 'follow':
        return <UserPlus size={20} style={{ color: '#22c55e' }} />
      case 'new_post':
        return <Bell size={20} style={{ color: '#a855f7' }} />
      default:
        return <Bell size={20} style={{ color: 'var(--accent-light)' }} />
    }
  }

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now - date
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  }

  const cardStyle = {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '16px',
    animation: 'fadeIn 0.3s ease'
  }

  const unreadCardStyle = {
    ...cardStyle,
    borderLeft: '3px solid var(--accent-primary)'
  }

  const readCardStyle = {
    ...cardStyle,
    opacity: 0.7
  }

  const gradientButtonStyle = {
    background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 16px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    transition: 'opacity 0.2s'
  }

  const sectionTitleStyle = {
    fontSize: '20px',
    fontWeight: '700',
    marginBottom: '16px',
    color: 'var(--text-primary)',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  }

  const emptyStateStyle = {
    textAlign: 'center',
    padding: '40px',
    color: 'var(--text-muted)',
    fontSize: '16px'
  }

  return (
    <div style={{
      padding: '24px',
      maxWidth: '600px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={sectionTitleStyle}>
          <Bell size={24} style={{ color: 'var(--accent-light)' }} />
          Notifications
        </h2>
        <button
          onClick={handleMarkAllRead}
          style={gradientButtonStyle}
        >
          Mark all as read
        </button>
      </div>

      {/* Notifications List */}
      {loading ? (
        <div style={emptyStateStyle}>
          Loading notifications...
        </div>
      ) : notifications.length === 0 ? (
        <div style={emptyStateStyle}>
          <Bell size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
          <p>No notifications yet</p>
        </div>
      ) : (
        notifications.map(notification => (
          <div
            key={notification.notif_id}
            style={notification.is_read ? readCardStyle : unreadCardStyle}
          >
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <div style={{
                background: 'var(--bg-tertiary)',
                borderRadius: '50%',
                width: '40px',
                height: '40px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                {getNotificationIcon(notification.type)}
              </div>
              <div style={{ flex: 1 }}>
                <p style={{
                  fontSize: '15px',
                  color: 'var(--text-primary)',
                  lineHeight: '1.5',
                  marginBottom: '8px'
                }}>
                  {notification.message}
                </p>
                {notification.type === 'follow' && (
                  <button 
                    onClick={() => navigate('/profile/' + notification.ref_id)}
                    style={{
                      background: 'none',
                      border: '1px solid var(--accent-primary)',
                      color: 'var(--accent-primary)',
                      borderRadius: '6px',
                      padding: '4px 10px',
                      fontSize: '12px',
                      cursor: 'pointer',
                      marginTop: '6px'
                    }}
                  >
                    View Profile
                  </button>
                )}
                <p style={{
                  fontSize: '13px',
                  color: 'var(--text-muted)'
                }}>
                  {formatTimestamp(notification.created_at)}
                </p>
              </div>
              {!notification.is_read && (
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: 'var(--accent-primary)',
                  flexShrink: 0,
                  marginTop: '4px'
                }} />
              )}
            </div>
          </div>
        ))
      )}
    </div>
  )
}

export default Notifications
