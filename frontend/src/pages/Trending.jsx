import { useState, useEffect } from 'react'
import { TrendingUp, Hash, RefreshCw, Heart, MessageCircle, Send, X } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import useStore from '../store/useStore'

const Trending = () => {
  const { user } = useStore()
  const navigate = useNavigate()
  const [trendingPosts, setTrendingPosts] = useState([])
  const [trendingHashtags, setTrendingHashtags] = useState([])
  const [refreshing, setRefreshing] = useState(false)
  const [expandedComments, setExpandedComments] = useState({})
  const [comments, setComments] = useState({})
  const [commentInputs, setCommentInputs] = useState({})

  useEffect(() => {
    fetchTrendingPosts()
    fetchTrendingHashtags()
  }, [])

  const fetchTrendingPosts = async () => {
    try {
      const response = await api.get('/api/trending/posts')
      const postsWithLike = response.data.map(row => ({...row, is_liked: false}))
      setTrendingPosts(postsWithLike)
    } catch (error) {
      console.error('Failed to fetch trending posts:', error)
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

  const handleRefresh = async () => {
    try {
      await api.post('/api/trending/refresh')
      const response = await api.get('/api/trending/posts')
      setTrendingPosts(response.data.map(r => ({...r, is_liked: false})))
      const hashResponse = await api.get('/api/trending/hashtags')
      setTrendingHashtags(hashResponse.data)
      toast.success('Trending updated!')
    } catch (error) {
      toast.error('Failed to refresh')
    }
  }

  const handleLike = async (postId, isLiked) => {
    try {
      if (isLiked) {
        await api.delete('/api/posts/' + postId + '/like')
      } else {
        await api.post('/api/posts/' + postId + '/like')
      }
      setTrendingPosts(prev => prev.map(post => 
        post.post_id === postId 
          ? { 
              ...post, 
              is_liked: !isLiked,
              like_count: isLiked ? post.like_count - 1 : post.like_count + 1
            }
          : post
      ))
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update like')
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
      setTrendingPosts(prev => prev.map(post =>
        post.post_id === postId
          ? { ...post, comment_count: post.comment_count + 1 }
          : post
      ))
    } catch (error) {
      toast.error('Failed to add comment')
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

  const sectionTitleStyle = {
    fontSize: '20px',
    fontWeight: '700',
    marginBottom: '16px',
    color: 'var(--text-primary)',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  }

  const hashtagChipStyle = {
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    borderRadius: '20px',
    padding: '8px 16px',
    fontSize: '14px',
    cursor: 'pointer',
    display: 'inline-block',
    margin: '4px',
    color: 'var(--text-primary)',
    transition: 'all 0.2s'
  }

  return (
    <div style={{
      display: 'flex',
      gap: '24px',
      padding: '24px',
      maxWidth: '1200px',
      margin: '0 auto'
    }}>
      {/* Left Column */}
      <div style={{ flex: '0 0 65%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={sectionTitleStyle}>
            <TrendingUp size={24} style={{ color: 'var(--accent-light)' }} />
            Trending Posts
          </h2>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            style={{
              ...gradientButtonStyle,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              opacity: refreshing ? 0.5 : 1,
              cursor: refreshing ? 'not-allowed' : 'pointer'
            }}
          >
            <RefreshCw size={16} style={refreshing ? { animation: 'spin 1s linear infinite' } : {}} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {trendingPosts.map(post => (
          <div key={post.post_id} style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', gap: '12px', flex: 1 }}>
                <div style={avatarStyle}>
                  {post.username?.[0]?.toUpperCase() || 'U'}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '15px' }}>
                      {post.username}
                    </span>
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      {formatTimestamp(post.created_at)}
                    </span>
                  </div>
                  <p style={{ marginTop: '8px', color: 'var(--text-primary)', fontSize: '15px', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>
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
                  onClick={() => {
                    if (confirm('Are you sure you want to delete this post?')) {
                      api.delete(`/api/posts/${post.post_id}`)
                        .then(() => {
                          toast.success('Post deleted')
                          setTrendingPosts(prev => prev.filter(p => p.post_id !== post.post_id))
                        })
                        .catch(() => toast.error('Failed to delete post'))
                    }
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                    padding: '4px',
                    transition: 'color 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.color = 'var(--danger)'}
                  onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
                >
                  <X size={18} />
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '24px', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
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
              >
                <MessageCircle size={18} />
                {post.comment_count}
              </button>
            </div>
            {expandedComments[post.post_id] && (
              <div style={{ marginTop: '16px' }}>
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginBottom: '12px' }}>
                  {comments[post.post_id]?.map(comment => (
                    <div key={comment.comment_id} style={{ marginBottom: '12px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <div style={{ ...avatarStyle, width: '32px', height: '32px', fontSize: '13px' }}>
                          {comment.username?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div>
                          <span style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '14px' }}>
                            {comment.username}
                          </span>
                          <p style={{ marginTop: '4px', color: 'var(--text-primary)', fontSize: '14px' }}>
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
                    onChange={(e) => setCommentInputs(prev => ({ ...prev, [post.post_id]: e.target.value }))}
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

      {/* Right Column */}
      <div style={{ flex: '0 0 35%' }}>
        {/* Trending Hashtags */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '20px',
          position: 'sticky',
          top: '20px'
        }}>
          <h3 style={sectionTitleStyle}>
            <Hash size={24} style={{ color: 'var(--accent-light)' }} />
            Trending Hashtags
          </h3>
          <div>
            {trendingHashtags.map((item, index) => (
              <span
                key={index}
                onClick={() => navigate(`/explore?q=${item.tag}`)}
                style={{
                  ...hashtagChipStyle,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                onMouseEnter={(e) => {
                  e.target.style.borderColor = 'var(--accent-primary)'
                }}
                onMouseLeave={(e) => {
                  e.target.style.borderColor = 'var(--border-color)'
                }}
              >
                <span style={{ color: 'var(--accent-light)' }}>#</span>
                {item.tag}
                <span style={{
                  background: 'var(--accent-primary)',
                  color: 'white',
                  borderRadius: '12px',
                  padding: '2px 8px',
                  fontSize: '12px',
                  fontWeight: '600'
                }}>
                  {item.usage_count}
                </span>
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

          {/* Platform Stats */}
          <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border-color)' }}>
            <h3 style={{ ...sectionTitleStyle, fontSize: '16px', marginBottom: '12px' }}>
              Platform Stats
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px',
                background: 'var(--bg-tertiary)',
                borderRadius: '8px'
              }}>
                <TrendingUp size={20} style={{ color: 'var(--accent-light)' }} />
                <div>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                    Total Trending Posts
                  </p>
                  <p style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>
                    {trendingPosts.length}
                  </p>
                </div>
              </div>
              {trendingHashtags.length > 0 && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px',
                  background: 'var(--bg-tertiary)',
                  borderRadius: '8px'
                }}>
                  <Hash size={20} style={{ color: 'var(--accent-light)' }} />
                  <div>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                      Most Used Hashtag
                    </p>
                    <p style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>
                      #{trendingHashtags[0].tag}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Trending
