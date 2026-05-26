import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

const MAROON = '#7B1F5E'
const GREEN  = '#1A7A4A'
const CREAM  = '#FAF7F2'
const DIVIDER = '#E0D8D0'
const TEXT   = '#1C1C1C'
const MUTED  = '#7A7470'

const EyeIcon = ({ open }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {open ? (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </>
    ) : (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
      </>
    )}
  </svg>
)

const Login = () => {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [showPass, setShowPass] = useState(false)
  const { login }  = useAuth()
  const navigate   = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/auth/login`, { email, password })      
login(res.data.token, res.data.user)
      navigate('/')
    } catch (err) {
      setError('Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .login-root {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: ${CREAM};
          padding: 1.5rem;
          font-family: 'Arial', sans-serif;
        }

        .login-card {
          width: 100%;
          max-width: 400px;
          background: #fff;
          border-top: 4px solid ${MAROON};
          padding: clamp(2rem, 5vw, 2.8rem);
        }

        .login-input {
          width: 100%;
          padding: 0.72rem 1rem;
          border: 1.5px solid ${DIVIDER};
          background: #fff;
          font-size: 0.9rem;
          font-family: 'Arial', sans-serif;
          color: ${TEXT};
          outline: none;
          transition: border-color 0.15s;
          border-radius: 0;
          -webkit-appearance: none;
        }
        .login-input::placeholder { color: #C0B8B4; }
        .login-input:focus { border-color: ${MAROON}; }

        .login-btn {
          width: 100%;
          padding: 0.8rem;
          background: ${MAROON};
          color: #fff;
          border: none;
          font-size: 0.82rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          font-family: 'Arial', sans-serif;
          cursor: pointer;
          transition: background 0.18s;
          border-radius: 0;
        }
        .login-btn:hover:not(:disabled) { background: ${GREEN}; }
        .login-btn:disabled { opacity: 0.55; cursor: not-allowed; }

        .eye-btn {
          position: absolute;
          right: 10px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: ${MUTED};
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 4px;
          transition: color 0.15s;
          border-radius: 0;
        }
        .eye-btn:hover { color: ${MAROON}; }
      `}</style>

      <div className="login-root">
        <div className="login-card">

          {/* Header */}
          <div style={{ marginBottom: '2rem' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '1rem',
            }}>
              <div style={{
                width: '28px', height: '28px',
                background: MAROON,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                  <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/>
                </svg>
              </div>
              <span style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: MUTED,
              }}>
                ChildSave Admin
              </span>
            </div>

            <h1 style={{
              fontSize: 'clamp(1.3rem, 3vw, 1.7rem)',
              fontWeight: 800,
              color: TEXT,
              fontFamily: "'Georgia', serif",
              lineHeight: 1.2,
            }}>
              Sign in to continue
            </h1>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              borderLeft: `3px solid #C0264A`,
              background: '#FFF5F5',
              padding: '0.65rem 0.9rem',
              marginBottom: '1.2rem',
            }}>
              <p style={{ fontSize: '0.82rem', color: '#C0264A', fontWeight: 600 }}>
                {error}
              </p>
            </div>
          )}

          <form onSubmit={handleLogin} autoComplete="off">
            {/* Honeypot — stops browser autofill */}
            <input type="text"     style={{ display: 'none' }} aria-hidden="true" readOnly />
            <input type="password" style={{ display: 'none' }} aria-hidden="true" readOnly />

            {/* Email */}
            <div style={{ marginBottom: '1.1rem' }}>
              <label style={{
                display: 'block',
                fontSize: '0.68rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.14em',
                color: MUTED,
                marginBottom: '0.4rem',
              }}>
                Email Address
              </label>
              <input
                className="login-input"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@childsave.in"
                required
                autoComplete="off"
                name="admin-email"
              />
            </div>

            {/* Password */}
            <div style={{ marginBottom: '1.6rem' }}>
              <label style={{
                display: 'block',
                fontSize: '0.68rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.14em',
                color: MUTED,
                marginBottom: '0.4rem',
              }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  className="login-input"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                  name="admin-password"
                  style={{ paddingRight: '2.6rem' }}
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPass(p => !p)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon open={showPass} />
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="login-btn">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Footer */}
          <p style={{
            marginTop: '1.2rem',
            fontSize: '0.72rem',
            color: MUTED,
            textAlign: 'center',
            lineHeight: 1.6,
            borderTop: `1px solid ${DIVIDER}`,
            paddingTop: '1rem',
          }}>
            Restricted to authorised ChildSave administrators only.
          </p>

        </div>
      </div>
    </>
  )
}

export default Login