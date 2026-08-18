import { useState, useEffect } from 'react'
import { Search, UserPlus, UserCheck, Heart, MessageCircle, Send, X } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import useStore from '../store/useStore'

const Explore = () => {
  const { user: currentUser } = useStore()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState('users')
  const [searchResults, setSearchResults] = useState([])
  const [discoverUsers, setDiscoverUsers] = useState([])
  const [explorePosts, setExplorePosts] = useState([])
  const [expandedComments, setExpandedComments] = useState({})
  const [comments, setComments] = useState({})
  const [commentInputs, setCommentInputs] = useState({})
  const [searchTimeout, setSearchTimeout] = useState(null)

  useEffect(() => {
    fetchDiscoverUsers()
    fetchExplorePosts()
  }, [])

  useEffect(() => {
    if (searchTimeout) {
      clearTimeout(searchTimeout)
    }

    if (searchQuery.trim()) {
      setSearchTimeout(setTimeout(() => {
        performSearch()
      }, 500))
    } else {
      setSearchResults([])
    }

    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout)
      }
    }
  }, [searchQuery, activeTab])

  const fetchDiscoverUsers = async () => {
    try {
      const [res1, res2, res3] = await Promise.all([
        api.get('/api/search/users?q=a'),
        api.get('/api/search/users?q=e'),
        api.get('/api/search/users?q=t'),
      ])
      const allUsers = [...res1.data, ...res2.data, ...res3.data]
      const unique = allUsers.filter((user, index, self) =>
        index === self.findIndex(u => u.user_id === user.user_id)
      )
      const filtered = unique.filter(u => u.user_id !== currentUser?.user_id)
      
      const withFollowStatus = await Promise.all(
        filtered.map(async (user) => {
          try {
            const res = await api.get('/api/follows/check/' + user.user_id)
            return {...user, isFollowing: res.data.is_following}
          } catch {
            return {...user, isFollowing: false}
          }
        })
      )
      setDiscoverUsers(withFollowStatus.slice(0, 9))
    } catch (error) {
      console.error('Failed to fetch users:', error)
    }
  }

  const fetchExplorePosts = async () => {
    try {
      const response = await api.get('/api/posts/explore')
      setExplorePosts(response.data)
    } catch (error) {
      console.error('Failed to fetch explore posts:', error)
    }
  }

  const performSearch = async () => {
    if (!searchQuery.trim()) return

    try {
      if (activeTab === 'users') {
        const response = await api.get('/api/search/users?q=' + searchQuery)
        setSearchResults(response.data)
      } else {
        const response = await api.get('/api/search/posts?q=' + searchQuery)
        setSearchResults(response.data)
      }
    } catch (error) {
      console.error('Search failed:', error)
    }
  }

  const handleFollow = async (userId, isFollowing) => {
    try {
      if (isFollowing) {
        await api.delete('/api/follows/' + userId)
        toast.success('Unfollowed successfully')
      } else {
        await api.post('/api/follows/' + userId)
        toast.success('Following!')
      }
      setDiscoverUsers(prev => prev.map(u => 
        u.user_id === userId 
          ? {...u, isFollowing: !isFollowing}
          : u
      ))
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to follow')
    }
  }

  const handleLike = async (postId, isLiked) => {
    try {
      if (isLiked) {
        await api.delete(`/api/posts/${postId}/like`)
      } else {
        await api.post(`/api/posts/${postId}/like`)
      }
      setExplorePosts(posts.map(post => 
        post.post_id === postId 
          ? { 
              ...post, 
              is_liked: !isLiked,
              like_count: isLiked ? post.like_count - 1 : post.like_count + 1
            }
          : post
      ))
      setSearchResults(results.map(post => 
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
      
      const updatePosts = (posts) => posts.map(post =>
        post.post_id === postId
          ? { ...post, comment_count: post.comment_count + 1 }
          : post
      )
      setExplorePosts(updatePosts(explorePosts))
      setSearchResults(updatePosts(searchResults))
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
    color: 'var(--text-primary)'
  }

  const tabStyle = {
    background: 'var(--bg-tertiary)',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 16px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    color: 'var(--text-secondary)',
    transition: 'all 0.2s'
  }

  const activeTabStyle = {
    ...tabStyle,
    background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
    color: 'white'
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Search Bar */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ position: 'relative', marginBottom: '16px' }}>
          <Search size={20} style={{
            position: 'absolute',
            left: '16px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-muted)'
          }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search users or posts..."
            onKeyPress={(e) => e.key === 'Enter' && performSearch()}
            style={{
              width: '100%',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '12px 16px 12px 48px',
              color: 'var(--text-primary)',
              fontSize: '16px',
              outline: 'none',
              transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.target.style.borderColor = 'var(--accent-primary)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--border-color)'}
          />
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setActiveTab('users')}
            style={activeTab === 'users' ? activeTabStyle : tabStyle}
          >
            Users
          </button>
          <button
            onClick={() => setActiveTab('posts')}
            style={activeTab === 'posts' ? activeTabStyle : tabStyle}
          >
            Posts
          </button>
        </div>
      </div>

      {/* Search Results */}
      {searchQuery && searchResults.length > 0 && (
        <div style={{ marginBottom: '32px' }}>
          <h2 style={sectionTitleStyle}>
            Search Results ({activeTab})
          </h2>
          {activeTab === 'users' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
              {searchResults.map(u => (
                <div key={u.user_id} style={cardStyle}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                    <div style={{ ...avatarStyle, width: '60px', height: '60px', fontSize: '24px' }}>
                      {u.username?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>
                        {u.username}
                      </h3>
                      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                        {u.follower_count || 0} followers
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {u.isFollowing ? (
                        <button
                          onClick={() => handleFollow(u.user_id, u.isFollowing)}
                          style={{
                            ...gradientButtonStyle,
                            background: 'var(--bg-tertiary)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <UserCheck size={16} />
                          Following
                        </button>
                      ) : (
                        <button
                          onClick={() => handleFollow(u.user_id, u.isFollowing)}
                          style={{
                            ...gradientButtonStyle,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <UserPlus size={16} />
                          Follow
                        </button>
                      )}
                      <button
                        onClick={() => navigate('/chat/' + u.user_id)}
                        style={{
                          background: 'var(--bg-tertiary)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                          borderRadius: '8px',
                          padding: '8px 12px',
                          cursor: 'pointer',
                          fontSize: '13px',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'var(--bg-secondary)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'var(--bg-tertiary)'
                        }}
                      >
                        💬 Message
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div>
              {searchResults.map(post => (
                <div key={post.post_id} style={cardStyle}>
                  <div style={{ display: 'flex', gap: '12px' }}>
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
          )}
        </div>
      )}

      {!searchQuery && (
        <>
          {activeTab === 'users' && (
            /* Discover Users */
            <div style={{ marginBottom: '32px' }}>
              <h2 style={sectionTitleStyle}>Discover People</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                {discoverUsers.map(u => (
                  <div key={u.user_id} style={cardStyle}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                      <div style={{ ...avatarStyle, width: '60px', height: '60px', fontSize: '24px' }}>
                        {u.username?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>
                          {u.username}
                        </h3>
                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                          {u.follower_count || 0} followers
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {u.isFollowing ? (
                          <button
                            onClick={() => handleFollow(u.user_id, u.isFollowing)}
                            style={{
                              ...gradientButtonStyle,
                              background: 'var(--bg-tertiary)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-primary)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            <UserCheck size={16} />
                            Following
                          </button>
                        ) : (
                          <button
                            onClick={() => handleFollow(u.user_id, u.isFollowing)}
                            style={{
                              ...gradientButtonStyle,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            <UserPlus size={16} />
                            Follow
                          </button>
                        )}
                        <button
                          onClick={() => navigate('/chat/' + u.user_id)}
                          style={{
                            background: 'var(--bg-tertiary)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            borderRadius: '8px',
                            padding: '8px 12px',
                            cursor: 'pointer',
                            fontSize: '13px',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'var(--bg-secondary)'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'var(--bg-tertiary)'
                          }}
                        >
                          💬 Message
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'posts' && (
            /* Explore Posts */
            <div>
              <h2 style={sectionTitleStyle}>Explore Posts</h2>
              {explorePosts.map(post => (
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
                            alt="Post"
                            style={{
                              width: '100%',
                              maxHeight: '400px',
                              objectFit: 'cover',
                              borderRadius: '8px',
                              marginTop: '12px',
                              border: '1px solid var(--border-color)'
                            }}
                            onError={(e) => { e.target.style.display = 'none' }}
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
                    {post.user_id === currentUser?.user_id && (
                      <button
                        onClick={() => {
                          if (confirm('Are you sure you want to delete this post?')) {
                            api.delete(`/api/posts/${post.post_id}`)
                              .then(() => {
                                toast.success('Post deleted')
                                setExplorePosts(posts.filter(p => p.post_id !== post.post_id))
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
          )}
        </>
      )}
    </div>
  )
}

export default Explore
