import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const CLIENT_URL = import.meta.env.VITE_CLIENT_URL || 'http://localhost:3000'

const CATEGORIES = ['General', 'Events', 'Education', 'Health', 'Volunteers', 'Campaigns']

const getImageSrc = (image_url) => {
  if (!image_url) return ''
  if (image_url.startsWith('/images')) return `${CLIENT_URL}${image_url}`
  return `${API_URL}${image_url}`
}

const Gallery = () => {
  const { token } = useAuth()
  const [images, setImages]       = useState([])
  const [loading, setLoading]     = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError]         = useState('')
  const [success, setSuccess]     = useState('')
  const [title, setTitle]         = useState('')
  const [category, setCategory]   = useState('General')
  const [file, setFile]           = useState(null)
  const [preview, setPreview]     = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [hoveredId, setHoveredId] = useState(null)
  const [windowWidth, setWindowWidth] = useState(window.innerWidth)

  useEffect(() => {
    const fn = () => setWindowWidth(window.innerWidth)
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])

  const isMobile  = windowWidth < 640
  const isTablet  = windowWidth >= 640 && windowWidth < 1024

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchImages = async () => {
    setLoading(true)
    setError('')
    try {
      const t = token || localStorage.getItem('token')
      const res = await axios.get(`${API_URL}/api/gallery`, {
        headers: { Authorization: `Bearer ${t}` }
      })
      setImages(res.data.images || [])
    } catch (err) {
      setError('Failed to fetch images. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchImages() }, [])

  // Auto dismiss alerts
  useEffect(() => {
    if (!success) return
    const t = setTimeout(() => setSuccess(''), 3000)
    return () => clearTimeout(t)
  }, [success])

  useEffect(() => {
    if (!error) return
    const t = setTimeout(() => setError(''), 5000)
    return () => clearTimeout(t)
  }, [error])

  // ── File Select ────────────────────────────────────────────────────────────
  const handleFileChange = (e) => {
    const selected = e.target.files[0]
    if (!selected) return
    if (selected.size > 5 * 1024 * 1024) {
      setError('File size must be under 5MB')
      return
    }
    setFile(selected)
    setPreview(URL.createObjectURL(selected))
  }

  // ── Upload ─────────────────────────────────────────────────────────────────
  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) { setError('Please select an image'); return }
    setUploading(true)
    setError('')
    setSuccess('')
    try {
      const t = token || localStorage.getItem('token')
      const formData = new FormData()
      formData.append('file', file)
      formData.append('title', title)
      formData.append('category', category)
      await axios.post(`${API_URL}/api/gallery`, formData, {
        headers: { Authorization: `Bearer ${t}` }
      })
      setSuccess('Image uploaded successfully!')
      setTitle('')
      setCategory('General')
      setFile(null)
      setPreview(null)
      // reset file input
      const fileInput = document.getElementById('gallery-file-input')
      if (fileInput) fileInput.value = ''
      fetchImages()
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      const t = token || localStorage.getItem('token')
      await axios.delete(`${API_URL}/api/gallery/${deleteTarget.id}`, {
        headers: { Authorization: `Bearer ${t}` }
      })
      setSuccess('Image deleted successfully!')
      setDeleteTarget(null)
      fetchImages()
    } catch (err) {
      setError('Failed to delete image. Please try again.')
      setDeleteTarget(null)
    }
  }

  // ── Styles ─────────────────────────────────────────────────────────────────
  const inputStyle = {
    padding: '9px 12px',
    borderRadius: '8px',
    border: '1.5px solid #e2e8f0',
    fontSize: '13px',
    outline: 'none',
    background: 'white',
    color: '#0f172a',
    width: '100%',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    transition: 'border-color 0.15s'
  }

  const gridCols = isMobile
    ? 'repeat(2, 1fr)'
    : isTablet
    ? 'repeat(3, 1fr)'
    : 'repeat(auto-fill, minmax(180px, 1fr))'

  const formCols = isMobile ? '1fr' : '1fr 1fr'

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <Layout>
      <style>{`
        @keyframes spin    { to { transform: rotate(360deg) } }
        @keyframes fadeIn  { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes popIn   { from { opacity: 0; transform: scale(0.95) } to { opacity: 1; transform: scale(1) } }

        .gallery-upload-btn:hover:not(:disabled) { background: #6b1b48 !important; }
        .gallery-cancel-btn:hover  { background: #f1f5f9 !important; }
        .gallery-delete-btn:hover  { background: #b91c1c !important; }
        .gallery-retry-btn:hover   { text-decoration: underline; }

        input:focus, select:focus {
          border-color: #8B235E !important;
          box-shadow: 0 0 0 3px rgba(139,35,94,0.08) !important;
          outline: none;
        }
        .gallery-card { animation: fadeIn 0.2s ease both; }
        .gallery-dialog { animation: popIn 0.18s ease both; }

        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: #f8fafc; }
        ::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 4px; }
      `}</style>

      {/* ── Confirm Delete Dialog ── */}
      {deleteTarget && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(15,23,42,0.55)',
          zIndex: 2000, display: 'flex', alignItems: 'center',
          justifyContent: 'center', padding: '16px',
          backdropFilter: 'blur(4px)'
        }}>
          <div
            className="gallery-dialog"
            style={{
              background: 'white', borderRadius: '16px',
              width: '100%', maxWidth: '380px',
              boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
              overflow: 'hidden'
            }}
          >
            <div style={{ padding: '24px 24px 0' }}>
              <div style={{
                width: '44px', height: '44px', borderRadius: '12px',
                background: '#fee2e2', display: 'flex', alignItems: 'center',
                justifyContent: 'center', marginBottom: '14px', fontSize: '22px'
              }}>
                🗑️
              </div>
              <h3 style={{
                color: '#0f172a', fontWeight: '800',
                fontSize: '16px', marginBottom: '8px'
              }}>
                Delete Image
              </h3>
              <p style={{
                color: '#64748b', fontSize: '13px',
                lineHeight: 1.6, marginBottom: '4px'
              }}>
                Are you sure you want to delete{' '}
                <strong style={{ color: '#0f172a' }}>
                  "{deleteTarget.title || 'this image'}"
                </strong>?
                This action cannot be undone.
              </p>
            </div>
            <div style={{
              padding: '20px 24px 24px',
              display: 'flex', gap: '10px'
            }}>
              <button
                className="gallery-cancel-btn"
                onClick={() => setDeleteTarget(null)}
                style={{
                  flex: 1, padding: '11px', borderRadius: '9px',
                  border: '1.5px solid #e2e8f0', background: 'white',
                  color: '#374151', fontWeight: '700', fontSize: '13px',
                  cursor: 'pointer', fontFamily: 'inherit',
                  transition: 'background 0.15s'
                }}
              >
                Cancel
              </button>
              <button
                className="gallery-delete-btn"
                onClick={handleDelete}
                style={{
                  flex: 1, padding: '11px', borderRadius: '9px',
                  border: 'none', background: '#dc2626', color: 'white',
                  fontWeight: '700', fontSize: '13px',
                  cursor: 'pointer', fontFamily: 'inherit',
                  transition: 'background 0.15s'
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Page Header ── */}
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        alignItems: 'flex-start', marginBottom: '22px',
        flexWrap: 'wrap', gap: '10px'
      }}>
        <div>
          <h1 style={{
            fontSize: isMobile ? '18px' : '22px',
            fontWeight: '800', color: '#0f172a',
            letterSpacing: '-0.4px', marginBottom: '3px'
          }}>
            Media & Gallery
          </h1>
          <p style={{
            color: '#94a3b8', fontSize: '12px', fontWeight: '500'
          }}>
            {images.length} image{images.length !== 1 ? 's' : ''} in gallery
          </p>
        </div>
        <button
          onClick={fetchImages}
          style={{
            background: 'white', border: '1.5px solid #e2e8f0',
            borderRadius: '8px', padding: '8px 14px',
            fontSize: '12px', fontWeight: '600', color: '#374151',
            cursor: 'pointer', fontFamily: 'inherit',
            display: 'flex', alignItems: 'center', gap: '6px'
          }}
        >
          🔄 Refresh
        </button>
      </div>

      {/* ── Alerts ── */}
      {error && (
        <div style={{
          background: '#fef2f2', color: '#b91c1c',
          border: '1px solid #fecaca', borderRadius: '10px',
          padding: '12px 16px', marginBottom: '16px',
          fontWeight: '600', fontSize: '13px',
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', gap: '12px',
          animation: 'fadeIn 0.2s ease'
        }}>
          <span>⚠️ {error}</span>
          <button
            onClick={() => setError('')}
            style={{
              background: 'none', border: 'none', color: '#b91c1c',
              cursor: 'pointer', fontWeight: '800',
              fontSize: '16px', flexShrink: 0, padding: '0'
            }}
          >✕</button>
        </div>
      )}
      {success && (
        <div style={{
          background: '#f0fdf4', color: '#15803d',
          border: '1px solid #86efac', borderRadius: '10px',
          padding: '12px 16px', marginBottom: '16px',
          fontWeight: '600', fontSize: '13px',
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', gap: '12px',
          animation: 'fadeIn 0.2s ease'
        }}>
          <span>✅ {success}</span>
          <button
            onClick={() => setSuccess('')}
            style={{
              background: 'none', border: 'none', color: '#15803d',
              cursor: 'pointer', fontWeight: '800',
              fontSize: '16px', flexShrink: 0, padding: '0'
            }}
          >✕</button>
        </div>
      )}

      {/* ── Upload Form ── */}
      <div style={{
        background: 'white', borderRadius: '14px', padding: isMobile ? '16px' : '24px',
        marginBottom: '24px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        border: '1px solid #f1f5f9'
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          marginBottom: '18px', paddingBottom: '14px',
          borderBottom: '1px solid #f1f5f9'
        }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: '#8B235E15', display: 'flex',
            alignItems: 'center', justifyContent: 'center', fontSize: '16px'
          }}>
            📤
          </div>
          <h2 style={{
            fontSize: '14px', fontWeight: '700', color: '#0f172a'
          }}>
            Upload New Image
          </h2>
        </div>

        <form onSubmit={handleUpload}>
          {/* Title + Category */}
          <div style={{
            display: 'grid', gridTemplateColumns: formCols,
            gap: '12px', marginBottom: '14px'
          }}>
            <div>
              <label style={{
                fontSize: '12px', fontWeight: '600', color: '#64748b',
                display: 'block', marginBottom: '6px'
              }}>
                Title <span style={{ color: '#94a3b8', fontWeight: '400' }}>(optional)</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Community Learning Day"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={{
                fontSize: '12px', fontWeight: '600', color: '#64748b',
                display: 'block', marginBottom: '6px'
              }}>
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={inputStyle}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          {/* File Input */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{
              fontSize: '12px', fontWeight: '600', color: '#64748b',
              display: 'block', marginBottom: '6px'
            }}>
              Select Image <span style={{ color: '#94a3b8', fontWeight: '400' }}>(max 5MB)</span>
            </label>
            <input
              id="gallery-file-input"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              style={{ ...inputStyle, padding: '7px', cursor: 'pointer' }}
            />
          </div>

          {/* Preview */}
          {preview && (
            <div style={{
              marginBottom: '16px',
              display: 'flex', alignItems: 'flex-start', gap: '12px'
            }}>
              <img
                src={preview}
                alt="Preview"
                style={{
                  height: '100px', width: '100px', borderRadius: '10px',
                  objectFit: 'cover', border: '2px solid #e2e8f0',
                  flexShrink: 0
                }}
              />
              <div>
                <p style={{ fontSize: '12px', fontWeight: '600', color: '#374151', marginBottom: '4px' }}>
                  Preview
                </p>
                <p style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '8px' }}>
                  {file?.name}
                </p>
                <button
                  type="button"
                  onClick={() => { setFile(null); setPreview(null); document.getElementById('gallery-file-input').value = '' }}
                  style={{
                    background: '#fef2f2', color: '#dc2626',
                    border: '1px solid #fecaca', borderRadius: '6px',
                    padding: '4px 10px', fontSize: '11px',
                    fontWeight: '600', cursor: 'pointer', fontFamily: 'inherit'
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={uploading || !file}
            className="gallery-upload-btn"
            style={{
              background: uploading || !file ? '#cbd5e1' : '#8B235E',
              color: 'white', border: 'none', borderRadius: '9px',
              padding: '11px 28px', fontWeight: '700',
              fontSize: '13px',
              cursor: uploading || !file ? 'not-allowed' : 'pointer',
              transition: 'background 0.2s',
              fontFamily: 'inherit',
              display: 'flex', alignItems: 'center', gap: '8px'
            }}
          >
            {uploading ? (
              <>
                <div style={{
                  width: '14px', height: '14px',
                  border: '2px solid white',
                  borderTop: '2px solid transparent',
                  borderRadius: '50%',
                  animation: 'spin 0.7s linear infinite'
                }} />
                Uploading...
              </>
            ) : (
              '📤 Upload Image'
            )}
          </button>
        </form>
      </div>

      {/* ── Images Grid ── */}
      <div style={{
        background: 'white', borderRadius: '14px',
        padding: isMobile ? '16px' : '24px',
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        border: '1px solid #f1f5f9'
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          marginBottom: '18px', paddingBottom: '14px',
          borderBottom: '1px solid #f1f5f9'
        }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: '#8B235E15', display: 'flex',
            alignItems: 'center', justifyContent: 'center', fontSize: '16px'
          }}>
            🖼️
          </div>
          <h2 style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
            All Images
          </h2>
          <span style={{
            background: '#f1f5f9', color: '#64748b',
            fontSize: '11px', fontWeight: '700',
            padding: '2px 8px', borderRadius: '20px', marginLeft: 'auto'
          }}>
            {images.length} total
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div style={{
            display: 'flex', flexDirection: 'column',
            justifyContent: 'center', alignItems: 'center',
            padding: '60px 20px', gap: '12px'
          }}>
            <div style={{
              width: '36px', height: '36px',
              border: '3px solid #e2e8f0',
              borderTop: '3px solid #8B235E',
              borderRadius: '50%',
              animation: 'spin 0.7s linear infinite'
            }} />
            <p style={{ color: '#94a3b8', fontSize: '13px', fontWeight: '600' }}>
              Loading images...
            </p>
          </div>
        )}

        {/* Empty */}
        {!loading && images.length === 0 && (
          <div style={{
            textAlign: 'center', padding: '60px 20px'
          }}>
            <p style={{ fontSize: '40px', marginBottom: '12px' }}>🖼️</p>
            <p style={{
              fontWeight: '700', fontSize: '15px',
              color: '#374151', marginBottom: '6px'
            }}>
              No images yet
            </p>
            <p style={{ fontSize: '13px', color: '#94a3b8' }}>
              Upload your first image using the form above
            </p>
          </div>
        )}

        {/* Grid */}
        {!loading && images.length > 0 && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: gridCols,
            gap: isMobile ? '10px' : '14px'
          }}>
            {images.map((img) => (
              <div
                key={img.id}
                className="gallery-card"
                onMouseEnter={() => setHoveredId(img.id)}
                onMouseLeave={() => setHoveredId(null)}
                style={{
                  position: 'relative', borderRadius: '12px',
                  overflow: 'hidden', border: '1px solid #f1f5f9',
                  boxShadow: hoveredId === img.id
                    ? '0 8px 24px rgba(0,0,0,0.12)'
                    : '0 1px 4px rgba(0,0,0,0.06)',
                  aspectRatio: '1', cursor: 'pointer',
                  transition: 'box-shadow 0.2s, transform 0.2s',
                  transform: hoveredId === img.id ? 'translateY(-2px)' : 'translateY(0)'
                }}
              >
                {/* Image */}
                <img
                  src={getImageSrc(img.image_url)}
                  alt={img.title || 'Gallery image'}
                  loading="lazy"
                  style={{
                    width: '100%', height: '100%',
                    objectFit: 'cover', display: 'block',
                    transition: 'transform 0.3s',
                    transform: hoveredId === img.id ? 'scale(1.05)' : 'scale(1)'
                  }}
                  onError={(e) => {
                    e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YxZjVmOSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjQwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+8J+Rr/Cfkr88L3RleHQ+PC9zdmc+'
                  }}
                />

                {/* Hover Overlay */}
                <div style={{
                  position: 'absolute', inset: 0,
                  background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.3) 50%, transparent 100%)',
                  opacity: hoveredId === img.id ? 1 : 0,
                  transition: 'opacity 0.25s',
                  display: 'flex', flexDirection: 'column',
                  justifyContent: 'space-between', padding: '10px'
                }}>
                  {/* Category badge top */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <span style={{
                      background: '#8B235E', color: 'white',
                      fontSize: '10px', fontWeight: '700',
                      padding: '3px 8px', borderRadius: '20px',
                      letterSpacing: '0.3px'
                    }}>
                      {img.category}
                    </span>
                  </div>

                  {/* Title + Delete bottom */}
                  <div>
                    <p style={{
                      color: 'white', fontSize: isMobile ? '11px' : '12px',
                      fontWeight: '700', marginBottom: '8px',
                      lineHeight: 1.3,
                      textShadow: '0 1px 3px rgba(0,0,0,0.5)'
                    }}>
                      {img.title || 'No title'}
                    </p>
                    <button
                      onClick={(e) => { e.stopPropagation(); setDeleteTarget(img) }}
                      style={{
                        width: '100%', background: '#dc2626',
                        color: 'white', border: 'none',
                        borderRadius: '7px',
                        padding: isMobile ? '5px' : '7px',
                        fontSize: isMobile ? '10px' : '11px',
                        fontWeight: '700', cursor: 'pointer',
                        fontFamily: 'inherit',
                        transition: 'background 0.15s'
                      }}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}

export default Gallery