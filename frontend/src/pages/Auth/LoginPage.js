import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'react-toastify';
import LeadFormModal from '../../components/LeadFormModal';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subdomain) return toast.error('Please enter your cafe subdomain');
    setLoading(true);
    try {
      await login(email, password, subdomain);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex' }}>
      <div className="flex-center" style={{ flex: 1, background: 'linear-gradient(135deg, var(--primary-dark) 0%, var(--primary) 50%, #4338ca 100%)', padding: 48 }}>
        <div style={{ maxWidth: 380, color: 'white', textAlign: 'center' }}>
          <div style={{ width: 72, height: 72, borderRadius: 'var(--radius-lg)', background: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, margin: '0 auto 24px' }}>
            ☕
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 700, marginBottom: 12 }}>Manage your cafe from anywhere</h2>
          <p style={{ opacity: 0.8, lineHeight: 1.7, fontSize: 15 }}>POS, inventory, staff, reporting — all in one platform built for Nepali cafes.</p>
        </div>
      </div>
      <div className="flex-center" style={{ flex: 1, background: 'var(--bg)', justifyContent: 'center', padding: 24 }}>
        <div style={{ width: '100%', maxWidth: 400 }}>
          <div className="text-center" style={{ marginBottom: 32 }}>
            <Link to="/" className="font-bold" style={{ fontSize: 24, color: 'var(--text)', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              CafeSaaS
            </Link>
            <h2 style={{ fontSize: 22, fontWeight: 700, marginTop: 24, marginBottom: 4, color: 'var(--text)' }}>Welcome Back</h2>
            <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Sign in to your cafe dashboard</p>
          </div>
          <form onSubmit={handleSubmit} className="card" style={{ padding: 32, border: '1px solid var(--border)' }}>
            <div className="form-group">
              <label>Cafe Subdomain</label>
              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden', transition: 'all var(--transition)' }}>
                <input
                  type="text"
                  value={subdomain}
                  onChange={e => setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  placeholder="your-cafe"
                  required
                  style={{ flex: 1, padding: '10px 14px', border: 'none', outline: 'none', fontSize: 14 }}
                />
                <span style={{ padding: '10px 14px', background: 'var(--bg)', color: 'var(--text-muted)', fontSize: 13, borderLeft: '1px solid var(--border)', whiteSpace: 'nowrap' }}>.cafesaas.com</span>
              </div>
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required />
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 12 }}>
              {loading ? <span className="spinner spinner-sm" /> : 'Sign In'}
            </button>
          </form>
          <div className="text-center" style={{ marginTop: 24, fontSize: 14, color: 'var(--text-muted)' }}>
            <Link to="/admin/login" style={{ fontSize: 13 }}>Admin Login</Link>
            <span style={{ margin: '0 12px', opacity: 0.3 }}>|</span>
            <button onClick={() => setShowLeadModal(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: 'var(--primary)', fontWeight: 600 }}>
              Don't have an account? Contact us
            </button>
          </div>
        </div>
      </div>
      <LeadFormModal show={showLeadModal} onClose={() => setShowLeadModal(false)} />
    </div>
  );
};

export default LoginPage;
