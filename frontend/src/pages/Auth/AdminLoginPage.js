import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'react-toastify';

const AdminLoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { superAdminLogin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await superAdminLogin(email, password);
      toast.success('Welcome Admin');
      navigate('/admin/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="flex-center" style={{ minHeight: '100vh', background: '#0f172a', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div className="text-center" style={{ marginBottom: 28 }}>
          <div className="flex-center" style={{ justifyContent: 'center', marginBottom: 20 }}>
            <div style={{ width: 64, height: 64, borderRadius: 'var(--radius-lg)', background: 'linear-gradient(135deg, var(--primary), #4338ca)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: 'white' }}>
              🛡️
            </div>
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: 'white' }}>Super Admin</div>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 4 }}>Authorized personnel only</p>
        </div>
        <form onSubmit={handleSubmit} style={{ background: '#1e293b', padding: 32, borderRadius: 'var(--radius-lg)', border: '1px solid rgba(255,255,255,0.06)', boxShadow: '0 4px 24px rgba(0,0,0,0.3)' }}>
          <div className="form-group">
            <label style={{ color: 'var(--text-muted)', fontSize: 13, fontWeight: 500, marginBottom: 6, display: 'block' }}>Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@cafesaas.com"
              required
              style={{ width: '100%', padding: '10px 14px', fontSize: 14, background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 'var(--radius)', color: 'white', outline: 'none', transition: 'all var(--transition)' }}
              className="admin-input"
            />
          </div>
          <div className="form-group">
            <label style={{ color: 'var(--text-muted)', fontSize: 13, fontWeight: 500, marginBottom: 6, display: 'block' }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              style={{ width: '100%', padding: '10px 14px', fontSize: 14, background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 'var(--radius)', color: 'white', outline: 'none', transition: 'all var(--transition)' }}
              className="admin-input"
            />
          </div>
          <button type="submit" disabled={loading} className="btn" style={{ width: '100%', justifyContent: 'center', padding: 12, background: 'var(--primary)', color: 'white', borderRadius: 'var(--radius)', fontWeight: 500, fontSize: 14 }}>
            {loading ? <span className="spinner spinner-sm" /> : 'Sign In'}
          </button>
        </form>
        <div className="text-center" style={{ marginTop: 20, fontSize: 14 }}>
          <Link to="/login" style={{ color: 'var(--primary)', fontSize: 13 }}>Back to cafe login</Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
