import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const API = import.meta.env.VITE_API_URL

const CATEGORIES = ['Education', 'Shelter', 'Healthcare', 'Digital Safety', 'Global', 'Nutrition', 'General']
const COLORS = [
  { label: 'Purple', value: '#8B235E' },
  { label: 'Green', value: '#009270' },
  { label: 'Blue', value: '#1a56db' },
  { label: 'Orange', value: '#e3700a' },
]

const EMPTY_FORM = {
  title: '', description: '', category: 'General', location: '',
  color: '#8B235E', goal_amount: '', raised_amount: '0', donors: '0',
  status: 'active', start_date: '', end_date: '', is_active: true
}

const formatCurrency = (n) => {
  const num = parseFloat(n) || 0
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`
  return `₹${num.toLocaleString('en-IN')}`
}

// ✅ Auto-calculate days left from end date
const calcDaysLeft = (endDate) => {
  if (!endDate) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const end = new Date(endDate)
  end.setHours(0, 0, 0, 0)
  const diff = Math.ceil((end - today) / (1000 * 60 * 60 * 24))
  return diff
}

// ✅ Auto-calculate status from end date
const calcStatus = (endDate, manualStatus) => {
  if (!endDate) return manualStatus || 'active'
  const days = calcDaysLeft(endDate)
  if (days < 0) return 'completed'
  if (days <= 10) return 'urgent'
  return manualStatus === 'completed' ? 'active' : manualStatus || 'active'
}

const progress = (raised, goal) => Math.min(Math.round((parseFloat(raised) / parseFloat(goal)) * 100), 100) || 0

const formatDate = (d) => {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const Badge = ({ status }) => (
  <span style={{
    padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700,
    textTransform: 'uppercase', letterSpacing: 1,
    background: status === 'urgent' ? '#fff0f0' : status === 'completed' ? '#f0f0f0' : '#e8f8f2',
    color: status === 'urgent' ? '#c0392b' : status === 'completed' ? '#555' : '#1a7a52',
  }}>
    {status}
  </span>
)

export default function Campaigns() {
  const { token } = useAuth()
  const [campaigns, setCampaigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')

  const headers = { Authorization: `Bearer ${token}` }

  const fetchCampaigns = async () => {
    setLoading(true)
    try {
      const res = await axios.get(`${API}/api/campaigns`, { headers })
      setCampaigns(res.data.campaigns || [])
    } catch { showToast('❌ Failed to load campaigns') }
    setLoading(false)
  }

  useEffect(() => { fetchCampaigns() }, [])

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const openAdd = () => {
    setEditId(null)
    setForm(EMPTY_FORM)
    setShowForm(true)
    setTimeout(() => document.getElementById('campaign-form')?.scrollIntoView({ behavior: 'smooth' }), 100)
  }

  const openEdit = (c) => {
    setEditId(c.id)
    setForm({
      title: c.title || '',
      description: c.description || '',
      category: c.category || 'General',
      location: c.location || '',
      color: c.color || '#8B235E',
      goal_amount: c.goal_amount || '',
      raised_amount: c.raised_amount || '0',
      donors: c.donors || '0',
      status: c.status || 'active',
      start_date: c.start_date ? c.start_date.split('T')[0] : '',
      end_date: c.end_date ? c.end_date.split('T')[0] : '',
      is_active: c.is_active !== false,
    })
    setShowForm(true)
    setTimeout(() => document.getElementById('campaign-form')?.scrollIntoView({ behavior: 'smooth' }), 100)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      // ✅ Auto-calculate days_left and status from end_date
      const daysLeft = calcDaysLeft(form.end_date)
      const autoStatus = calcStatus(form.end_date, form.status)

      const payload = {
        ...form,
        goal_amount: parseFloat(form.goal_amount),
        raised_amount: parseFloat(form.raised_amount) || 0,
        donors: parseInt(form.donors) || 0,
        days_left: daysLeft,
        status: autoStatus,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
      }

      if (editId) {
        await axios.put(`${API}/api/campaigns/${editId}`, payload, { headers })
        showToast('✅ Campaign updated!')
      } else {
        await axios.post(`${API}/api/campaigns`, payload, { headers })
        showToast('✅ Campaign created!')
      }
      setShowForm(false)
      setEditId(null)
      fetchCampaigns()
    } catch (err) {
      showToast('❌ ' + (err.response?.data?.message || 'Something went wrong'))
    }
    setSaving(false)
  }

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/api/campaigns/${id}`, { headers })
      showToast('🗑️ Campaign deleted')
      setDeleteConfirm(null)
      fetchCampaigns()
    } catch { showToast('❌ Delete failed') }
  }

  const f = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const filtered = campaigns.filter(c => {
    const matchSearch = c.title?.toLowerCase().includes(search.toLowerCase()) ||
      c.location?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = filterStatus === 'all' || c.status === filterStatus
    return matchSearch && matchStatus
  })

  const s = {
    page: { padding: '16px' },
    topBar: { display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    h1: { color: '#1a1a2e', fontSize: 22, fontWeight: 800, margin: 0 },
    addBtn: { padding: '10px 20px', background: '#8B235E', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: 'pointer' },
    filterBar: { display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20, alignItems: 'center' },
    searchInput: { padding: '9px 14px', border: '1.5px solid #e5e5e5', borderRadius: 8, fontSize: 14, outline: 'none', minWidth: 200, flex: 1 },
    filterBtn: (active) => ({ padding: '7px 16px', borderRadius: 8, fontSize: 12, fontWeight: 700, border: 'none', cursor: 'pointer', textTransform: 'uppercase', letterSpacing: 0.8, background: active ? '#8B235E' : '#f3f3f3', color: active ? '#fff' : '#666' }),
    formBox: { background: '#fff', borderRadius: 14, padding: '24px', boxShadow: '0 4px 24px rgba(0,0,0,0.10)', marginBottom: 28, border: '1.5px solid #f0e0ea' },
    formTitle: { fontSize: 17, fontWeight: 800, color: '#1a1a2e', marginBottom: 18 },
    grid2: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 },
    label: { display: 'block', fontSize: 12, fontWeight: 700, color: '#555', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.6 },
    input: { width: '100%', padding: '10px 12px', border: '1.5px solid #e5e5e5', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' },
    textarea: { width: '100%', padding: '10px 12px', border: '1.5px solid #e5e5e5', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', height: 90, resize: 'vertical', fontFamily: 'inherit' },
    select: { width: '100%', padding: '10px 12px', border: '1.5px solid #e5e5e5', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff', fontFamily: 'inherit' },
    formActions: { display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' },
    saveBtn: { padding: '11px 28px', background: '#8B235E', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 800, fontSize: 14, cursor: 'pointer' },
    cancelBtn: { padding: '11px 20px', background: '#f3f3f3', color: '#555', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: 'pointer' },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 18 },
    card: { background: '#fff', borderRadius: 14, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.07)', border: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column' },
    cardBody: { padding: '18px', flex: 1 },
    cardTitle: { fontWeight: 800, fontSize: 15, color: '#1a1a2e', marginBottom: 6, lineHeight: 1.4 },
    cardDesc: { color: '#777', fontSize: 13, lineHeight: 1.6, marginBottom: 12, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
    meta: { display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#999', marginBottom: 8 },
    progressBg: { background: '#f0f0f0', borderRadius: 10, height: 7, marginBottom: 5, overflow: 'hidden' },
    cardActions: { display: 'flex', gap: 8, padding: '12px 18px', borderTop: '1px solid #f5f5f5', background: '#fafafa' },
    editBtn: { flex: 1, padding: '8px', background: '#f0e6f5', color: '#8B235E', border: 'none', borderRadius: 7, fontWeight: 700, fontSize: 13, cursor: 'pointer' },
    deleteBtn: { flex: 1, padding: '8px', background: '#fff0f0', color: '#c0392b', border: 'none', borderRadius: 7, fontWeight: 700, fontSize: 13, cursor: 'pointer' },
    empty: { textAlign: 'center', padding: '60px 20px', color: '#aaa' },
    overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 },
    modal: { background: '#fff', borderRadius: 14, padding: 28, maxWidth: 380, width: '100%', textAlign: 'center', boxShadow: '0 8px 40px rgba(0,0,0,0.18)' },
    toastStyle: { position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#1a1a2e', color: '#fff', padding: '12px 24px', borderRadius: 10, fontWeight: 600, fontSize: 14, zIndex: 2000, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', whiteSpace: 'nowrap' },
  }

  // ✅ Live preview of days left when end date changes
  const previewDays = calcDaysLeft(form.end_date)
  const previewStatus = calcStatus(form.end_date, form.status)

  return (
    <Layout>
      <div style={s.page}>

        {/* Top Bar */}
        <div style={s.topBar}>
          <div>
            <h1 style={s.h1}>Campaigns</h1>
            <p style={{ margin: 0, color: '#aaa', fontSize: 13 }}>{campaigns.length} total campaigns</p>
          </div>
          <button style={s.addBtn} onClick={openAdd}>+ Add Campaign</button>
        </div>

        {/* Filter Bar */}
        <div style={s.filterBar}>
          <input style={s.searchInput} placeholder="Search by title or location..." value={search} onChange={e => setSearch(e.target.value)} />
          {['all', 'active', 'urgent', 'completed'].map(st => (
            <button key={st} style={s.filterBtn(filterStatus === st)} onClick={() => setFilterStatus(st)}>
              {st}
            </button>
          ))}
        </div>

        {/* Form */}
        {showForm && (
          <div id="campaign-form" style={s.formBox}>
            <p style={s.formTitle}>{editId ? '✏️ Edit Campaign' : '➕ New Campaign'}</p>

            {/* ✅ Live preview banner */}
            {form.end_date && (
              <div style={{ background: previewStatus === 'completed' ? '#f0f0f0' : previewStatus === 'urgent' ? '#fff0f0' : '#e8f8f2', border: `1px solid ${previewStatus === 'completed' ? '#ddd' : previewStatus === 'urgent' ? '#ffcccc' : '#b2dfdb'}`, borderRadius: 8, padding: '10px 16px', marginBottom: 16, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#555' }}>📅 Preview:</span>
                <span style={{ fontSize: 13, color: '#555' }}>
                  {previewDays < 0 ? '⚠️ End date passed — will be marked Completed' : previewDays === 0 ? '⚠️ Ends today!' : `⏱ ${previewDays} days left`}
                </span>
                <Badge status={previewStatus} />
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div style={s.grid2}>
                <div>
                  <label style={s.label}>Title *</label>
                  <input style={s.input} required value={form.title} onChange={e => f('title', e.target.value)} placeholder="Campaign title" />
                </div>
                <div>
                  <label style={s.label}>Category</label>
                  <select style={s.select} value={form.category} onChange={e => f('category', e.target.value)}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={s.label}>Goal Amount (₹) *</label>
                  <input style={s.input} type="number" required value={form.goal_amount} onChange={e => f('goal_amount', e.target.value)} placeholder="e.g. 500000" />
                </div>
                <div>
                  <label style={s.label}>Raised Amount (₹)</label>
                  <input style={s.input} type="number" value={form.raised_amount} onChange={e => f('raised_amount', e.target.value)} placeholder="e.g. 250000" />
                </div>
                <div>
                  <label style={s.label}>Donors Count</label>
                  <input style={s.input} type="number" value={form.donors} onChange={e => f('donors', e.target.value)} placeholder="e.g. 120" />
                </div>
                <div>
                  <label style={s.label}>Location</label>
                  <input style={s.input} value={form.location} onChange={e => f('location', e.target.value)} placeholder="e.g. Tamil Nadu" />
                </div>
                <div>
                  <label style={s.label}>Color</label>
                  <select style={s.select} value={form.color} onChange={e => f('color', e.target.value)}>
                    {COLORS.map(c => <option key={c.value} value={c.value}>{c.label} ({c.value})</option>)}
                  </select>
                </div>
                <div>
                  <label style={s.label}>
                    Status
                    {form.end_date && <span style={{ color: '#aaa', fontWeight: 400, marginLeft: 6 }}>(auto-set from end date)</span>}
                  </label>
                  <select style={{ ...s.select, opacity: form.end_date ? 0.6 : 1 }} value={previewStatus} onChange={e => f('status', e.target.value)} disabled={!!form.end_date}>
                    <option value="active">Active</option>
                    <option value="urgent">Urgent</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label style={s.label}>Start Date</label>
                  <input style={s.input} type="date" value={form.start_date} onChange={e => f('start_date', e.target.value)} />
                </div>
                <div>
                  <label style={s.label}>
                    End Date
                    <span style={{ color: '#8B235E', fontWeight: 400, marginLeft: 6 }}>(auto-calculates days left & status)</span>
                  </label>
                  <input style={s.input} type="date" value={form.end_date} onChange={e => f('end_date', e.target.value)} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 22 }}>
                  <input type="checkbox" id="is_active" checked={form.is_active} onChange={e => f('is_active', e.target.checked)} style={{ width: 16, height: 16, cursor: 'pointer' }} />
                  <label htmlFor="is_active" style={{ ...s.label, margin: 0 }}>Is Active</label>
                </div>
              </div>

              <div style={{ marginTop: 14 }}>
                <label style={s.label}>Description</label>
                <textarea style={s.textarea} value={form.description} onChange={e => f('description', e.target.value)} placeholder="Describe the campaign..." />
              </div>

              <div style={s.formActions}>
                <button type="submit" style={{ ...s.saveBtn, opacity: saving ? 0.7 : 1 }} disabled={saving}>
                  {saving ? 'Saving...' : editId ? 'Update Campaign' : 'Create Campaign'}
                </button>
                <button type="button" style={s.cancelBtn} onClick={() => { setShowForm(false); setEditId(null) }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Cards */}
        {loading ? (
          <div style={s.empty}>Loading campaigns...</div>
        ) : filtered.length === 0 ? (
          <div style={s.empty}>
            <p style={{ fontSize: 40, margin: 0 }}>📋</p>
            <p>No campaigns found</p>
            <button style={s.addBtn} onClick={openAdd}>Add First Campaign</button>
          </div>
        ) : (
          <div style={s.grid}>
            {filtered.map(c => {
              const pct = progress(c.raised_amount, c.goal_amount)
              const daysLeft = calcDaysLeft(c.end_date)
              return (
                <div key={c.id} style={s.card}>
                  <div style={{ height: 5, background: c.color || '#8B235E' }} />
                  <div style={s.cardBody}>

                    {/* Category + Status */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: c.color || '#8B235E', textTransform: 'uppercase', letterSpacing: 0.8 }}>
                        {c.category || 'General'}
                      </span>
                      <Badge status={c.status || 'active'} />
                    </div>

                    <p style={s.cardTitle}>{c.title}</p>
                    <p style={s.cardDesc}>{c.description}</p>

                    {/* Progress Bar */}
                    <div style={s.meta}>
                      <span>{formatCurrency(c.raised_amount)} raised</span>
                      <span style={{ color: c.color || '#8B235E', fontWeight: 700 }}>{pct}%</span>
                    </div>
                    <div style={s.progressBg}>
                      <div style={{ height: '100%', width: `${pct}%`, background: c.color || '#8B235E', borderRadius: 10, transition: 'width 0.6s ease' }} />
                    </div>
                    <div style={{ ...s.meta, marginTop: 6 }}>
                      <span>Goal: {formatCurrency(c.goal_amount)}</span>
                      <span>{(c.donors || 0).toLocaleString()} donors</span>
                    </div>

                    {/* ✅ Date range */}
                    {(c.start_date || c.end_date) && (
                      <div style={{ fontSize: 12, color: '#aaa', marginTop: 8, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        {c.start_date && <span>📅 Start: {formatDate(c.start_date)}</span>}
                        {c.end_date && <span>🏁 End: {formatDate(c.end_date)}</span>}
                      </div>
                    )}

                    {/* ✅ Days left / location */}
                    <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
                      {c.location && <span style={{ fontSize: 12, color: '#aaa' }}>📍 {c.location}</span>}
                      {daysLeft !== null && c.status !== 'completed' && (
                        <span style={{ fontSize: 12, color: daysLeft <= 10 ? '#e74c3c' : '#aaa', fontWeight: daysLeft <= 10 ? 700 : 400 }}>
                          {daysLeft < 0 ? '⚠️ Expired' : daysLeft === 0 ? '⚠️ Ends today' : `⏱ ${daysLeft} days left`}
                        </span>
                      )}
                    </div>

                  </div>
                  <div style={s.cardActions}>
                    <button style={s.editBtn} onClick={() => openEdit(c)}>✏️ Edit</button>
                    <button style={s.deleteBtn} onClick={() => setDeleteConfirm(c.id)}>🗑️ Delete</button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Delete Modal */}
      {deleteConfirm && (
        <div style={s.overlay} onClick={() => setDeleteConfirm(null)}>
          <div style={s.modal} onClick={e => e.stopPropagation()}>
            <p style={{ fontSize: 40, margin: '0 0 12px' }}>🗑️</p>
            <p style={{ fontWeight: 800, fontSize: 17, color: '#1a1a2e', marginBottom: 8 }}>Delete Campaign?</p>
            <p style={{ color: '#888', fontSize: 14, marginBottom: 24 }}>This action cannot be undone.</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => handleDelete(deleteConfirm)} style={{ flex: 1, padding: '11px', background: '#e74c3c', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 800, cursor: 'pointer' }}>
                Yes, Delete
              </button>
              <button onClick={() => setDeleteConfirm(null)} style={{ flex: 1, padding: '11px', background: '#f3f3f3', color: '#555', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div style={s.toastStyle}>{toast}</div>}
    </Layout>
  )
}