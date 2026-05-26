import { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const API = import.meta.env.VITE_API_URL

const formatCurrency = (n) => {
  const num = parseFloat(n) || 0
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`
  return `₹${num.toLocaleString('en-IN')}`
}

const formatDate = (d) => {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const STATUS_COLORS = {
  completed: { bg: '#d1fae5', color: '#065f46' },
  pending: { bg: '#fef3c7', color: '#92400e' },
  failed: { bg: '#fee2e2', color: '#991b1b' },
}

export default function Dashboard() {
  const { token } = useAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)

  useEffect(() => {
    const fn = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await axios.get(`${API}/api/dashboard`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        setStats(res.data)
      } catch (err) {
        setError('Failed to load dashboard')
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [token])

  if (loading) return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: 16 }}>
        <div style={{ width: 48, height: 48, border: '4px solid #f0e0ea', borderTop: '4px solid #8B235E', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: '#aaa', fontSize: 14 }}>Loading dashboard...</p>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </Layout>
  )

  if (error) return (
    <Layout>
      <div style={{ textAlign: 'center', padding: 60, color: '#e74c3c' }}>
        <p style={{ fontSize: 40 }}>⚠️</p>
        <p style={{ fontWeight: 700 }}>{error}</p>
      </div>
    </Layout>
  )

  const d = stats.donations
  const c = stats.campaigns

  const STAT_CARDS = [
    { label: 'Total Raised', value: formatCurrency(d.total_raised), icon: '💰', color: '#8B235E', bg: '#f9f0f5', sub: `This month: ${formatCurrency(d.this_month)}` },
    { label: 'Total Donations', value: Number(d.total_donations).toLocaleString(), icon: '📋', color: '#1a56db', bg: '#eff6ff', sub: `${d.completed} completed` },
    { label: 'Total Donors', value: Number(stats.donors.total).toLocaleString(), icon: '👥', color: '#009270', bg: '#f0fdf8', sub: 'Unique donors' },
    { label: 'Active Campaigns', value: Number(c.active).toLocaleString(), icon: '🎯', color: '#e3700a', bg: '#fff7ed', sub: `${c.urgent} urgent` },
    { label: 'Volunteers', value: Number(stats.volunteers.total).toLocaleString(), icon: '🤝', color: '#7c3aed', bg: '#f5f3ff', sub: 'Registered' },
    { label: 'Children Helped', value: Number(stats.children.total).toLocaleString(), icon: '👶', color: '#0891b2', bg: '#ecfeff', sub: 'In our programs' },
  ]

  const s = {
    page: { padding: '16px' },
    header: { marginBottom: 28 },
    h1: { fontSize: isMobile ? 22 : 28, fontWeight: 800, color: '#1a1a2e', margin: 0 },
    sub: { color: '#aaa', fontSize: 13, marginTop: 4 },
    grid3: { display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3, 1fr)', gap: 16, marginBottom: 24 },
    grid2: { display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16, marginBottom: 24 },
    card: { background: '#fff', borderRadius: 16, padding: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' },
    cardTitle: { fontSize: 13, fontWeight: 800, color: '#1a1a2e', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 0.6 },
  }

  return (
    <Layout>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}} .bar-fill{transition:width 1s ease}`}</style>
      <div style={s.page}>

        {/* Header */}
        <div style={s.header}>
          <h1 style={s.h1}>Dashboard</h1>
          <p style={s.sub}>Welcome back! Here's what's happening with ChildSave.</p>
        </div>

        {/* ── Stat Cards ── */}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
          {STAT_CARDS.map(sc => (
            <div key={sc.label} style={{ ...s.card, borderLeft: `4px solid ${sc.color}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ fontSize: 11, fontWeight: 700, color: '#aaa', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 6 }}>{sc.label}</p>
                  <p style={{ fontSize: isMobile ? 22 : 28, fontWeight: 800, color: sc.color, margin: 0 }}>{sc.value}</p>
                  <p style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>{sc.sub}</p>
                </div>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: sc.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                  {sc.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Donation Status Row ── */}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
          {[
            { label: 'Completed', value: d.completed, color: '#065f46', bg: '#d1fae5', icon: '✅' },
            { label: 'Pending', value: d.pending, color: '#92400e', bg: '#fef3c7', icon: '⏳' },
            { label: 'Failed', value: d.failed, color: '#991b1b', bg: '#fee2e2', icon: '❌' },
          ].map(item => (
            <div key={item.label} style={{ ...s.card, display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: item.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                {item.icon}
              </div>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: '#aaa', textTransform: 'uppercase', letterSpacing: 0.6, margin: 0 }}>{item.label} Donations</p>
                <p style={{ fontSize: 24, fontWeight: 800, color: item.color, margin: '4px 0 0' }}>{Number(item.value).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>

        <div style={s.grid2}>
          {/* ── Recent Donations ── */}
          <div style={s.card}>
            <p style={s.cardTitle}>🕐 Recent Donations</p>
            {stats.recentDonations.length === 0 ? (
              <p style={{ color: '#aaa', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>No donations yet</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {stats.recentDonations.map((don, i) => {
                  const sc = STATUS_COLORS[don.status] || {}
                  return (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, borderBottom: i < stats.recentDonations.length - 1 ? '1px solid #f5f5f5' : 'none' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontWeight: 700, color: '#1a1a2e', fontSize: 13, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {don.donor_name || '—'}
                        </p>
                        <p style={{ color: '#aaa', fontSize: 11, margin: '2px 0 0' }}>{formatDate(don.donated_at)}</p>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 12 }}>
                        <p style={{ fontWeight: 800, color: '#8B235E', fontSize: 14, margin: 0 }}>
                          ₹{Number(don.amount).toLocaleString('en-IN')}
                        </p>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: sc.bg, color: sc.color }}>
                          {don.status}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* ── Top Campaigns ── */}
          <div style={s.card}>
            <p style={s.cardTitle}>🏆 Top Campaigns</p>
            {stats.topCampaigns.length === 0 ? (
              <p style={{ color: '#aaa', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>No campaigns yet</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {stats.topCampaigns.map((camp, i) => (
                  <div key={i}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <p style={{ fontWeight: 700, color: '#1a1a2e', fontSize: 13, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                        {camp.title}
                      </p>
                      <span style={{ fontWeight: 800, color: camp.color || '#8B235E', fontSize: 13, flexShrink: 0, marginLeft: 8 }}>
                        {camp.progress}%
                      </span>
                    </div>
                    <div style={{ background: '#f0f0f0', borderRadius: 10, height: 7, overflow: 'hidden' }}>
                      <div className="bar-fill" style={{ height: '100%', width: `${camp.progress}%`, background: camp.color || '#8B235E', borderRadius: 10 }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                      <span style={{ fontSize: 11, color: '#aaa' }}>{formatCurrency(camp.raised_amount)} raised</span>
                      <span style={{ fontSize: 11, color: '#aaa' }}>Goal: {formatCurrency(camp.goal_amount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Monthly Bar Chart ── */}
        <div style={s.card}>
          <p style={s.cardTitle}>📈 Monthly Donations (Last 6 Months)</p>
          {stats.monthlyDonations.length === 0 ? (
            <p style={{ color: '#aaa', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>No data yet</p>
          ) : (() => {
            const max = Math.max(...stats.monthlyDonations.map(m => parseFloat(m.amount)))
            return (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: isMobile ? 8 : 16, height: 160, paddingTop: 16 }}>
                {stats.monthlyDonations.map((m, i) => {
                  const pct = max > 0 ? (parseFloat(m.amount) / max) * 100 : 0
                  return (
                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 10, color: '#8B235E', fontWeight: 700 }}>{formatCurrency(m.amount)}</span>
                      <div style={{ width: '100%', background: '#f0f0f0', borderRadius: 8, height: 100, display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
                        <div className="bar-fill" style={{ width: '100%', height: `${pct}%`, background: 'linear-gradient(to top, #8B235E, #c4547e)', borderRadius: 8, minHeight: 4 }} />
                      </div>
                      <span style={{ fontSize: 11, color: '#aaa', fontWeight: 600 }}>{m.month}</span>
                      <span style={{ fontSize: 10, color: '#ccc' }}>{m.count} don.</span>
                    </div>
                  )
                })}
              </div>
            )
          })()}
        </div>

      </div>
    </Layout>
  )
}