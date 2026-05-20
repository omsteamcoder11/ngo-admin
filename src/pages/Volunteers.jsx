import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const PAGE_SIZE = 20

const val = (v) => (v !== undefined && v !== null && v !== '') ? v : '—'

// ── Toast ──
const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const t = setTimeout(onClose, 3000)
    return () => clearTimeout(t)
  }, [onClose])
  return (
    <div style={{
      position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999,
      background: type === 'success' ? '#059669' : '#dc2626',
      color: 'white', padding: '12px 20px', borderRadius: '10px',
      fontWeight: '600', fontSize: '14px', boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
      display: 'flex', alignItems: 'center', gap: '10px', minWidth: '220px',
      animation: 'fadeUp 0.25s ease'
    }}>
      <span>{type === 'success' ? '✅' : '❌'}</span>
      <span style={{ flex: 1 }}>{message}</span>
      <button onClick={onClose} style={{
        background: 'none', border: 'none', color: 'white',
        cursor: 'pointer', fontSize: '16px', padding: 0
      }}>✕</button>
    </div>
  )
}

// ── Confirm Dialog ──
const ConfirmDialog = ({ name, onConfirm, onCancel }) => (
  <div style={{
    position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)',
    zIndex: 2000, display: 'flex', alignItems: 'center',
    justifyContent: 'center', padding: '16px'
  }}>
    <div style={{
      background: 'white', borderRadius: '12px', padding: '28px 24px',
      maxWidth: '380px', width: '100%', boxShadow: '0 8px 32px rgba(0,0,0,0.14)'
    }}>
      <div style={{ fontSize: '32px', marginBottom: '12px', textAlign: 'center' }}>🗑️</div>
      <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#1e293b', textAlign: 'center', margin: '0 0 8px' }}>
        Delete Volunteer
      </h3>
      <p style={{ fontSize: '14px', color: '#475569', textAlign: 'center', margin: '0 0 24px', lineHeight: 1.6 }}>
        Are you sure you want to delete{' '}
        <strong style={{ color: '#1e293b' }}>{name}</strong>? This cannot be undone.
      </p>
      <div style={{ display: 'flex', gap: '10px' }}>
        <button onClick={onCancel} style={{
          flex: 1, background: 'white', color: '#475569',
          border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px',
          fontSize: '14px', fontWeight: '600', cursor: 'pointer', fontFamily: 'inherit'
        }}>Cancel</button>
        <button onClick={onConfirm} style={{
          flex: 1, background: '#dc2626', color: 'white',
          border: 'none', borderRadius: '8px', padding: '10px',
          fontSize: '14px', fontWeight: '600', cursor: 'pointer', fontFamily: 'inherit'
        }}>Yes, Delete</button>
      </div>
    </div>
  </div>
)

// ── Volunteer Modal ──
const VolunteerModal = ({ volunteer: v, onClose }) => {
  if (!v) return null

  const Section = ({ title, icon, children }) => (
    <div style={{ marginBottom: '20px' }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        marginBottom: '10px', paddingBottom: '8px', borderBottom: '1px solid #f1f5f9'
      }}>
        <span style={{ fontSize: '14px' }}>{icon}</span>
        <span style={{ fontSize: '11px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '1px' }}>{title}</span>
      </div>
      <div style={{ background: 'white', border: '1px solid #f1f5f9', borderRadius: '6px', overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  )

  const Row = ({ label, value }) => (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '10px 14px', borderBottom: '1px solid #f8fafc', gap: '12px', flexWrap: 'wrap'
    }}>
      <span style={{ color: '#64748b', fontSize: '12px', fontWeight: '600', minWidth: '140px', flexShrink: 0 }}>{label}</span>
      <span style={{ color: '#1e293b', fontSize: '13px', fontWeight: '600', textAlign: 'right', wordBreak: 'break-all', flex: 1 }}>{value}</span>
    </div>
  )

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)',
      zIndex: 1000, display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '16px'
    }} onClick={onClose}>
      <div style={{
        background: '#f8fafc', width: '100%', maxWidth: '520px',
        maxHeight: '90vh', overflowY: 'auto', borderRadius: '12px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.12)'
      }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{
          background: '#8B235E', padding: '20px',
          borderRadius: '12px 12px 0 0', position: 'relative'
        }}>
          <button onClick={onClose} style={{
            position: 'absolute', top: '14px', right: '14px',
            background: 'rgba(255,255,255,0.15)', border: 'none',
            borderRadius: '50%', width: '30px', height: '30px',
            cursor: 'pointer', fontSize: '13px', color: 'white',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>✕</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '46px', height: '46px', background: 'rgba(255,255,255,0.15)',
              borderRadius: '50%', display: 'flex', alignItems: 'center',
              justifyContent: 'center', color: 'white', fontWeight: '700',
              fontSize: '18px', flexShrink: 0, border: '1.5px solid rgba(255,255,255,0.25)'
            }}>
              {(v.first_name || 'V')[0].toUpperCase()}
            </div>
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: '700', color: 'white', margin: 0, marginBottom: '3px' }}>
                {val(v.first_name)} {val(v.last_name)}
              </h2>
              <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.85)', fontWeight: '500', margin: 0 }}>
                {val(v.email)}
              </p>
              <span style={{
                display: 'inline-block', marginTop: '6px',
                background: 'rgba(255,255,255,0.2)', color: 'white',
                padding: '2px 10px', fontSize: '11px', fontWeight: '600',
                borderRadius: '20px', border: '1px solid rgba(255,255,255,0.3)'
              }}>Volunteer</span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '20px' }}>
          <Section title="Personal Info" icon="👤">
            <Row label="First Name"  value={val(v.first_name)} />
            <Row label="Last Name"   value={val(v.last_name)} />
            <Row label="Email"       value={val(v.email)} />
            <Row label="Phone"       value={val(v.phone)} />
            <Row label="Date of Birth" value={v.dob ? new Date(v.dob).toLocaleDateString('en-IN') : '—'} />
            <Row label="Gender"      value={val(v.gender)} />
            <Row label="Occupation"  value={val(v.occupation)} />
          </Section>

          <Section title="Location" icon="📍">
            <Row label="City"  value={val(v.city)} />
            <Row label="State" value={val(v.state)} />
          </Section>

          <Section title="Volunteer Details" icon="💡">
            <Row label="Area of Interest"   value={val(v.area_of_interest)} />
            <Row label="Availability"       value={val(v.availability)} />
            <Row label="Prior Experience"   value={val(v.prior_experience)} />
            <div style={{ padding: '12px 14px', color: '#1e293b', fontSize: '13px', fontWeight: '500', lineHeight: '1.7' }}>
              <span style={{ color: '#64748b', fontSize: '12px', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Interests</span>
              {val(v.interests)}
            </div>
          </Section>

          <Section title="Registration" icon="📅">
            <Row label="Registered At" value={v.created_at ? new Date(v.created_at).toLocaleString('en-IN') : '—'} />
          </Section>
        </div>
      </div>
    </div>
  )
}

// ── Export CSV ──
const exportCSV = (data) => {
  const headers = [
    'ID', 'First Name', 'Last Name', 'Email', 'Phone',
    'City', 'State', 'DOB', 'Gender', 'Occupation',
    'Area of Interest', 'Availability', 'Prior Experience',
    'Interests', 'Registered At'
  ]
  const rows = data.map(v => [
    v.id, v.first_name, v.last_name, v.email, v.phone,
    v.city, v.state, v.dob, v.gender, v.occupation,
    v.area_of_interest, v.availability, v.prior_experience,
    v.interests, v.created_at
  ])
  const csv = [headers, ...rows].map(r => r.map(v => `"${v ?? ''}"`).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = `volunteers_${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
}

// ── Main ──
const Volunteers = () => {
  const { token } = useAuth()
  const [volunteers, setVolunteers]     = useState([])
  const [totalRecords, setTotalRecords] = useState(0)
  const [loading, setLoading]           = useState(true)
  const [error, setError]               = useState('')
  const [search, setSearch]             = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage]                 = useState(1)
  const [selected, setSelected]         = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [toast, setToast]               = useState(null)
  const [windowWidth, setWindowWidth]   = useState(() => window.innerWidth)

  useEffect(() => {
    const fn = () => setWindowWidth(window.innerWidth)
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])

  const isMobile = windowWidth < 640
  const isTablet = windowWidth >= 640 && windowWidth < 1024

  useEffect(() => {
    const timer = setTimeout(() => { setDebouncedSearch(search); setPage(1) }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const fetchVolunteers = useCallback(async () => {
    const t = token || localStorage.getItem('token')
    if (!t) { setError('Not logged in.'); setLoading(false); return }
    setLoading(true); setError('')
    try {
      const params = new URLSearchParams({ search: debouncedSearch, page, limit: PAGE_SIZE })
      const res = await axios.get(`${API_URL}/api/volunteers?${params}`, {
        headers: { Authorization: `Bearer ${t}` }
      })
      setVolunteers(res.data.volunteers || [])
      setTotalRecords(res.data.pagination?.total || 0)
    } catch (err) {
      setError(err.response?.status === 401
        ? 'Session expired. Please log in again.'
        : 'Failed to load volunteers.')
    } finally { setLoading(false) }
  }, [token, debouncedSearch, page])

  useEffect(() => { fetchVolunteers() }, [fetchVolunteers])

  const showToast = (message, type = 'success') => setToast({ message, type })

  const handleDeleteConfirm = async () => {
    if (!confirmDelete) return
    const t = token || localStorage.getItem('token')
    try {
      await axios.delete(`${API_URL}/api/volunteers/${confirmDelete.id}`, {
        headers: { Authorization: `Bearer ${t}` }
      })
      setConfirmDelete(null)
      showToast(`"${confirmDelete.name}" deleted successfully`, 'success')
      fetchVolunteers()
    } catch {
      setConfirmDelete(null)
      showToast('Failed to delete volunteer.', 'error')
    }
  }

  const totalPages = Math.ceil(totalRecords / PAGE_SIZE)

  if (loading) return (
    <Layout>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: '12px' }}>
        <div style={{ width: '32px', height: '32px', border: '3px solid #f1f5f9', borderTop: '3px solid #8B235E', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: '#475569', fontSize: '14px', fontWeight: '600' }}>Loading volunteers…</p>
      </div>
    </Layout>
  )

  return (
    <Layout>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:translateY(0) } }
        .vol-row { transition: background 0.12s; cursor: pointer; }
        .vol-row:hover { background: #fdf4ff !important; }
        .vol-card { animation: fadeUp 0.25s ease both; transition: box-shadow 0.15s, transform 0.15s; }
        .vol-card:hover { box-shadow: 0 6px 20px rgba(0,0,0,0.10) !important; transform: translateY(-1px); }
        .del-btn:hover { background: #dc2626 !important; color: white !important; }
        .page-btn:hover:not(:disabled) { background: #f1f5f9; }
        .export-btn:hover { background: #f8fafc !important; }
        .tab-card-grid { display: flex; flex-direction: column; gap: 12px; }
        @media(min-width:640px) { .tab-card-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; } }
        @media(min-width:1024px) { .tab-card-grid { grid-template-columns: 1fr 1fr 1fr; } }
      `}</style>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {confirmDelete && <ConfirmDialog name={confirmDelete.name} onConfirm={handleDeleteConfirm} onCancel={() => setConfirmDelete(null)} />}
      {selected && <VolunteerModal volunteer={selected} onClose={() => setSelected(null)} />}

      {/* ── Header ── */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ fontSize: isMobile ? '20px' : '24px', fontWeight: '700', color: '#0f172a', margin: 0 }}>Volunteers</h1>
            <p style={{ color: '#475569', fontSize: '14px', fontWeight: '500', marginTop: '4px' }}>
              {totalRecords.toLocaleString()} volunteers registered
            </p>
          </div>
          <button className="export-btn" onClick={() => exportCSV(volunteers)} style={{
            background: 'white', color: '#334155', border: '1px solid #e2e8f0',
            borderRadius: '8px', padding: '9px 18px', fontWeight: '600',
            fontSize: '13px', cursor: 'pointer', display: 'flex',
            alignItems: 'center', gap: '6px', fontFamily: 'inherit',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
          }}>⬇ Export CSV</button>
        </div>
      </div>

      {/* ── Stats ── */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4,1fr)', gap: '12px', marginBottom: '16px' }}>
        {[
          { label: 'Total',      value: totalRecords,  icon: '🤝', color: '#8B235E', bg: '#fdf4ff' },
          { label: 'This Page',  value: volunteers.length, icon: '📄', color: '#059669', bg: '#f0fdf4' },
          { label: 'Cities',     value: [...new Set(volunteers.map(v => v.city).filter(Boolean))].length, icon: '📍', color: '#d97706', bg: '#fffbeb' },
          { label: 'Experienced',value: volunteers.filter(v => v.prior_experience === 'yes').length, icon: '⭐', color: '#7c3aed', bg: '#f5f3ff' },
        ].map(s => (
          <div key={s.label} style={{
            background: s.bg, padding: '16px', borderRadius: '10px',
            border: `1px solid ${s.color}22`, boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{s.label}</span>
              <span style={{ fontSize: '18px' }}>{s.icon}</span>
            </div>
            <span style={{ fontSize: isMobile ? '22px' : '26px', fontWeight: '800', color: s.color }}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* ── Search ── */}
      <div style={{ background: 'white', padding: '12px', marginBottom: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <div style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', fontSize: '14px', pointerEvents: 'none' }}>🔍</span>
          <input
            placeholder="Search by name, email, phone, city..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%', padding: '10px 12px 10px 38px',
              border: '1px solid #e2e8f0', borderRadius: '8px',
              fontSize: '14px', outline: 'none', background: '#f8fafc',
              color: '#0f172a', boxSizing: 'border-box', fontFamily: 'inherit',
              fontWeight: '500', transition: 'border-color 0.15s'
            }}
            onFocus={e => e.target.style.borderColor = '#8B235E'}
            onBlur={e => e.target.style.borderColor = '#e2e8f0'}
          />
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <div style={{
          background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca',
          borderRadius: '8px', padding: '10px 14px', marginBottom: '14px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          fontWeight: '600', fontSize: '14px'
        }}>
          <span>⚠️ {error}</span>
          <button onClick={fetchVolunteers} style={{
            background: 'none', border: 'none', color: '#b91c1c',
            cursor: 'pointer', fontWeight: '700', textDecoration: 'underline',
            fontSize: '13px', fontFamily: 'inherit'
          }}>Retry</button>
        </div>
      )}

      {/* ── Mobile & Tablet Cards ── */}
      {(isMobile || isTablet) ? (
        <div className="tab-card-grid">
          {volunteers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 20px', background: 'white', borderRadius: '10px', border: '1px solid #e2e8f0', gridColumn: '1 / -1' }}>
              <div style={{ fontSize: '36px', marginBottom: '10px' }}>🔍</div>
              <p style={{ fontWeight: '700', fontSize: '15px', color: '#1e293b', marginBottom: '4px' }}>No volunteers found</p>
              <p style={{ fontSize: '13px', color: '#64748b' }}>Try adjusting your search</p>
            </div>
          ) : volunteers.map((v, idx) => (
            <div key={v.id} className="vol-card" style={{
              background: 'white', padding: '16px', borderRadius: '12px',
              border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
              animationDelay: `${idx * 0.03}s`
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                  <div style={{ width: '40px', height: '40px', background: '#8B235E', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '700', fontSize: '15px', flexShrink: 0 }}>
                    {(v.first_name || 'V')[0].toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontWeight: '700', color: '#0f172a', fontSize: '14px', marginBottom: '2px' }}>{val(v.first_name)} {val(v.last_name)}</p>
                    <p style={{ color: '#64748b', fontSize: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val(v.email)}</p>
                  </div>
                </div>
                <p style={{ color: '#94a3b8', fontSize: '11px', flexShrink: 0, marginLeft: '8px', fontWeight: '500' }}>
                  {v.created_at ? new Date(v.created_at).toLocaleDateString('en-IN') : '—'}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', color: '#334155', fontWeight: '600' }}>📞 {val(v.phone)}</span>
                <span style={{ fontSize: '12px', color: '#334155', fontWeight: '600' }}>📍 {val(v.city)}, {val(v.state)}</span>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                {v.area_of_interest && (
                  <span style={{ background: '#fdf4ff', color: '#8B235E', border: '1px solid #e9d5ff', fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '20px' }}>
                    {v.area_of_interest}
                  </span>
                )}
                {v.availability && (
                  <span style={{ background: '#f0fdf4', color: '#15803d', border: '1px solid #86efac', fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '20px' }}>
                    {v.availability}
                  </span>
                )}
                {v.prior_experience === 'yes' && (
                  <span style={{ background: '#fffbeb', color: '#d97706', border: '1px solid #fde68a', fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '20px' }}>
                    Experienced
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => setSelected(v)} style={{
                  flex: 1, background: '#8B235E', color: 'white',
                  border: 'none', borderRadius: '8px', padding: '10px',
                  fontSize: '13px', fontWeight: '600', cursor: 'pointer', fontFamily: 'inherit'
                }}>View Details</button>
                <button className="del-btn" onClick={() => setConfirmDelete({ id: v.id, name: `${v.first_name} ${v.last_name}` })} style={{
                  background: 'white', color: '#dc2626',
                  border: '1.5px solid #dc2626', borderRadius: '8px',
                  padding: '10px 16px', fontSize: '13px', fontWeight: '600',
                  cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s'
                }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* ── Desktop Table ── */
        <div style={{ background: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                {['#', 'Volunteer', 'Contact', 'Location', 'Area / Availability', 'Experience', 'Registered', 'Actions'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '12px 16px', color: '#334155', fontWeight: '700', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.6px', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {volunteers.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: '52px', color: '#64748b' }}>
                  <div style={{ fontSize: '36px', marginBottom: '10px' }}>🔍</div>
                  <p style={{ fontWeight: '700', fontSize: '15px', color: '#1e293b' }}>No volunteers found</p>
                </td></tr>
              ) : volunteers.map((v, i) => (
                <tr key={v.id} className="vol-row" style={{ borderBottom: '1px solid #f1f5f9', background: 'white' }} onClick={() => setSelected(v)}>
                  <td style={{ padding: '14px 16px', color: '#94a3b8', fontSize: '13px', fontWeight: '600' }}>{(page - 1) * PAGE_SIZE + i + 1}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '36px', height: '36px', background: '#8B235E', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '700', fontSize: '13px', flexShrink: 0 }}>
                        {(v.first_name || 'V')[0].toUpperCase()}
                      </div>
                      <div>
                        <p style={{ fontWeight: '700', color: '#0f172a', fontSize: '14px', marginBottom: '2px' }}>{val(v.first_name)} {val(v.last_name)}</p>
                        <p style={{ color: '#64748b', fontSize: '12px', fontWeight: '500' }}>{val(v.email)}</p>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <p style={{ color: '#334155', fontSize: '13px', fontWeight: '600' }}>{val(v.phone)}</p>
                    <p style={{ color: '#94a3b8', fontSize: '11px', fontWeight: '500' }}>{val(v.occupation)}</p>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ background: '#f0fdf4', color: '#166534', padding: '4px 10px', fontSize: '12px', fontWeight: '700', borderRadius: '20px', whiteSpace: 'nowrap', border: '1px solid #bbf7d0' }}>
                      📍 {val(v.city)}, {val(v.state)}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <p style={{ color: '#334155', fontSize: '12px', fontWeight: '600', marginBottom: '3px' }}>{val(v.area_of_interest)}</p>
                    <p style={{ color: '#94a3b8', fontSize: '11px', fontWeight: '500' }}>{val(v.availability)}</p>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{
                      background: v.prior_experience === 'yes' ? '#fffbeb' : '#f8fafc',
                      color: v.prior_experience === 'yes' ? '#d97706' : '#64748b',
                      border: `1px solid ${v.prior_experience === 'yes' ? '#fde68a' : '#e2e8f0'}`,
                      fontSize: '11px', fontWeight: '700', padding: '3px 8px', borderRadius: '20px'
                    }}>
                      {v.prior_experience === 'yes' ? '⭐ Yes' : 'No'}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px', color: '#475569', fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap' }}>
                    {v.created_at ? new Date(v.created_at).toLocaleDateString('en-IN') : '—'}
                  </td>
                  <td style={{ padding: '14px 16px' }} onClick={e => e.stopPropagation()}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button onClick={() => setSelected(v)} style={{
                        background: 'white', color: '#8B235E', border: '1.5px solid #8B235E',
                        borderRadius: '6px', padding: '6px 14px', fontSize: '12px',
                        fontWeight: '700', cursor: 'pointer', fontFamily: 'inherit'
                      }}>View</button>
                      <button className="del-btn" onClick={() => setConfirmDelete({ id: v.id, name: `${v.first_name} ${v.last_name}` })} style={{
                        background: 'white', color: '#dc2626', border: '1.5px solid #dc2626',
                        borderRadius: '6px', padding: '6px 14px', fontSize: '12px',
                        fontWeight: '700', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s'
                      }}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', marginTop: '20px', flexWrap: 'wrap' }}>
          <button className="page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            style={{ padding: '7px 14px', border: '1px solid #e2e8f0', borderRadius: '6px', background: 'white', cursor: page === 1 ? 'not-allowed' : 'pointer', fontWeight: '600', color: page === 1 ? '#cbd5e1' : '#334155', fontSize: '13px', opacity: page === 1 ? 0.5 : 1, fontFamily: 'inherit' }}>
            ← Prev
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
            .reduce((acc, p, idx, arr) => { if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...'); acc.push(p); return acc }, [])
            .map((p, idx) =>
              p === '...'
                ? <span key={`d${idx}`} style={{ color: '#64748b', padding: '0 4px' }}>…</span>
                : <button key={p} className="page-btn" onClick={() => setPage(p)}
                    style={{ padding: '7px 13px', border: `1.5px solid ${page === p ? '#8B235E' : '#e2e8f0'}`, borderRadius: '6px', background: page === p ? '#8B235E' : 'white', color: page === p ? 'white' : '#334155', fontWeight: '700', cursor: 'pointer', fontSize: '13px', fontFamily: 'inherit' }}>
                    {p}
                  </button>
            )}
          <button className="page-btn" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
            style={{ padding: '7px 14px', border: '1px solid #e2e8f0', borderRadius: '6px', background: 'white', cursor: page === totalPages ? 'not-allowed' : 'pointer', fontWeight: '600', color: page === totalPages ? '#cbd5e1' : '#334155', fontSize: '13px', opacity: page === totalPages ? 0.5 : 1, fontFamily: 'inherit' }}>
            Next →
          </button>
        </div>
      )}
      {totalPages > 1 && (
        <p style={{ textAlign: 'center', color: '#64748b', fontSize: '13px', marginTop: '8px', fontWeight: '500' }}>
          Page {page} of {totalPages} — {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, totalRecords)} of {totalRecords.toLocaleString()} records
        </p>
      )}
    </Layout>
  )
}

export default Volunteers