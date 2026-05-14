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
  completed: { bg: '#d1fae5', color: '#065f46', dot: '#059669', label: 'Completed' },
  pending:   { bg: '#fef3c7', color: '#92400e', dot: '#f59e0b', label: 'Pending' },
  failed:    { bg: '#fee2e2', color: '#991b1b', dot: '#ef4444', label: 'Failed' },
}
const CATEGORY_CONFIG = {
  indian:  { bg: '#ecfdf5', color: '#065f46', border: '#6ee7b7' },
  nri:     { bg: '#eff6ff', color: '#1e40af', border: '#93c5fd' },
  foreign: { bg: '#fdf4ff', color: '#7e22ce', border: '#d8b4fe' },
}
const METHOD_CONFIG = {
  razorpay:      { bg: '#f5f3ff', color: '#5b21b6', border: '#c4b5fd' },
  cash:          { bg: '#f0fdf4', color: '#166534', border: '#86efac' },
  upi:           { bg: '#eff6ff', color: '#1d4ed8', border: '#93c5fd' },
  cheque:        { bg: '#fffbeb', color: '#92400e', border: '#fcd34d' },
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
    padding: '3px 10px', borderRadius: '20px',
    fontSize: '11px', fontWeight: '700', textTransform: 'capitalize',
    whiteSpace: 'nowrap', background: bg || '#f3f4f6', color: color || '#374151',
    border: `1px solid ${border || 'transparent'}`, letterSpacing: '0.2px'
  }}>
    {dot && <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: dot, display: 'inline-block', flexShrink: 0 }} />}
    {label || '—'}
  </span>
)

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
        <span style={{ fontSize: '15px' }}>{icon}</span>
        <span style={{ fontSize: '10px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.2px' }}>{title}</span>
      </div>
      <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '4px 0', overflow: 'hidden' }}>{children}</div>
    </div>
  )

  const Row = ({ label, value }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 14px', borderBottom: '1px solid #f1f5f9', gap: '12px', flexWrap: 'wrap' }}>
      <span style={{ color: '#94a3b8', fontSize: '12px', minWidth: '120px', flexShrink: 0 }}>{label}</span>
      <span style={{ color: '#0f172a', fontSize: '13px', fontWeight: '600', textAlign: 'right', wordBreak: 'break-all', flex: 1 }}>{value}</span>
    </div>
  )

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px', backdropFilter: 'blur(8px)' }} onClick={onClose}>
      <div style={{ background: 'white', borderRadius: '20px', width: '100%', maxWidth: '540px', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 32px 80px rgba(0,0,0,0.3)' }} onClick={e => e.stopPropagation()}>

        {/* Modal Header */}
        <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid #f1f5f9', position: 'sticky', top: 0, background: 'white', zIndex: 10, borderRadius: '20px 20px 0 0' }}>
          <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', fontSize: '14px', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '800', fontSize: '16px', flexShrink: 0 }}>
              {(d.donor_name || 'D')[0].toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val(d.donor_name)}</h2>
              <p style={{ fontSize: '12px', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val(d.donor_email)}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            <Badge label={sc.label || d.status} bg={sc.bg} color={sc.color} dot={sc.dot} />
            <span style={{ background: 'linear-gradient(135deg,#1e3a5f,#2563eb)', color: 'white', padding: '3px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '800' }}>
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
            <Row label="Donor Type" value={<Badge label={val(d.donor_type)} bg="#f5f3ff" color="#5b21b6" border="#c4b5fd" />} />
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
            <a href={d.receipt_url} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'linear-gradient(135deg,#059669,#10b981)', color: 'white', padding: '12px', borderRadius: '12px', fontWeight: '800', fontSize: '13px', textDecoration: 'none', marginTop: '4px' }}>
              ⬇ Download 80G Receipt
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

const exportCSV = (data) => {
  const headers = ['ID','Donor Name','Email','Phone','PAN','Passport','DOB','Donor Type','Donor Category','Donation Type','Amount','Payment Method','Status','Razorpay Order ID','Razorpay Payment ID','Company Name','GST Number','Address','City','State','Country','Pincode','Receipt URL','Donated At']
  const rows = data.map(d => [d.id,d.donor_name,d.donor_email,d.donor_phone,d.pan_number,d.passport_number,d.dob,d.donor_type,d.donor_category,d.donation_type,d.amount,d.payment_method,d.status,d.razorpay_order_id,d.razorpay_payment_id,d.company_name,d.gst_number,d.address_line1,d.city,d.state,d.country,d.pincode,d.receipt_url,d.donated_at])
  const csv = [headers,...rows].map(r => r.map(v => `"${v ?? ''}"`).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = `donations_${new Date().toISOString().slice(0,10)}.csv`
  a.click()
}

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
  const [windowWidth, setWindowWidth] = useState(() => window.innerWidth)

  // resize listener
  useEffect(() => {
    const fn = () => setWindowWidth(window.innerWidth)
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])

  const isMobile = windowWidth < 640
  const isTablet = windowWidth >= 640 && windowWidth < 1024

  // debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  // reset page on filter change
  useEffect(() => {
    setPage(1)
  }, [filterStatus, filterMethod, filterDonorType, filterCategory, filterDonationType, dateFrom, dateTo])

  const fetchDonations = useCallback(async () => {
    const t = token || localStorage.getItem('token')
    if (!t) { setError('Not logged in.'); setLoading(false); return }
    setLoading(true); setError('')
    try {
      const params = new URLSearchParams({
        search: debouncedSearch,
        status: filterStatus,
        method: filterMethod,
        donor_type: filterDonorType,
        category: filterCategory,
        donation_type: filterDonationType,
        date_from: dateFrom,
        date_to: dateTo,
        page,
        limit: PAGE_SIZE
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

  const totalPages = Math.ceil(totalRecords / PAGE_SIZE)

  const resetFilters = () => {
    setSearch('')
    setDebouncedSearch('')
    setFilterStatus('all')
    setFilterMethod('all')
    setFilterDonorType('all')
    setFilterCategory('all')
    setFilterDonationType('all')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  const isFiltered = search || filterStatus !== 'all' || filterMethod !== 'all' || filterDonorType !== 'all' || filterCategory !== 'all' || filterDonationType !== 'all' || dateFrom || dateTo

  const STAT_CARDS = [
    { label: 'Total Donations', value: stats.total_donations?.toLocaleString(), gradient: 'linear-gradient(135deg,#1e3a5f,#2563eb)', icon: '💰', light: '#dbeafe' },
    { label: 'Completed',       value: stats.completed?.toLocaleString(),        gradient: 'linear-gradient(135deg,#064e3b,#059669)', icon: '✅', light: '#d1fae5' },
    { label: 'Pending',         value: stats.pending?.toLocaleString(),           gradient: 'linear-gradient(135deg,#78350f,#d97706)', icon: '⏳', light: '#fef3c7' },
    { label: 'Failed',          value: stats.failed?.toLocaleString(),            gradient: 'linear-gradient(135deg,#7f1d1d,#dc2626)', icon: '❌', light: '#fee2e2' },
    { label: 'Total Raised',    value: `₹${Number(stats.total_amount || 0).toLocaleString('en-IN')}`, gradient: 'linear-gradient(135deg,#312e81,#7c3aed)', icon: '📈', light: '#ede9fe' },
  ]

  const inputStyle = {
    padding: '9px 12px', borderRadius: '10px', border: '1.5px solid #e2e8f0',
    fontSize: '13px', outline: 'none', background: 'white', color: '#0f172a',
    width: '100%', boxSizing: 'border-box', transition: 'border-color 0.15s', fontFamily: 'inherit'
  }

  const statGridCols = isMobile ? '1fr 1fr' : isTablet ? 'repeat(3,1fr)' : 'repeat(5,1fr)'
  const filterTopCols = isMobile ? '1fr' : isTablet ? '1fr 1fr' : '2fr 1fr 1fr'
  const filterBotCols = isMobile ? '1fr 1fr' : isTablet ? 'repeat(3,1fr)' : 'repeat(5,1fr)'

  if (loading) return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: '16px' }}>
        <div style={{ width: '44px', height: '44px', border: '3px solid #e2e8f0', borderTop: '3px solid #2563eb', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
        <p style={{ color: '#94a3b8', fontSize: '14px', fontWeight: '600' }}>Loading donations…</p>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </Layout>
  )

  return (
    <Layout>
      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        .don-row{transition:background 0.12s,box-shadow 0.12s;cursor:pointer}
        .don-row:hover{background:#f8faff!important;box-shadow:inset 3px 0 0 #2563eb}
        input:focus,select:focus{border-color:#2563eb!important;box-shadow:0 0 0 3px rgba(37,99,235,0.1)!important;outline:none}
        .stat-card{transition:transform 0.2s,box-shadow 0.2s}
        .stat-card:hover{transform:translateY(-2px)}
        .action-btn{transition:all 0.15s;display:inline-flex;align-items:center;gap:4px}
        .action-btn:hover{transform:translateY(-1px);filter:brightness(1.08)}
        .page-btn{transition:all 0.15s}
        .page-btn:hover:not(:disabled){background:#f1f5f9}
        .export-btn{transition:all 0.15s}
        .export-btn:hover{filter:brightness(1.08);transform:translateY(-1px)}
        .filter-card{animation:fadeUp 0.25s ease both}
        select option{color:#0f172a}
        ::-webkit-scrollbar{width:6px;height:6px}
        ::-webkit-scrollbar-track{background:#f1f5f9}
        ::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:3px}
        .tab-card-grid{display:flex;flex-direction:column;gap:10px}
        @media(min-width:640px){
          .tab-card-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
        }
      `}</style>

      {selected && <DonorModal donation={normalize(selected)} onClose={() => setSelected(null)} />}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
            <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'linear-gradient(135deg,#1e3a5f,#2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>💰</div>
            <h1 style={{ fontSize: isMobile ? '18px' : isTablet ? '21px' : '24px', fontWeight: '900', color: '#0f172a', letterSpacing: '-0.5px' }}>Donations</h1>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '12px', fontWeight: '500', paddingLeft: '44px' }}>{totalRecords.toLocaleString()} records found</p>
        </div>
        {/* Export CSV button — kept exactly as original */}
        <button className="export-btn" onClick={() => exportCSV(donations)} style={{ background: 'linear-gradient(135deg,#1e3a5f,#2563eb)', color: 'white', border: 'none', borderRadius: '10px', padding: '9px 16px', fontWeight: '700', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', boxShadow: '0 4px 14px rgba(37,99,235,0.35)', whiteSpace: 'nowrap' }}>
          ⬇ Export CSV
        </button>
      </div>

      {/* Error */}
      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', border: '1.5px solid #fecaca', borderRadius: '10px', padding: '12px 16px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: '600', fontSize: '13px' }}>
          <span>⚠️ {error}</span>
          <button onClick={fetchDonations} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: '700', textDecoration: 'underline', fontSize: '13px' }}>Retry</button>
        </div>
      )}

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: statGridCols, gap: '12px', marginBottom: '20px' }}>
        {STAT_CARDS.map(s => (
          <div key={s.label} className="stat-card" style={{ background: 'white', borderRadius: '14px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', border: '1px solid #f1f5f9', overflow: 'hidden', position: 'relative' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: s.gradient, borderRadius: '14px 14px 0 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
              <span style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.8px', lineHeight: 1.3 }}>{s.label}</span>
              <div style={{ width: '26px', height: '26px', borderRadius: '8px', background: s.light, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', flexShrink: 0 }}>{s.icon}</div>
            </div>
            <span style={{ fontSize: isMobile ? '16px' : '22px', fontWeight: '900', color: '#0f172a', letterSpacing: '-0.5px' }}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="filter-card" style={{ background: 'white', borderRadius: '14px', padding: '16px', marginBottom: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', border: '1px solid #f1f5f9' }}>
        <div style={{ display: 'grid', gridTemplateColumns: filterTopCols, gap: '8px', marginBottom: '8px' }}>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '13px', pointerEvents: 'none' }}>🔍</span>
            <input
              placeholder="Search name, email, phone, PAN..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ ...inputStyle, paddingLeft: '32px' }}
            />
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
            <span style={{ color: '#2563eb', fontWeight: '700', fontSize: '12px' }}>Showing {totalRecords.toLocaleString()} results</span>
            <button onClick={resetFilters} style={{ background: 'none', border: '1.5px solid #e2e8f0', borderRadius: '8px', padding: '4px 12px', fontSize: '12px', cursor: 'pointer', color: '#64748b', fontWeight: '700', fontFamily: 'inherit' }}>✕ Clear Filters</button>
          </div>
        )}
      </div>

      {/* Mobile & Tablet Cards */}
      {(isMobile || isTablet) ? (
        <div className="tab-card-grid">
          {donations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: 'white', borderRadius: '14px', color: '#94a3b8', border: '1px solid #f1f5f9', gridColumn: '1 / -1' }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔍</div>
              <p style={{ fontWeight: '700', fontSize: '15px', color: '#374151' }}>No donations found</p>
            </div>
          ) : donations.map((d) => {
            const sc = STATUS_CONFIG[d.status] || {}
            const mc = METHOD_CONFIG[d.payment_method] || {}
            const cc = CATEGORY_CONFIG[d.donor_category] || {}
            return (
              <div key={d.id} style={{ background: 'white', borderRadius: '14px', padding: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: '4px', background: sc.dot || '#e2e8f0', borderRadius: '14px 0 0 14px' }} />
                <div style={{ paddingLeft: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '800', fontSize: '14px', flexShrink: 0 }}>
                        {(d.donor_name || 'D')[0].toUpperCase()}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontWeight: '800', color: '#0f172a', fontSize: '13px', marginBottom: '1px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val(d.donor_name)}</p>
                        <p style={{ color: '#64748b', fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val(d.donor_email)}</p>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: '8px' }}>
                      <p style={{ color: '#1d4ed8', fontWeight: '900', fontSize: '15px' }}>₹{Number(d.amount || 0).toLocaleString('en-IN')}</p>
                      <p style={{ color: '#94a3b8', fontSize: '11px' }}>{d.donated_at ? new Date(d.donated_at).toLocaleDateString('en-IN') : '—'}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '500' }}>📞 {val(d.donor_phone)}</span>
                    {d.pan_number && d.donor_category !== 'foreign' && (
                      <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '500', fontFamily: 'monospace' }}>PAN: {val(d.pan_number)}</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '10px' }}>
                    <Badge label={sc.label || d.status} bg={sc.bg} color={sc.color} dot={sc.dot} />
                    <Badge label={d.donor_type} bg="#f5f3ff" color="#5b21b6" border="#c4b5fd" />
                    <Badge label={d.donor_category} bg={cc.bg} color={cc.color} border={cc.border} />
                    <Badge label={d.payment_method} bg={mc.bg} color={mc.color} border={mc.border} />
                    <Badge label={d.donation_type} bg="#f0f9ff" color="#0369a1" border="#7dd3fc" />
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button onClick={() => setSelected(d)} style={{ flex: 1, background: 'linear-gradient(135deg,#1e3a5f,#2563eb)', color: 'white', border: 'none', borderRadius: '10px', padding: '9px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', fontFamily: 'inherit' }}>View Details</button>
                    {d.receipt_url && (
                      <a href={d.receipt_url} target="_blank" rel="noopener noreferrer" style={{ flex: 1, background: 'linear-gradient(135deg,#064e3b,#059669)', color: 'white', border: 'none', borderRadius: '10px', padding: '9px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>⬇ 80G</a>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Desktop Table */
        <div style={{ background: 'white', borderRadius: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', border: '1px solid #f1f5f9', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1050px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #f1f5f9' }}>
                {['#', 'Donor', 'Contact', 'PAN / Passport', 'Amount', 'Type', 'Category', 'Frequency', 'Method', 'Status', 'Date', 'Actions'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '12px 14px', color: '#94a3b8', fontWeight: '700', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.8px', whiteSpace: 'nowrap', background: '#fafafa' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {donations.length === 0 ? (
                <tr><td colSpan={12} style={{ textAlign: 'center', padding: '60px', color: '#94a3b8' }}>
                  <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔍</div>
                  <p style={{ fontWeight: '700', fontSize: '15px', color: '#374151' }}>No donations found</p>
                </td></tr>
              ) : donations.map((d, i) => {
                const sc = STATUS_CONFIG[d.status] || {}
                const mc = METHOD_CONFIG[d.payment_method] || {}
                const cc = CATEGORY_CONFIG[d.donor_category] || {}
                const isForeign = d.donor_category === 'foreign'
                return (
                  <tr key={d.id} className="don-row" style={{ borderBottom: '1px solid #f8fafc' }} onClick={() => setSelected(d)}>
                    <td style={{ padding: '12px 14px', color: '#cbd5e1', fontSize: '12px', fontWeight: '700' }}>{(page - 1) * PAGE_SIZE + i + 1}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '800', fontSize: '11px', flexShrink: 0 }}>
                          {(d.donor_name || 'D')[0].toUpperCase()}
                        </div>
                        <div>
                          <p style={{ fontWeight: '700', color: '#0f172a', fontSize: '12px', whiteSpace: 'nowrap', marginBottom: '1px' }}>{val(d.donor_name)}</p>
                          {d.company_name && <p style={{ color: '#94a3b8', fontSize: '11px' }}>{d.company_name}</p>}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <p style={{ color: '#475569', fontSize: '11px', marginBottom: '2px' }}>{val(d.donor_email)}</p>
                      <p style={{ color: '#94a3b8', fontSize: '11px' }}>{val(d.donor_phone)}</p>
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: '11px', fontFamily: 'monospace', fontWeight: '600', letterSpacing: '0.5px', color: '#475569' }}>
                      {isForeign ? val(d.passport_number) : val(d.pan_number)}
                    </td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                      <span style={{ color: '#1d4ed8', fontWeight: '900', fontSize: '13px' }}>₹{Number(d.amount || 0).toLocaleString('en-IN')}</span>
                    </td>
                    <td style={{ padding: '12px 14px' }}><Badge label={val(d.donor_type)} bg="#f5f3ff" color="#5b21b6" border="#c4b5fd" /></td>
                    <td style={{ padding: '12px 14px' }}><Badge label={val(d.donor_category)} bg={cc.bg} color={cc.color} border={cc.border} /></td>
                    <td style={{ padding: '12px 14px' }}><Badge label={val(d.donation_type)} bg="#f0f9ff" color="#0369a1" border="#7dd3fc" /></td>
                    <td style={{ padding: '12px 14px' }}><Badge label={val(d.payment_method)} bg={mc.bg} color={mc.color} border={mc.border} /></td>
                    <td style={{ padding: '12px 14px' }}><Badge label={sc.label || d.status} bg={sc.bg} color={sc.color} dot={sc.dot} /></td>
                    <td style={{ padding: '12px 14px', color: '#64748b', fontSize: '11px', whiteSpace: 'nowrap', fontWeight: '500' }}>{d.donated_at ? new Date(d.donated_at).toLocaleDateString('en-IN') : '—'}</td>
                    <td style={{ padding: '12px 14px' }} onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button className="action-btn" onClick={() => setSelected(d)} style={{ background: 'linear-gradient(135deg,#1e3a5f,#2563eb)', color: 'white', border: 'none', borderRadius: '7px', padding: '5px 10px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(37,99,235,0.3)', fontFamily: 'inherit' }}>View</button>
                        {d.receipt_url && (
                          <a href={d.receipt_url} target="_blank" rel="noopener noreferrer" className="action-btn" style={{ background: 'linear-gradient(135deg,#064e3b,#059669)', color: 'white', border: 'none', borderRadius: '7px', padding: '5px 10px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', textDecoration: 'none', whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(5,150,105,0.3)' }}>80G</a>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '5px', marginTop: '20px', flexWrap: 'wrap' }}>
          <button className="page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={{ padding: '7px 14px', borderRadius: '9px', border: '1.5px solid #e2e8f0', background: 'white', cursor: page === 1 ? 'not-allowed' : 'pointer', fontWeight: '700', color: page === 1 ? '#cbd5e1' : '#374151', fontSize: '12px', opacity: page === 1 ? 0.5 : 1, fontFamily: 'inherit' }}>← Prev</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
            .reduce((acc, p, idx, arr) => { if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...'); acc.push(p); return acc }, [])
            .map((p, idx) =>
              p === '...'
                ? <span key={`d${idx}`} style={{ color: '#94a3b8', padding: '0 4px' }}>…</span>
                : <button key={p} className="page-btn" onClick={() => setPage(p)} style={{ padding: '7px 12px', borderRadius: '9px', border: `1.5px solid ${page === p ? '#2563eb' : '#e2e8f0'}`, background: page === p ? 'linear-gradient(135deg,#1e3a5f,#2563eb)' : 'white', color: page === p ? 'white' : '#374151', fontWeight: '700', cursor: 'pointer', fontSize: '12px', fontFamily: 'inherit', boxShadow: page === p ? '0 2px 8px rgba(37,99,235,0.3)' : 'none' }}>{p}</button>
            )}
          <button className="page-btn" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ padding: '7px 14px', borderRadius: '9px', border: '1.5px solid #e2e8f0', background: 'white', cursor: page === totalPages ? 'not-allowed' : 'pointer', fontWeight: '700', color: page === totalPages ? '#cbd5e1' : '#374151', fontSize: '12px', opacity: page === totalPages ? 0.5 : 1, fontFamily: 'inherit' }}>Next →</button>
        </div>
      )}

      {/* Pagination info */}
      {totalPages > 1 && (
        <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '12px', marginTop: '10px', fontWeight: '500' }}>
          Page {page} of {totalPages} — Showing {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, totalRecords)} of {totalRecords.toLocaleString()} records
        </p>
      )}

    </Layout>
  )
}

export default Donations