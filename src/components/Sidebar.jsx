import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Sidebar = ({ collapsed, mobileOpen, isMobile, isTablet, onClose, onToggleCollapse }) => {
  const { logout, user } = useAuth()
  const location = useLocation()

  const links = [
    { path: '/',           label: 'Dashboard', icon: '📊' },
    // { path: '/donors',     label: 'Donors',    icon: '🤝' },
    { path: '/sponsors',   label: 'Sponsors',  icon: '💝' },
    { path: '/children',   label: 'Children',  icon: '👶' },
    // { path: '/programs',   label: 'Programs',  icon: '📋' },
    { path: '/campaigns',  label: 'Campaigns', icon: '📣' },
    { path: '/donations',  label: 'Donations', icon: '💰' },
    { path: '/volunteers', label: 'Volunteers', icon: '🤝' },
    { path: '/media-inquiries',  label: 'Media Inquiries',  icon: '📰' },
    { path: '/gallery',    label: 'Gallery',         icon: '🖼️' },
      { path: '/events',          label: 'Events',          icon: '🎉' },
      { path: '/registrations', label: 'Registrations', icon: '📝' },
  ]

  // position & transform logic
  const sidebarStyle = isMobile
    ? {
        position: 'fixed', left: 0, top: 0, bottom: 0,
        width: '260px', zIndex: 300,
        transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform 0.3s ease',
      }
    : {
        position: 'fixed', left: 0, top: 0, bottom: 0,
        width: collapsed ? '72px' : '260px',
        zIndex: 100,
        transform: 'translateX(0)',
        transition: 'width 0.3s ease',
      }

  return (
    <div style={{
      ...sidebarStyle,
      background: '#0f4c81',
      color: 'white',
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '4px 0 20px rgba(0,0,0,0.15)',
      overflowX: 'hidden',
      overflowY: 'auto',
    }}>

      {/* Logo + collapse toggle */}
      <div style={{
        padding: collapsed ? '24px 0' : '24px 20px',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        gap: '12px',
        minHeight: '73px',
        flexShrink: 0,
      }}>
        {/* Logo area */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <div style={{
            width: '40px', height: '40px', background: 'white',
            borderRadius: '10px', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '20px', flexShrink: 0
          }}>
            🌟
          </div>
          {!collapsed && (
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontWeight: '700', fontSize: '16px', whiteSpace: 'nowrap' }}>ChildSave</div>
              <div style={{ fontSize: '11px', opacity: '0.7', whiteSpace: 'nowrap' }}>Admin Panel</div>
            </div>
          )}
        </div>

        {/* Toggle button — desktop/tablet only */}
        {!isMobile && (
          <button
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{
              background: 'rgba(255,255,255,0.15)', border: 'none',
              borderRadius: '8px', width: '28px', height: '28px',
              cursor: 'pointer', color: 'white', fontSize: '13px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, transition: 'background 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.25)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
          >
            {collapsed ? '▶' : '◀'}
          </button>
        )}

        {/* Mobile close button */}
        {isMobile && (
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.15)', border: 'none',
              borderRadius: '8px', width: '28px', height: '28px',
              cursor: 'pointer', color: 'white', fontSize: '14px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* User info */}
      <div style={{
        padding: collapsed ? '14px 0' : '16px 20px',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'flex-start',
        gap: '10px',
        flexShrink: 0,
      }}>
        <div style={{
          width: '36px', height: '36px', background: 'rgba(255,255,255,0.2)',
          borderRadius: '50%', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: '16px', flexShrink: 0
        }}>
          👤
        </div>
        {!collapsed && (
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.name || 'Admin User'}
            </div>
            <div style={{ fontSize: '11px', opacity: '0.7', whiteSpace: 'nowrap' }}>
              {user?.role || 'super_admin'}
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: collapsed ? '16px 8px' : '16px 12px', overflowY: 'auto' }}>
        {!collapsed && (
          <div style={{ fontSize: '11px', opacity: '0.5', padding: '0 8px', marginBottom: '8px', letterSpacing: '1px', whiteSpace: 'nowrap' }}>
            MAIN MENU
          </div>
        )}
        {links.map(link => {
          const isActive = location.pathname === link.path
          return (
            <Link
              key={link.path}
              to={link.path}
              onClick={isMobile ? onClose : undefined}
              title={collapsed ? link.label : ''}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: collapsed ? 'center' : 'flex-start',
                gap: collapsed ? '0' : '12px',
                padding: collapsed ? '12px 0' : '12px 16px',
                marginBottom: '4px',
                color: isActive ? '#0f4c81' : 'rgba(255,255,255,0.8)',
                textDecoration: 'none',
                background: isActive ? 'white' : 'transparent',
                borderRadius: '10px',
                fontWeight: isActive ? '600' : '400',
                fontSize: '14px',
                transition: 'all 0.2s',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
              }}
              onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.1)' }}
              onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent' }}
            >
              <span style={{ fontSize: '18px', flexShrink: 0 }}>{link.icon}</span>
              {!collapsed && <span>{link.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Logout */}
      <div style={{
        padding: collapsed ? '16px 8px' : '16px 12px',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        flexShrink: 0,
      }}>
        <button
          onClick={logout}
          title={collapsed ? 'Logout' : ''}
          style={{
            width: '100%',
            padding: collapsed ? '12px 0' : '12px',
            background: 'rgba(255,255,255,0.1)',
            color: 'white',
            border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: '10px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: collapsed ? '0' : '8px',
            transition: 'background 0.2s',
            fontFamily: 'inherit',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
        >
          <span style={{ fontSize: '16px' }}>🚪</span>
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  )
}

export default Sidebar