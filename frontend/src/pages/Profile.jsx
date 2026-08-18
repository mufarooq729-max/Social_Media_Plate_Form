import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Users, Heart, FileText, Edit2, Save, X, Brain, Loader, MessageCircle, Send } from 'lucide-react'
import { toast } from 'react-hot-toast'
import api from '../api/axios'
import useStore from '../store/useStore'

const Profile = () => {
  const { userId } = useParams()
  const { user: currentUser } = useStore()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [isFollowing, setIsFollowing] = useState(false)
  const [editingBio, setEditingBio] = useState(false)
  const [newBio, setNewBio] = useState('')
  const [aiInsights, setAiInsights] = useState(null)
  const [loadingInsights, setLoadingInsights] = useState(false)
  const [expandedComments, setExpandedComments] = useState({})
  const [comments, setComments] = useState({})
  const [commentInputs, setCommentInputs] = useState({})
  const [showFollowersModal, setShowFollowersModal] = useState(false)
  const [followersList, setFollowersList] = useState([])
  const [loadingFollowers, setLoadingFollowers] = useState(false)
  const [showFollowingModal, setShowFollowingModal] = useState(false)
  const [followingList, setFollowingList] = useState([])
  const [loadingFollowing, setLoadingFollowing] = useState(false)
  const [avatarHover, setAvatarHover] = useState(false)

  const isOwnProfile = currentUser?.user_id == userId

  useEffect(() => {
    fetchProfile()
    fetchPosts()
    if (isOwnProfile) {
      setNewBio(currentUser?.bio || '')
    }
  }, [userId, currentUser])

  const fetchProfile = async () => {
    try {
      const response = await api.get(`/api/users/${userId}`)
      setProfile(response.data)
      if (!isOwnProfile) {
        checkFollowStatus()
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error)
      toast.error('Failed to load profile')
    }
  }

  const fetchPosts = async () => {
    try {
      const response = await api.get('/api/posts/explore')
      const userPosts = response.data.filter(post => post.user_id == userId)
      setPosts(userPosts)
    } catch (error) {
      console.error('Failed to fetch posts:', error)
    }
  }

  const checkFollowStatus = async () => {
    try {
      const response = await api.get(`/api/follows/check/${userId}`)
      setIsFollowing(response.data.is_following)
    } catch (error) {
      console.error('Failed to check follow status:', error)
    }
  }

  const handleFollow = async () => {
    try {
      await api.post(`/api/follows/${userId}`)
      setIsFollowing(true)
      toast.success('Followed successfully')
      if (profile) {
        setProfile({ ...profile, follower_count: profile.follower_count + 1 })
      }
    } catch (error) {
      toast.error('Failed to follow')
    }
  }

  const handleUnfollow = async () => {
    try {
      await api.delete(`/api/follows/${userId}`)
      setIsFollowing(false)
      toast.success('Unfollowed successfully')
      if (profile) {
        setProfile({ ...profile, follower_count: profile.follower_count - 1 })
      }
    } catch (error) {
      toast.error('Failed to unfollow')
    }
  }

  const handleSaveBio = async () => {
    try {
      await api.put('/api/users/me', { bio: newBio })
      toast.success('Bio updated successfully')
      setEditingBio(false)
      if (currentUser) {
        setProfile({ ...profile, bio: newBio })
      }
    } catch (error) {
      toast.error('Failed to update bio')
    }
  }

  const handleGetAIInsights = async () => {
    setLoadingInsights(true)
    try {
      const response = await api.get('/api/agents/analytics/insights')
      setAiInsights(response.data.insights)
    } catch (error) {
      toast.error('Failed to get AI insights')
    } finally {
      setLoadingInsights(false)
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

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = async () => {
      const canvas = document.createElement('canvas')
      const MAX_SIZE = 100
      let width = img.width
      let height = img.height
      if (width > height) {
        if (width > MAX_SIZE) {
          height = Math.round(height * MAX_SIZE / width)
          width = MAX_SIZE
        }
      } else {
        if (height > MAX_SIZE) {
          width = Math.round(width * MAX_SIZE / height)
          height = MAX_SIZE
        }
      }
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)
      const compressed = canvas.toDataURL('image/jpeg', 0.5)
      URL.revokeObjectURL(objectUrl)
      
      try {
        await api.put('/api/users/me', { avatar_url: compressed })
        setProfile(prev => ({...prev, avatar_url: compressed}))
        toast.success('Profile picture updated!')
      } catch (error) {
        toast.error('Failed to update profile picture')
      }
    }
    img.src = objectUrl
  }

  const handleShowFollowers = async () => {
    setLoadingFollowers(true)
    setShowFollowersModal(true)
    try {
      const response = await api.get('/api/follows/' + userId + '/followers')
      setFollowersList(response.data)
    } catch (error) {
      toast.error('Failed to load followers')
    } finally {
      setLoadingFollowers(false)
    }
  }

  const handleShowFollowing = async () => {
    setLoadingFollowing(true)
    setShowFollowingModal(true)
    try {
      const response = await api.get('/api/follows/' + userId + '/following')
      setFollowingList(response.data)
    } catch (error) {
      toast.error('Failed to load following')
    } finally {
      setLoadingFollowing(false)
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

  if (!profile) {
    return (
      <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading profile...
      </div>
    )
  }

  return (
    <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <input 
        type="file" 
        accept="image/*" 
        ref={fileInputRef} 
        style={{display:'none'}} 
        onChange={handleAvatarChange} 
      />
      {/* Profile Header Card */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
          <div 
            style={{ 
              position: 'relative',
              width: '80px', 
              height: '80px', 
              flexShrink: 0,
              cursor: isOwnProfile ? 'pointer' : 'default'
            }}
            onClick={() => isOwnProfile && fileInputRef.current.click()}
            onMouseEnter={() => isOwnProfile && setAvatarHover(true)}
            onMouseLeave={() => setAvatarHover(false)}
          >
            {profile.avatar_url ? (
              <img 
                src={profile.avatar_url} 
                alt="Avatar"
                style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: '50%',
                  objectFit: 'cover'
                }}
              />
            ) : (
              <div style={{ 
                ...avatarStyle, 
                width: '80px', 
                height: '80px', 
                fontSize: '32px'
              }}>
                {profile.username?.[0]?.toUpperCase() || 'U'}
              </div>
            )}
            {isOwnProfile && avatarHover && (
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '12px',
                fontWeight: '500'
              }}>
                Change
              </div>
            )}
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ 
              fontSize: '28px', 
              fontWeight: '700', 
              color: 'var(--text-primary)',
              marginBottom: '8px'
            }}>
              {profile.username}
            </h2>
            {editingBio ? (
              <div style={{ marginBottom: '16px' }}>
                <textarea
                  value={newBio}
                  onChange={(e) => setNewBio(e.target.value)}
                  placeholder="Write your bio..."
                  style={{
                    width: '100%',
                    minHeight: '80px',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    padding: '12px',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    resize: 'vertical',
                    outline: 'none',
                    marginBottom: '8px',
                    fontFamily: 'inherit'
                  }}
                />
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={handleSaveBio}
                    style={gradientButtonStyle}
                  >
                    <Save size={16} style={{ marginRight: '4px' }} />
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setEditingBio(false)
                      setNewBio(profile.bio || '')
                    }}
                    style={{
                      ...gradientButtonStyle,
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)'
                    }}
                  >
                    <X size={16} style={{ marginRight: '4px' }} />
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p style={{ 
                fontSize: '15px', 
                color: 'var(--text-secondary)', 
                marginBottom: '16px',
                lineHeight: '1.5'
              }}>
                {profile.bio || 'No bio yet'}
              </p>
            )}
            <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
              <div style={{
                background: 'var(--bg-tertiary)',
                borderRadius: '8px',
                padding: '8px 16px',
                textAlign: 'center',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <FileText size={18} style={{ color: 'var(--accent-light)' }} />
                <span style={{ fontSize: '16px', color: 'var(--text-primary)' }}>
                  <strong>{profile.post_count || 0}</strong> posts
                </span>
              </div>
              <div 
                style={{
                  background: 'var(--bg-tertiary)',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  textAlign: 'center',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
                onClick={handleShowFollowers}
              >
                <Users size={18} style={{ color: 'var(--accent-light)' }} />
                <span style={{ fontSize: '16px', color: 'var(--text-primary)' }}>
                  <strong>{profile.follower_count || 0}</strong> followers
                </span>
              </div>
              <div 
                style={{
                  background: 'var(--bg-tertiary)',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  textAlign: 'center',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
                onClick={handleShowFollowing}
              >
                <Heart size={18} style={{ color: 'var(--accent-light)' }} />
                <span style={{ fontSize: '16px', color: 'var(--text-primary)' }}>
                  <strong>{profile.following_count || 0}</strong> following
                </span>
              </div>
            </div>
            {isOwnProfile ? (
              <button
                onClick={() => setEditingBio(true)}
                style={{
                  ...gradientButtonStyle,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Edit2 size={16} />
                Edit Profile
              </button>
            ) : (
              isFollowing ? (
                <button
                  onClick={handleUnfollow}
                  style={{
                    ...gradientButtonStyle,
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)'
                  }}
                >
                  Unfollow
                </button>
              ) : (
                <button
                  onClick={handleFollow}
                  style={gradientButtonStyle}
                >
                  Follow
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* AI Insights (only on own profile) */}
      {isOwnProfile && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white'
            }}>
              <Brain size={24} />
            </div>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>
                AI Performance Insights
              </h3>
            </div>
          </div>
          <button
            onClick={handleGetAIInsights}
            disabled={loadingInsights}
            style={{
              ...gradientButtonStyle,
              opacity: loadingInsights ? 0.5 : 1,
              cursor: loadingInsights ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            {loadingInsights ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Brain size={16} />}
            {loadingInsights ? 'Analyzing...' : 'Analyze My Performance'}
          </button>
          {aiInsights && (
            <div style={{
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              borderLeft: '4px solid var(--accent-primary)',
              borderRadius: '12px',
              padding: '20px',
              marginTop: '16px',
              whiteSpace: 'pre-line',
              color: 'var(--text-primary)',
              fontSize: '14px',
              lineHeight: '1.6'
            }}>
              {aiInsights}
            </div>
          )}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        <button style={activeTabStyle}>Posts</button>
      </div>

      {/* Posts Section */}
      <h3 style={sectionTitleStyle}>{profile.username} Posts</h3>
      {posts.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '40px',
          color: 'var(--text-muted)',
          fontSize: '16px'
        }}>
          No posts yet
        </div>
      ) : (
        posts.map(post => (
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
                      alt="Post image"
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
              {isOwnProfile && (
                <button
                  onClick={() => {
                    if (confirm('Are you sure you want to delete this post?')) {
                      api.delete(`/api/posts/${post.post_id}`)
                        .then(() => {
                          toast.success('Post deleted')
                          setPosts(posts.filter(p => p.post_id !== post.post_id))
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
        ))
      )}

      {/* Followers Modal */}
      {showFollowersModal && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(0,0,0,0.5)',
            zIndex: 1000
          }}
          onClick={() => setShowFollowersModal(false)}
        >
          <div 
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%,-50%)',
              background: 'var(--bg-secondary)',
              borderRadius: '16px',
              padding: '24px',
              width: '400px',
              maxHeight: '500px',
              overflowY: 'auto',
              zIndex: 1001
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowFollowersModal(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '20px',
                cursor: 'pointer'
              }}
            >
              <X size={20} />
            </button>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '16px' }}>
              Followers
            </h3>
            {loadingFollowers ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
            ) : followersList.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No followers yet</div>
            ) : (
              followersList.map(follower => (
                <div
                  key={follower.user_id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    borderRadius: '8px',
                    borderBottom: '1px solid var(--border-color)',
                    marginBottom: '8px'
                  }}
                >
                  {follower.avatar_url ? (
                    <img 
                      src={follower.avatar_url} 
                      alt="Avatar"
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        objectFit: 'cover'
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontWeight: 'bold',
                      fontSize: '16px'
                    }}>
                      {follower.username?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                      {follower.username}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      navigate('/profile/' + follower.user_id)
                      setShowFollowersModal(false)
                    }}
                    style={{
                      background: 'none',
                      border: '1px solid var(--accent-primary)',
                      color: 'var(--accent-primary)',
                      borderRadius: '6px',
                      padding: '4px 10px',
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    View Profile
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Following Modal */}
      {showFollowingModal && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(0,0,0,0.5)',
            zIndex: 1000
          }}
          onClick={() => setShowFollowingModal(false)}
        >
          <div 
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%,-50%)',
              background: 'var(--bg-secondary)',
              borderRadius: '16px',
              padding: '24px',
              width: '400px',
              maxHeight: '500px',
              overflowY: 'auto',
              zIndex: 1001
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowFollowingModal(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '20px',
                cursor: 'pointer'
              }}
            >
              <X size={20} />
            </button>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '16px' }}>
              Following
            </h3>
            {loadingFollowing ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
            ) : followingList.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Not following anyone yet</div>
            ) : (
              followingList.map(following => (
                <div
                  key={following.user_id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    borderRadius: '8px',
                    borderBottom: '1px solid var(--border-color)',
                    marginBottom: '8px'
                  }}
                >
                  {following.avatar_url ? (
                    <img 
                      src={following.avatar_url} 
                      alt="Avatar"
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        objectFit: 'cover'
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontWeight: 'bold',
                      fontSize: '16px'
                    }}>
                      {following.username?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                      {following.username}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      navigate('/profile/' + following.user_id)
                      setShowFollowingModal(false)
                    }}
                    style={{
                      background: 'none',
                      border: '1px solid var(--accent-primary)',
                      color: 'var(--accent-primary)',
                      borderRadius: '6px',
                      padding: '4px 10px',
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    View Profile
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default Profile
