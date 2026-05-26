import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const Donors = () => {
  const { token } = useAuth()
  const [donors, setDonors] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [selectedDonor, setSelectedDonor] = useState(null)
  const [editingDonor, setEditingDonor] = useState(null)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [successMsg, setSuccessMsg] = useState('')
  const [error, setError] = useState('')

  const emptyForm = {
    name: '', email: '', phone: '', address_line1: '',
    city: '', state: '', pincode: '', country: 'India',
    donor_type: 'individual', donor_category: 'indian',
    pan_number: '', date_of_birth: '', gender: '',
    is_company: false, company_name: '', gst_number: '',
    amount: '', payment_method: 'cash'
  }

  const [form, setForm] = useState(emptyForm)

  const fetchDonors = async () => {
    try {
const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/donors`, {       
   headers: { Authorization: `Bearer ${token}` }
      })
      setDonors(res.data.donors)
    } catch (err) {
      setError('Failed to load donors')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchDonors() }, [])

  const showSuccess = (msg) => {
    setSuccessMsg(msg)
    setTimeout(() => setSuccessMsg(''), 3000)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      let donorId
      if (editingDonor) {
        await axios.put(`${import.meta.env.VITE_API_URL}/api/donors/${editingDonor.id}`, form, {
          headers: { Authorization: `Bearer ${token}` }
        })
        donorId = editingDonor.id
        showSuccess('Donor updated successfully!')
      } else {
const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/donors`, form, {         
   headers: { Authorization: `Bearer ${token}` }
        })
        donorId = res.data.donor.id
        showSuccess('Donor added successfully!')
      }
      if (form.amount && parseFloat(form.amount) > 0) {
        await axios.post(`${import.meta.env.VITE_API_URL}/api/donations`, {
          donor_id: donorId,
          amount: parseFloat(form.amount),
          payment_method: form.payment_method,
          notes: 'Added by admin'
        }, {
          headers: { Authorization: `Bearer ${token}` }
        })
      }
      setShowForm(false)
      setEditingDonor(null)
      setForm(emptyForm)
      fetchDonors()
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong')
    }
  }

  const handleEdit = (donor) => {
    setEditingDonor(donor)
    setForm({
      name: donor.name || '',
      email: donor.email || '',
      phone: donor.phone || '',
      address_line1: donor.address_line1 || '',
      city: donor.city || '',
      state: donor.state || '',
      pincode: donor.pincode || '',
      country: donor.country || 'India',
      donor_type: donor.donor_type || 'individual',
      donor_category: donor.donor_category || 'indian',
      pan_number: donor.pan_number || '',
      date_of_birth: donor.date_of_birth ? donor.date_of_birth.split('T')[0] : '',
      gender: donor.gender || '',
      is_company: donor.is_company || false,
      company_name: donor.company_name || '',
      gst_number: donor.gst_number || '',
      amount: '',
      payment_method: 'cash'
    })
    setSelectedDonor(null)
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure?')) return
    try {
     await axios.delete(`${import.meta.env.VITE_API_URL}/api/donors/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      showSuccess('Donor deleted successfully!')
      setSelectedDonor(null)
      fetchDonors()
    } catch (err) {
      setError('Failed to delete donor')
    }
  }

  const inputStyle = {
    padding: '10px 14px', borderRadius: '8px',
    border: '1.5px solid #e0e0e0', fontSize: '14px',
    width: '100%', boxSizing: 'border-box',
    outline: 'none', color: '#1a1a2e',
  }

  const filtered = donors.filter(d => {
    const matchSearch =
      d.name?.toLowerCase().includes(search.toLowerCase()) ||
      d.email?.toLowerCase().includes(search.toLowerCase()) ||
      d.phone?.includes(search)
    const matchCategory = filterCategory === 'all' || d.donor_category === filterCategory
    return matchSearch && matchCategory
  })

  if (loading) return <Layout><p style={{ color: '#888' }}>Loading...</p></Layout>

  return (
    <Layout>
      {successMsg && (
        <div style={{ background: '#e6f9f0', color: '#1a7a4a', border: '1px solid #b2dfdb', borderRadius: '10px', padding: '12px 16px', marginBottom: '16px', fontWeight: '500', fontSize: '14px' }}>
          ✅ {successMsg}
        </div>
      )}
      {error && (
        <div style={{ background: '#fff0f0', color: '#e53935', border: '1px solid #ffcdd2', borderRadius: '10px', padding: '12px 16px', marginBottom: '16px', fontWeight: '500', fontSize: '14px' }}>
          ❌ {error}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#1a1a2e' }}>Donors</h1>
          <p style={{ color: '#888', fontSize: '13px' }}>{donors.length} total donors</p>
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setEditingDonor(null); setForm(emptyForm); setError('') }}
          style={{ padding: '10px 20px', background: showForm ? '#888' : '#0f4c81', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: '600', fontSize: '14px' }}
        >
          {showForm ? 'Cancel' : '+ Add Donor'}
        </button>
      </div>

      {!showForm && (
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <input
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ ...inputStyle, flex: 1, minWidth: '200px' }}
          />
          <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
            <option value="all">All Categories</option>
            <option value="indian">Indian</option>
            <option value="nri">NRI</option>
            <option value="foreign">Foreign</option>
          </select>
        </div>
      )}

      {showForm && (
        <div style={{ background: 'white', padding: '24px', borderRadius: '16px', marginBottom: '24px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '1px solid #f0f0f0' }}>
          <h3 style={{ marginBottom: '20px', color: '#1a1a2e', fontSize: '16px', fontWeight: '600' }}>
            {editingDonor ? 'Edit Donor' : 'Add New Donor'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '20px' }}>
              <div><label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '4px' }}>Full Name *</label>
                <input required placeholder="Rajesh Kumar" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} style={inputStyle} /></div>
              <div><label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '4px' }}>Email *</label>
                <input required type="email" placeholder="rajesh@email.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={inputStyle} /></div>
              <div><label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '4px' }}>Phone *</label>
                <input required placeholder="9876543210" maxLength={10} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })} style={inputStyle} /></div>
              <div><label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '4px' }}>PAN Number</label>
                <input placeholder="ABCDE1234F" maxLength={10} value={form.pan_number} onChange={e => setForm({ ...form, pan_number: e.target.value.toUpperCase() })} style={inputStyle} /></div>
              <div><label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '4px' }}>Donor Type</label>
                <select value={form.donor_type} onChange={e => setForm({ ...form, donor_type: e.target.value, is_company: e.target.value === 'corporate' || e.target.value === 'csr' })} style={inputStyle}>
                  <option value="individual">Individual</option>
                  <option value="corporate">Corporate</option>
                  <option value="csr">CSR</option>
                </select></div>
              <div><label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '4px' }}>Donor Category</label>
                <select value={form.donor_category} onChange={e => setForm({ ...form, donor_category: e.target.value })} style={inputStyle}>
                  <option value="indian">Indian</option>
                  <option value="nri">NRI</option>
                  <option value="foreign">Foreign</option>
                </select></div>
              <div><label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '4px' }}>Amount (₹)</label>
                <input type="number" placeholder="0" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} style={inputStyle} /></div>
              <div><label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '4px' }}>Payment Method</label>
                <select value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value })} style={inputStyle}>
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="cheque">Cheque</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="razorpay">Razorpay</option>
                </select></div>
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button type="submit" style={{ padding: '10px 24px', background: '#0f4c81', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}>
                {editingDonor ? 'Update Donor' : 'Save Donor'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditingDonor(null); setForm(emptyForm) }} style={{ padding: '10px 24px', background: '#f5f5f5', color: '#555', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div style={{ background: 'white', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '1px solid #f0f0f0', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #f5f5f5', background: '#fafafa' }}>
              {['Name', 'Email', 'Phone', 'City', 'Type', 'Category', 'Total Donated', 'Actions'].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '14px 16px', color: '#888', fontWeight: '500', fontSize: '13px' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: '#888' }}>No donors yet</td></tr>
            ) : (
              filtered.map(donor => (
                <tr key={donor.id} style={{ borderBottom: '1px solid #f5f5f5' }}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: '600', color: '#0f4c81', cursor: 'pointer' }} onClick={() => setSelectedDonor(donor)}>
                      {donor.name}
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px', color: '#555', fontSize: '13px' }}>{donor.email}</td>
                  <td style={{ padding: '14px 16px', color: '#555' }}>{donor.phone}</td>
                  <td style={{ padding: '14px 16px', color: '#555' }}>{donor.city || '-'}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ background: '#fff8e1', color: '#f57f17', padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '500', textTransform: 'capitalize' }}>
                      {donor.donor_type || 'individual'}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ background: '#e8f4fd', color: '#0f4c81', padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '500', textTransform: 'capitalize' }}>
                      {donor.donor_category || 'indian'}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px', color: '#0f4c81', fontWeight: '600' }}>₹{Number(donor.total_donated || 0).toLocaleString()}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleEdit(donor)} style={{ padding: '6px 14px', background: '#fff8e1', color: '#f57f17', border: '1px solid #ffe082', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}>Edit</button>
                      <button onClick={() => handleDelete(donor.id)} style={{ padding: '6px 14px', background: '#fff0f0', color: '#e53935', border: '1px solid #ffcdd2', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Layout>
  )
}

export default Donors