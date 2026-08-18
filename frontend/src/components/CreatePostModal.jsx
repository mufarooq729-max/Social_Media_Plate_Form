import { useState, useRef } from 'react'
import { X, Sparkles, Hash, Image as ImageIcon, Video } from 'lucide-react'
import { toast } from 'react-hot-toast'
import api from '../api/axios'
import useStore from '../store/useStore'

const CreatePostModal = ({ isOpen, onClose, onPostCreated }) => {
  const { user } = useStore()
  const [postContent, setPostContent] = useState('')
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [selectedVideo, setSelectedVideo] = useState(null)
  const [videoPreview, setVideoPreview] = useState(null)
  const [showCaptionInput, setShowCaptionInput] = useState(false)
  const [captionIdea, setCaptionIdea] = useState('')
  const [captionTone, setCaptionTone] = useState('casual')
  const [captions, setCaptions] = useState([])
  const [captionLoading, setCaptionLoading] = useState(false)
  const [hashtagLoading, setHashtagLoading] = useState(false)
  const [postLoading, setPostLoading] = useState(false)
  const [hashtagSuggestions, setHashtagSuggestions] = useState([])
  const imageInputRef = useRef(null)
  const videoInputRef = useRef(null)

  if (!isOpen) return null

  const extractHashtags = (content) => {
    const hashtagRegex = /#(\w+)/g
    const matches = content.match(hashtagRegex)
    return matches || []
  }

  const handleImageSelect = (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const MAX_WIDTH = 800
      const MAX_HEIGHT = 600
      let width = img.width
      let height = img.height
      
      if (width > MAX_WIDTH) {
        height = Math.round(height * MAX_WIDTH / width)
        width = MAX_WIDTH
      }
      if (height > MAX_HEIGHT) {
        width = Math.round(width * MAX_HEIGHT / height)
        height = MAX_HEIGHT
      }
      
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)
      const compressed = canvas.toDataURL('image/jpeg', 0.7)
      URL.revokeObjectURL(objectUrl)
      setSelectedImage(compressed)
      setImagePreview(compressed)
    }
    img.src = objectUrl
  }

  const handleVideoSelect = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    if (file.size > 50 * 1024 * 1024) {
      toast.error('File too large. Maximum 50MB')
      return
    }
    
    toast.loading('Uploading file...', {id: 'upload'})
    
    try {
      const formData = new FormData()
      formData.append('file', file)
      
      const token = JSON.parse(
        localStorage.getItem('social-media-store') || '{}'
      )?.state?.token
      
      const response = await fetch(
        'http://localhost:8000/api/posts/upload-video',
        {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + token
          },
          body: formData
        }
      )
      
      const data = await response.json()
      if (data.video_url) {
        setSelectedVideo(data.video_url)
        setVideoPreview(data.video_url)
        toast.success('File uploaded!', {id: 'upload'})
      }
    } catch (error) {
      toast.error('Upload failed', {id: 'upload'})
    }
  }

  const handlePost = async () => {
    if (!postContent.trim()) {
      toast.error('Please enter some content')
      return
    }

    setPostLoading(true)
    try {
      const hashtags = extractHashtags(postContent)
      await api.post('/api/posts/', { content: postContent, hashtags, media_url: selectedImage || null, video_url: selectedVideo || null })
      toast.success('Post created successfully!')
      setPostContent('')
      setHashtagSuggestions([])
      setSelectedImage(null)
      setImagePreview(null)
      setSelectedVideo(null)
      setVideoPreview(null)
      setCaptions([])
      setShowCaptionInput(false)
      setCaptionIdea('')
      onPostCreated()
      onClose()
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create post')
    } finally {
      setPostLoading(false)
    }
  }

  const handleGenerateCaption = async () => {
    if (!captionIdea.trim()) {
      toast.error('Please enter your idea first')
      return
    }
    setCaptionLoading(true)
    try {
      const response = await api.post('/api/agents/caption', {
        idea: captionIdea,
        tone: captionTone || 'casual'
      })
      const data = response.data
      if (data && data.captions && Array.isArray(data.captions)) {
        setCaptions(data.captions)
      } else {
        setCaptions([])
        toast.error('No captions generated')
      }
    } catch (error) {
      toast.error('Failed to generate captions')
      setCaptions([])
    } finally {
      setCaptionLoading(false)
    }
  }

  const handleAIHashtags = async () => {
    if (!postContent.trim()) {
      toast.error('Please enter some content first')
      return
    }

    setHashtagLoading(true)
    try {
      const response = await api.post('/api/agents/hashtags', {
        content: postContent
      })
      setHashtagSuggestions(response.data.hashtags || [])
    } catch (error) {
      toast.error('Failed to generate hashtags')
    } finally {
      setHashtagLoading(false)
    }
  }

  const selectCaption = (caption) => {
    setPostContent(caption.text || '')
    setCaptions([])
    setShowCaptionInput(false)
  }

  const addHashtag = (tag) => {
    setPostContent(prev => prev + ` #${tag}`)
    setHashtagSuggestions(prev => prev.filter(h => h !== tag))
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

  const aiButtonStyle = {
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--accent-primary)',
    color: 'var(--accent-light)',
    borderRadius: '8px',
    padding: '8px 12px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '500',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    transition: 'all 0.2s'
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
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.7)',
      zIndex: 2000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }} onClick={onClose}>
      <div style={{
        background: 'var(--bg-secondary)',
        borderRadius: '16px',
        width: '600px',
        maxWidth: '95vw',
        maxHeight: '90vh',
        overflowY: 'auto',
        zIndex: 2001,
        padding: '24px',
        position: 'relative'
      }} onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px'
        }}>
          <h2 style={{
            fontSize: '20px',
            fontWeight: '700',
            color: 'var(--text-primary)'
          }}>Create Post</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '24px'
          }}>×</button>
        </div>

        {/* User info */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '16px'
        }}>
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
            fontSize: '18px',
            overflow: 'hidden'
          }}>
            {user?.avatar_url ? (
              <img src={user.avatar_url} 
                style={{width:'100%',height:'100%',objectFit:'cover'}}/>
            ) : (
              user?.username?.[0]?.toUpperCase()
            )}
          </div>
          <span style={{
            fontWeight: '600',
            color: 'var(--text-primary)'
          }}>{user?.username}</span>
        </div>

        {/* Textarea */}
        <textarea
          value={postContent}
          onChange={(e) => setPostContent(e.target.value)}
          placeholder="What is on your mind?"
          style={{
            width: '100%',
            minHeight: '120px',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '14px',
            color: 'var(--text-primary)',
            fontSize: '15px',
            resize: 'none',
            outline: 'none',
            fontFamily: 'inherit',
            lineHeight: '1.5'
          }}
        />
        
        {/* Image preview */}
        {imagePreview && (
          <div style={{position: 'relative', marginTop: '12px'}}>
            <img 
              src={imagePreview} 
              style={{
                width: '100%',
                maxHeight: '300px',
                objectFit: 'cover',
                borderRadius: '8px',
                border: '1px solid var(--border-color)'
              }}
            />
            <button 
              onClick={() => {
                setSelectedImage(null)
                setImagePreview(null)
              }}
              style={{
                position: 'absolute',
                top: '8px',
                right: '8px',
                background: 'rgba(0,0,0,0.6)',
                color: 'white',
                border: 'none',
                borderRadius: '50%',
                width: '28px',
                height: '28px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              ×
            </button>
          </div>
        )}
        
        {/* Video preview */}
        {videoPreview && (
          <div style={{position: 'relative', marginTop: '12px'}}>
            {videoPreview.includes('audio') || 
             selectedVideo?.match(/\.(mp3|wav|ogg|m4a)$/) ? (
              <audio 
                controls 
                src={'http://localhost:8000' + videoPreview}
                style={{width: '100%', marginTop: '8px'}}
              />
            ) : (
              <video 
                controls
                src={'http://localhost:8000' + videoPreview}
                style={{
                  width: '100%',
                  maxHeight: '300px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)'
                }}
              />
            )}
            <button
              onClick={() => {
                setSelectedVideo(null)
                setVideoPreview(null)
              }}
              style={{
                position: 'absolute',
                top: '8px',
                right: '8px',
                background: 'rgba(0,0,0,0.6)',
                color: 'white',
                border: 'none',
                borderRadius: '50%',
                width: '28px',
                height: '28px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              ×
            </button>
          </div>
        )}
        
        {/* AI Caption section */}
        {showCaptionInput && (
          <div style={{ marginTop: '12px' }}>
            <input
              type="text"
              value={captionIdea}
              onChange={(e) => setCaptionIdea(e.target.value)}
              placeholder="Describe your idea briefly"
              style={{
                width: '100%',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '10px 12px',
                color: 'var(--text-primary)',
                fontSize: '14px',
                outline: 'none',
                marginBottom: '8px'
              }}
            />
            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
              <select 
                value={captionTone}
                onChange={(e) => setCaptionTone(e.target.value)}
                style={{
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="casual">Casual</option>
                <option value="professional">Professional</option>
                <option value="funny">Funny</option>
                <option value="inspirational">Inspirational</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={handleGenerateCaption}
                disabled={captionLoading}
                style={{
                  ...gradientButtonStyle,
                  opacity: captionLoading ? 0.5 : 1,
                  cursor: captionLoading ? 'not-allowed' : 'pointer'
                }}
              >
                {captionLoading ? 'Generating...' : 'Generate'}
              </button>
              <button
                onClick={() => {
                  setShowCaptionInput(false)
                  setCaptions([])
                  setCaptionIdea('')
                }}
                style={{
                  ...gradientButtonStyle,
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Caption options */}
        {captions && captions.length > 0 && (
          <div style={{ marginTop: '12px' }}>
            <p style={{ 
              fontSize: '13px', 
              color: 'var(--text-secondary)', 
              marginBottom: '8px' 
            }}>
              Choose a caption:
            </p>
            {captions.map((caption, index) => (
              <div
                key={index}
                onClick={() => selectCaption(caption)}
                style={{
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  padding: '12px',
                  cursor: 'pointer',
                  marginBottom: '8px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.target.style.borderColor = 'var(--accent-primary)'
                }}
                onMouseLeave={(e) => {
                  e.target.style.borderColor = 'var(--border-color)'
                }}
              >
                {caption.text || 'No text'}
                <span style={{
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                  marginLeft: '8px'
                }}>
                  ({caption.estimated_engagement || 'medium'})
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Hashtag suggestions */}
        {hashtagSuggestions.length > 0 && (
          <div style={{ marginTop: '12px' }}>
            <p style={{ 
              fontSize: '13px', 
              color: 'var(--text-secondary)', 
              marginBottom: '8px' 
            }}>
              Suggested hashtags:
            </p>
            <div>
              {hashtagSuggestions.map((tag, index) => (
                <span
                  key={index}
                  onClick={() => addHashtag(tag)}
                  style={hashtagChipStyle}
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Buttons row */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginTop: '16px' 
        }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setShowCaptionInput(true)}
              style={aiButtonStyle}
              onMouseEnter={(e) => {
                e.target.style.borderColor = 'var(--accent-light)'
              }}
              onMouseLeave={(e) => {
                e.target.style.borderColor = 'var(--accent-primary)'
              }}
            >
              <Sparkles size={16} />
              AI Caption
            </button>
            <button
              onClick={handleAIHashtags}
              disabled={hashtagLoading}
              style={aiButtonStyle}
              onMouseEnter={(e) => {
                e.target.style.borderColor = 'var(--accent-light)'
              }}
              onMouseLeave={(e) => {
                e.target.style.borderColor = 'var(--accent-primary)'
              }}
            >
              <Hash size={16} />
              {hashtagLoading ? 'Loading...' : 'AI Hashtags'}
            </button>
            <button
              onClick={() => imageInputRef.current.click()}
              style={{
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-secondary)',
                borderRadius: '8px',
                padding: '8px 12px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <ImageIcon size={16} />
              Photo
            </button>
            <input 
              type="file" 
              accept="image/*"
              ref={imageInputRef}
              style={{display: 'none'}}
              onChange={handleImageSelect}
            />
            <button 
              onClick={() => videoInputRef.current.click()}
              style={{
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-secondary)',
                borderRadius: '8px',
                padding: '8px 12px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Video size={16} />
              Video
            </button>
            <input 
              type="file"
              accept="video/*,audio/*"
              ref={videoInputRef}
              style={{display: 'none'}}
              onChange={handleVideoSelect}
            />
          </div>
          <button
            onClick={handlePost}
            disabled={postLoading || !postContent.trim()}
            style={{
              ...gradientButtonStyle,
              opacity: postLoading || !postContent.trim() ? 0.5 : 1,
              cursor: postLoading || !postContent.trim() ? 'not-allowed' : 'pointer'
            }}
          >
            {postLoading ? 'Posting...' : 'Post'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default CreatePostModal
