import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const Programs = () => {
  const { token } = useAuth()
  const [programs, setPrograms] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    title: '', description: '', category: '', location: '',
    start_date: '', end_date: '', budget: ''
  })

  const fetchPrograms = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/programs', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPrograms(res.data.programs)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchPrograms() }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await axios.post('http://localhost:5000/api/programs', form, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setShowForm(false)
      setForm({ title: '', description: '', category: '', location: '', start_date: '', end_date: '', budget: '' })
      fetchPrograms()
    } catch (err) {
      console.error(err)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure?')) return
    try {
      await axios.delete(`http://localhost:5000/api/programs/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchPrograms()
    } catch (err) {
      console.error(err)
    }
  }

  if (loading) return <Layout><p>Loading...</p></Layout>

  return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ color: '#1a1a2e' }}>Programs</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          style={{ padding: '10px 20px', background: '#e94560', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
        >
          {showForm ? 'Cancel' : '+ Add Program'}
        </button>
      </div>

      {showForm && (
        <div style={{ background: 'white', padding: '24px', borderRadius: '10px', marginBottom: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
          <h3 style={{ marginBottom: '16px' }}>Add New Program</h3>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <input placeholder="Title" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ddd' }} />
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ddd' }}>
                <option value="">Select Category</option>
                <option value="education">Education</option>
                <option value="health">Health</option>
                <option value="food">Food</option>
                <option value="shelter">Shelter</option>
              </select>
              <input placeholder="Location" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ddd' }} />
              <input placeholder="Budget" type="number" value={form.budget} onChange={e => setForm({ ...form, budget: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ddd' }} />
              <input placeholder="Start Date" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ddd' }} />
              <input placeholder="End Date" type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ddd' }} />
              <textarea placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ddd', gridColumn: 'span 2', height: '80px' }} />
            </div>
            <button type="submit" style={{ marginTop: '16px', padding: '10px 24px', background: '#e94560', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
              Save Program
            </button>
          </form>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
        {programs.map(program => (
          <div key={program.id} style={{ background: 'white', borderRadius: '10px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ color: '#1a1a2e' }}>{program.title}</h3>
              <span style={{ background: '#e8f5e9', color: '#2e7d32', padding: '4px 10px', borderRadius: '20px', fontSize: '12px' }}>
                {program.category}
              </span>
            </div>
            <p style={{ color: '#666', fontSize: '14px' }}>Location: {program.location}</p>
            <p style={{ color: '#666', fontSize: '14px' }}>Budget: ₹{program.budget}</p>
            <p style={{ color: '#666', fontSize: '14px', marginTop: '8px' }}>{program.description}</p>
            <button
              onClick={() => handleDelete(program.id)}
              style={{ marginTop: '12px', padding: '6px 12px', background: '#ff4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </Layout>
  )
}

export default Programs