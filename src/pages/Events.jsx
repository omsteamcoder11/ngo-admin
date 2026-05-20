import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const CATEGORIES = ['upcoming', 'fundraiser', 'past']

const EMPTY_FORM = {
  title:        '',
  description:  '',
  date:         '',
  time:         '',
  location:     '',
  category:     'upcoming',
  button_label: 'Register Now',
  button_href:  '#',
  is_active:    true,
}

const CATEGORY_STYLES = {
  upcoming:   { bg: '#f0fdf4', color: '#15803d', border: '#86efac' },
  fundraiser: { bg: '#fdf4ff', color: '#7e22ce', border: '#d8b4fe' },
  past:       { bg: '#f8fafc', color: '#64748b', border: '#e2e8f0' },
}

const Events = () => {
  const { token } = useAuth()
  const [events, setEvents]             = useState([])
  const [loading, setLoading]           = useState(true)
  const [submitting, setSubmitting]     = useState(false)
  const [error, setError]               = useState('')
  const [success, setSuccess]           = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [editTarget, setEditTarget]     = useState(null)
  const [form, setForm]                 = useState(EMPTY_FORM)
  const [file, setFile]                 = useState(null)
  const [preview, setPreview]           = useState(null)
  const [activeTab, setActiveTab]       = useState('all')
  const [hoveredId, setHoveredId]       = useState(null)

  const getToken = () => token || localStorage.getItem('token')

  // ── Fetch All Events ──
  const fetchEvents = async () => {
    setLoading(true)
    try {
      const res = await axios.get(`${API_URL}/api/events/all`, {
        headers: { Authorization: `Bearer ${getToken()}` }
      })
      setEvents(res.data.events || [])
    } catch {
      try {
        const res = await axios.get(`${API_URL}/api/events`)
        setEvents(res.data.events || [])
      } catch {
        setError('Failed to fetch events')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchEvents() }, [])

  useEffect(() => {
    if (success) {
      const t = setTimeout(() => setSuccess(''), 3000)
      return () => clearTimeout(t)
    }
  }, [success])

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => setError(''), 4000)
      return () => clearTimeout(t)
    }
  }, [error])

  // ── Form Change ──
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    const updated = { ...form, [name]: type === 'checkbox' ? checked : value }

    if (name === 'category') {
      if (value === 'past') {
        updated.button_label = 'View Recap'
        updated.button_href  = '#'
      } else if (value === 'upcoming') {
        updated.button_label = 'Register Now'
        updated.button_href  = '#'
      } else if (value === 'fundraiser') {
        updated.button_label = 'Donate Now'
        updated.button_href  = '#'
      }
    }

    setForm(updated)
  }

  // ── File Change ──
  const handleFileChange = (e) => {
    const selected = e.target.files[0]
    if (!selected) return
    setFile(selected)
    setPreview(URL.createObjectURL(selected))
  }

  // ── Edit Click ──
  const handleEditClick = (event) => {
    setEditTarget(event)

    let formattedDate = ''
    if (event.date) {
      const d = new Date(event.date)
      if (!isNaN(d.getTime())) {
        formattedDate = d.toISOString().split('T')[0]
      } else {
        formattedDate = event.date
      }
    }

    setForm({
      title:        event.title        || '',
      description:  event.description  || '',
      date:         formattedDate,
      time:         event.time         || '',
      location:     event.location     || '',
      category:     event.category     || 'upcoming',
      button_label: event.button_label || 'Register Now',
      button_href:  event.button_href  || '#',
      is_active:    event.is_active !== false,
    })

    if (event.image_url) {
      if (event.image_url.startsWith('/uploads')) {
        setPreview(`${API_URL}${event.image_url}`)
      } else if (event.image_url.startsWith('http')) {
        setPreview(event.image_url)
      } else {
        setPreview(`${API_URL}/${event.image_url}`)
      }
    } else {
      setPreview(null)
    }

    setFile(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ── Cancel Edit ──
  const handleCancelEdit = () => {
    setEditTarget(null)
    setForm(EMPTY_FORM)
    setFile(null)
    setPreview(null)
    setError('')
  }

  // ── Submit ──
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim())    { setError('Title is required');    return }
    if (!form.date)             { setError('Date is required');     return }
    if (!form.location.trim()) { setError('Location is required'); return }
    if (!editTarget && !file)  { setError('Please select an image'); return }

    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      const formData = new FormData()
      formData.append('title',        form.title.trim())
      formData.append('description',  form.description.trim())
      formData.append('date',         form.date)
      formData.append('time',         form.time)
      formData.append('location',     form.location.trim())
      formData.append('category',     form.category)
      formData.append('button_label', form.category === 'past' ? 'View Recap' : form.button_label)
      formData.append('button_href',  '#')
      formData.append('is_active',    form.is_active.toString())
      if (file) formData.append('file', file)

      const headers = {
        Authorization: `Bearer ${getToken()}`,
        'Content-Type': 'multipart/form-data'
      }

      if (editTarget) {
        await axios.put(`${API_URL}/api/events/${editTarget.id}`, formData, { headers })
        setSuccess('Event updated successfully!')
        setEditTarget(null)
      } else {
        await axios.post(`${API_URL}/api/events`, formData, { headers })
        setSuccess('Event created successfully!')
      }

      setForm(EMPTY_FORM)
      setFile(null)
      setPreview(null)
      await fetchEvents()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save event')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Delete ──
  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await axios.delete(`${API_URL}/api/events/${deleteTarget.id}`, {
        headers: { Authorization: `Bearer ${getToken()}` }
      })
      setSuccess('Event deleted successfully!')
      setDeleteTarget(null)
      await fetchEvents()
    } catch {
      setError('Failed to delete event')
      setDeleteTarget(null)
    }
  }

  const filteredEvents = activeTab === 'all'
    ? events
    : events.filter((e) => e.category === activeTab)

  const resolveImg = (url) => {
    if (!url) return null
    if (url.startsWith('http')) return url
    if (url.startsWith('/uploads')) return `${API_URL}${url}`
    return `${API_URL}/${url}`
  }

  return (
    <Layout>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
        .events-input {
          padding: 9px 12px; border-radius: 8px; border: 1.5px solid #e2e8f0;
          font-size: 13px; outline: none; background: white; color: #0f172a;
          width: 100%; box-sizing: border-box; font-family: inherit;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .events-input:focus { border-color: #8B235E !important; box-shadow: 0 0 0 3px rgba(139,35,94,0.08) !important; }
        .submit-btn:hover:not(:disabled) { background: #6b1b48 !important; }
        .cancel-btn:hover { background: #f1f5f9 !important; }
        .edit-btn:hover { background: #1e3a8a !important; }
        .delete-btn:hover { background: #fee2e2 !important; }
        .events-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
        .form-grid-2 { display: grid; grid-template-columns: 2fr 1fr; gap: 12px; margin-bottom: 12px; }
        .form-grid-3 { display: grid; grid-template-columns: 1fr 1fr 2fr; gap: 12px; margin-bottom: 12px; }
        .form-grid-btn { display: grid; grid-template-columns: 1fr 2fr; gap: 12px; margin-bottom: 12px; }
        @media (max-width: 768px) {
          .form-grid-2, .form-grid-3, .form-grid-btn { grid-template-columns: 1fr !important; }
          .events-grid { grid-template-columns: 1fr !important; }
          .tab-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
          .card-actions { flex-direction: column !important; }
          .header-row { flex-direction: column !important; align-items: flex-start !important; }
        }
        @media (max-width: 480px) {
          .events-grid { grid-template-columns: 1fr !important; }
          .form-actions { flex-direction: column !important; }
          .form-actions button { width: 100% !important; }
        }
      `}</style>

      {/* ── Delete Dialog ── */}
      {deleteTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', backdropFilter: 'blur(4px)' }}>
          <div style={{ background: 'white', borderRadius: '16px', width: '100%', maxWidth: '380px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)', animation: 'fadeIn 0.2s ease' }}>
            <div style={{ padding: '24px 24px 0' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px', fontSize: '20px' }}>🗑️</div>
              <h3 style={{ color: '#0f172a', fontWeight: '800', fontSize: '16px', marginBottom: '6px' }}>Delete Event</h3>
              <p style={{ color: '#64748b', fontSize: '13px', lineHeight: 1.5 }}>
                Are you sure you want to delete <strong style={{ color: '#0f172a' }}>{deleteTarget.title}</strong>? This cannot be undone.
              </p>
            </div>
            <div style={{ padding: '16px 24px 24px', display: 'flex', gap: '10px' }}>
              <button onClick={() => setDeleteTarget(null)} style={{ flex: 1, padding: '10px', borderRadius: '9px', border: '1.5px solid #e2e8f0', background: 'white', color: '#374151', fontWeight: '700', fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
              <button onClick={handleDelete} style={{ flex: 1, padding: '10px', borderRadius: '9px', border: 'none', background: '#dc2626', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit' }}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Page Header ── */}
      <div style={{ marginBottom: '22px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.4px', marginBottom: '3px' }}>Events</h1>
        <p style={{ color: '#94a3b8', fontSize: '12px', fontWeight: '500' }}>{events.length} event{events.length !== 1 ? 's' : ''} total</p>
      </div>

      {/* ── Alerts ── */}
      {error && (
        <div style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: '8px', padding: '11px 16px', marginBottom: '16px', fontWeight: '600', fontSize: '13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', animation: 'fadeIn 0.2s ease' }}>
          <span>⚠️ {error}</span>
          <button onClick={() => setError('')} style={{ background: 'none', border: 'none', color: '#b91c1c', cursor: 'pointer', fontWeight: '700', fontSize: '16px', padding: '0 4px' }}>✕</button>
        </div>
      )}
      {success && (
        <div style={{ background: '#f0fdf4', color: '#15803d', border: '1px solid #86efac', borderRadius: '8px', padding: '11px 16px', marginBottom: '16px', fontWeight: '600', fontSize: '13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', animation: 'fadeIn 0.2s ease' }}>
          <span>✅ {success}</span>
          <button onClick={() => setSuccess('')} style={{ background: 'none', border: 'none', color: '#15803d', cursor: 'pointer', fontWeight: '700', fontSize: '16px', padding: '0 4px' }}>✕</button>
        </div>
      )}

      {/* ── Form ── */}
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', marginBottom: '24px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: editTarget ? '2px solid #8B235E' : '1px solid #f1f5f9', transition: 'border 0.2s' }}>
        <h2 style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #f1f5f9' }}>
          {editTarget ? `✏️ Editing: ${editTarget.title}` : '➕ Add New Event'}
        </h2>

        <form onSubmit={handleSubmit}>

          {/* Row 1: Title + Category */}
          <div className="form-grid-2">
            <div>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>Title *</label>
              <input className="events-input" name="title" value={form.title} onChange={handleChange} placeholder="e.g. Annual Charity Run 2025" />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>Category *</label>
              <select className="events-input" name="category" value={form.category} onChange={handleChange}>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Date + Time + Location */}
          <div className="form-grid-3">
            <div>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>Date *</label>
              <input className="events-input" type="date" name="date" value={form.date} onChange={handleChange} />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>Time</label>
              <input className="events-input" type="text" name="time" value={form.time} onChange={handleChange} placeholder="e.g. 7:00 AM" />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>Location *</label>
              <input className="events-input" type="text" name="location" value={form.location} onChange={handleChange} placeholder="e.g. City Park, Chennai" />
            </div>
          </div>

          {/* Row 3: Button fields — hidden for past */}
          {form.category !== 'past' && (
            <div className="form-grid-btn">
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>Button Label</label>
                <input className="events-input" type="text" name="button_label" value={form.button_label} onChange={handleChange} placeholder="e.g. Register Now" />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>Button Link</label>
                <input className="events-input" type="text" name="button_href" value={form.button_href} onChange={handleChange} placeholder="e.g. /donate or https://..." />
              </div>
            </div>
          )}

          {/* Past info message */}
          {form.category === 'past' && (
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 14px', marginBottom: '12px', fontSize: '12px', color: '#64748b' }}>
              ℹ️ Past events automatically show a <strong>View Recap</strong> button linking to the recap page.
            </div>
          )}

          {/* Description */}
          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>
              {form.category === 'past' ? 'Recap Content *' : 'Description'}
            </label>
            <textarea
              className="events-input"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder={form.category === 'past' ? 'Write the event recap here...' : 'Describe the event...'}
              rows={4}
              style={{ resize: 'vertical' }}
            />
          </div>

          {/* Image Upload */}
          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', display: 'block', marginBottom: '6px' }}>
              {editTarget ? 'Change Image (optional)' : 'Event Image *'}
            </label>
            <input className="events-input" type="file" accept="image/*" onChange={handleFileChange} style={{ padding: '7px' }} />
          </div>

          {/* Preview */}
          {preview && (
            <div style={{ marginBottom: '12px' }}>
              <img src={preview} alt="Preview" style={{ height: '140px', width: 'auto', maxWidth: '100%', borderRadius: '10px', objectFit: 'cover', border: '1px solid #e2e8f0' }} />
            </div>
          )}

          {/* Active Checkbox */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <input type="checkbox" id="is_active" name="is_active" checked={form.is_active} onChange={handleChange} style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#8B235E' }} />
            <label htmlFor="is_active" style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', cursor: 'pointer' }}>
              Active (visible on website)
            </label>
          </div>

          {/* Action Buttons */}
          <div className="form-actions" style={{ display: 'flex', gap: '10px' }}>
            <button type="submit" disabled={submitting} className="submit-btn" style={{ background: '#8B235E', color: 'white', border: 'none', borderRadius: '8px', padding: '10px 24px', fontWeight: '700', fontSize: '13px', cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1, transition: 'background 0.2s', fontFamily: 'inherit' }}>
              {submitting ? (editTarget ? 'Updating...' : 'Creating...') : (editTarget ? '✏️ Update Event' : '➕ Create Event')}
            </button>
            {editTarget && (
              <button type="button" className="cancel-btn" onClick={handleCancelEdit} style={{ background: 'white', color: '#374151', border: '1.5px solid #e2e8f0', borderRadius: '8px', padding: '10px 20px', fontWeight: '700', fontSize: '13px', cursor: 'pointer', transition: 'background 0.2s', fontFamily: 'inherit' }}>
                ✕ Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ── Events List ── */}
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' }}>
        <div className="header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #f1f5f9', gap: '10px' }}>
          <h2 style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a', whiteSpace: 'nowrap' }}>All Events ({events.length})</h2>
          <div className="tab-scroll" style={{ display: 'flex', gap: '6px' }}>
            {['all', ...CATEGORIES].map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '5px 12px', borderRadius: '7px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', border: activeTab === tab ? 'none' : '1.5px solid #e2e8f0', background: activeTab === tab ? '#8B235E' : 'white', color: activeTab === tab ? 'white' : '#64748b', textTransform: 'capitalize', transition: 'all 0.2s' }}>
                {tab === 'all' ? 'All' : tab.charAt(0).toUpperCase() + tab.slice(1)}{' '}
                <span style={{ fontSize: '10px', opacity: 0.8 }}>({tab === 'all' ? events.length : events.filter(e => e.category === tab).length})</span>
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
            <div style={{ width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTop: '3px solid #8B235E', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
          </div>
        )}

        {!loading && filteredEvents.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <p style={{ fontSize: '32px', marginBottom: '8px' }}>📅</p>
            <p style={{ fontWeight: '700', fontSize: '14px', color: '#374151', marginBottom: '4px' }}>No events found</p>
            <p style={{ fontSize: '12px', color: '#94a3b8' }}>Add your first event using the form above</p>
          </div>
        )}

        {!loading && filteredEvents.length > 0 && (
          <div className="events-grid">
            {filteredEvents.map((event) => {
              const catStyle = CATEGORY_STYLES[event.category] || CATEGORY_STYLES.past
              const imgSrc   = resolveImg(event.image_url)
              const isEditing = editTarget?.id === event.id

              return (
                <div key={event.id} onMouseEnter={() => setHoveredId(event.id)} onMouseLeave={() => setHoveredId(null)}
                  style={{ borderRadius: '12px', overflow: 'hidden', border: isEditing ? '2px solid #8B235E' : '1px solid #f1f5f9', boxShadow: hoveredId === event.id ? '0 8px 24px rgba(0,0,0,0.1)' : '0 1px 4px rgba(0,0,0,0.06)', transition: 'all 0.2s', transform: hoveredId === event.id ? 'translateY(-2px)' : 'translateY(0)', background: 'white' }}>

                  {/* Image */}
                  <div style={{ position: 'relative', height: '160px', overflow: 'hidden', background: '#f8fafc' }}>
                    {imgSrc ? (
                      <img src={imgSrc} alt={event.title} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s', transform: hoveredId === event.id ? 'scale(1.05)' : 'scale(1)' }} onError={(e) => { e.target.style.display = 'none' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', color: '#cbd5e1' }}>📅</div>
                    )}
                    <span style={{ position: 'absolute', top: '10px', left: '10px', background: catStyle.bg, color: catStyle.color, border: `1px solid ${catStyle.border}`, fontSize: '10px', fontWeight: '700', padding: '3px 8px', borderRadius: '6px', textTransform: 'capitalize' }}>{event.category}</span>
                    {!event.is_active && (
                      <span style={{ position: 'absolute', top: '10px', right: '10px', background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', fontSize: '10px', fontWeight: '700', padding: '3px 8px', borderRadius: '6px' }}>Hidden</span>
                    )}
                    {isEditing && (
                      <span style={{ position: 'absolute', bottom: '10px', right: '10px', background: '#8B235E', color: 'white', fontSize: '10px', fontWeight: '700', padding: '3px 8px', borderRadius: '6px' }}>Editing</span>
                    )}
                  </div>

                  {/* Content */}
                  <div style={{ padding: '14px' }}>
                    <h3 style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a', marginBottom: '6px', lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{event.title}</h3>
                    <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '10px', lineHeight: 1.5, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{event.description}</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '12px' }}>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>📅 {event.date ? new Date(event.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'} · {event.time || '—'}</span>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>📍 {event.location || '—'}</span>
                    </div>
                    <div className="card-actions" style={{ display: 'flex', gap: '6px' }}>
                      <button className="edit-btn" onClick={() => handleEditClick(event)} style={{ flex: 1, background: '#1e40af', color: 'white', border: 'none', borderRadius: '7px', padding: '8px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', fontFamily: 'inherit', transition: 'background 0.2s' }}>✏️ Edit</button>
                      <button className="delete-btn" onClick={() => setDeleteTarget(event)} style={{ flex: 1, background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '7px', padding: '8px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', fontFamily: 'inherit', transition: 'background 0.2s' }}>🗑️ Delete</button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Layout>
  )
}

export default Events