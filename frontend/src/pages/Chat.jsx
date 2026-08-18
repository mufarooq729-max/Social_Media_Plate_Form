import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Send, Search, ArrowLeft, Circle, Image as ImageIcon } from 'lucide-react'
import { toast } from 'react-hot-toast'
import api from '../api/axios'
import useStore from '../store/useStore'

const Chat = () => {
  const { userId } = useParams()
  const { user: currentUser } = useStore()
  const [conversations, setConversations] = useState([])
  const [activeConv, setActiveConv] = useState(null)
  const activeConvRef = useRef(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [wsConnected, setWsConnected] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)
  const messagesEndRef = useRef(null)
  const wsRef = useRef(null)
  const imageInputRef = useRef(null)

  const formatTime = (timestamp) => {
    if (!timestamp) return ''
    try {
      const date = new Date(timestamp)
      if (isNaN(date.getTime())) {
        const cleaned = String(timestamp).replace(' ', 'T')
        const date2 = new Date(cleaned)
        if (isNaN(date2.getTime())) return ''
        return date2.toLocaleTimeString([], {
          hour: '2-digit', minute: '2-digit'
        })
      }
      return date.toLocaleTimeString([], {
        hour: '2-digit', minute: '2-digit'
      })
    } catch {
      return ''
    }
  }

  const timeAgo = (timestamp) => {
    if (!timestamp) return ''
    try {
      let date = new Date(timestamp)
      if (isNaN(date.getTime())) {
        date = new Date(String(timestamp).replace(' ', 'T'))
      }
      if (isNaN(date.getTime())) return ''
      const diff = Date.now() - date.getTime()
      const mins = Math.floor(diff / 60000)
      const hours = Math.floor(diff / 3600000)
      const days = Math.floor(diff / 86400000)
      if (mins < 1) return 'now'
      if (mins < 60) return mins + 'm'
      if (hours < 24) return hours + 'h'
      return days + 'd'
    } catch {
      return ''
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchConversations = async () => {
    try {
      const res = await api.get('/api/chat/conversations')
      setConversations(res.data)
    } catch (error) {
      console.error('Failed to fetch conversations')
    }
  }

  const openConversation = async (conv) => {
    setActiveConv(conv)
    activeConvRef.current = conv
    try {
      const res = await api.get('/api/chat/messages/' + conv.conv_id)
      setMessages(res.data)
      setTimeout(scrollToBottom, 100)
      fetchConversations()
    } catch (error) {
      toast.error('Failed to load messages')
    }
  }

  const startChat = async (otherUserId) => {
    try {
      const res = await api.post('/api/chat/conversation/' + otherUserId)
      setSearchQuery('')
      setSearchResults([])
      await fetchConversations()
      const conv = {
        conv_id: res.data.conv_id,
        other_user_id: res.data.other_user_id,
        other_username: res.data.other_username,
        other_avatar: res.data.other_avatar,
        is_online: res.data.is_online
      }
      openConversation(conv)
    } catch (error) {
      toast.error('Failed to start chat')
    }
  }

  const sendMessage = async () => {
    if (!newMessage.trim() && !selectedImage) return
    if (!activeConv) return

    try {
      const res = await api.post('/api/chat/messages/' + activeConv.conv_id, {
        content: newMessage.trim() || null,
        media_url: selectedImage || null
      })
      setMessages(prev => [...prev, res.data])
      setNewMessage('')
      setSelectedImage(null)
      setTimeout(scrollToBottom, 50)
      fetchConversations()
    } catch (error) {
      toast.error('Failed to send message')
    }
  }

  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const maxWidth = 800
        const scale = maxWidth / img.width
        canvas.width = maxWidth
        canvas.height = img.height * scale
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        const compressed = canvas.toDataURL('image/jpeg', 0.7)
        setSelectedImage(compressed)
      }
      img.src = event.target.result
    }
    reader.readAsDataURL(file)
  }

  useEffect(() => {
    if (!currentUser?.user_id) return

    const token = JSON.parse(
      localStorage.getItem('social-media-store') || '{}'
    )?.state?.token

    const ws = new WebSocket(
      'ws://localhost:8000/api/chat/ws/' + currentUser.user_id
    )

    ws.onopen = () => setWsConnected(true)

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'new_message') {
        const currentConv = activeConvRef.current
        if (currentConv && data.conv_id === currentConv.conv_id) {
          setMessages(prev => [...prev, data])
          scrollToBottom()
        }
        fetchConversations()
      }
    }

    ws.onclose = () => setWsConnected(false)
    wsRef.current = ws

    return () => ws.close()
  }, [currentUser?.user_id])

  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([])
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/api/search/users?q=' + searchQuery)
        setSearchResults(res.data.filter(u => u.user_id !== currentUser?.user_id))
      } catch {}
    }, 400)
    return () => clearTimeout(timer)
  }, [searchQuery, currentUser?.user_id])

  useEffect(() => {
    if (userId && currentUser?.user_id) {
      startChat(parseInt(userId))
    }
    fetchConversations()
  }, [userId, currentUser?.user_id])

  const avatarStyle = {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontWeight: 'bold',
    fontSize: '18px',
    position: 'relative'
  }

  const onlineIndicator = {
    position: 'absolute',
    bottom: '0',
    right: '0',
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    background: '#10b981',
    border: '2px solid var(--bg-secondary)'
  }

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      background: 'var(--bg-primary)'
    }}>
      {/* Left Panel - Conversation List */}
      <div style={{
        width: '360px',
        minWidth: '360px',
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{
          padding: '20px',
          borderBottom: '1px solid var(--border-color)'
        }}>
          <h2 style={{
            fontSize: '24px',
            fontWeight: '700',
            color: 'var(--text-primary)',
            margin: 0
          }}>
            Messages
          </h2>
        </div>

        {/* Search Bar */}
        <div style={{ padding: '12px 16px' }}>
          <div style={{ position: 'relative' }}>
            <Search size={18} style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)'
            }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users..."
              style={{
                width: '100%',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                borderRadius: '24px',
                padding: '10px 12px 10px 40px',
                color: 'var(--text-primary)',
                fontSize: '14px',
                outline: 'none'
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--accent-primary)'}
              onBlur={(e) => e.target.style.borderColor = 'var(--border-color)'}
            />
          </div>
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div style={{
            padding: '0 16px 12px',
            borderBottom: '1px solid var(--border-color)'
          }}>
            {searchResults.map(u => (
              <div
                key={u.user_id}
                onClick={() => startChat(u.user_id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-tertiary)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <div style={avatarStyle}>
                  {u.username?.[0]?.toUpperCase() || 'U'}
                </div>
                <div>
                  <div style={{
                    fontWeight: '600',
                    color: 'var(--text-primary)',
                    fontSize: '14px'
                  }}>
                    {u.username}
                  </div>
                  <div style={{
                    fontSize: '12px',
                    color: 'var(--text-secondary)'
                  }}>
                    {u.follower_count || 0} followers
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Conversations List */}
        <div style={{
          flex: 1,
          overflowY: 'auto'
        }}>
          {conversations.map(conv => (
            <div
              key={conv.conv_id}
              onClick={() => openConversation(conv)}
              style={{
                padding: '12px 16px',
                cursor: 'pointer',
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                borderBottom: '1px solid var(--border-color)',
                transition: 'background 0.2s',
                background: activeConv?.conv_id === conv.conv_id ? 'var(--bg-tertiary)' : 'transparent',
                borderLeft: activeConv?.conv_id === conv.conv_id ? '3px solid var(--accent-primary)' : '3px solid transparent'
              }}
              onMouseEnter={(e) => {
                if (activeConv?.conv_id !== conv.conv_id) {
                  e.currentTarget.style.background = 'var(--bg-tertiary)'
                }
              }}
              onMouseLeave={(e) => {
                if (activeConv?.conv_id !== conv.conv_id) {
                  e.currentTarget.style.background = 'transparent'
                }
              }}
            >
              <div style={avatarStyle}>
                {conv.other_username?.[0]?.toUpperCase() || 'U'}
                {conv.is_online && <div style={onlineIndicator} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '2px'
                }}>
                  <span style={{
                    fontWeight: conv.unread_count > 0 ? '700' : '600',
                    color: 'var(--text-primary)',
                    fontSize: '14px'
                  }}>
                    {conv.other_username}
                  </span>
                  {conv.last_message_at && (
                    <span style={{
                      fontSize: '11px',
                      color: 'var(--text-muted)'
                    }}>
                      {timeAgo(conv.last_message_at)}
                    </span>
                  )}
                </div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    maxWidth: '180px'
                  }}>
                    {conv.last_message || 'No messages yet'}
                  </span>
                  {conv.unread_count > 0 && (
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
                      minWidth: '18px'
                    }}>
                      {conv.unread_count > 99 ? '99+' : conv.unread_count}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel - Message View */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-primary)'
      }}>
        {!activeConv ? (
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px'
          }}>
            <Circle size={80} style={{ color: 'var(--text-muted)' }} />
            <p style={{
              fontSize: '18px',
              color: 'var(--text-secondary)',
              textAlign: 'center',
              maxWidth: '400px'
            }}>
              Select a conversation or search for someone to chat with
            </p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              background: 'var(--bg-secondary)'
            }}>
              <div style={avatarStyle}>
                {activeConv.other_username?.[0]?.toUpperCase() || 'U'}
                {activeConv.is_online && <div style={onlineIndicator} />}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontWeight: '600',
                  color: 'var(--text-primary)',
                  fontSize: '16px'
                }}>
                  {activeConv.other_username}
                </div>
                <div style={{
                  fontSize: '13px',
                  color: activeConv.is_online ? '#10b981' : 'var(--text-muted)'
                }}>
                  {activeConv.is_online ? 'Online' : 'Offline'}
                </div>
              </div>
            </div>

            {/* Messages Area */}
            <div style={{
              flex: 1,
              overflowY: 'auto',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}>
              {messages.map(msg => (
                <div
                  key={msg.message_id}
                  style={{
                    alignSelf: msg.sender_id === currentUser?.user_id ? 'flex-end' : 'flex-start',
                    maxWidth: '65%'
                  }}
                >
                  <div style={{
                    background: msg.sender_id === currentUser?.user_id
                      ? 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))'
                      : 'var(--bg-tertiary)',
                    color: msg.sender_id === currentUser?.user_id ? 'white' : 'var(--text-primary)',
                    borderRadius: msg.sender_id === currentUser?.user_id
                      ? '18px 18px 4px 18px'
                      : '18px 18px 18px 4px',
                    padding: '10px 14px',
                    wordBreak: 'break-word'
                  }}>
                    {msg.media_url && (
                      <img
                        src={msg.media_url}
                        alt="Attachment"
                        style={{
                          maxWidth: '100%',
                          borderRadius: '8px',
                          marginBottom: '8px'
                        }}
                      />
                    )}
                    {msg.content && (
                      <div style={{ fontSize: '14px', lineHeight: '1.4' }}>
                        {msg.content}
                      </div>
                    )}
                    <div style={{
                      fontSize: '11px',
                      opacity: 0.7,
                      marginTop: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      justifyContent: 'flex-end'
                    }}>
                      {formatTime(msg.created_at)}
                      {msg.sender_id === currentUser?.user_id && (
                        <span>{msg.is_read ? '✓✓' : '✓'}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div style={{
              padding: '16px',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              gap: '8px',
              alignItems: 'center',
              background: 'var(--bg-secondary)'
            }}>
              <input
                type="file"
                ref={imageInputRef}
                onChange={handleImageUpload}
                accept="image/*"
                style={{ display: 'none' }}
              />
              <button
                onClick={() => imageInputRef.current?.click()}
                style={{
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '50%',
                  width: '44px',
                  height: '44px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: 'var(--text-secondary)',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--bg-secondary)'
                  e.currentTarget.style.color = 'var(--text-primary)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'var(--bg-tertiary)'
                  e.currentTarget.style.color = 'var(--text-secondary)'
                }}
              >
                <ImageIcon size={20} />
              </button>
              {selectedImage && (
                <div style={{
                  position: 'relative',
                  width: '44px',
                  height: '44px'
                }}>
                  <img
                    src={selectedImage}
                    alt="Preview"
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '8px',
                      objectFit: 'cover'
                    }}
                  />
                  <button
                    onClick={() => setSelectedImage(null)}
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      right: '-4px',
                      background: '#ef4444',
                      color: 'white',
                      border: 'none',
                      borderRadius: '50%',
                      width: '18px',
                      height: '18px',
                      fontSize: '12px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    ×
                  </button>
                </div>
              )}
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Type a message..."
                style={{
                  flex: 1,
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '24px',
                  padding: '10px 16px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--accent-primary)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--border-color)'}
              />
              <button
                onClick={sendMessage}
                style={{
                  background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
                  border: 'none',
                  borderRadius: '50%',
                  width: '44px',
                  height: '44px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: 'white',
                  transition: 'opacity 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.opacity = '0.8'}
                onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
              >
                <Send size={20} />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Chat
