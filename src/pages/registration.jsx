import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const STATUS_CONFIG = {
  pending:   { bg: '#fef9c3', color: '#a16207', dot: '#ca8a04',  label: 'Pending'   },
  confirmed: { bg: '#dcfce7', color: '#15803d', dot: '#16a34a',  label: 'Confirmed' },
  cancelled: { bg: '#fee2e2', color: '#b91c1c', dot: '#dc2626',  label: 'Cancelled' },
}

const Badge = ({ label, bg, color, dot }) => (
  <span style={{
    display: 'inline-flex', alignItems: 'center', gap: '5px',
    padding: '3px 9px', borderRadius: '6px',
    fontSize: '11px', fontWeight: '600',
    background: bg || '#f3f4f6', color: color || '#374151',
    whiteSpace: 'nowrap',
  }}>
    {dot && <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: dot, display: 'inline-block' }} />}
    {label || '—'}
  </span>
)

const ConfirmDialog = ({ name, onConfirm, onCancel }) => (
  <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', backdropFilter: 'blur(4px)' }}>
    <div style={{ background: 'white', borderRadius: '16px', width: '100%', maxWidth: '380px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)', overflow: 'hidden' }}>
      <div style={{ padding: '24px 24px 0' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px', fontSize: '18px' }}>🗑️</div>
        <h3 style={{ color: '#0f172a', fontWeight: '800', fontSize: '16px', marginBottom: '6px' }}>Delete Registration</h3>
        <p style={{ color: '#64748b', fontSize: '13px', lineHeight: 1.5, marginBottom: '12px' }}>
          This will permanently delete the registration for <strong style={{ color: '#0f172a' }}>{name || 'this person'}</strong>. This cannot be undone.
        </p>
      </div>
      <div style={{ padding: '16px 24px 24px', display: 'flex', gap: '10px' }}>
        <button onClick={onCancel} style={{ flex: 1, padding: '10px', borderRadius: '9px', border: '1.5px solid #e2e8f0', background: 'white', color: '#374151', fontWeight: '700', fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
        <button onClick={onConfirm} style={{ flex: 1, padding: '10px', borderRadius: '9px', border: 'none', background: '#dc2626', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit' }}>Delete</button>
      </div>
    </div>
  </div>
)

const Registrations = () => {
  const { token } = useAuth()
  const [registrations, setRegistrations] = useState([])
  const [filtered, setFiltered]           = useState([])
  const [loading, setLoading]             = useState(true)
  const [error, setError]                 = useState('')
  const [search, setSearch]               = useState('')
  const [eventFilter, setEventFilter]     = useState('all')
  const [statusFilter, setStatusFilter]   = useState('all')
  const [events, setEvents]               = useState([])
  const [deleteTarget, setDeleteTarget]   = useState(null)
  const [windowWidth, setWindowWidth]     = useState(() => window.innerWidth)

  useEffect(() => {
    const fn = () => setWindowWidth(window.innerWidth)
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])

  const isMobile = windowWidth < 640
  const isTablet = windowWidth >= 640 && windowWidth < 1024

  const fetchRegistrations = useCallback(async () => {
    const t = token || localStorage.getItem('token')
    if (!t) { setError('Not logged in.'); setLoading(false); return }
    setLoading(true); setError('')
    try {
      const res = await axios.get(`${API_URL}/api/registrations`, {
        headers: { Authorization: `Bearer ${t}` }
      })
      const data = res.data.registrations || []
      setRegistrations(data)
      setFiltered(data)
      const unique = Array.from(
        new Map(data.filter(r => r.event_id).map(r => [r.event_id, { id: r.event_id, title: r.event_title || r.event_name }])).values()
      )
      setEvents(unique)
    } catch (err) {
      setError(err.response?.status === 401 ? 'Session expired. Please log in again.' : 'Failed to load registrations.')
    } finally { setLoading(false) }
  }, [token])

  useEffect(() => { fetchRegistrations() }, [fetchRegistrations])

  // ── Search + Filter ──
  useEffect(() => {
    let list = [...registrations]
    if (eventFilter !== 'all') list = list.filter(r => String(r.event_id) === eventFilter)
    if (statusFilter !== 'all') list = list.filter(r => r.status === statusFilter)
    if (search.trim()) list = list.filter(r =>
      r.name?.toLowerCase().includes(search.toLowerCase()) ||
      r.email?.toLowerCase().includes(search.toLowerCase()) ||
      r.phone?.includes(search)
    )
    setFiltered(list)
  }, [search, eventFilter, statusFilter, registrations])

  const handleStatusChange = async (id, status) => {
    const t = token || localStorage.getItem('token')
    try {
      await axios.put(`${API_URL}/api/registrations/${id}/status`,
        { status },
        { headers: { Authorization: `Bearer ${t}` } }
      )
      setRegistrations(prev => prev.map(r => r.id === id ? { ...r, status } : r))
    } catch {
      setError('Failed to update status.')
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    const t = token || localStorage.getItem('token')
    try {
      await axios.delete(`${API_URL}/api/registrations/${deleteTarget.id}`, {
        headers: { Authorization: `Bearer ${t}` }
      })
      setRegistrations(prev => prev.filter(r => r.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch {
      setDeleteTarget(null)
      setError('Failed to delete registration.')
    }
  }

  const formatDate = (str) => {
    if (!str) return '—'
    try { return new Date(str).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
    catch { return str }
  }

  const inputStyle = {
    padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #e2e8f0',
    fontSize: '13px', outline: 'none', background: 'white', color: '#0f172a',
    width: '100%', boxSizing: 'border-box', fontFamily: 'inherit',
  }

  const STAT_CARDS = [
    { label: 'Total',     value: registrations.length,                                          accent: '#2563eb', text: '#1d4ed8', light: '#eff6ff' },
    { label: 'Pending',   value: registrations.filter(r => r.status === 'pending').length,   accent: '#d97706', text: '#b45309', light: '#fffbeb' },
    { label: 'Confirmed', value: registrations.filter(r => r.status === 'confirmed').length, accent: '#16a34a', text: '#15803d', light: '#f0fdf4' },
    { label: 'Cancelled', value: registrations.filter(r => r.status === 'cancelled').length, accent: '#dc2626', text: '#b91c1c', light: '#fef2f2' },
  ]

  if (loading) return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: '16px' }}>
        <div style={{ width: '36px', height: '36px', border: '3px solid #e2e8f0', borderTop: '3px solid #8B235E', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
        <p style={{ color: '#94a3b8', fontSize: '13px', fontWeight: '600' }}>Loading registrations…</p>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </Layout>
  )

  return (
    <Layout>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        .reg-row { transition: background 0.1s; cursor: default; }
        .reg-row:hover { background: #f8faff !important; }
        .stat-card { transition: transform 0.18s, box-shadow 0.18s; }
        .stat-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.08) !important; }
        input:focus, select:focus { border-color: #8B235E !important; box-shadow: 0 0 0 3px rgba(139,35,94,0.08) !important; outline: none; }
        .del-btn:hover { background: #fef2f2 !important; color: #dc2626 !important; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 4px; }
      `}</style>

      {deleteTarget && <ConfirmDialog name={deleteTarget.name} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '22px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h1 style={{ fontSize: isMobile ? '18px' : '22px', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.4px', marginBottom: '3px' }}>Registrations</h1>
          <p style={{ color: '#94a3b8', fontSize: '12px', fontWeight: '500' }}>{filtered.length} records found</p>
        </div>
        <button onClick={fetchRegistrations} style={{ background: '#f1f5f9', color: '#374151', border: 'none', borderRadius: '8px', padding: '9px 16px', fontWeight: '600', fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit' }}>
          ↻ Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: '8px', padding: '11px 16px', marginBottom: '16px', fontWeight: '600', fontSize: '13px', display: 'flex', justifyContent: 'space-between' }}>
          <span>{error}</span>
          <button onClick={fetchRegistrations} style={{ background: 'none', border: 'none', color: '#b91c1c', cursor: 'pointer', fontWeight: '700', textDecoration: 'underline', fontSize: '13px' }}>Retry</button>
        </div>
      )}

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4,1fr)', gap: '12px', marginBottom: '20px' }}>
        {STAT_CARDS.map(s => (
          <div key={s.label} className="stat-card" style={{ background: 'white', borderRadius: '12px', padding: '16px 18px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: s.accent, borderRadius: '12px 12px 0 0' }} />
            <p style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>{s.label}</p>
            <p style={{ fontSize: isMobile ? '20px' : '26px', fontWeight: '800', color: s.text, letterSpacing: '-0.5px', lineHeight: 1 }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ background: 'white', borderRadius: '12px', padding: '16px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' }}>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : isTablet ? '1fr 1fr' : '2fr 1fr 1fr', gap: '8px' }}>
          <div style={{ position: 'relative' }}>
            <svg style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input placeholder="Search name, email, phone..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...inputStyle, paddingLeft: '30px' }} />
          </div>
          <select value={eventFilter} onChange={e => setEventFilter(e.target.value)} style={inputStyle}>
            <option value="all">All Events</option>
            {events.map(ev => <option key={ev.id} value={String(ev.id)}>{ev.title}</option>)}
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={inputStyle}>
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Mobile + Tablet Cards */}
      {(isMobile || isTablet) ? (
        <div style={{ display: 'grid', gridTemplateColumns: isTablet ? '1fr 1fr' : '1fr', gap: '10px' }}>
          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: 'white', borderRadius: '12px', color: '#94a3b8', border: '1px solid #f1f5f9', gridColumn: '1/-1' }}>
              <p style={{ fontWeight: '700', fontSize: '14px', color: '#374151', marginBottom: '4px' }}>No registrations found</p>
              <p style={{ fontSize: '12px' }}>Try adjusting your filters</p>
            </div>
          ) : filtered.map(r => {
            const sc = STATUS_CONFIG[r.status] || STATUS_CONFIG.pending
            return (
              <div key={r.id} style={{ background: 'white', borderRadius: '12px', padding: '14px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: '3px', background: sc.dot, borderRadius: '12px 0 0 12px' }} />
                <div style={{ paddingLeft: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <div>
                      <p style={{ fontWeight: '700', color: '#0f172a', fontSize: '13px', marginBottom: '2px' }}>{r.name}</p>
                      <p style={{ color: '#64748b', fontSize: '11px' }}>{r.email}</p>
                      <p style={{ color: '#94a3b8', fontSize: '11px' }}>{r.phone}</p>
                    </div>
                    <Badge label={sc.label} bg={sc.bg} color={sc.color} dot={sc.dot} />
                  </div>
                  <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>
                    📅 {r.event_title || r.event_name || '—'}
                  </p>
                  <p style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '10px' }}>{formatDate(r.created_at)}</p>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <select
                      value={r.status}
                      onChange={e => handleStatusChange(r.id, e.target.value)}
                      style={{ flex: 1, padding: '7px 8px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '12px', fontWeight: '600', cursor: 'pointer', fontFamily: 'inherit', background: 'white', color: '#374151' }}
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <button onClick={() => setDeleteTarget(r)} className="del-btn" style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #fecaca', background: 'white', color: '#dc2626', fontSize: '12px', fontWeight: '600', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.12s' }}>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Desktop Table */
        <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                {['#', 'Name', 'Email', 'Phone', 'Event', 'Registered', 'Status', 'Actions'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '12px 14px', color: '#64748b', fontWeight: '700', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.6px', whiteSpace: 'nowrap', background: '#fafafa' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: '60px', color: '#94a3b8' }}>
                  <p style={{ fontWeight: '700', fontSize: '14px', color: '#374151', marginBottom: '4px' }}>No registrations found</p>
                  <p style={{ fontSize: '12px' }}>Try adjusting your filters</p>
                </td></tr>
              ) : filtered.map((r, i) => {
                const sc = STATUS_CONFIG[r.status] || STATUS_CONFIG.pending
                return (
                  <tr key={r.id} className="reg-row" style={{ borderBottom: '1px solid #f8fafc' }}>
                    <td style={{ padding: '12px 14px', color: '#cbd5e1', fontSize: '12px', fontWeight: '600' }}>{i + 1}</td>
                    <td style={{ padding: '12px 14px', fontWeight: '600', color: '#0f172a', fontSize: '13px', whiteSpace: 'nowrap' }}>{r.name}</td>
                    <td style={{ padding: '12px 14px', color: '#475569', fontSize: '12px' }}>{r.email}</td>
                    <td style={{ padding: '12px 14px', color: '#64748b', fontSize: '12px', whiteSpace: 'nowrap' }}>{r.phone}</td>
                    <td style={{ padding: '12px 14px', color: '#374151', fontSize: '12px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.event_title || r.event_name}>
                      {r.event_title || r.event_name || '—'}
                    </td>
                    <td style={{ padding: '12px 14px', color: '#64748b', fontSize: '12px', whiteSpace: 'nowrap' }}>{formatDate(r.created_at)}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <Badge label={sc.label} bg={sc.bg} color={sc.color} dot={sc.dot} />
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <select
                          value={r.status}
                          onChange={e => handleStatusChange(r.id, e.target.value)}
                          style={{ padding: '5px 8px', borderRadius: '6px', border: '1.5px solid #e2e8f0', fontSize: '11px', fontWeight: '600', cursor: 'pointer', fontFamily: 'inherit', background: 'white', color: '#374151' }}
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        <button onClick={() => setDeleteTarget(r)} className="del-btn" style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid #fecaca', background: 'white', color: '#dc2626', fontSize: '11px', fontWeight: '600', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.12s' }}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  )
}

export default Registrations