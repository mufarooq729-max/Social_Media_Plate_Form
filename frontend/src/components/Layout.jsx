import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import CreatePostModal from './CreatePostModal'

const Layout = () => {
  const [showCreatePost, setShowCreatePost] = useState(false)

  return (
    <>
      <div style={{
        display: 'flex',
        minHeight: '100vh',
        background: 'var(--bg-primary)'
      }}>
        <Sidebar />
        <main style={{
          flex: 1,
          marginLeft: '260px',
          minHeight: '100vh',
          background: 'var(--bg-primary)'
        }}>
          <Outlet />
        </main>
      </div>

      {/* Floating + Button */}
      <button
        onClick={() => setShowCreatePost(true)}
        style={{
          position: 'fixed',
          bottom: '32px',
          right: '32px',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
          color: 'white',
          border: 'none',
          fontSize: '28px',
          cursor: 'pointer',
          boxShadow: '0 4px 20px rgba(124, 58, 237, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999,
          transition: 'transform 0.2s, box-shadow 0.2s'
        }}
        onMouseEnter={(e) => {
          e.target.style.transform = 'scale(1.1)'
          e.target.style.boxShadow = '0 6px 28px rgba(124,58,237,0.7)'
        }}
        onMouseLeave={(e) => {
          e.target.style.transform = 'scale(1)'
          e.target.style.boxShadow = '0 4px 20px rgba(124,58,237,0.5)'
        }}
      >
        +
      </button>

      <CreatePostModal
        isOpen={showCreatePost}
        onClose={() => setShowCreatePost(false)}
        onPostCreated={() => setShowCreatePost(false)}
      />
    </>
  )
}
export default Layout
