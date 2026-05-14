import { useState, useEffect } from 'react'
import Sidebar from './Sidebar'

const Layout = ({ children }) => {
  const [windowWidth, setWindowWidth] = useState(window.innerWidth)
  const [sidebarOpen, setSidebarOpen] = useState(false)      // mobile drawer
  const [collapsed, setCollapsed] = useState(false)           // desktop collapse

  useEffect(() => {
    const fn = () => setWindowWidth(window.innerWidth)
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])

  const isMobile  = windowWidth < 640
  const isTablet  = windowWidth >= 640 && windowWidth < 1024
  const isDesktop = windowWidth >= 1024

  // sidebar width based on breakpoint + collapsed state
  const sidebarWidth = isDesktop
    ? collapsed ? 72 : 260
    : isTablet
    ? collapsed ? 72 : 260
    : 260

  const mainMargin = isMobile ? 0 : sidebarWidth

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f0f4f8', width: '100%' }}>

      {/* Mobile overlay */}
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            zIndex: 200, backdropFilter: 'blur(2px)'
          }}
        />
      )}

      {/* Sidebar */}
      <Sidebar
        collapsed={isMobile ? false : collapsed}
        mobileOpen={sidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
        onClose={() => setSidebarOpen(false)}
        onToggleCollapse={() => setCollapsed(c => !c)}
      />

      {/* Main content */}
      <div style={{
        marginLeft: mainMargin,
        padding: isMobile ? '16px' : isTablet ? '24px' : '32px',
        minHeight: '100vh',
        width: isMobile ? '100%' : `calc(100% - ${sidebarWidth}px)`,
        background: '#f0f4f8',
        boxSizing: 'border-box',
        transition: 'margin-left 0.3s ease, width 0.3s ease'
      }}>

        {/* Mobile top bar */}
        {isMobile && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '12px',
            marginBottom: '16px', paddingBottom: '12px',
            borderBottom: '1px solid #e2e8f0'
          }}>
            <button
              onClick={() => setSidebarOpen(true)}
              style={{
                background: '#0f4c81', border: 'none', borderRadius: '10px',
                width: '40px', height: '40px', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '18px', color: 'white', flexShrink: 0,
                boxShadow: '0 2px 8px rgba(15,76,129,0.3)'
              }}
            >
              ☰
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '28px', height: '28px', background: '#0f4c81', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>🌟</div>
              <span style={{ fontWeight: '800', fontSize: '16px', color: '#0f172a' }}>ChildSave</span>
            </div>
          </div>
        )}

        {children}
      </div>
    </div>
  )
}

export default Layout