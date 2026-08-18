import React, { useState, useEffect } from 'react'
import { Heart, MessageCircle, Send, Hash, Sparkles, X } from 'lucide-react'
import { toast } from 'react-hot-toast'
import api from '../api/axios'
import useStore from '../store/useStore'
import CreatePostModal from '../components/CreatePostModal'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError(error) {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{padding: '20px', color: 'var(--text-primary)'}}>
          <h3>Something went wrong. Please refresh.</h3>
          <button onClick={() => this.setState({hasError: false})}>
            Try Again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

const Home = () => {
  const { user } = useStore()
  const [posts, setPosts] = useState([])
  const [expandedComments, setExpandedComments] = useState({})
  const [comments, setComments] = useState({})
  const [commentInputs, setCommentInputs] = useState({})
  const [aiChatInput, setAiChatInput] = useState('')
  const [aiChatHistory, setAiChatHistory] = useState([])
  const [trendingHashtags, setTrendingHashtags] = useState([])
  const [isExplore, setIsExplore] = useState(false)
  const [showCreatePost, setShowCreatePost] = useState(false)

  useEffect(() => {
    fetchFeed()
    fetchTrendingHashtags()
  }, [])

  const fetchFeed = async () => {
    try {
      const response = await api.get('/api/posts/feed')
      if (response.data.length === 0) {
        const exploreResponse = await api.get('/api/posts/explore')
        setPosts(exploreResponse.data)
        setIsExplore(true)
      } else {
        setPosts(response.data)
        setIsExplore(false)
      }
    } catch (error) {
      console.error('Failed to fetch feed:', error)
    }
  }

  const fetchTrendingHashtags = async () => {
    try {
      const response = await api.get('/api/trending/hashtags')
      setTrendingHashtags(response.data)
    } catch (error) {
      console.error('Failed to fetch trending hashtags:', error)
    }
  }

  const handleLike = async (postId, isLiked) => {
    try {
      if (isLiked) {
        await api.delete(`/api/posts/${postId}/like`)
      } else {
        await api.post(`/api/posts/${postId}/like`)
      }
      setPosts(posts.map(post => 
        post.post_id === postId 
          ? { 
              ...post, 
              is_liked: !isLiked,
              like_count: isLiked ? post.like_count - 1 : post.like_count + 1
            }
          : post
      ))
    } catch (error) {
      toast.error('Failed to update like')
    }
  }

  const toggleComments = async (postId) => {
    setExpandedComments(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }))

    if (!expandedComments[postId]) {
      try {
        const response = await api.get(`/api/comments/${postId}`)
        setComments(prev => ({
          ...prev,
          [postId]: response.data
        }))
      } catch (error) {
        console.error('Failed to fetch comments:', error)
      }
    }
  }

  const handleComment = async (postId) => {
    const content = commentInputs[postId]
    if (!content?.trim()) {
      toast.error('Please enter a comment')
      return
    }

    try {
      await api.post(`/api/comments/${postId}`, { content })
      toast.success('Comment added')
      setCommentInputs(prev => ({ ...prev, [postId]: '' }))
      const response = await api.get(`/api/comments/${postId}`)
      setComments(prev => ({
        ...prev,
        [postId]: response.data
      }))
      setPosts(posts.map(post =>
        post.post_id === postId
          ? { ...post, comment_count: post.comment_count + 1 }
          : post
      ))
    } catch (error) {
      toast.error('Failed to add comment')
    }
  }

  const handleDeletePost = async (postId) => {
    if (!confirm('Are you sure you want to delete this post?')) {
      return
    }

    try {
      await api.delete(`/api/posts/${postId}`)
      toast.success('Post deleted')
      setPosts(posts.filter(post => post.post_id !== postId))
    } catch (error) {
      toast.error('Failed to delete post')
    }
  }

  const handleAIChat = async () => {
    if (!aiChatInput.trim()) {
      return
    }

    const userMessage = aiChatInput
    setAiChatInput('')

    try {
      const response = await api.post('/api/agents/engagement/chat', {
        message: userMessage,
        conversation_history: aiChatHistory
      })
      
      setAiChatHistory(prev => [
        ...prev.slice(-2),
        { role: 'user', content: userMessage },
        { role: 'assistant', content: response.data.response }
      ])
    } catch (error) {
      toast.error('Failed to get AI response')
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

  const avatarStyle = {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontWeight: 'bold',
    fontSize: '16px'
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

  const rightPanelCardStyle = {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '20px',
    position: 'sticky',
    top: '20px'
  }

  const hashtagChipStyle = {
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    borderRadius: '20px',
    padding: '4px 12px',
    fontSize: '13px',
    cursor: 'pointer',
    display: 'inline-block',
    margin: '4px',
    color: 'var(--text-primary)',
    transition: 'all 0.2s'
  }

  return (
    <>
    <ErrorBoundary>
      <div style={{
        display: 'flex',
        gap: '24px',
        padding: '24px',
        maxWidth: '1200px',
        margin: '0 auto'
      }}>
      {/* Left/Main Column */}
      <div style={{ flex: '0 0 65%' }}>
        {/* Feed Header */}
        <h2 style={{
          fontSize: '24px',
          fontWeight: '700',
          color: 'var(--text-primary)',
          marginBottom: '16px'
        }}>Your Feed</h2>

        {/* Feed Posts */}
        {isExplore && (
          <div style={{
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--accent-primary)',
            borderRadius: '8px',
            padding: '12px',
            marginBottom: '16px',
            fontSize: '13px',
            color: 'var(--text-secondary)'
          }}>
            Showing all posts — follow users to see personalized feed
          </div>
        )}

        {posts.map(post => (
          <div key={post.post_id} style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', gap: '12px', flex: 1 }}>
                <div style={avatarStyle}>
                  {post.username?.[0]?.toUpperCase() || 'U'}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ 
                      fontWeight: '600', 
                      color: 'var(--text-primary)',
                      fontSize: '15px'
                    }}>
                      {post.username}
                    </span>
                    <span style={{ 
                      fontSize: '13px', 
                      color: 'var(--text-muted)' 
                    }}>
                      {formatTimestamp(post.created_at)}
                    </span>
                  </div>
                  <p style={{ 
                    marginTop: '8px', 
                    color: 'var(--text-primary)',
                    fontSize: '15px',
                    lineHeight: '1.5',
                    whiteSpace: 'pre-wrap'
                  }}>
                    {post.content}
                  </p>
                  {post.media_url && (
                    <img 
                      src={post.media_url}
                      style={{
                        width: '100%',
                        maxHeight: '400px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        marginTop: '12px',
                        border: '1px solid var(--border-color)'
                      }}
                    />
                  )}
                  {post.video_url && (
                    post.video_url.match(/\.(mp3|wav|ogg|m4a)$/i) ? (
                      <audio 
                        controls
                        src={'http://localhost:8000' + post.video_url}
                        style={{width: '100%', marginTop: '12px'}}
                      />
                    ) : (
                      <video 
                        controls
                        src={'http://localhost:8000' + post.video_url}
                        style={{
                          width: '100%',
                          maxHeight: '400px',
                          borderRadius: '8px',
                          marginTop: '12px',
                          border: '1px solid var(--border-color)'
                        }}
                      />
                    )
                  )}
                </div>
              </div>
              {post.user_id === user?.user_id && (
                <button
                  onClick={() => handleDeletePost(post.post_id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                    padding: '4px',
                    transition: 'color 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.color = 'var(--danger)'
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.color = 'var(--text-muted)'
                  }}
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <div style={{ 
              display: 'flex', 
              gap: '24px', 
              marginTop: '16px',
              paddingTop: '12px',
              borderTop: '1px solid var(--border-color)'
            }}>
              <button
                onClick={() => handleLike(post.post_id, post.is_liked)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: post.is_liked ? '#ef4444' : 'var(--text-secondary)',
                  fontSize: '14px',
                  transition: 'color 0.2s'
                }}
              >
                <Heart size={18} fill={post.is_liked ? 'currentColor' : 'none'} />
                {post.like_count}
              </button>
              <button
                onClick={() => toggleComments(post.post_id)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: 'var(--text-secondary)',
                  fontSize: '14px',
                  transition: 'color 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.target.style.color = 'var(--text-primary)'
                }}
                onMouseLeave={(e) => {
                  e.target.style.color = 'var(--text-secondary)'
                }}
              >
                <MessageCircle size={18} />
                {post.comment_count}
              </button>
            </div>

            {expandedComments[post.post_id] && (
              <div style={{ marginTop: '16px' }}>
                <div style={{ 
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '12px',
                  marginBottom: '12px'
                }}>
                  {comments[post.post_id]?.map(comment => (
                    <div 
                      key={comment.comment_id} 
                      style={{ 
                        marginBottom: '12px',
                        paddingBottom: '12px',
                        borderBottom: '1px solid var(--border-color)'
                      }}
                    >
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <div style={{ 
                          ...avatarStyle, 
                          width: '32px', 
                          height: '32px',
                          fontSize: '13px'
                        }}>
                          {comment.username?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div>
                          <span style={{ 
                            fontWeight: '600', 
                            color: 'var(--text-primary)',
                            fontSize: '14px'
                          }}>
                            {comment.username}
                          </span>
                          <p style={{ 
                            marginTop: '4px',
                            color: 'var(--text-primary)',
                            fontSize: '14px'
                          }}>
                            {comment.content}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    value={commentInputs[post.post_id] || ''}
                    onChange={(e) => setCommentInputs(prev => ({
                      ...prev,
                      [post.post_id]: e.target.value
                    }))}
                    placeholder="Write a comment..."
                    style={{
                      flex: 1,
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '20px',
                      padding: '8px 16px',
                      color: 'var(--text-primary)',
                      fontSize: '14px',
                      outline: 'none'
                    }}
                  />
                  <button
                    onClick={() => handleComment(post.post_id)}
                    style={{
                      background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
                      border: 'none',
                      borderRadius: '50%',
                      width: '36px',
                      height: '36px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'white'
                    }}
                  >
                    <Send size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Right Panel */}
      <div style={{ flex: '0 0 35%' }}>
        {/* AI Engagement Assistant */}
        <div style={rightPanelCardStyle}>
          <h3 style={{ 
            fontSize: '16px', 
            fontWeight: '600', 
            marginBottom: '16px',
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Sparkles size={18} style={{ color: 'var(--accent-light)' }} />
            AI Engagement Assistant
          </h3>
          <div style={{ 
            background: 'var(--bg-tertiary)', 
            borderRadius: '8px', 
            padding: '12px',
            marginBottom: '12px',
            maxHeight: '200px',
            overflowY: 'auto'
          }}>
            {aiChatHistory.length === 0 && (
              <p style={{ 
                fontSize: '13px', 
                color: 'var(--text-muted)',
                fontStyle: 'italic'
              }}>
                Ask the AI for content ideas...
              </p>
            )}
            {aiChatHistory.map((msg, index) => (
              <div 
                key={index} 
                style={{ 
                  marginBottom: '8px',
                  padding: '8px',
                  borderRadius: '6px',
                  background: msg.role === 'user' 
                    ? 'var(--bg-secondary)' 
                    : 'var(--accent-primary)',
                  color: msg.role === 'user' 
                    ? 'var(--text-primary)' 
                    : 'white',
                  fontSize: '13px'
                }}
              >
                {msg.content}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              value={aiChatInput}
              onChange={(e) => setAiChatInput(e.target.value)}
              placeholder="Ask for content ideas..."
              onKeyPress={(e) => e.key === 'Enter' && handleAIChat()}
              style={{
                flex: 1,
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                borderRadius: '20px',
                padding: '8px 16px',
                color: 'var(--text-primary)',
                fontSize: '14px',
                outline: 'none'
              }}
            />
            <button
              onClick={handleAIChat}
              style={{
                background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
                border: 'none',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: 'white'
              }}
            >
              <Send size={16} />
            </button>
          </div>
        </div>

        {/* Trending Hashtags */}
        <div style={{ ...rightPanelCardStyle, marginTop: '24px' }}>
          <h3 style={{ 
            fontSize: '16px', 
            fontWeight: '600', 
            marginBottom: '16px',
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Hash size={18} style={{ color: 'var(--accent-light)' }} />
            Trending Hashtags
          </h3>
          <div>
            {trendingHashtags.map((item, index) => (
              <span
                key={index}
                style={hashtagChipStyle}
                onMouseEnter={(e) => {
                  e.target.style.borderColor = 'var(--accent-primary)'
                }}
                onMouseLeave={(e) => {
                  e.target.style.borderColor = 'var(--border-color)'
                }}
              >
                #{item.tag} ({item.usage_count})
              </span>
            ))}
            {trendingHashtags.length === 0 && (
              <p style={{ 
                fontSize: '13px', 
                color: 'var(--text-muted)',
                fontStyle: 'italic'
              }}>
                No trending hashtags yet
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
    </ErrorBoundary>
    <CreatePostModal 
      isOpen={showCreatePost}
      onClose={() => setShowCreatePost(false)}
      onPostCreated={() => {
        fetchFeed()
        setShowCreatePost(false)
      }}
    />
    </>
  )
}

export default Home
