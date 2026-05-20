import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const DONOR_TYPES = ['all', 'individual', 'corporate', 'csr']
const DONOR_CATEGORIES = ['all', 'indian', 'nri', 'foreign']
const DONATION_TYPES = ['all', 'one-time', 'monthly']
const STATUSES = ['all', 'completed', 'pending', 'failed']
const METHODS = ['all', 'razorpay', 'cash', 'upi', 'cheque', 'bank_transfer']
const PAGE_SIZE = 20

const STATUS_CONFIG = {
  completed: { bg: '#dcfce7', color: '#15803d', dot: '#16a34a', label: 'Completed' },
  pending:   { bg: '#fef9c3', color: '#a16207', dot: '#ca8a04', label: 'Pending' },
  failed:    { bg: '#fee2e2', color: '#b91c1c', dot: '#dc2626', label: 'Failed' },
}
const CATEGORY_CONFIG = {
  indian:  { bg: '#f0fdf4', color: '#166534', border: '#86efac' },
  nri:     { bg: '#eff6ff', color: '#1d4ed8', border: '#93c5fd' },
  foreign: { bg: '#faf5ff', color: '#7e22ce', border: '#d8b4fe' },
}
const METHOD_CONFIG = {
  razorpay:      { bg: '#f5f3ff', color: '#6d28d9', border: '#c4b5fd' },
  cash:          { bg: '#f0fdf4', color: '#166534', border: '#86efac' },
  upi:           { bg: '#eff6ff', color: '#1d4ed8', border: '#93c5fd' },
  cheque:        { bg: '#fefce8', color: '#854d0e', border: '#fde047' },
  bank_transfer: { bg: '#f0f9ff', color: '#0369a1', border: '#7dd3fc' },
}

const val = (v) => (v !== undefined && v !== null && v !== '') ? v : '—'

const normalize = (d) => ({
  ...d,
  donor_phone:   d.donor_phone || d.donor_profile_phone || '—',
  pan_number:    d.pan_number  || d.donor_pan           || '—',
  dob:           d.dob         || null,
  address_line1: d.address_line1 || '—',
  city:          d.city        || '—',
  state:         d.state       || '—',
  country:       d.country     || 'India',
  pincode:       d.pincode     || '—',
})

const Badge = ({ label, bg, color, border, dot }) => (
  <span style={{
    display: 'inline-flex', alignItems: 'center', gap: '5px',
    padding: '3px 9px', borderRadius: '6px',
    fontSize: '11px', fontWeight: '600', textTransform: 'capitalize',
    whiteSpace: 'nowrap', background: bg || '#f3f4f6', color: color || '#374151',
    border: `1px solid ${border || 'transparent'}`, letterSpacing: '0.1px'
  }}>
    {dot && <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: dot, display: 'inline-block', flexShrink: 0 }} />}
    {label || '—'}
  </span>
)

// ─── Confirmation Dialog ───────────────────────────────────────────────────
const ConfirmDialog = ({ donorName, onConfirm, onCancel }) => (
  <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', backdropFilter: 'blur(4px)' }}>
    <div style={{ background: 'white', borderRadius: '16px', width: '100%', maxWidth: '380px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)', overflow: 'hidden' }}>
      <div style={{ padding: '24px 24px 0' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
          </svg>
        </div>
        <h3 style={{ color: '#0f172a', fontWeight: '800', fontSize: '16px', marginBottom: '6px' }}>Delete Donation</h3>
        <p style={{ color: '#64748b', fontSize: '13px', lineHeight: 1.5, marginBottom: '12px' }}>
          This will permanently delete the donation record for <strong style={{ color: '#0f172a' }}>{donorName || 'this donor'}</strong>. This action cannot be undone.
        </p>
      </div>
      <div style={{ padding: '16px 24px 24px', display: 'flex', gap: '10px' }}>
        <button onClick={onCancel} style={{ flex: 1, padding: '10px', borderRadius: '9px', border: '1.5px solid #e2e8f0', background: 'white', color: '#374151', fontWeight: '700', fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit' }}>
          Cancel
        </button>
        <button onClick={onConfirm} style={{ flex: 1, padding: '10px', borderRadius: '9px', border: 'none', background: '#dc2626', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit' }}>
          Delete
        </button>
      </div>
    </div>
  </div>
)

// ─── Donor Modal ───────────────────────────────────────────────────────────
const DonorModal = ({ donation: d, onClose }) => {
  if (!d) return null
  const sc = STATUS_CONFIG[d.status] || {}
  const cc = CATEGORY_CONFIG[d.donor_category] || {}
  const mc = METHOD_CONFIG[d.payment_method] || {}
  const isNRI = d.donor_category === 'nri'
  const isForeign = d.donor_category === 'foreign'

  const Section = ({ title, icon, children }) => (
    <div style={{ marginBottom: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
        <span style={{ fontSize: '13px' }}>{icon}</span>
        <span style={{ fontSize: '10px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.2px' }}>{title}</span>
      </div>
      <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '4px 0', overflow: 'hidden' }}>{children}</div>
    </div>
  )

  const Row = ({ label, value }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 14px', borderBottom: '1px solid #f1f5f9', gap: '12px', flexWrap: 'wrap' }}>
      <span style={{ color: '#94a3b8', fontSize: '12px', minWidth: '120px', flexShrink: 0 }}>{label}</span>
      <span style={{ color: '#0f172a', fontSize: '13px', fontWeight: '600', textAlign: 'right', wordBreak: 'break-all', flex: 1 }}>{value}</span>
    </div>
  )

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px', backdropFilter: 'blur(6px)' }} onClick={onClose}>
      <div style={{ background: 'white', borderRadius: '18px', width: '100%', maxWidth: '540px', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 24px 60px rgba(0,0,0,0.2)' }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid #f1f5f9', position: 'sticky', top: 0, background: 'white', zIndex: 10, borderRadius: '18px 18px 0 0' }}>
          <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', background: '#f1f5f9', border: 'none', borderRadius: '8px', width: '30px', height: '30px', cursor: 'pointer', fontSize: '14px', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '800', fontSize: '16px', flexShrink: 0 }}>
              {(d.donor_name || 'D')[0].toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a', marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val(d.donor_name)}</h2>
              <p style={{ fontSize: '12px', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val(d.donor_email)}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            <Badge label={sc.label || d.status} bg={sc.bg} color={sc.color} dot={sc.dot} />
            <span style={{ background: '#1e40af', color: 'white', padding: '3px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700' }}>
              ₹{Number(d.amount || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
        <div style={{ padding: '16px 20px' }}>
          <Section title="Personal Info" icon="👤">
            <Row label="Full Name" value={val(d.donor_name)} />
            <Row label="Email" value={val(d.donor_email)} />
            <Row label="Phone" value={val(d.donor_phone)} />
            <Row label="Date of Birth" value={d.dob ? new Date(d.dob).toLocaleDateString('en-IN') : '—'} />
            {!isForeign && <Row label="PAN Number" value={<span style={{ fontFamily: 'monospace', letterSpacing: '1px' }}>{val(d.pan_number)}</span>} />}
            {(isNRI || isForeign) && d.passport_number && <Row label="Passport No." value={val(d.passport_number)} />}
          </Section>
          <Section title="Classification" icon="🏷️">
            <Row label="Donor Type" value={<Badge label={val(d.donor_type)} bg="#f5f3ff" color="#6d28d9" border="#c4b5fd" />} />
            <Row label="Category" value={<Badge label={val(d.donor_category)} bg={cc.bg} color={cc.color} border={cc.border} />} />
            <Row label="Donation Type" value={<Badge label={val(d.donation_type)} bg="#f0f9ff" color="#0369a1" border="#7dd3fc" />} />
          </Section>
          <Section title="Payment" icon="💳">
            <Row label="Amount" value={<span style={{ color: '#1d4ed8', fontWeight: '900', fontSize: '15px' }}>₹{Number(d.amount || 0).toLocaleString('en-IN')}</span>} />
            <Row label="Method" value={<Badge label={val(d.payment_method)} bg={mc.bg} color={mc.color} border={mc.border} />} />
            <Row label="Status" value={<Badge label={sc.label || d.status} bg={sc.bg} color={sc.color} dot={sc.dot} />} />
            <Row label="Razorpay Order ID" value={val(d.razorpay_order_id)} />
            <Row label="Razorpay Payment ID" value={val(d.razorpay_payment_id)} />
            <Row label="Donated At" value={d.donated_at ? new Date(d.donated_at).toLocaleString('en-IN') : '—'} />
          </Section>
          {(d.company_name || d.gst_number) && (
            <Section title="Company" icon="🏢">
              <Row label="Company Name" value={val(d.company_name)} />
              <Row label="GST Number" value={val(d.gst_number)} />
            </Section>
          )}
          <Section title="Address" icon="📍">
            <Row label="Address" value={val(d.address_line1)} />
            <Row label="City" value={val(d.city)} />
            {d.state && d.state !== '—' && <Row label="State" value={val(d.state)} />}
            <Row label="Country" value={val(d.country) === '—' ? 'India' : val(d.country)} />
            <Row label="Pincode / ZIP" value={val(d.pincode)} />
          </Section>
          {d.receipt_url && (
            <a href={d.receipt_url} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: '#16a34a', color: 'white', padding: '11px', borderRadius: '10px', fontWeight: '700', fontSize: '13px', textDecoration: 'none', marginTop: '4px' }}>
              Download 80G Receipt
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── CSV Export ────────────────────────────────────────────────────────────
const exportCSV = (data) => {
  const headers = ['ID','Donor Name','Email','Phone','PAN','Passport','DOB','Donor Type','Donor Category','Donation Type','Amount','Payment Method','Status','Razorpay Order ID','Razorpay Payment ID','Company Name','GST Number','Address','City','State','Country','Pincode','Receipt URL','Donated At']
  const rows = data.map(d => [d.id,d.donor_name,d.donor_email,d.donor_phone,d.pan_number,d.passport_number,d.dob,d.donor_type,d.donor_category,d.donation_type,d.amount,d.payment_method,d.status,d.razorpay_order_id,d.razorpay_payment_id,d.company_name,d.gst_number,d.address_line1,d.city,d.state,d.country,d.pincode,d.receipt_url,d.donated_at])
  const csv = [headers,...rows].map(r => r.map(v => `"${v ?? ''}"`).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = `donations_${new Date().toISOString().slice(0,10)}.csv`
  a.click()
}

// ─── Main Component ────────────────────────────────────────────────────────
const Donations = () => {
  const { token } = useAuth()
  const [donations, setDonations] = useState([])
  const [stats, setStats] = useState({ total_donations: 0, completed: 0, pending: 0, failed: 0, total_amount: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterMethod, setFilterMethod] = useState('all')
  const [filterDonorType, setFilterDonorType] = useState('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterDonationType, setFilterDonationType] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)
  const [selected, setSelected] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [windowWidth, setWindowWidth] = useState(() => window.innerWidth)

  useEffect(() => {
    const fn = () => setWindowWidth(window.innerWidth)
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])

  const isMobile = windowWidth < 640
  const isTablet = windowWidth >= 640 && windowWidth < 1024

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => { setPage(1) }, [filterStatus, filterMethod, filterDonorType, filterCategory, filterDonationType, dateFrom, dateTo])

  const fetchDonations = useCallback(async () => {
    const t = token || localStorage.getItem('token')
    if (!t) { setError('Not logged in.'); setLoading(false); return }
    setLoading(true); setError('')
    try {
      const params = new URLSearchParams({
        search: debouncedSearch, status: filterStatus, method: filterMethod,
        donor_type: filterDonorType, category: filterCategory,
        donation_type: filterDonationType, date_from: dateFrom,
        date_to: dateTo, page, limit: PAGE_SIZE
      })
      const res = await axios.get(`${API_URL}/api/donations?${params}`, { headers: { Authorization: `Bearer ${t}` } })
      setDonations(res.data.donations || [])
      setTotalRecords(res.data.pagination?.total || 0)
      if (res.data.stats) setStats(res.data.stats)
    } catch (err) {
      setError(err.response?.status === 401 ? 'Session expired. Please log in again.' : 'Failed to load donations.')
    } finally { setLoading(false) }
  }, [token, debouncedSearch, filterStatus, filterMethod, filterDonorType, filterCategory, filterDonationType, dateFrom, dateTo, page])

  useEffect(() => { fetchDonations() }, [fetchDonations])

  const handleDelete = async () => {
    if (!deleteTarget) return
    const t = token || localStorage.getItem('token')
    try {
      await axios.delete(`${API_URL}/api/donations/${deleteTarget.id}`, {
        headers: { Authorization: `Bearer ${t}` }
      })
      setDonations(prev => prev.filter(d => d.id !== deleteTarget.id))
      setTotalRecords(prev => prev - 1)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteTarget(null)
      setError(err.response?.status === 403 ? 'You do not have permission to delete.' : 'Failed to delete donation. Please try again.')
    }
  }

  const totalPages = Math.ceil(totalRecords / PAGE_SIZE)

  const resetFilters = () => {
    setSearch(''); setDebouncedSearch(''); setFilterStatus('all')
    setFilterMethod('all'); setFilterDonorType('all'); setFilterCategory('all')
    setFilterDonationType('all'); setDateFrom(''); setDateTo(''); setPage(1)
  }

  const isFiltered = search || filterStatus !== 'all' || filterMethod !== 'all' || filterDonorType !== 'all' || filterCategory !== 'all' || filterDonationType !== 'all' || dateFrom || dateTo

  const STAT_CARDS = [
    { label: 'Total Donations', value: stats.total_donations?.toLocaleString(),                               accent: '#2563eb', light: '#eff6ff', text: '#1d4ed8' },
    { label: 'Completed',       value: stats.completed?.toLocaleString(),                                     accent: '#16a34a', light: '#f0fdf4', text: '#15803d' },
    { label: 'Pending',         value: stats.pending?.toLocaleString(),                                       accent: '#d97706', light: '#fffbeb', text: '#b45309' },
    { label: 'Failed',          value: stats.failed?.toLocaleString(),                                        accent: '#dc2626', light: '#fef2f2', text: '#b91c1c' },
    { label: 'Total Raised',    value: `₹${Number(stats.total_amount || 0).toLocaleString('en-IN')}`,         accent: '#7c3aed', light: '#f5f3ff', text: '#6d28d9' },
  ]

  const inputStyle = {
    padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #e2e8f0',
    fontSize: '13px', outline: 'none', background: 'white', color: '#0f172a',
    width: '100%', boxSizing: 'border-box', transition: 'border-color 0.15s', fontFamily: 'inherit'
  }

  const statGridCols  = isMobile ? '1fr 1fr' : isTablet ? 'repeat(3,1fr)' : 'repeat(5,1fr)'
  const filterTopCols = isMobile ? '1fr'     : isTablet ? '1fr 1fr'       : '2fr 1fr 1fr'
  const filterBotCols = isMobile ? '1fr 1fr' : isTablet ? 'repeat(3,1fr)' : 'repeat(5,1fr)'

  if (loading) return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: '16px' }}>
        <div style={{ width: '36px', height: '36px', border: '3px solid #e2e8f0', borderTop: '3px solid #2563eb', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
        <p style={{ color: '#94a3b8', fontSize: '13px', fontWeight: '600' }}>Loading donations…</p>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </Layout>
  )

  return (
    <Layout>
      <style>{`
        @keyframes spin    { to { transform: rotate(360deg) } }
        @keyframes fadeUp  { from { opacity:0; transform:translateY(6px) } to { opacity:1; transform:translateY(0) } }
        @keyframes popIn   { from { opacity:0; transform:scale(0.96) } to { opacity:1; transform:scale(1) } }

        .don-row { transition: background 0.1s; cursor: pointer; }
        .don-row:hover { background: #f8faff !important; }
        .don-row:hover td { color: #0f172a !important; }

        input:focus, select:focus {
          border-color: #2563eb !important;
          box-shadow: 0 0 0 3px rgba(37,99,235,0.08) !important;
          outline: none;
        }
        .stat-card { transition: transform 0.18s, box-shadow 0.18s; }
        .stat-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.08) !important; }

        .action-btn { transition: opacity 0.12s, transform 0.12s; }
        .action-btn:hover { opacity: 0.88; transform: translateY(-1px); }

        .delete-btn { transition: opacity 0.12s, transform 0.12s; }
        .delete-btn:hover { opacity: 0.88; transform: translateY(-1px); }

        .page-btn { transition: background 0.12s, border-color 0.12s; }
        .page-btn:hover:not(:disabled) { background: #f1f5f9 !important; }

        .export-btn { transition: opacity 0.12s, transform 0.12s; }
        .export-btn:hover { opacity: 0.9; transform: translateY(-1px); }

        .filter-card { animation: fadeUp 0.22s ease both; }
        .confirm-card { animation: popIn 0.18s ease both; }

        .mob-card { transition: box-shadow 0.15s, transform 0.15s; }
        .mob-card:hover { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(0,0,0,0.08) !important; }

        select option { color: #0f172a; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: #f8fafc; }
        ::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 4px; }

        @media (max-width: 639px) {
          .card-grid { display: flex; flex-direction: column; gap: 10px; }
        }
        @media (min-width: 640px) and (max-width: 1023px) {
          .card-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        }
      `}</style>

      {/* Confirm Delete Dialog */}
      {deleteTarget && (
        <ConfirmDialog
          donorName={deleteTarget.donor_name}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {selected && <DonorModal donation={normalize(selected)} onClose={() => setSelected(null)} />}

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '22px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h1 style={{ fontSize: isMobile ? '18px' : '22px', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.4px', marginBottom: '3px' }}>Donations</h1>
          <p style={{ color: '#94a3b8', fontSize: '12px', fontWeight: '500' }}>{totalRecords.toLocaleString()} records found</p>
        </div>
        <button className="export-btn" onClick={() => exportCSV(donations)} style={{ background: '#1e40af', color: 'white', border: 'none', borderRadius: '8px', padding: '9px 16px', fontWeight: '600', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Export CSV
        </button>
      </div>

      {/* ── Error ── */}
      {error && (
        <div style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: '8px', padding: '11px 16px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: '600', fontSize: '13px' }}>
          <span>{error}</span>
          <button onClick={fetchDonations} style={{ background: 'none', border: 'none', color: '#b91c1c', cursor: 'pointer', fontWeight: '700', textDecoration: 'underline', fontSize: '13px' }}>Retry</button>
        </div>
      )}

      {/* ── Stat Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: statGridCols, gap: '12px', marginBottom: '20px' }}>
        {STAT_CARDS.map(s => (
          <div key={s.label} className="stat-card" style={{ background: 'white', borderRadius: '12px', padding: '16px 18px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: s.accent, borderRadius: '12px 12px 0 0' }} />
            <p style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>{s.label}</p>
            <p style={{ fontSize: isMobile ? '18px' : '24px', fontWeight: '800', color: s.text, letterSpacing: '-0.5px', lineHeight: 1 }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="filter-card" style={{ background: 'white', borderRadius: '12px', padding: '16px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' }}>
        <div style={{ display: 'grid', gridTemplateColumns: filterTopCols, gap: '8px', marginBottom: '8px' }}>
          <div style={{ position: 'relative' }}>
            <svg style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input placeholder="Search name, email, phone, PAN..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...inputStyle, paddingLeft: '30px' }} />
          </div>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={inputStyle} />
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={inputStyle} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: filterBotCols, gap: '8px' }}>
          {[
            { val: filterStatus,       set: setFilterStatus,       opts: STATUSES,         label: 'Status' },
            { val: filterMethod,       set: setFilterMethod,       opts: METHODS,          label: 'Method' },
            { val: filterDonorType,    set: setFilterDonorType,    opts: DONOR_TYPES,      label: 'Donor Type' },
            { val: filterCategory,     set: setFilterCategory,     opts: DONOR_CATEGORIES, label: 'Category' },
            { val: filterDonationType, set: setFilterDonationType, opts: DONATION_TYPES,   label: 'Frequency' },
          ].map(f => (
            <select key={f.label} value={f.val} onChange={e => { f.set(e.target.value); setPage(1) }} style={inputStyle}>
              {f.opts.map(o => (
                <option key={o} value={o}>{o === 'all' ? `All ${f.label}` : o.charAt(0).toUpperCase() + o.slice(1).replace(/-/g, ' ')}</option>
              ))}
            </select>
          ))}
        </div>
        {isFiltered && (
          <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid #f1f5f9', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ color: '#2563eb', fontWeight: '600', fontSize: '12px' }}>{totalRecords.toLocaleString()} results</span>
            <button onClick={resetFilters} style={{ background: 'none', border: '1.5px solid #e2e8f0', borderRadius: '7px', padding: '4px 12px', fontSize: '12px', cursor: 'pointer', color: '#64748b', fontWeight: '600', fontFamily: 'inherit' }}>Clear Filters</button>
          </div>
        )}
      </div>

      {/* ── Mobile & Tablet Cards ── */}
      {(isMobile || isTablet) ? (
        <div className="card-grid">
          {donations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: 'white', borderRadius: '12px', color: '#94a3b8', border: '1px solid #f1f5f9', gridColumn: '1 / -1' }}>
              <p style={{ fontWeight: '700', fontSize: '14px', color: '#374151', marginBottom: '4px' }}>No donations found</p>
              <p style={{ fontSize: '12px', marginBottom: '12px' }}>Try adjusting your filters</p>
              {isFiltered && <button onClick={resetFilters} style={{ background: '#2563eb', color: 'white', border: 'none', borderRadius: '7px', padding: '7px 16px', fontWeight: '600', fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit' }}>Clear Filters</button>}
            </div>
          ) : donations.map((d) => {
            const sc = STATUS_CONFIG[d.status] || {}
            const mc = METHOD_CONFIG[d.payment_method] || {}
            const cc = CATEGORY_CONFIG[d.donor_category] || {}
            return (
              <div key={d.id} className="mob-card" style={{ background: 'white', borderRadius: '12px', padding: '14px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: '3px', background: sc.dot || '#e2e8f0', borderRadius: '12px 0 0 12px' }} />
                <div style={{ paddingLeft: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                      <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '800', fontSize: '13px', flexShrink: 0 }}>
                        {(d.donor_name || 'D')[0].toUpperCase()}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontWeight: '700', color: '#0f172a', fontSize: '13px', marginBottom: '1px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val(d.donor_name)}</p>
                        <p style={{ color: '#64748b', fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val(d.donor_email)}</p>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: '8px' }}>
                      <p style={{ color: '#1d4ed8', fontWeight: '800', fontSize: '14px' }}>₹{Number(d.amount || 0).toLocaleString('en-IN')}</p>
                      <p style={{ color: '#94a3b8', fontSize: '11px' }}>{d.donated_at ? new Date(d.donated_at).toLocaleDateString('en-IN') : '—'}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>📞 {val(d.donor_phone)}</span>
                    {d.pan_number && d.donor_category !== 'foreign' && (
                      <span style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }}>PAN: {val(d.pan_number)}</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '12px' }}>
                    <Badge label={sc.label || d.status} bg={sc.bg} color={sc.color} dot={sc.dot} />
                    <Badge label={d.donor_type} bg="#f5f3ff" color="#6d28d9" border="#c4b5fd" />
                    <Badge label={d.donor_category} bg={cc.bg} color={cc.color} border={cc.border} />
                    <Badge label={d.payment_method} bg={mc.bg} color={mc.color} border={mc.border} />
                    <Badge label={d.donation_type} bg="#f0f9ff" color="#0369a1" border="#7dd3fc" />
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button onClick={() => setSelected(d)} style={{ flex: 1, background: '#1e40af', color: 'white', border: 'none', borderRadius: '8px', padding: '8px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', fontFamily: 'inherit' }}>
                      View
                    </button>
                    {d.receipt_url && (
                      <a href={d.receipt_url} target="_blank" rel="noopener noreferrer" style={{ flex: 1, background: '#16a34a', color: 'white', border: 'none', borderRadius: '8px', padding: '8px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        80G
                      </a>
                    )}
                    <button onClick={() => setDeleteTarget(d)} style={{ flex: 1, background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '8px', padding: '8px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', fontFamily: 'inherit' }}>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* ── Desktop Table ── */
        <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1100px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                {['#','Donor','Contact','PAN / Passport','Amount','Type','Category','Frequency','Method','Status','Date','Actions'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '12px 14px', color: '#64748b', fontWeight: '700', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.6px', whiteSpace: 'nowrap', background: '#fafafa' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {donations.length === 0 ? (
                <tr><td colSpan={12} style={{ textAlign: 'center', padding: '60px', color: '#94a3b8' }}>
                  <p style={{ fontWeight: '700', fontSize: '14px', color: '#374151', marginBottom: '4px' }}>No donations found</p>
                  <p style={{ fontSize: '12px', marginBottom: '12px' }}>Try adjusting your filters</p>
                  {isFiltered && <button onClick={resetFilters} style={{ background: '#2563eb', color: 'white', border: 'none', borderRadius: '7px', padding: '7px 16px', fontWeight: '600', fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit' }}>Clear Filters</button>}
                </td></tr>
              ) : donations.map((d, i) => {
                const sc = STATUS_CONFIG[d.status] || {}
                const mc = METHOD_CONFIG[d.payment_method] || {}
                const cc = CATEGORY_CONFIG[d.donor_category] || {}
                const isForeign = d.donor_category === 'foreign'
                return (
                  <tr key={d.id} className="don-row" style={{ borderBottom: '1px solid #f8fafc' }} onClick={() => setSelected(d)}>
                    <td style={{ padding: '12px 14px', color: '#cbd5e1', fontSize: '12px', fontWeight: '600' }}>{(page - 1) * PAGE_SIZE + i + 1}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '700', fontSize: '11px', flexShrink: 0 }}>
                          {(d.donor_name || 'D')[0].toUpperCase()}
                        </div>
                        <div>
                          <p style={{ fontWeight: '600', color: '#0f172a', fontSize: '13px', whiteSpace: 'nowrap', marginBottom: '1px' }}>{val(d.donor_name)}</p>
                          {d.company_name && <p style={{ color: '#94a3b8', fontSize: '11px' }}>{d.company_name}</p>}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <p style={{ color: '#475569', fontSize: '12px', marginBottom: '2px' }}>{val(d.donor_email)}</p>
                      <p style={{ color: '#94a3b8', fontSize: '11px' }}>{val(d.donor_phone)}</p>
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: '12px', fontFamily: 'monospace', fontWeight: '600', color: '#475569' }}>
                      {isForeign ? val(d.passport_number) : val(d.pan_number)}
                    </td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                      <span style={{ color: '#1d4ed8', fontWeight: '700', fontSize: '13px' }}>₹{Number(d.amount || 0).toLocaleString('en-IN')}</span>
                    </td>
                    <td style={{ padding: '12px 14px' }}><Badge label={val(d.donor_type)} bg="#f5f3ff" color="#6d28d9" border="#c4b5fd" /></td>
                    <td style={{ padding: '12px 14px' }}><Badge label={val(d.donor_category)} bg={cc.bg} color={cc.color} border={cc.border} /></td>
                    <td style={{ padding: '12px 14px' }}><Badge label={val(d.donation_type)} bg="#f0f9ff" color="#0369a1" border="#7dd3fc" /></td>
                    <td style={{ padding: '12px 14px' }}><Badge label={val(d.payment_method)} bg={mc.bg} color={mc.color} border={mc.border} /></td>
                    <td style={{ padding: '12px 14px' }}><Badge label={sc.label || d.status} bg={sc.bg} color={sc.color} dot={sc.dot} /></td>
                    <td style={{ padding: '12px 14px', color: '#64748b', fontSize: '12px', whiteSpace: 'nowrap' }}>{d.donated_at ? new Date(d.donated_at).toLocaleDateString('en-IN') : '—'}</td>
                    <td style={{ padding: '12px 14px' }} onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                        <button className="action-btn" onClick={() => setSelected(d)} style={{ background: '#1e40af', color: 'white', border: 'none', borderRadius: '6px', padding: '5px 10px', fontSize: '11px', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'inherit' }}>
                          View
                        </button>
                        {d.receipt_url && (
                          <a href={d.receipt_url} target="_blank" rel="noopener noreferrer" className="action-btn" style={{ background: '#16a34a', color: 'white', border: 'none', borderRadius: '6px', padding: '5px 10px', fontSize: '11px', fontWeight: '600', cursor: 'pointer', textDecoration: 'none', whiteSpace: 'nowrap' }}>
                            80G
                          </a>
                        )}
                        <button className="delete-btn" onClick={(e) => { e.stopPropagation(); setDeleteTarget(d) }} style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '6px', padding: '5px 10px', fontSize: '11px', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'inherit' }}>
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

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '4px', marginTop: '20px', flexWrap: 'wrap' }}>
          <button className="page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            style={{ padding: '6px 13px', borderRadius: '7px', border: '1.5px solid #e2e8f0', background: 'white', cursor: page === 1 ? 'not-allowed' : 'pointer', fontWeight: '600', color: page === 1 ? '#cbd5e1' : '#374151', fontSize: '12px', opacity: page === 1 ? 0.5 : 1, fontFamily: 'inherit' }}>
            ← Prev
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
            .reduce((acc, p, idx, arr) => { if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...'); acc.push(p); return acc }, [])
            .map((p, idx) =>
              p === '...'
                ? <span key={`d${idx}`} style={{ color: '#94a3b8', padding: '0 4px' }}>…</span>
                : <button key={p} className="page-btn" onClick={() => setPage(p)}
                    style={{ padding: '6px 11px', borderRadius: '7px', border: `1.5px solid ${page === p ? '#2563eb' : '#e2e8f0'}`, background: page === p ? '#2563eb' : 'white', color: page === p ? 'white' : '#374151', fontWeight: '600', cursor: 'pointer', fontSize: '12px', fontFamily: 'inherit' }}>
                    {p}
                  </button>
            )}
          <button className="page-btn" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
            style={{ padding: '6px 13px', borderRadius: '7px', border: '1.5px solid #e2e8f0', background: 'white', cursor: page === totalPages ? 'not-allowed' : 'pointer', fontWeight: '600', color: page === totalPages ? '#cbd5e1' : '#374151', fontSize: '12px', opacity: page === totalPages ? 0.5 : 1, fontFamily: 'inherit' }}>
            Next →
          </button>
        </div>
      )}

      {totalPages > 1 && (
        <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '12px', marginTop: '8px', fontWeight: '500' }}>
          Page {page} of {totalPages} — Showing {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, totalRecords)} of {totalRecords.toLocaleString()} records
        </p>
      )}
    </Layout>
  )
}

export default Donations