import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const PER_PAGE = 10
const STATUS_COLORS = {
  success:  { bg: '#e8fdf0', color: '#1a7a4a', border: '#b2dfdb' },
  pending:  { bg: '#fff8e1', color: '#f57f17', border: '#ffe082' },
  failed:   { bg: '#fff0f0', color: '#e53935', border: '#ffcdd2' },
  default:  { bg: '#f5f5f5', color: '#888',    border: '#e0e0e0' },
}

const CATEGORY_COLORS = {
  indian:  { bg: '#e8f4fd', color: '#0f4c81' },
  nri:     { bg: '#f3e5f5', color: '#7b1fa2' },
  foreign: { bg: '#fff3e0', color: '#e65100' },
}

const statusStyle  = (s) => STATUS_COLORS[s]   || STATUS_COLORS.default
const categoryStyle = (c) => CATEGORY_COLORS[c] || { bg: '#f5f5f5', color: '#888' }

const Badge = ({ label, style }) => (
  <span style={{
    background: style.bg, color: style.color,
    border: `1px solid ${style.border || style.bg}`,
    padding: '3px 10px', borderRadius: '20px',
    fontSize: '11px', fontWeight: '600', whiteSpace: 'nowrap'
  }}>{label}</span>
)

const DetailRow = ({ label, value }) => (
  <div style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: '8px' }}>
    <div style={{ fontSize: '10px', color: '#aaa', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
    <div style={{ fontSize: '13px', fontWeight: '600', color: '#1a1a2e', wordBreak: 'break-all' }}>{value || '—'}</div>
  </div>
)

export default function Sponsors() {
  const { token } = useAuth()

  const [sponsors, setSponsors]           = useState([])
  const [loading, setLoading]             = useState(true)
  const [deleteLoading, setDeleteLoading] = useState(null)
  const [selectedSponsor, setSelectedSponsor] = useState(null)
  const [search, setSearch]               = useState('')
  const [statusFilter, setStatusFilter]   = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [page, setPage]                   = useState(1)
  const [successMsg, setSuccessMsg]       = useState('')
  const [errorMsg, setErrorMsg]           = useState('')
  const [exportLoading, setExportLoading] = useState(false)

  const fetchSponsors = useCallback(async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await axios.get(`${API}/api/sponsors`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setSponsors(res.data.sponsors || [])
    } catch {
      setErrorMsg('Failed to load sponsors. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { fetchSponsors() }, [fetchSponsors])

  const showSuccess = (msg) => {
    setSuccessMsg(msg)
    setTimeout(() => setSuccessMsg(''), 3000)
  }

  const handleActivate = async (id) => {
    if (!window.confirm('Activate this sponsor?')) return
    setDeleteLoading(id)
    setErrorMsg('')
    try {
      await axios.put(`${API}/api/sponsors/${id}`,
        { is_active: true },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      showSuccess('Sponsor activated successfully.')
      setSelectedSponsor(null)
      fetchSponsors()
    } catch {
      setErrorMsg('Failed to activate sponsor.')
    } finally {
      setDeleteLoading(null)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this sponsor? This will not delete the record.')) return
    setDeleteLoading(id)
    setErrorMsg('')
    try {
      await axios.put(`${API}/api/sponsors/${id}`,
        { is_active: false },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      showSuccess('Sponsor deactivated successfully.')
      setSelectedSponsor(null)
      fetchSponsors()
    } catch {
      setErrorMsg('Failed to deactivate sponsor.')
    } finally {
      setDeleteLoading(null)
    }
  }

  const handleHardDelete = async (id) => {
    if (!window.confirm('PERMANENTLY delete this sponsor? This cannot be undone.')) return
    setDeleteLoading(id)
    setErrorMsg('')
    try {
      await axios.delete(`${API}/api/sponsors/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      showSuccess('Sponsor permanently deleted.')
      setSelectedSponsor(null)
      fetchSponsors()
    } catch {
      setErrorMsg('Failed to delete sponsor.')
    } finally {
      setDeleteLoading(null)
    }
  }

  const handleExportCSV = () => {
    setExportLoading(true)
    try {
      const headers = [
        'ID','Name','Email','Phone','PAN','DOB','Donor Type','Category',
        'Company','GST','Address','City','State','Country','Pincode',
        'Child Name','Child ID','Amount','Donation Type','Status',
        'Payment ID','Order ID','Subscription ID','Receipt No','Date'
      ]
      const rows = filtered.map(s => [
        s.id, s.name, s.email, s.phone, s.pan_number, s.date_of_birth,
        s.donor_type, s.donor_category, s.company_name || '', s.gst_number || '',
        s.address, s.city, s.state || '', s.country || '', s.pincode,
        s.child_name, s.child_id, s.monthly_amount, s.donation_type, s.status,
        s.payment_id || '', s.order_id || '', s.subscription_id || '',
        s.receipt_number || '',
        new Date(s.created_at).toLocaleDateString('en-IN')
      ])
      const csv = [headers, ...rows]
        .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `sponsors_${new Date().toISOString().slice(0,10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      showSuccess('CSV exported successfully!')
    } catch {
      setErrorMsg('Failed to export CSV.')
    } finally {
      setExportLoading(false)
    }
  }

  const filtered = sponsors.filter(s => {
    const q = search.toLowerCase()
    const matchSearch = !q || [s.name, s.email, s.phone, s.pan_number, s.child_name]
      .some(v => v?.toLowerCase().includes(q))
    const matchStatus   = statusFilter   === 'all' || s.status   === statusFilter
    const matchCategory = categoryFilter === 'all' || s.donor_category === categoryFilter
    return matchSearch && matchStatus && matchCategory
  })

  const totalPages  = Math.ceil(filtered.length / PER_PAGE)
  const paginated   = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const handleSearch = (v) => { setSearch(v); setPage(1) }
  const handleStatus = (v) => { setStatusFilter(v); setPage(1) }
  const handleCat    = (v) => { setCategoryFilter(v); setPage(1) }

  const stats = {
    total:   sponsors.length,
    success: sponsors.filter(s => s.status === 'success').length,
    pending: sponsors.filter(s => s.status === 'pending').length,
    failed:  sponsors.filter(s => s.status === 'failed').length,
    revenue: sponsors.filter(s => s.status === 'success')
               .reduce((sum, s) => sum + Number(s.monthly_amount || 0), 0),
  }

  const card = {
    background: 'white', borderRadius: '14px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
    border: '1px solid #f0f0f0'
  }

  const btn = (bg, color, border = 'transparent') => ({
    padding: '8px 16px', background: bg, color,
    border: `1.5px solid ${border}`, borderRadius: '8px',
    cursor: 'pointer', fontWeight: '600', fontSize: '13px',
    whiteSpace: 'nowrap', transition: 'opacity 0.2s'
  })

  const inputStyle = {
    padding: '9px 14px', borderRadius: '8px',
    border: '1.5px solid #e0e0e0', fontSize: '13px',
    outline: 'none', background: 'white', color: '#1a1a2e'
  }

  const selectStyle = { ...inputStyle, cursor: 'pointer' }

  if (loading) return (
    <Layout>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', flexDirection: 'column', gap: '12px' }}>
        <div style={{ width: '36px', height: '36px', border: '3px solid #e0e0e0', borderTop: '3px solid #0f4c81', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: '#888', fontSize: '14px' }}>Loading sponsors...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    </Layout>
  )

  return (
    <Layout>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-8px) } to { opacity: 1; transform: translateY(0) } }
        .sponsor-row:hover { background: #f8fafc !important; }
        .action-btn:hover { opacity: 0.8; }

        /* ── Desktop (default) ── */
        .stats-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 24px; }
        .filter-row { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; align-items: center; }
        .header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 12px; }
        .header-actions { display: flex; gap: 10px; flex-wrap: wrap; }
        .modal-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px; }
        .modal-actions { display: flex; gap: 10px; flex-wrap: wrap; }
        .modal-actions button { flex: 1; }
        .table-wrap { overflow-x: auto; margin-bottom: 16px; }
        .table-wrap table { width: 100%; border-collapse: collapse; min-width: 700px; }
      
        .pagination { display: flex; justify-content: center; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 24px; }

        /* ── Tablet (≤900px) ── */
        @media (max-width: 900px) {
          .stats-grid { grid-template-columns: repeat(3, 1fr) !important; }
        }

        /* ── Mobile (≤768px) ── */
        @media (max-width: 768px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .filter-row { flex-direction: column !important; align-items: stretch !important; }
          .filter-row input,
          .filter-row select,
          .filter-row button { width: 100% !important; box-sizing: border-box; }
          .header-row { flex-direction: column !important; align-items: flex-start !important; }
          .header-actions { width: 100%; }
          .header-actions button { flex: 1; }
          .desktop-only { display: none !important; }
          .table-wrap table { min-width: 560px; }
          .modal-grid-2 { grid-template-columns: 1fr !important; }
          .modal-actions { flex-direction: column !important; }
          .modal-actions button { width: 100% !important; }
          .pagination { gap: 4px !important; }
          .pagination button { padding: 6px 10px !important; font-size: 12px !important; }
        }

        /* ── Small mobile (≤480px) ── */
        @media (max-width: 480px) {
          .stats-grid { grid-template-columns: 1fr 1fr !important; }
          .table-wrap table { min-width: 480px; font-size: 12px; }
        }
      `}</style>

      {/* Toast Messages */}
      {successMsg && (
        <div style={{ background: '#e6f9f0', color: '#1a7a4a', border: '1px solid #b2dfdb', borderRadius: '10px', padding: '12px 16px', marginBottom: '16px', fontWeight: '500', fontSize: '14px', animation: 'fadeIn 0.3s ease' }}>
          ✅ {successMsg}
        </div>
      )}
      {errorMsg && (
        <div style={{ background: '#fff0f0', color: '#e53935', border: '1px solid #ffcdd2', borderRadius: '10px', padding: '12px 16px', marginBottom: '16px', fontWeight: '500', fontSize: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>❌ {errorMsg}</span>
          <button onClick={() => setErrorMsg('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e53935', fontSize: '16px', padding: '0 4px' }}>✕</button>
        </div>
      )}

      {/* Header */}
      <div className="header-row">
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#1a1a2e', margin: 0 }}>Sponsors</h1>
          <p style={{ color: '#888', fontSize: '13px', margin: '4px 0 0' }}>{stats.total} total · {stats.success} successful</p>
        </div>
        <div className="header-actions">
          <button
            onClick={handleExportCSV}
            disabled={exportLoading || filtered.length === 0}
            className="action-btn"
            style={btn('#f0f7ff', '#0f4c81', '#bee3f8')}
          >
            {exportLoading ? '⏳ Exporting...' : '📥 Export CSV'}
          </button>
          <button onClick={fetchSponsors} className="action-btn" style={btn('#f5f5f5', '#555')}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        {[
          { label: 'Total',    value: stats.total,                       color: '#0f4c81', bg: '#e8f4fd' },
          { label: 'Success',  value: stats.success,                     color: '#1a7a4a', bg: '#e8fdf0' },
          { label: 'Pending',  value: stats.pending,                     color: '#f57f17', bg: '#fff8e1' },
          { label: 'Failed',   value: stats.failed,                      color: '#e53935', bg: '#fff0f0' },
          { label: 'Revenue',  value: `₹${stats.revenue.toLocaleString('en-IN')}`, color: '#6a1b9a', bg: '#f3e5f5' },
        ].map(({ label, value, color, bg }) => (
          <div key={label} style={{ ...card, padding: '16px', textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: '800', color }}>{value}</div>
            <div style={{ fontSize: '11px', color: '#888', marginTop: '4px', fontWeight: '500', textTransform: 'uppercase' }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="filter-row">
        <input
          placeholder="🔍 Search name, email, phone, PAN, child..."
          value={search}
          onChange={e => handleSearch(e.target.value)}
          style={{ ...inputStyle, flex: '1', minWidth: '200px' }}
        />
        <select value={statusFilter} onChange={e => handleStatus(e.target.value)} style={{ ...selectStyle, minWidth: '140px' }}>
          <option value="all">All Status</option>
          <option value="success">✅ Success</option>
          <option value="pending">⏳ Pending</option>
          <option value="failed">❌ Failed</option>
        </select>
        <select value={categoryFilter} onChange={e => handleCat(e.target.value)} style={{ ...selectStyle, minWidth: '150px' }}>
          <option value="all">All Categories</option>
          <option value="indian">🇮🇳 Indian</option>
          <option value="nri">✈️ NRI</option>
          <option value="foreign">🌍 Foreign</option>
        </select>
        {(search || statusFilter !== 'all' || categoryFilter !== 'all') && (
          <button onClick={() => { setSearch(''); setStatusFilter('all'); setCategoryFilter('all'); setPage(1) }}
            style={btn('#fff0f0', '#e53935', '#ffcdd2')}>
            ✕ Clear
          </button>
        )}
        <span style={{ color: '#888', fontSize: '13px', whiteSpace: 'nowrap' }}>
          {filtered.length} result{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Table */}
      <div className="table-wrap" style={{ ...card }}>
        <table>
          <thead>
            <tr style={{ borderBottom: '2px solid #f5f5f5', background: '#fafafa' }}>
              {['#', 'Name', 'Contact', 'Child', 'Amount', 'Type', 'Category', 'Status', 'Date', 'Actions'].map(h => (
<th key={h} style={{ textAlign: 'left', padding: '13px 14px', color: '#888', fontWeight: '600', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>              ))}
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', padding: '48px', color: '#aaa' }}>
                  <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔍</div>
                  <div style={{ fontSize: '14px' }}>No sponsors found</div>
                </td>
              </tr>
            ) : paginated.map((s, i) => (
              <tr key={s.id} className="sponsor-row" style={{ borderBottom: '1px solid #f5f5f5', transition: 'background 0.15s' }}>
                <td style={{ padding: '12px 14px', color: '#aaa', fontSize: '12px' }}>
                  {(page - 1) * PER_PAGE + i + 1}
                </td>
                <td style={{ padding: '12px 14px' }}>
                  <div
                    onClick={() => setSelectedSponsor(s)}
                    style={{ fontWeight: '600', color: '#0f4c81', cursor: 'pointer', fontSize: '14px' }}
                  >
                    {s.name}
                  </div>
                  <div style={{ fontSize: '11px', color: '#aaa', marginTop: '2px' }}>
                    {s.pan_number || 'No PAN'}
                  </div>
                </td>
                <td style={{ padding: '12px 14px' }}>
                  <div style={{ fontSize: '13px', color: '#555' }}>{s.email}</div>
                  <div style={{ fontSize: '12px', color: '#aaa' }}>{s.phone}</div>
                </td>
                <td style={{ padding: '12px 14px' }}>
                  {s.child_name ? (
                    <span style={{ background: '#e8f4fd', color: '#0f4c81', padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '500' }}>
                      👶 {s.child_name}
                    </span>
                  ) : (
                    <span style={{ color: '#ccc', fontSize: '13px' }}>—</span>
                  )}
                </td>
                <td style={{ padding: '12px 14px', color: '#1a7a4a', fontWeight: '700', fontSize: '14px', whiteSpace: 'nowrap' }}>
                  ₹{Number(s.monthly_amount || 0).toLocaleString('en-IN')}
                </td>
                <td style={{ padding: '12px 14px' }}>
                  <span style={{ fontSize: '12px', color: '#555', fontWeight: '500' }}>
                    {s.donation_type === 'monthly' ? '🔄 Monthly' : '1️⃣ One-Time'}
                  </span>
                </td>
                <td style={{ padding: '12px 14px' }}>
                  <Badge
                    label={s.donor_category?.toUpperCase() || 'INDIAN'}
                    style={categoryStyle(s.donor_category)}
                  />
                </td>
                <td style={{ padding: '12px 14px' }}>
                  <Badge
                    label={s.status?.toUpperCase() || 'PENDING'}
                    style={statusStyle(s.status)}
                  />
                </td>
              <td style={{ padding: '12px 14px', color: '#aaa', fontSize: '12px', whiteSpace: 'nowrap' }}>
  {new Date(s.created_at).toLocaleDateString('en-IN')}
</td>
                <td style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => setSelectedSponsor(s)}
                      className="action-btn"
                      style={btn('#e8f4fd', '#0f4c81', '#bee3f8')}
                    >
                      View
                    </button>
                    {s.receipt_number && s.status === 'success' && (
                      <button
                        onClick={() => window.open(`${API}/api/sponsors/${s.id}/receipt`, '_blank')}
                        className="action-btn"
                        style={btn('#e8fdf0', '#1a7a4a', '#b2dfdb')}
                      >
                        Receipt
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button onClick={() => setPage(1)} disabled={page === 1} style={btn(page === 1 ? '#f5f5f5' : 'white', page === 1 ? '#ccc' : '#0f4c81', '#e0e0e0')}>«</button>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={btn(page === 1 ? '#f5f5f5' : 'white', page === 1 ? '#ccc' : '#0f4c81', '#e0e0e0')}>‹</button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const start = Math.max(1, Math.min(page - 2, totalPages - 4))
            const p = start + i
            return p <= totalPages ? (
              <button key={p} onClick={() => setPage(p)}
                style={btn(p === page ? '#0f4c81' : 'white', p === page ? 'white' : '#555', '#e0e0e0')}>
                {p}
              </button>
            ) : null
          })}
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={btn(page === totalPages ? '#f5f5f5' : 'white', page === totalPages ? '#ccc' : '#0f4c81', '#e0e0e0')}>›</button>
          <button onClick={() => setPage(totalPages)} disabled={page === totalPages} style={btn(page === totalPages ? '#f5f5f5' : 'white', page === totalPages ? '#ccc' : '#0f4c81', '#e0e0e0')}>»</button>
          <span style={{ color: '#888', fontSize: '13px' }}>Page {page} of {totalPages}</span>
        </div>
      )}

      {/* Detail Modal */}
      {selectedSponsor && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', overflowY: 'auto' }}
          onClick={e => { if (e.target === e.currentTarget) setSelectedSponsor(null) }}
        >
          <div style={{ background: 'white', borderRadius: '20px', padding: '28px', width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto', animation: 'fadeIn 0.25s ease' }}>

            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#1a1a2e', margin: 0 }}>Sponsor Details</h2>
                <p style={{ color: '#aaa', fontSize: '12px', margin: '4px 0 0' }}>ID #{selectedSponsor.id}</p>
              </div>
              <button onClick={() => setSelectedSponsor(null)} style={{ background: '#f5f5f5', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '16px', color: '#888' }}>✕</button>
            </div>

            {/* Avatar + Name */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px', padding: '16px', background: '#f8fafc', borderRadius: '12px' }}>
              <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: '#0f4c81', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '20px', fontWeight: '700', flexShrink: 0 }}>
                {selectedSponsor.name?.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: '700', fontSize: '16px', color: '#1a1a2e' }}>{selectedSponsor.name}</div>
                <div style={{ color: '#888', fontSize: '12px', marginTop: '2px' }}>{selectedSponsor.email}</div>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                  <Badge label={selectedSponsor.status?.toUpperCase() || 'PENDING'} style={statusStyle(selectedSponsor.status)} />
                  <Badge label={selectedSponsor.donor_category?.toUpperCase() || 'INDIAN'} style={categoryStyle(selectedSponsor.donor_category)} />
                  {selectedSponsor.donation_type === 'monthly' && (
                    <Badge label="MONTHLY" style={{ bg: '#f3e5f5', color: '#7b1fa2', border: '#ce93d8' }} />
                  )}
                </div>
              </div>
            </div>

            {/* Personal Info */}
            <p style={{ fontSize: '11px', fontWeight: '700', color: '#aaa', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>Personal Info</p>
            <div className="modal-grid-2">
              <DetailRow label="Phone"         value={selectedSponsor.phone} />
              <DetailRow label="Date of Birth" value={selectedSponsor.date_of_birth} />
              <DetailRow label="PAN Number"    value={selectedSponsor.pan_number} />
              <DetailRow label="Donor Type"    value={selectedSponsor.donor_type} />
            </div>

            {/* Address */}
            <p style={{ fontSize: '11px', fontWeight: '700', color: '#aaa', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>Address</p>
            <div className="modal-grid-2">
              <div style={{ gridColumn: '1 / -1' }}>
                <DetailRow label="Full Address" value={selectedSponsor.address} />
              </div>
              <DetailRow label="City"    value={selectedSponsor.city} />
              <DetailRow label="State"   value={selectedSponsor.state || selectedSponsor.country} />
              <DetailRow label="Pincode" value={selectedSponsor.pincode} />
              <DetailRow label="Country" value={selectedSponsor.country || 'India'} />
            </div>

            {/* Company (if applicable) */}
            {selectedSponsor.is_company && (
              <>
                <p style={{ fontSize: '11px', fontWeight: '700', color: '#aaa', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>Company Details</p>
                <div className="modal-grid-2">
                  <DetailRow label="Company Name" value={selectedSponsor.company_name} />
                  <DetailRow label="GST Number"   value={selectedSponsor.gst_number} />
                </div>
              </>
            )}

            {/* Sponsorship */}
            <p style={{ fontSize: '11px', fontWeight: '700', color: '#aaa', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>Sponsorship</p>
            <div className="modal-grid-2">
              <DetailRow label="Child Name"     value={selectedSponsor.child_name} />
              <DetailRow label="Child ID"       value={selectedSponsor.child_id} />
              <DetailRow label="Amount"         value={`₹${Number(selectedSponsor.monthly_amount || 0).toLocaleString('en-IN')}`} />
              <DetailRow label="Donation Type"  value={selectedSponsor.donation_type} />
              <DetailRow label="Joined"         value={new Date(selectedSponsor.created_at).toLocaleDateString('en-IN')} />
              <DetailRow label="Active"         value={selectedSponsor.is_active ? 'Yes' : 'No'} />
            </div>

            {/* Payment */}
            <p style={{ fontSize: '11px', fontWeight: '700', color: '#aaa', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>Payment Info</p>
            <div className="modal-grid-2" style={{ marginBottom: '20px' }}>
              <DetailRow label="Payment ID"      value={selectedSponsor.payment_id} />
              <DetailRow label="Order ID"        value={selectedSponsor.order_id} />
              <DetailRow label="Subscription ID" value={selectedSponsor.subscription_id} />
              <DetailRow label="Receipt No."     value={selectedSponsor.receipt_number} />
              <DetailRow label="Payment Date"    value={selectedSponsor.payment_captured_at ? new Date(selectedSponsor.payment_captured_at).toLocaleString('en-IN') : '—'} />
              <DetailRow label="DPDP Consent"    value={selectedSponsor.dpdp_consent ? 'Given ✅' : 'Not Given ❌'} />
            </div>

            {/* Actions */}
            <div className="modal-actions">
              {selectedSponsor.receipt_number && selectedSponsor.status === 'success' && (
                <button
                  onClick={() => window.open(`${API}/api/sponsors/${selectedSponsor.id}/receipt`, '_blank')}
                  className="action-btn"
                  style={btn('#e8fdf0', '#1a7a4a', '#b2dfdb')}
                >
                  📄 Download Receipt
                </button>
              )}
              {selectedSponsor.is_active && (
                <button
                  onClick={() => handleDelete(selectedSponsor.id)}
                  disabled={deleteLoading === selectedSponsor.id}
                  className="action-btn"
                  style={btn('#fff8e1', '#f57f17', '#ffe082')}
                >
                  {deleteLoading === selectedSponsor.id ? '⏳...' : '⏸ Deactivate'}
                </button>
              )}
              {!selectedSponsor.is_active && (
                <button
                  onClick={() => handleActivate(selectedSponsor.id)}
                  disabled={deleteLoading === selectedSponsor.id}
                  className="action-btn"
                  style={btn('#e8fdf0', '#1a7a4a', '#b2dfdb')}
                >
                  {deleteLoading === selectedSponsor.id ? '⏳...' : '✅ Activate'}
                </button>
              )}
              <button
                onClick={() => handleHardDelete(selectedSponsor.id)}
                disabled={deleteLoading === selectedSponsor.id}
                className="action-btn"
                style={btn('#fff0f0', '#e53935', '#ffcdd2')}
              >
                {deleteLoading === selectedSponsor.id ? '⏳...' : '🗑️ Delete'}
              </button>
              <button
                onClick={() => setSelectedSponsor(null)}
                style={btn('#f5f5f5', '#555')}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}