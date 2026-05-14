import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const NEXT = import.meta.env.VITE_NEXT_URL || 'http://localhost:3000'
const PER_PAGE = 10

// ✅ Fix image URL — uploaded images start with http, old static ones need Next.js prefix
const fixImageUrl = (url) => {
  if (!url) return null
  if (url.startsWith('http')) return url
  return `${NEXT}${url}`
}

const initialForm = {
  name: '', age: '', gender: 'male', location: '',
  waiting_days: '', funded: '', price: '1500',
  image_url: ''
}
export default function Children() {
  const { token } = useAuth()

  const [children, setChildren]               = useState([])
  const [loading, setLoading]                 = useState(true)
  const [selectedChild, setSelectedChild]     = useState(null)
  const [showForm, setShowForm]               = useState(false)
  const [editChild, setEditChild]             = useState(null)
  const [form, setForm]                       = useState(initialForm)
  const [search, setSearch]                   = useState('')
  const [filterSponsored, setFilterSponsored] = useState('all')
  const [filterGender, setFilterGender]       = useState('all')
  const [page, setPage]                       = useState(1)
  const [successMsg, setSuccessMsg]           = useState('')
  const [errorMsg, setErrorMsg]               = useState('')
  const [deleteLoading, setDeleteLoading]     = useState(null)
  const [saveLoading, setSaveLoading]         = useState(false)
  const [uploadLoading, setUploadLoading]     = useState(false)
  const [sponsors, setSponsors]               = useState([])
  const [sponsorsLoading, setSponsorsLoading] = useState(false)
  const [activeTab, setActiveTab]             = useState('details')
  const [imageFile, setImageFile]             = useState(null)
  const [imagePreview, setImagePreview]       = useState(null)
  const [formImageFile, setFormImageFile]     = useState(null)
  const [formImagePreview, setFormImagePreview] = useState(null)

  const fetchChildren = useCallback(async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await axios.get(`${API}/api/children`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setChildren(res.data.children || [])
    } catch {
      setErrorMsg('Failed to load children. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { fetchChildren() }, [fetchChildren])

  const fetchSponsors = async (childId) => {
    setSponsorsLoading(true)
    try {
      const res = await axios.get(`${API}/api/children/${childId}/sponsors`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setSponsors(res.data.sponsors || [])
    } catch {
      setSponsors([])
    } finally {
      setSponsorsLoading(false)
    }
  }

  const showSuccess = (msg) => {
    setSuccessMsg(msg)
    setErrorMsg('')
    setTimeout(() => setSuccessMsg(''), 3000)
  }

  const showError = (msg) => {
    setErrorMsg(msg)
    setSuccessMsg('')
  }

  const handleSubmit = async () => {
    if (!form.name.trim()) { showError('Name is required.'); return }
    if (!form.age || Number(form.age) < 1 || Number(form.age) > 18) { showError('Age must be between 1 and 18.'); return }
    if (!form.location.trim()) { showError('Location is required.'); return }
    if (form.funded && (Number(form.funded) < 0 || Number(form.funded) > 100)) { showError('Funded % must be between 0 and 100.'); return }

    setSaveLoading(true)
    setErrorMsg('')
    try {
      const payload = {
        ...form,
        age: Number(form.age),
        waiting_days: Number(form.waiting_days) || 0,
        funded: Number(form.funded) || 0,
        price: Number(form.price) || 1500,
      }
      let savedChild
      if (editChild) {
        const res = await axios.put(`${API}/api/children/${editChild.id}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        })
        savedChild = res.data.child
        showSuccess('Child updated successfully.')
      } else {
        const res = await axios.post(`${API}/api/children`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        })
        savedChild = res.data.child
        showSuccess('Child added successfully.')
      }

      if (formImageFile && savedChild?.id) {
        const formData = new FormData()
        formData.append('file', formImageFile)
        await axios.post(
          `${API}/api/children/${savedChild.id}/upload-image`,
          formData,
          { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } }
        )
      }

      setShowForm(false)
      setEditChild(null)
      setForm(initialForm)
      setFormImageFile(null)
      setFormImagePreview(null)
      fetchChildren()
    } catch (err) {
      showError(err?.response?.data?.message || 'Failed to save child. Please try again.')
    } finally {
      setSaveLoading(false)
    }
  }

  const handleFormImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { showError('Image must be under 5MB.'); return }
    setFormImageFile(file)
    setFormImagePreview(URL.createObjectURL(file))
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { showError('Image must be under 5MB.'); return }
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleImageUpload = async (childId) => {
    if (!imageFile) return
    setUploadLoading(true)
    try {
      const formData = new FormData()
      formData.append('file', imageFile)
      const res = await axios.post(
        `${API}/api/children/${childId}/upload-image`,
        formData,
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } }
      )
      showSuccess('Image uploaded successfully.')
      setImageFile(null)
      setImagePreview(null)
      fetchChildren()
      if (selectedChild?.id === childId) {
        setSelectedChild(prev => ({ ...prev, image_url: res.data.image_url }))
      }
    } catch {
      showError('Failed to upload image. Please try again.')
    } finally {
      setUploadLoading(false)
    }
  }

  const handleEdit = (child) => {
    setEditChild(child)
    setForm({
  name: child.name || '',
  age: child.age || '',
  gender: child.gender || 'male',
  location: child.location || '',
  waiting_days: child.waiting_days || '',
  funded: child.funded || '',
  price: child.price || '1500',
  image_url: child.image_url || '',
})
    setFormImageFile(null)
    setFormImagePreview(null)
    setShowForm(true)
    setSelectedChild(null)
    setErrorMsg('')
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this child? This action cannot be undone.')) return
    setDeleteLoading(id)
    try {
      await axios.delete(`${API}/api/children/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      showSuccess('Child deleted successfully.')
      setSelectedChild(null)
      fetchChildren()
    } catch {
      showError('Failed to delete child. Please try again.')
    } finally {
      setDeleteLoading(null)
    }
  }

  const handleView = (child) => {
    setSelectedChild(child)
    setActiveTab('details')
    setImageFile(null)
    setImagePreview(null)
  }

  const handleCloseForm = () => {
    setShowForm(false)
    setEditChild(null)
    setForm(initialForm)
    setFormImageFile(null)
    setFormImagePreview(null)
    setErrorMsg('')
  }

  const filtered = children.filter(c => {
    const q = search.toLowerCase()
    const matchSearch = !q || [c.name, c.location].some(v => v?.toLowerCase().includes(q))
    const matchSponsored = filterSponsored === 'all' ||
      (filterSponsored === 'sponsored' && c.is_sponsored) ||
      (filterSponsored === 'available' && !c.is_sponsored)
    const matchGender = filterGender === 'all' || c.gender === filterGender
    return matchSearch && matchSponsored && matchGender
  })

  const totalPages = Math.ceil(filtered.length / PER_PAGE)
  const paginated  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const stats = {
    total:     children.length,
    sponsored: children.filter(c => c.is_sponsored).length,
    available: children.filter(c => !c.is_sponsored).length,
    boys:      children.filter(c => c.gender === 'male').length,
    girls:     children.filter(c => c.gender === 'female').length,
  }

  const inputStyle = {
    width: '100%', padding: '10px 14px', borderRadius: '10px',
    border: '1.5px solid #e2e8f0', fontSize: '14px', color: '#0f172a',
    transition: 'border 0.2s', background: 'white', boxSizing: 'border-box'
  }

  const labelStyle = {
    fontSize: '11px', fontWeight: '700', color: '#64748b',
    textTransform: 'uppercase', letterSpacing: '0.5px',
    display: 'block', marginBottom: '6px'
  }

  if (loading) return (
    <Layout>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', flexDirection: 'column', gap: '16px' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTop: '3px solid #3b82f6', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: '#94a3b8', fontSize: '14px', fontWeight: '500' }}>Loading children...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    </Layout>
  )

  return (
    <Layout>
      <style>{`
        @keyframes spin  { to { transform: rotate(360deg) } }
        @keyframes fadeIn  { from { opacity:0; transform:translateY(-10px) } to { opacity:1; transform:translateY(0) } }
        @keyframes slideUp { from { opacity:0; transform:translateY(20px)  } to { opacity:1; transform:translateY(0) } }
        * { box-sizing: border-box; }
        .row-hover:hover { background: #f8fafc !important; }
        .btn-hover:hover { opacity: 0.85; transform: translateY(-1px); }
        .btn-hover:active { transform: scale(0.97); }
        .tab-btn { padding: 8px 14px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 13px; transition: all 0.2s; white-space: nowrap; }
        .tab-active   { background: #3b82f6; color: white; }
        .tab-inactive { background: transparent; color: #64748b; }
        .tab-inactive:hover { background: #f1f5f9; }
        input:focus, select:focus, textarea:focus { outline: none; border-color: #3b82f6 !important; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }

        /* ── Responsive ── */
        @media (max-width: 900px) {
          .stats-grid  { grid-template-columns: repeat(3, 1fr) !important; }
          .filter-row  { flex-direction: column !important; }
          .filter-row > * { width: 100% !important; min-width: unset !important; }
          .desktop-col { display: none !important; }
        }
        @media (max-width: 600px) {
          .stats-grid  { grid-template-columns: repeat(2, 1fr) !important; }
          .page-header { flex-direction: column !important; align-items: flex-start !important; }
          .modal-grid  { grid-template-columns: 1fr !important; }
          .modal-grid > div[style*="span 2"] { grid-column: span 1 !important; }
          .modal-actions { flex-direction: column !important; }
          .action-btns { flex-direction: column !important; }
          .view-modal  { max-height: 100vh !important; border-radius: 20px 20px 0 0 !important; }
          .tab-row     { gap: 4px !important; }
          .tab-btn     { padding: 7px 10px !important; font-size: 12px !important; }
          .detail-grid { grid-template-columns: 1fr !important; }
          .sponsor-card { flex-direction: column !important; align-items: flex-start !important; }
          .sponsor-amount { text-align: left !important; }
        }
        @media (max-width: 400px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .page-header h1 { font-size: 20px !important; }
        }
      `}</style>

      {/* ── Toast messages ── */}
      {successMsg && (
        <div style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px', fontWeight: '600', fontSize: '14px', animation: 'fadeIn 0.3s ease', display: 'flex', alignItems: 'center', gap: '8px' }}>
          ✅ {successMsg}
        </div>
      )}
      {errorMsg && (
        <div style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px', fontWeight: '600', fontSize: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', animation: 'fadeIn 0.3s ease' }}>
          <span>❌ {errorMsg}</span>
          <button onClick={() => setErrorMsg('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontSize: '20px', lineHeight: 1, padding: '0 4px' }}>×</button>
        </div>
      )}

      {/* ── Header ── */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0f172a', margin: 0 }}>Children</h1>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: '4px 0 0', fontWeight: '500' }}>
            {stats.total} total · {stats.available} available · {stats.sponsored} sponsored
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={() => { setShowForm(true); setEditChild(null); setForm(initialForm); setFormImageFile(null); setFormImagePreview(null); setErrorMsg('') }}
            className="btn-hover"
            style={{ padding: '9px 18px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: '700', fontSize: '13px', transition: 'all 0.2s', whiteSpace: 'nowrap' }}>
            + Add Child
          </button>
          <button onClick={fetchChildren} className="btn-hover"
            style={{ padding: '9px 18px', background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: '600', fontSize: '13px', transition: 'all 0.2s' }}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', marginBottom: '24px' }}>
        {[
          { label: 'Total',     value: stats.total,     color: '#3b82f6', bg: '#eff6ff', emoji: '👶' },
          { label: 'Available', value: stats.available, color: '#f59e0b', bg: '#fffbeb', emoji: '⏳' },
          { label: 'Sponsored', value: stats.sponsored, color: '#10b981', bg: '#f0fdf4', emoji: '✅' },
          { label: 'Boys',      value: stats.boys,      color: '#6366f1', bg: '#eef2ff', emoji: '👦' },
          { label: 'Girls',     value: stats.girls,     color: '#ec4899', bg: '#fdf2f8', emoji: '👧' },
        ].map(({ label, value, color, bg, emoji }) => (
          <div key={label} style={{ background: bg, borderRadius: '14px', padding: '14px 10px', textAlign: 'center', border: `1px solid ${color}20` }}>
            <div style={{ fontSize: '20px', marginBottom: '4px' }}>{emoji}</div>
            <div style={{ fontSize: '22px', fontWeight: '800', color }}>{value}</div>
            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
          </div>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="filter-row" style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          placeholder="🔍 Search name, location..."
          value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
          style={{ flex: '1', minWidth: '180px', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '13px', background: 'white', color: '#0f172a' }}
        />
        <select value={filterSponsored} onChange={e => { setFilterSponsored(e.target.value); setPage(1) }}
          style={{ padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '13px', background: 'white', color: '#0f172a', cursor: 'pointer', minWidth: '130px' }}>
          <option value="all">All Status</option>
          <option value="available">Available</option>
          <option value="sponsored">Sponsored</option>
        </select>
        <select value={filterGender} onChange={e => { setFilterGender(e.target.value); setPage(1) }}
          style={{ padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '13px', background: 'white', color: '#0f172a', cursor: 'pointer', minWidth: '110px' }}>
          <option value="all">All Gender</option>
          <option value="male">Boys</option>
          <option value="female">Girls</option>
        </select>
        {(search || filterSponsored !== 'all' || filterGender !== 'all') && (
          <button onClick={() => { setSearch(''); setFilterSponsored('all'); setFilterGender('all'); setPage(1) }}
            style={{ padding: '10px 14px', background: '#fef2f2', color: '#dc2626', border: '1.5px solid #fecaca', borderRadius: '10px', cursor: 'pointer', fontWeight: '600', fontSize: '13px', whiteSpace: 'nowrap' }}>
            ✕ Clear
          </button>
        )}
        <span style={{ color: '#94a3b8', fontSize: '13px', fontWeight: '500', whiteSpace: 'nowrap' }}>
          {filtered.length} result{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* ── Table ── */}
      <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #f1f5f9', overflow: 'hidden', marginBottom: '16px', boxShadow: '0 1px 8px rgba(0,0,0,0.04)' }}>
        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '640px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #f1f5f9' }}>
                {['#', 'Child', 'Age', 'Gender', 'Location', 'Price/mo', 'Funded', 'Status', 'Actions'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '12px 14px', color: '#94a3b8', fontWeight: '700', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.6px', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '60px 16px', color: '#94a3b8' }}>
                    <div style={{ fontSize: '40px', marginBottom: '12px' }}>👶</div>
                    <div style={{ fontSize: '15px', fontWeight: '600', color: '#64748b' }}>No children found</div>
                    <div style={{ fontSize: '13px', marginTop: '4px' }}>Try adjusting your filters or add a new child</div>
                  </td>
                </tr>
              ) : paginated.map((c, i) => (
                <tr key={c.id} className="row-hover" style={{ borderBottom: '1px solid #f8fafc', transition: 'background 0.15s' }}>
                  <td style={{ padding: '12px 14px', color: '#cbd5e1', fontSize: '12px', fontWeight: '600' }}>
                    {(page - 1) * PER_PAGE + i + 1}
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {/* ✅ Fixed image URL */}
                      {fixImageUrl(c.image_url) ? (
                        <img
                          src={fixImageUrl(c.image_url)}
                          alt={c.name}
                          onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex' }}
                          style={{ width: '38px', height: '38px', borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }}
                        />
                      ) : null}
                      <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#eff6ff', display: fixImageUrl(c.image_url) ? 'none' : 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>
                        {c.gender === 'female' ? '👧' : '👦'}
                      </div>
                      <div>
                        <div onClick={() => handleView(c)} style={{ fontWeight: '700', color: '#3b82f6', cursor: 'pointer', fontSize: '14px', whiteSpace: 'nowrap' }}>{c.name}</div>
                        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '1px' }}>ID #{c.id}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '12px 14px', fontSize: '13px', color: '#475569', fontWeight: '500', whiteSpace: 'nowrap' }}>{c.age} yrs</td>
                  <td style={{ padding: '12px 14px' }}>
                    <span style={{ background: c.gender === 'female' ? '#fdf2f8' : '#eff6ff', color: c.gender === 'female' ? '#ec4899' : '#3b82f6', padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                      {c.gender === 'female' ? '👧 Girl' : '👦 Boy'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 14px', fontSize: '13px', color: '#475569', whiteSpace: 'nowrap' }}>{c.location || '—'}</td>
                  <td style={{ padding: '12px 14px', fontSize: '13px', color: '#0f172a', fontWeight: '700', whiteSpace: 'nowrap' }}>₹{c.price || 1500}</td>
                  <td style={{ padding: '12px 14px', minWidth: '90px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ flex: 1, height: '6px', background: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.min(c.funded || 0, 100)}%`, height: '100%', background: (c.funded || 0) >= 70 ? '#10b981' : (c.funded || 0) >= 40 ? '#3b82f6' : '#f59e0b', borderRadius: '999px' }} />
                      </div>
                      <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', minWidth: '28px' }}>{c.funded || 0}%</span>
                    </div>
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <span style={{ background: c.is_sponsored ? '#f0fdf4' : '#fffbeb', color: c.is_sponsored ? '#16a34a' : '#d97706', border: `1px solid ${c.is_sponsored ? '#bbf7d0' : '#fde68a'}`, padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                      {c.is_sponsored ? '✅ Sponsored' : '⏳ Available'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button onClick={() => handleView(c)} className="btn-hover"
                        style={{ padding: '5px 10px', background: '#eff6ff', color: '#3b82f6', border: '1px solid #bfdbfe', borderRadius: '7px', cursor: 'pointer', fontWeight: '600', fontSize: '12px', transition: 'all 0.2s', whiteSpace: 'nowrap' }}>
                        View
                      </button>
                      <button onClick={() => handleEdit(c)} className="btn-hover"
                        style={{ padding: '5px 10px', background: '#f8fafc', color: '#475569', border: '1px solid #e2e8f0', borderRadius: '7px', cursor: 'pointer', fontWeight: '600', fontSize: '12px', transition: 'all 0.2s' }}>
                        Edit
                      </button>
                      <button onClick={() => handleDelete(c.id)} disabled={deleteLoading === c.id} className="btn-hover"
                        style={{ padding: '5px 10px', background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '7px', cursor: 'pointer', fontWeight: '600', fontSize: '12px', transition: 'all 0.2s' }}>
                        {deleteLoading === c.id ? '...' : 'Del'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '24px' }}>
          <button onClick={() => setPage(1)} disabled={page === 1} className="btn-hover"
            style={{ padding: '7px 12px', background: page === 1 ? '#f8fafc' : 'white', color: page === 1 ? '#cbd5e1' : '#3b82f6', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: page === 1 ? 'not-allowed' : 'pointer', fontWeight: '600', fontSize: '13px' }}>«</button>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-hover"
            style={{ padding: '7px 12px', background: page === 1 ? '#f8fafc' : 'white', color: page === 1 ? '#cbd5e1' : '#3b82f6', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: page === 1 ? 'not-allowed' : 'pointer', fontWeight: '600', fontSize: '13px' }}>‹</button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const start = Math.max(1, Math.min(page - 2, totalPages - 4))
            const p = start + i
            return p <= totalPages ? (
              <button key={p} onClick={() => setPage(p)} className="btn-hover"
                style={{ padding: '7px 12px', background: p === page ? '#3b82f6' : 'white', color: p === page ? 'white' : '#475569', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '13px' }}>
                {p}
              </button>
            ) : null
          })}
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-hover"
            style={{ padding: '7px 12px', background: page === totalPages ? '#f8fafc' : 'white', color: page === totalPages ? '#cbd5e1' : '#3b82f6', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: page === totalPages ? 'not-allowed' : 'pointer', fontWeight: '600', fontSize: '13px' }}>›</button>
          <button onClick={() => setPage(totalPages)} disabled={page === totalPages} className="btn-hover"
            style={{ padding: '7px 12px', background: page === totalPages ? '#f8fafc' : 'white', color: page === totalPages ? '#cbd5e1' : '#3b82f6', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: page === totalPages ? 'not-allowed' : 'pointer', fontWeight: '600', fontSize: '13px' }}>»</button>
          <span style={{ color: '#94a3b8', fontSize: '13px', fontWeight: '500' }}>Page {page} of {totalPages}</span>
        </div>
      )}

      {/* ── Add / Edit Modal ── */}
      {showForm && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', backdropFilter: 'blur(4px)', overflowY: 'auto' }}
          onClick={e => { if (e.target === e.currentTarget) handleCloseForm() }}>
          <div style={{ background: 'white', borderRadius: '24px', padding: '24px', width: '100%', maxWidth: '540px', maxHeight: '92vh', overflowY: 'auto', animation: 'slideUp 0.3s ease', margin: 'auto' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                  {editChild ? '✏️ Edit Child' : '➕ Add New Child'}
                </h2>
                <p style={{ color: '#94a3b8', fontSize: '13px', margin: '4px 0 0' }}>
                  {editChild ? 'Update child information' : 'Fill in the details below'}
                </p>
              </div>
              <button onClick={handleCloseForm}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '36px', height: '36px', cursor: 'pointer', fontSize: '18px', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>×</button>
            </div>

            {errorMsg && (
              <div style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '10px', padding: '10px 14px', marginBottom: '16px', fontSize: '13px', fontWeight: '600' }}>
                ❌ {errorMsg}
              </div>
            )}

            <div className="modal-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={labelStyle}>Full Name *</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Child's full name" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Age * (1–18)</label>
                <input type="number" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} placeholder="Age" min={1} max={18} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Gender</label>
                <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} style={{ ...inputStyle, cursor: 'pointer' }}>
                  <option value="male">👦 Boy</option>
                  <option value="female">👧 Girl</option>
                </select>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={labelStyle}>Location *</label>
                <input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="City, State" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Monthly Price (₹)</label>
                <input type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="1500" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Waiting Days</label>
                <input type="number" value={form.waiting_days} onChange={e => setForm({ ...form, waiting_days: e.target.value })} placeholder="e.g. 120" min={0} style={inputStyle} />
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={labelStyle}>Funded % (0–100)</label>
                <input type="number" value={form.funded} onChange={e => setForm({ ...form, funded: e.target.value })} placeholder="0" min={0} max={100} style={inputStyle} />
              </div>

              {/* Image Upload */}
              <div style={{ gridColumn: 'span 2' }}>
                <label style={labelStyle}>Child Photo</label>
                <div
                  style={{ border: '2px dashed #e2e8f0', borderRadius: '12px', padding: '20px', textAlign: 'center', background: '#f8fafc', cursor: 'pointer' }}
                  onClick={() => document.getElementById('form-photo-upload').click()}>
                  {formImagePreview ? (
                    <img src={formImagePreview} alt="Preview" style={{ width: '100%', maxHeight: '160px', objectFit: 'cover', borderRadius: '8px' }} />
                  ) : editChild?.image_url ? (
                    <div>
                      {/* ✅ Fixed image URL in edit form */}
                      <img src={fixImageUrl(editChild.image_url)} alt="Current" style={{ width: '100%', maxHeight: '120px', objectFit: 'cover', borderRadius: '8px', marginBottom: '6px' }} />
                      <p style={{ color: '#94a3b8', fontSize: '12px', margin: 0 }}>Current photo — click to change</p>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontSize: '36px', marginBottom: '6px' }}>📷</div>
                      <p style={{ color: '#94a3b8', fontSize: '13px', fontWeight: '500', margin: 0 }}>Click to select a photo</p>
                      <p style={{ color: '#cbd5e1', fontSize: '11px', margin: '4px 0 0' }}>JPG, PNG, WEBP · Max 5MB</p>
                    </div>
                  )}
                </div>
                <input id="form-photo-upload" type="file" accept="image/*" onChange={handleFormImageChange} style={{ display: 'none' }} />
                {formImageFile && (
                  <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '8px 12px', marginTop: '8px', fontSize: '12px', color: '#16a34a', fontWeight: '600' }}>
                    ✅ {formImageFile.name} selected
                  </div>
                )}
              </div>
            </div>

            <div className="modal-actions" style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button onClick={handleSubmit} disabled={saveLoading} className="btn-hover"
                style={{ flex: 1, padding: '12px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '12px', cursor: saveLoading ? 'not-allowed' : 'pointer', fontWeight: '700', fontSize: '14px', transition: 'all 0.2s', opacity: saveLoading ? 0.7 : 1 }}>
                {saveLoading ? '⏳ Saving...' : editChild ? '💾 Update Child' : '➕ Add Child'}
              </button>
              <button onClick={handleCloseForm}
                style={{ flex: 1, padding: '12px', background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: '700', fontSize: '14px' }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── View / Detail Modal ── */}
      {selectedChild && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 999, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', backdropFilter: 'blur(4px)' }}
          onClick={e => { if (e.target === e.currentTarget) setSelectedChild(null) }}>
          <div className="view-modal" style={{ background: 'white', borderRadius: '24px 24px 0 0', width: '100%', maxWidth: '520px', maxHeight: '95vh', overflowY: 'auto', animation: 'slideUp 0.3s ease' }}>

            {/* ✅ Fixed image in view modal header */}
            <div style={{ position: 'relative', height: '200px', borderRadius: '24px 24px 0 0', overflow: 'hidden', background: '#f1f5f9' }}>
              {fixImageUrl(selectedChild.image_url) ? (
                <img
                  src={fixImageUrl(selectedChild.image_url)}
                  alt={selectedChild.name}
                  onError={e => { e.target.style.display = 'none' }}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '64px' }}>
                  {selectedChild.gender === 'female' ? '👧' : '👦'}
                </div>
              )}
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)' }} />
              <div style={{ position: 'absolute', bottom: '16px', left: '20px', right: '60px' }}>
                <h2 style={{ fontSize: '22px', fontWeight: '800', color: 'white', margin: 0 }}>{selectedChild.name}</h2>
                <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '13px', margin: '4px 0 0' }}>
                  {selectedChild.age} yrs · {selectedChild.location}
                </p>
              </div>
              <button onClick={() => setSelectedChild(null)}
                style={{ position: 'absolute', top: '12px', right: '12px', background: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '50%', width: '34px', height: '34px', cursor: 'pointer', fontSize: '18px', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            </div>

            {/* Tabs */}
            <div className="tab-row" style={{ display: 'flex', gap: '6px', padding: '14px 16px 0', borderBottom: '1px solid #f1f5f9', flexWrap: 'nowrap', overflowX: 'auto' }}>
              {[
                { key: 'details',  label: '📋 Details' },
                { key: 'photo',    label: '📷 Photo' },
                { key: 'sponsors', label: '👥 Sponsors' },
              ].map(tab => (
                <button key={tab.key}
                  onClick={() => { setActiveTab(tab.key); if (tab.key === 'sponsors') fetchSponsors(selectedChild.id) }}
                  className={`tab-btn ${activeTab === tab.key ? 'tab-active' : 'tab-inactive'}`}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ padding: '20px' }}>

              {/* ── Details Tab ── */}
              {activeTab === 'details' && (
                <div style={{ animation: 'fadeIn 0.2s ease' }}>
                  <div style={{ marginBottom: '14px' }}>
                    <span style={{ background: selectedChild.is_sponsored ? '#f0fdf4' : '#fffbeb', color: selectedChild.is_sponsored ? '#16a34a' : '#d97706', border: `1px solid ${selectedChild.is_sponsored ? '#bbf7d0' : '#fde68a'}`, padding: '5px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: '700' }}>
                      {selectedChild.is_sponsored ? '✅ Sponsored' : '⏳ Available for Sponsorship'}
                    </span>
                  </div>

                  <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '14px', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Sponsorship Progress</span>
                      <span style={{ fontSize: '13px', fontWeight: '800', color: '#3b82f6' }}>{selectedChild.funded || 0}%</span>
                    </div>
                    <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(selectedChild.funded || 0, 100)}%`, height: '100%', background: (selectedChild.funded || 0) >= 70 ? '#10b981' : (selectedChild.funded || 0) >= 40 ? '#3b82f6' : '#f59e0b', borderRadius: '999px', transition: 'width 0.5s ease' }} />
                    </div>
                  </div>

                  <div className="detail-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                    {[
                      { label: 'Monthly Price', value: `₹${selectedChild.price || 1500}` },
                      { label: 'Waiting Days',  value: `${selectedChild.waiting_days || 0} days` },
                      { label: 'Gender',        value: selectedChild.gender === 'female' ? '👧 Girl' : '👦 Boy' },
                      { label: 'Added On',      value: selectedChild.created_at ? new Date(selectedChild.created_at).toLocaleDateString('en-IN') : '—' },
                    ].map(({ label, value }) => (
                      <div key={label} style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px' }}>
                        <div style={{ fontSize: '10px', color: '#94a3b8', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '700' }}>{label}</div>
                        <div style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>{value}</div>
                      </div>
                    ))}
                  </div>

                  <div className="action-btns" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button onClick={() => handleEdit(selectedChild)} className="btn-hover"
                      style={{ flex: 1, padding: '11px', background: '#eff6ff', color: '#3b82f6', border: '1px solid #bfdbfe', borderRadius: '10px', cursor: 'pointer', fontWeight: '700', fontSize: '13px', transition: 'all 0.2s', minWidth: '80px' }}>
                      ✏️ Edit
                    </button>
                    <button onClick={() => handleDelete(selectedChild.id)} disabled={deleteLoading === selectedChild.id} className="btn-hover"
                      style={{ flex: 1, padding: '11px', background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '10px', cursor: 'pointer', fontWeight: '700', fontSize: '13px', transition: 'all 0.2s', minWidth: '80px' }}>
                      {deleteLoading === selectedChild.id ? '⏳...' : '🗑️ Delete'}
                    </button>
                    <button onClick={() => setSelectedChild(null)}
                      style={{ flex: 1, padding: '11px', background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: '700', fontSize: '13px', minWidth: '80px' }}>
                      Close
                    </button>
                  </div>
                </div>
              )}

              {/* ── Photo Tab ── */}
              {activeTab === 'photo' && (
                <div style={{ animation: 'fadeIn 0.2s ease' }}>
                  <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px', fontWeight: '500' }}>
                    Upload a new photo. It will update everywhere on the website instantly.
                  </p>
                  <div
                    style={{ border: '2px dashed #e2e8f0', borderRadius: '16px', padding: '24px', textAlign: 'center', marginBottom: '16px', background: '#f8fafc', cursor: 'pointer' }}
                    onClick={() => document.getElementById('photo-upload').click()}>
                    {imagePreview ? (
                      <img src={imagePreview} alt="Preview" style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', borderRadius: '10px' }} />
                    ) : fixImageUrl(selectedChild.image_url) ? (
                      <div>
                        {/* ✅ Fixed image URL in photo tab */}
                        <img src={fixImageUrl(selectedChild.image_url)} alt="Current" style={{ width: '100%', maxHeight: '160px', objectFit: 'cover', borderRadius: '10px', marginBottom: '8px' }} />
                        <p style={{ color: '#94a3b8', fontSize: '12px' }}>Current photo — click to change</p>
                      </div>
                    ) : (
                      <div>
                        <div style={{ fontSize: '48px', marginBottom: '8px' }}>📷</div>
                        <p style={{ color: '#94a3b8', fontSize: '13px', fontWeight: '500' }}>Click to select a photo</p>
                        <p style={{ color: '#cbd5e1', fontSize: '11px' }}>JPG, PNG, WEBP · Max 5MB</p>
                      </div>
                    )}
                  </div>
                  <input id="photo-upload" type="file" accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
                  {imageFile && (
                    <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '10px 14px', marginBottom: '14px', fontSize: '13px', color: '#16a34a', fontWeight: '600' }}>
                      ✅ {imageFile.name} selected
                    </div>
                  )}
                  <button onClick={() => handleImageUpload(selectedChild.id)} disabled={!imageFile || uploadLoading} className="btn-hover"
                    style={{ width: '100%', padding: '12px', background: imageFile ? '#3b82f6' : '#e2e8f0', color: imageFile ? 'white' : '#94a3b8', border: 'none', borderRadius: '12px', cursor: imageFile ? 'pointer' : 'not-allowed', fontWeight: '700', fontSize: '14px', transition: 'all 0.2s' }}>
                    {uploadLoading ? '⏳ Uploading...' : '📤 Upload Photo'}
                  </button>
                </div>
              )}

              {/* ── Sponsors Tab ── */}
              {activeTab === 'sponsors' && (
                <div style={{ animation: 'fadeIn 0.2s ease' }}>
                  {sponsorsLoading ? (
                    <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                      <div style={{ width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTop: '3px solid #3b82f6', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
                      Loading sponsors...
                    </div>
                  ) : sponsors.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                      <div style={{ fontSize: '40px', marginBottom: '12px' }}>👥</div>
                      <div style={{ fontSize: '15px', fontWeight: '600', color: '#64748b' }}>No sponsors yet</div>
                      <div style={{ fontSize: '13px', marginTop: '4px' }}>This child has no sponsors assigned</div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 8px', fontWeight: '600' }}>
                        {sponsors.length} sponsor{sponsors.length !== 1 ? 's' : ''} found
                      </p>
                      {sponsors.map((s, i) => (
                        <div key={i} style={{ padding: '14px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #f1f5f9' }}>
                          <div className="sponsor-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                            <div>
                              <div style={{ fontWeight: '700', fontSize: '14px', color: '#0f172a' }}>{s.name}</div>
                              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>{s.email}</div>
                              <div style={{ fontSize: '12px', color: '#94a3b8' }}>{s.phone}</div>
                            </div>
                            <div className="sponsor-amount" style={{ textAlign: 'right' }}>
                              <div style={{ fontWeight: '800', fontSize: '16px', color: '#3b82f6' }}>₹{s.monthly_amount}</div>
                              <span style={{ background: s.donation_type === 'monthly' ? '#eff6ff' : '#f0fdf4', color: s.donation_type === 'monthly' ? '#3b82f6' : '#16a34a', padding: '2px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>
                                {s.donation_type === 'monthly' ? '🔄 Monthly' : '1️⃣ One-Time'}
                              </span>
                              <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '4px' }}>
                                {s.sponsored_at ? new Date(s.sponsored_at).toLocaleDateString('en-IN') : '—'}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}