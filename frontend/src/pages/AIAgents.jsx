import { useState } from 'react'
import { Shield, Users, MessageSquare, BarChart2, Send, Sparkles, Hash, Loader } from 'lucide-react'
import { toast } from 'react-hot-toast'
import api from '../api/axios'

const AIAgents = () => {
  // Content Moderation Agent
  const [moderationContent, setModerationContent] = useState('')
  const [moderationResult, setModerationResult] = useState(null)
  const [moderationLoading, setModerationLoading] = useState(false)

  // Engagement Assistant
  const [engagementTab, setEngagementTab] = useState('caption')
  const [captionIdea, setCaptionIdea] = useState('')
  const [captionTone, setCaptionTone] = useState('casual')
  const [captions, setCaptions] = useState([])
  const [hashtagContent, setHashtagContent] = useState('')
  const [hashtags, setHashtags] = useState([])
  const [engagementChatInput, setEngagementChatInput] = useState('')
  const [engagementHistory, setEngagementHistory] = useState([])
  const [engagementLoading, setEngagementLoading] = useState(false)

  // Recommendation Agent
  const [recommendations, setRecommendations] = useState(null)
  const [recommendationLoading, setRecommendationLoading] = useState(false)

  // Analytics Agent
  const [analyticsInsights, setAnalyticsInsights] = useState(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [analyticsChatInput, setAnalyticsChatInput] = useState('')
  const [analyticsHistory, setAnalyticsHistory] = useState([])
  const [analyticsChatLoading, setAnalyticsChatLoading] = useState(false)

  const handleModeration = async () => {
    if (!moderationContent.trim()) {
      toast.error('Please enter content to analyze')
      return
    }
    setModerationLoading(true)
    try {
      const response = await api.post('/api/agents/moderate', { content: moderationContent })
      setModerationResult(response.data)
    } catch (error) {
      toast.error('Failed to analyze content')
    } finally {
      setModerationLoading(false)
    }
  }

  const handleGenerateCaptions = async () => {
    if (!captionIdea.trim()) {
      toast.error('Please describe your post idea')
      return
    }
    setEngagementLoading(true)
    try {
      const response = await api.post('/api/agents/caption', { idea: captionIdea, tone: captionTone })
      setCaptions(response.data.captions || [])
    } catch (error) {
      toast.error('Failed to generate captions')
    } finally {
      setEngagementLoading(false)
    }
  }

  const handleSuggestHashtags = async () => {
    if (!hashtagContent.trim()) {
      toast.error('Please enter your post content')
      return
    }
    setEngagementLoading(true)
    try {
      const response = await api.post('/api/agents/hashtags', { content: hashtagContent })
      setHashtags(response.data.hashtags || [])
    } catch (error) {
      toast.error('Failed to suggest hashtags')
    } finally {
      setEngagementLoading(false)
    }
  }

  const handleEngagementChat = async () => {
    if (!engagementChatInput.trim()) return
    const userMessage = engagementChatInput
    setEngagementChatInput('')
    setEngagementLoading(true)
    try {
      const response = await api.post('/api/agents/engagement/chat', {
        message: userMessage,
        conversation_history: engagementHistory
      })
      setEngagementHistory(prev => [
        ...prev.slice(-2),
        { role: 'user', content: userMessage },
        { role: 'assistant', content: response.data.response }
      ])
    } catch (error) {
      toast.error('Failed to get AI response')
    } finally {
      setEngagementLoading(false)
    }
  }

  const handleRecommendations = async () => {
    setRecommendationLoading(true)
    try {
      const response = await api.get('/api/agents/recommendations')
      setRecommendations(response.data)
    } catch (error) {
      toast.error('Failed to get recommendations')
    } finally {
      setRecommendationLoading(false)
    }
  }

  const handleAnalyticsInsights = async () => {
    setAnalyticsLoading(true)
    try {
      const response = await api.get('/api/agents/analytics/insights')
      setAnalyticsInsights(response.data.insights)
    } catch (error) {
      toast.error('Failed to get analytics insights')
    } finally {
      setAnalyticsLoading(false)
    }
  }

  const handleAnalyticsChat = async () => {
    if (!analyticsChatInput.trim()) return
    const userMessage = analyticsChatInput
    setAnalyticsChatInput('')
    setAnalyticsChatLoading(true)
    try {
      const response = await api.post('/api/agents/analytics/chat', {
        message: userMessage,
        conversation_history: analyticsHistory
      })
      setAnalyticsHistory(prev => [
        ...prev.slice(-2),
        { role: 'user', content: userMessage },
        { role: 'assistant', content: response.data.response }
      ])
    } catch (error) {
      toast.error('Failed to get AI response')
    } finally {
      setAnalyticsChatLoading(false)
    }
  }

  const getToxicityColor = (score) => {
    if (score <= 30) return '#22c55e'
    if (score <= 60) return '#eab308'
    return '#ef4444'
  }

  const getActionColor = (action) => {
    if (action === 'allowed') return '#22c55e'
    if (action === 'flagged') return '#eab308'
    return '#ef4444'
  }

  const cardStyle = {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '16px',
    padding: '24px'
  }

  const gradientButtonStyle = {
    background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 20px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    transition: 'opacity 0.2s'
  }

  const tabStyle = {
    background: 'var(--bg-tertiary)',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 16px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '500',
    color: 'var(--text-secondary)',
    transition: 'all 0.2s'
  }

  const activeTabStyle = {
    ...tabStyle,
    background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
    color: 'white'
  }

  const resultStyle = {
    background: 'var(--bg-tertiary)',
    borderRadius: '8px',
    padding: '12px',
    marginTop: '12px'
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '32px', textAlign: 'center' }}>
        <h1 style={{
          fontSize: '32px',
          fontWeight: '700',
          color: 'var(--text-primary)',
          marginBottom: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px'
        }}>
          <Sparkles size={32} style={{ color: 'var(--accent-light)' }} />
          AI Agents
        </h1>
        <p style={{ fontSize: '16px', color: 'var(--text-muted)' }}>
          Powered by LLaMA 3.3 70B via Groq
        </p>
      </div>

      {/* Agent Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '24px' }}>
        {/* Content Moderation Agent */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: '#22c55e',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              flexShrink: 0
            }}>
              <Shield size={24} />
            </div>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                Content Moderation Agent
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                Analyzes content for harmful or abusive material
              </p>
            </div>
          </div>
          <textarea
            value={moderationContent}
            onChange={(e) => setModerationContent(e.target.value)}
            placeholder="Enter content to analyze..."
            style={{
              width: '100%',
              minHeight: '100px',
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '12px',
              color: 'var(--text-primary)',
              fontSize: '14px',
              resize: 'vertical',
              outline: 'none',
              fontFamily: 'inherit',
              marginBottom: '12px'
            }}
          />
          <button
            onClick={handleModeration}
            disabled={moderationLoading}
            style={{
              ...gradientButtonStyle,
              opacity: moderationLoading ? 0.5 : 1,
              cursor: moderationLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            {moderationLoading ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Shield size={16} />}
            {moderationLoading ? 'Analyzing...' : 'Analyze Content'}
          </button>
          {moderationResult && (
            <div style={resultStyle}>
              <div style={{ marginBottom: '12px' }}>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Toxicity Score</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ flex: 1, height: '8px', background: 'var(--bg-secondary)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${moderationResult.toxicity_score}%`,
                      height: '100%',
                      background: getToxicityColor(moderationResult.toxicity_score),
                      borderRadius: '4px',
                      transition: 'width 0.3s ease'
                    }} />
                  </div>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>
                    {moderationResult.toxicity_score}%
                  </span>
                </div>
              </div>
              <div style={{ marginBottom: '12px' }}>
                <span style={{
                  display: 'inline-block',
                  padding: '4px 12px',
                  borderRadius: '12px',
                  fontSize: '13px',
                  fontWeight: '600',
                  background: getActionColor(moderationResult.action),
                  color: 'white'
                }}>
                  {moderationResult.action.toUpperCase()}
                </span>
              </div>
              {moderationResult.reason && (
                <p style={{ fontSize: '14px', color: 'var(--text-primary)', marginBottom: '8px' }}>
                  <strong>Reason:</strong> {moderationResult.reason}
                </p>
              )}
              {moderationResult.flags && moderationResult.flags.length > 0 && (
                <div>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Flags:</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {moderationResult.flags.map((flag, index) => (
                      <span key={index} style={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '4px',
                        padding: '4px 8px',
                        fontSize: '12px',
                        color: 'var(--text-primary)'
                      }}>
                        {flag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Engagement Assistant */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: '#3b82f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              flexShrink: 0
            }}>
              <MessageSquare size={24} />
            </div>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                Engagement Assistant
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                Get help writing better posts and captions
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <button
              onClick={() => setEngagementTab('caption')}
              style={engagementTab === 'caption' ? activeTabStyle : tabStyle}
            >
              Caption Generator
            </button>
            <button
              onClick={() => setEngagementTab('hashtags')}
              style={engagementTab === 'hashtags' ? activeTabStyle : tabStyle}
            >
              Hashtag Suggester
            </button>
            <button
              onClick={() => setEngagementTab('chat')}
              style={engagementTab === 'chat' ? activeTabStyle : tabStyle}
            >
              AI Chat
            </button>
          </div>
          {engagementTab === 'caption' && (
            <div>
              <input
                type="text"
                value={captionIdea}
                onChange={(e) => setCaptionIdea(e.target.value)}
                placeholder="Describe your post idea..."
                style={{
                  width: '100%',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none',
                  marginBottom: '12px'
                }}
              />
              <select
                value={captionTone}
                onChange={(e) => setCaptionTone(e.target.value)}
                style={{
                  width: '100%',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none',
                  marginBottom: '12px'
                }}
              >
                <option value="casual">Casual</option>
                <option value="professional">Professional</option>
                <option value="funny">Funny</option>
                <option value="inspirational">Inspirational</option>
              </select>
              <button
                onClick={handleGenerateCaptions}
                disabled={engagementLoading}
                style={{
                  ...gradientButtonStyle,
                  opacity: engagementLoading ? 0.5 : 1,
                  cursor: engagementLoading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {engagementLoading ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Sparkles size={16} />}
                {engagementLoading ? 'Generating...' : 'Generate Captions'}
              </button>
              {captions.length > 0 && (
                <div style={resultStyle}>
                  {captions.map((caption, index) => (
                    <div key={index} style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      padding: '12px',
                      marginBottom: '8px',
                      color: 'var(--text-primary)',
                      fontSize: '14px',
                      position: 'relative'
                    }}>
                      {caption}
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(caption)
                          toast.success('Copied to clipboard')
                        }}
                        style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          background: 'var(--bg-tertiary)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '4px',
                          padding: '4px 8px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          color: 'var(--text-primary)'
                        }}
                      >
                        Copy
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {engagementTab === 'hashtags' && (
            <div>
              <textarea
                value={hashtagContent}
                onChange={(e) => setHashtagContent(e.target.value)}
                placeholder="Enter your post content..."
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
                  fontFamily: 'inherit',
                  marginBottom: '12px'
                }}
              />
              <button
                onClick={handleSuggestHashtags}
                disabled={engagementLoading}
                style={{
                  ...gradientButtonStyle,
                  opacity: engagementLoading ? 0.5 : 1,
                  cursor: engagementLoading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {engagementLoading ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Hash size={16} />}
                {engagementLoading ? 'Suggesting...' : 'Suggest Hashtags'}
              </button>
              {hashtags.length > 0 && (
                <div style={resultStyle}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {hashtags.map((tag, index) => (
                      <span key={index} style={{
                        background: '#a855f7',
                        color: 'white',
                        borderRadius: '20px',
                        padding: '6px 12px',
                        fontSize: '13px',
                        fontWeight: '500'
                      }}>
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          {engagementTab === 'chat' && (
            <div>
              <div style={{
                background: 'var(--bg-tertiary)',
                borderRadius: '8px',
                padding: '12px',
                marginBottom: '12px',
                maxHeight: '200px',
                overflowY: 'auto'
              }}>
                {engagementHistory.length === 0 && (
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                    Start a conversation with the AI...
                  </p>
                )}
                {engagementHistory.map((msg, index) => (
                  <div key={index} style={{
                    marginBottom: '8px',
                    padding: '8px',
                    borderRadius: '6px',
                    background: msg.role === 'user' ? 'var(--bg-secondary)' : '#3b82f6',
                    color: msg.role === 'user' ? 'var(--text-primary)' : 'white',
                    fontSize: '13px',
                    marginLeft: msg.role === 'user' ? 'auto' : '0',
                    marginRight: msg.role === 'assistant' ? 'auto' : '0',
                    maxWidth: '80%'
                  }}>
                    {msg.content}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  value={engagementChatInput}
                  onChange={(e) => setEngagementChatInput(e.target.value)}
                  placeholder="Type your message..."
                  onKeyPress={(e) => e.key === 'Enter' && handleEngagementChat()}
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
                  onClick={handleEngagementChat}
                  disabled={engagementLoading}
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
                    color: 'white',
                    opacity: engagementLoading ? 0.5 : 1
                  }}
                >
                  {engagementLoading ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={16} />}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Recommendation Agent */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: '#a855f7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              flexShrink: 0
            }}>
              <Users size={24} />
            </div>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                Recommendation Agent
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                Discover users and content tailored for you
              </p>
            </div>
          </div>
          <button
            onClick={handleRecommendations}
            disabled={recommendationLoading}
            style={{
              ...gradientButtonStyle,
              opacity: recommendationLoading ? 0.5 : 1,
              cursor: recommendationLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            {recommendationLoading ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Users size={16} />}
            {recommendationLoading ? 'Loading...' : 'Get My Recommendations'}
          </button>
          {recommendations && (
            <div style={resultStyle}>
              {recommendations.recommended_users && recommendations.recommended_users.length > 0 && (
                <div style={{ marginBottom: '12px' }}>
                  <p style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '8px' }}>
                    Recommended Users
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {recommendations.recommended_users.map((user, index) => (
                      <div key={index} style={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--accent-primary)',
                        borderRadius: '8px',
                        padding: '8px 12px',
                        fontSize: '13px',
                        color: 'var(--text-primary)'
                      }}>
                        {user.username || `User ${user.user_id}`}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {recommendations.recommended_posts && recommendations.recommended_posts.length > 0 && (
                <div style={{ marginBottom: '12px' }}>
                  <p style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '8px' }}>
                    Recommended Posts
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {recommendations.recommended_posts.map((post, index) => (
                      <div key={index} style={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--accent-primary)',
                        borderRadius: '8px',
                        padding: '8px 12px',
                        fontSize: '13px',
                        color: 'var(--text-primary)'
                      }}>
                        Post #{post.post_id}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {recommendations.reason && (
                <div>
                  <p style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    Why these recommendations?
                  </p>
                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                    {recommendations.reason}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Analytics Agent */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: '#f59e0b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              flexShrink: 0
            }}>
              <BarChart2 size={24} />
            </div>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                Analytics & Insights Agent
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                Understand your performance with AI analysis
              </p>
            </div>
          </div>
          <button
            onClick={handleAnalyticsInsights}
            disabled={analyticsLoading}
            style={{
              ...gradientButtonStyle,
              opacity: analyticsLoading ? 0.5 : 1,
              cursor: analyticsLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '16px'
            }}
          >
            {analyticsLoading ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <BarChart2 size={16} />}
            {analyticsLoading ? 'Analyzing...' : 'Get Full Insights'}
          </button>
          {analyticsInsights && (
            <div style={{
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              borderLeft: '3px solid var(--accent-primary)',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '16px',
              whiteSpace: 'pre-line',
              fontSize: '14px',
              lineHeight: '1.6',
              color: 'var(--text-primary)'
            }}>
              {analyticsInsights}
            </div>
          )}
          <div style={{
            background: 'var(--bg-tertiary)',
            borderRadius: '8px',
            padding: '12px',
            marginBottom: '12px',
            maxHeight: '150px',
            overflowY: 'auto'
          }}>
            {analyticsHistory.length === 0 && (
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                Ask questions about your analytics...
              </p>
            )}
            {analyticsHistory.map((msg, index) => (
              <div key={index} style={{
                marginBottom: '8px',
                padding: '8px',
                borderRadius: '6px',
                background: msg.role === 'user' ? 'var(--bg-secondary)' : '#f59e0b',
                color: msg.role === 'user' ? 'var(--text-primary)' : 'white',
                fontSize: '13px',
                marginLeft: msg.role === 'user' ? 'auto' : '0',
                marginRight: msg.role === 'assistant' ? 'auto' : '0',
                maxWidth: '80%'
              }}>
                {msg.content}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              value={analyticsChatInput}
              onChange={(e) => setAnalyticsChatInput(e.target.value)}
              placeholder="Ask about your analytics..."
              onKeyPress={(e) => e.key === 'Enter' && handleAnalyticsChat()}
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
              onClick={handleAnalyticsChat}
              disabled={analyticsChatLoading}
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
                color: 'white',
                opacity: analyticsChatLoading ? 0.5 : 1
              }}
            >
              {analyticsChatLoading ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={16} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AIAgents
