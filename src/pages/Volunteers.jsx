import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const PAGE_SIZE = 20

const val = (v) => (v !== undefined && v !== null && v !== '') ? v : '—'

// ── Modal ─────────────────────────────────────────────────────────────────────
const VolunteerModal = ({ volunteer: v, onClose }) => {
  if (!v) return null

  const Section = ({ title, icon, children }) => (
    <div style={{ marginBottom: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', paddingBottom: '6px', borderBottom: '2px solid #f1f5f9' }}>
        <div style={{ width: '28px', height: '28px', background: '#8B235E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px' }}>{icon}</div>
        <span style={{ fontSize: '11px', fontWeight: '800', color: '#1e293b', textTransform: 'uppercase', letterSpacing: '1.2px' }}>{title}</span>
      </div>
      <div style={{ background: 'white', border: '1px solid #f1f5f9' }}>{children}</div>
    </div>
  )

  const Row = ({ label, value }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', borderBottom: '1px solid #f8fafc', gap: '12px', flexWrap: 'wrap' }}>
      <span style={{ color: '#64748b', fontSize: '12px', fontWeight: '600', minWidth: '120px', flexShrink: 0 }}>{label}</span>
      <span style={{ color: '#0f172a', fontSize: '13px', fontWeight: '700', textAlign: 'right', wordBreak: 'break-all', flex: 1 }}>{value}</span>
    </div>
  )

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px' }} onClick={onClose}>
      <div style={{ background: '#f8fafc', width: '100%', maxWidth: '520px', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }} onClick={e => e.stopPropagation()}>

        {/* Modal Header */}
        <div style={{ background: '#8B235E', padding: '24px', position: 'relative' }}>
          <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', background: 'rgba(255,255,255,0.2)', border: 'none', width: '32px', height: '32px', cursor: 'pointer', fontSize: '14px', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '52px', height: '52px', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '900', fontSize: '22px', flexShrink: 0, border: '2px solid rgba(255,255,255,0.3)' }}>
              {(v.first_name || 'V')[0].toUpperCase()}
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'white', marginBottom: '4px' }}>{val(v.first_name)} {val(v.last_name)}</h2>
              <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.75)', fontWeight: '500' }}>{val(v.email)}</p>
              <span style={{ display: 'inline-block', marginTop: '6px', background: 'rgba(255,255,255,0.15)', color: 'white', padding: '2px 10px', fontSize: '11px', fontWeight: '700' }}>
                Volunteer
              </span>
            </div>
          </div>
        </div>

        <div style={{ padding: '20px' }}>
          <Section title="Personal Info" icon="👤">
            <Row label="First Name" value={val(v.first_name)} />
            <Row label="Last Name" value={val(v.last_name)} />
            <Row label="Email" value={val(v.email)} />
            <Row label="Phone" value={val(v.phone)} />
          </Section>
          <Section title="Location" icon="📍">
            <Row label="City" value={val(v.city)} />
            <Row label="State" value={val(v.state)} />
          </Section>
          <Section title="Interests" icon="💡">
            <div style={{ padding: '14px 16px', color: '#0f172a', fontSize: '13px', fontWeight: '600', lineHeight: '1.7', background: 'white' }}>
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

// ── Export CSV ─────────────────────────────────────────────────────────────────
const exportCSV = (data) => {
  const headers = ['ID', 'First Name', 'Last Name', 'Email', 'Phone', 'City', 'State', 'Interests', 'Registered At']
  const rows = data.map(v => [v.id, v.first_name, v.last_name, v.email, v.phone, v.city, v.state, v.interests, v.created_at])
  const csv = [headers, ...rows].map(r => r.map(v => `"${v ?? ''}"`).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = `volunteers_${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
}

// ── Main ───────────────────────────────────────────────────────────────────────
const Volunteers = () => {
  const { token } = useAuth()
  const [volunteers, setVolunteers] = useState([])
  const [totalRecords, setTotalRecords] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [windowWidth, setWindowWidth] = useState(() => window.innerWidth)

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
      setError(err.response?.status === 401 ? 'Session expired. Please log in again.' : 'Failed to load volunteers.')
    } finally { setLoading(false) }
  }, [token, debouncedSearch, page])

  useEffect(() => { fetchVolunteers() }, [fetchVolunteers])

  const totalPages = Math.ceil(totalRecords / PAGE_SIZE)

  if (loading) return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: '16px' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid #f1f5f9', borderTop: '3px solid #8B235E', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
        <p style={{ color: '#64748b', fontSize: '14px', fontWeight: '600' }}>Loading volunteers…</p>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </Layout>
  )

  return (
    <Layout>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:translateY(0) } }
        .vol-row { transition: background 0.15s; cursor: pointer; }
        .vol-row:hover { background: #fdf4ff !important; }
        .vol-card { animation: fadeUp 0.3s ease both; transition: box-shadow 0.2s; }
        .vol-card:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.1) !important; }
        .action-btn:hover { opacity: 0.85; }
        .page-btn:hover:not(:disabled) { background: #f8fafc; }
        .export-btn:hover { opacity: 0.85; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: #f1f5f9; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; }
        .tab-card-grid { display: flex; flex-direction: column; gap: 12px; }
        @media(min-width:640px) { .tab-card-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; } }
      `}</style>

      {selected && <VolunteerModal volunteer={selected} onClose={() => setSelected(null)} />}

      {/* ── Page Header ── */}
      <div style={{ background: '#8B235E', padding: isMobile ? '20px' : '24px 28px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ fontSize: isMobile ? '20px' : '24px', fontWeight: '800', color: 'white', margin: 0 }}>🤝 Volunteers</h1>
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '13px', fontWeight: '500', marginTop: '4px' }}>
              {totalRecords.toLocaleString()} volunteers registered
            </p>
          </div>
          <button className="export-btn" onClick={() => exportCSV(volunteers)} style={{ background: 'rgba(255,255,255,0.15)', color: 'white', border: '1.5px solid rgba(255,255,255,0.3)', padding: '9px 18px', fontWeight: '700', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '7px', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
            ⬇ Export CSV
          </button>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3,1fr)', gap: '14px', marginBottom: '20px' }}>
        {[
          { label: 'Total Volunteers', value: totalRecords.toLocaleString(), icon: '🤝', color: '#8B235E', border: '#8B235E' },
          { label: 'This Month', value: volunteers.filter(v => new Date(v.created_at).getMonth() === new Date().getMonth()).length, icon: '📅', color: '#009270', border: '#009270' },
          { label: 'Cities', value: [...new Set(volunteers.map(v => v.city))].length, icon: '📍', color: '#d97706', border: '#d97706' },
        ].map(s => (
          <div key={s.label} style={{ background: 'white', padding: '18px 20px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9', borderTop: `3px solid ${s.border}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.8px' }}>{s.label}</span>
              <span style={{ fontSize: '18px' }}>{s.icon}</span>
            </div>
            <span style={{ fontSize: isMobile ? '22px' : '28px', fontWeight: '800', color: s.color }}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* ── Search ── */}
      <div style={{ background: 'white', padding: '14px 16px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' }}>
        <div style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', fontSize: '15px', pointerEvents: 'none' }}>🔍</span>
          <input
            placeholder="Search by name, email, phone, city..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: '100%', padding: '10px 14px 10px 38px', border: '1.5px solid #e2e8f0', fontSize: '14px', outline: 'none', background: '#f8fafc', color: '#0f172a', boxSizing: 'border-box', fontFamily: 'inherit', fontWeight: '500', transition: 'border-color 0.15s' }}
            onFocus={e => e.target.style.borderColor = '#8B235E'}
            onBlur={e => e.target.style.borderColor = '#e2e8f0'}
          />
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', border: '1.5px solid #fecaca', padding: '12px 16px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: '700', fontSize: '13px' }}>
          <span>⚠️ {error}</span>
          <button onClick={fetchVolunteers} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: '800', textDecoration: 'underline', fontSize: '13px', fontFamily: 'inherit' }}>Retry</button>
        </div>
      )}

      {/* ── Mobile & Tablet Cards ── */}
      {(isMobile || isTablet) ? (
        <div className="tab-card-grid">
          {volunteers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: 'white', color: '#94a3b8', border: '1px solid #f1f5f9', gridColumn: '1 / -1' }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔍</div>
              <p style={{ fontWeight: '800', fontSize: '15px', color: '#374151', marginBottom: '4px' }}>No volunteers found</p>
              <p style={{ fontSize: '13px' }}>Try adjusting your search</p>
            </div>
          ) : volunteers.map((v, idx) => (
            <div key={v.id} className="vol-card" style={{ background: 'white', padding: '18px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9', borderTop: '3px solid #8B235E', animationDelay: `${idx * 0.04}s` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                  <div style={{ width: '40px', height: '40px', background: '#8B235E', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '900', fontSize: '16px', flexShrink: 0 }}>
                    {(v.first_name || 'V')[0].toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontWeight: '800', color: '#0f172a', fontSize: '14px', marginBottom: '2px' }}>{val(v.first_name)} {val(v.last_name)}</p>
                    <p style={{ color: '#64748b', fontSize: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val(v.email)}</p>
                  </div>
                </div>
                <p style={{ color: '#94a3b8', fontSize: '11px', flexShrink: 0, marginLeft: '8px', fontWeight: '600' }}>
                  {v.created_at ? new Date(v.created_at).toLocaleDateString('en-IN') : '—'}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '12px', color: '#475569', fontWeight: '600' }}>📞 {val(v.phone)}</span>
                <span style={{ fontSize: '12px', color: '#475569', fontWeight: '600' }}>📍 {val(v.city)}, {val(v.state)}</span>
              </div>
              <div style={{ background: '#f8fafc', padding: '8px 12px', marginBottom: '12px', fontSize: '12px', color: '#475569', fontWeight: '500', lineHeight: '1.5', border: '1px solid #f1f5f9' }}>
                💡 {val(v.interests)}
              </div>
              <button onClick={() => setSelected(v)} style={{ width: '100%', background: '#8B235E', color: 'white', border: 'none', padding: '10px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', fontFamily: 'inherit' }}>
                View Details
              </button>
            </div>
          ))}
        </div>
      ) : (
        /* ── Desktop Table ── */
        <div style={{ background: 'white', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '2px solid #f1f5f9' }}>
                {['#', 'Volunteer', 'Contact', 'Location', 'Interests', 'Registered', 'Action'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '12px 16px', color: '#475569', fontWeight: '800', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.8px', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {volunteers.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '60px', color: '#94a3b8' }}>
                  <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔍</div>
                  <p style={{ fontWeight: '800', fontSize: '15px', color: '#374151' }}>No volunteers found</p>
                </td></tr>
              ) : volunteers.map((v, i) => (
                <tr key={v.id} className="vol-row" style={{ borderBottom: '1px solid #f8fafc', background: 'white' }} onClick={() => setSelected(v)}>
                  <td style={{ padding: '14px 16px', color: '#cbd5e1', fontSize: '12px', fontWeight: '700' }}>{(page - 1) * PAGE_SIZE + i + 1}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '34px', height: '34px', background: '#8B235E', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '900', fontSize: '13px', flexShrink: 0 }}>
                        {(v.first_name || 'V')[0].toUpperCase()}
                      </div>
                      <div>
                        <p style={{ fontWeight: '700', color: '#0f172a', fontSize: '13px', marginBottom: '2px' }}>{val(v.first_name)} {val(v.last_name)}</p>
                        <p style={{ color: '#94a3b8', fontSize: '11px', fontWeight: '500' }}>{val(v.email)}</p>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <p style={{ color: '#475569', fontSize: '12px', fontWeight: '600' }}>{val(v.phone)}</p>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ background: '#ecfdf5', color: '#065f46', padding: '3px 10px', fontSize: '11px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                      📍 {val(v.city)}, {val(v.state)}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px', color: '#475569', fontSize: '12px', fontWeight: '500', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val(v.interests)}</td>
                  <td style={{ padding: '14px 16px', color: '#64748b', fontSize: '12px', fontWeight: '600', whiteSpace: 'nowrap' }}>{v.created_at ? new Date(v.created_at).toLocaleDateString('en-IN') : '—'}</td>
                  <td style={{ padding: '14px 16px' }} onClick={e => e.stopPropagation()}>
                    <button className="action-btn" onClick={() => setSelected(v)} style={{ background: '#8B235E', color: 'white', border: 'none', padding: '6px 14px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', fontFamily: 'inherit' }}>View</button>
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
            style={{ padding: '7px 14px', border: '1.5px solid #e2e8f0', background: 'white', cursor: page === 1 ? 'not-allowed' : 'pointer', fontWeight: '700', color: page === 1 ? '#cbd5e1' : '#374151', fontSize: '13px', opacity: page === 1 ? 0.5 : 1, fontFamily: 'inherit' }}>
            ← Prev
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
            .reduce((acc, p, idx, arr) => { if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...'); acc.push(p); return acc }, [])
            .map((p, idx) =>
              p === '...'
                ? <span key={`d${idx}`} style={{ color: '#94a3b8', padding: '0 4px' }}>…</span>
                : <button key={p} className="page-btn" onClick={() => setPage(p)}
                    style={{ padding: '7px 13px', border: `1.5px solid ${page === p ? '#8B235E' : '#e2e8f0'}`, background: page === p ? '#8B235E' : 'white', color: page === p ? 'white' : '#374151', fontWeight: '700', cursor: 'pointer', fontSize: '13px', fontFamily: 'inherit' }}>
                    {p}
                  </button>
            )}
          <button className="page-btn" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
            style={{ padding: '7px 14px', border: '1.5px solid #e2e8f0', background: 'white', cursor: page === totalPages ? 'not-allowed' : 'pointer', fontWeight: '700', color: page === totalPages ? '#cbd5e1' : '#374151', fontSize: '13px', opacity: page === totalPages ? 0.5 : 1, fontFamily: 'inherit' }}>
            Next →
          </button>
        </div>
      )}
      {totalPages > 1 && (
        <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '12px', marginTop: '8px', fontWeight: '600' }}>
          Page {page} of {totalPages} — {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, totalRecords)} of {totalRecords.toLocaleString()} records
        </p>
      )}
    </Layout>
  )
}

export default Volunteers