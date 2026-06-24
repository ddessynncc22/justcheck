import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { tenantAPI, systemAPI, billingAPI } from '../../api/axios';
import Sidebar from '../../components/common/Sidebar';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [health, setHealth] = useState(null);
  const [billingStats, setBillingStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      tenantAPI.getAnalytics(),
      systemAPI.getHealth(),
      billingAPI.getAdminBillingStats().catch(() => ({ data: { data: null } })),
    ])
      .then(([anaRes, healthRes, billingRes]) => {
        setAnalytics(anaRes.data.data);
        setHealth(healthRes.data.data);
        setBillingStats(billingRes.data.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar">
          <div>
            <h2>Admin Dashboard</h2>
            <p className="text-muted text-sm mt-2">System overview and analytics</p>
          </div>
          <div className="flex-center gap-12">
            <span className="text-sm text-muted">{user?.name}</span>
            <button onClick={logout} className="btn btn-outline btn-sm">Logout</button>
          </div>
        </div>
        <div className="page-content">
          <div className="section-title">Tenants Overview</div>
          <div className="grid grid-4 mb-20">
            <div className="card stat-card">
              <div className="stat-icon" style={{ background: 'var(--primary-light)' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><path d="M8 21h8"/><path d="M12 17v4"/></svg>
              </div>
              <div className="stat-value">{analytics?.totalTenants || 0}</div>
              <div className="stat-label">Total Tenants</div>
            </div>
            <div className="card stat-card">
              <div className="stat-icon" style={{ background: 'var(--success-light)' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              </div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>{analytics?.activeTenants || 0}</div>
              <div className="stat-label">Active</div>
            </div>
            <div className="card stat-card">
              <div className="stat-icon" style={{ background: 'var(--warning-light)' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
              <div className="stat-value" style={{ color: 'var(--warning)' }}>{analytics?.trialTenants || 0}</div>
              <div className="stat-label">Trial</div>
            </div>
            <div className="card stat-card">
              <div className="stat-icon" style={{ background: 'var(--danger-light)' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              </div>
              <div className="stat-value" style={{ color: 'var(--danger)' }}>{analytics?.suspendedTenants || 0}</div>
              <div className="stat-label">Suspended</div>
            </div>
          </div>

          {billingStats && (
            <>
              <div className="section-title">Billing Overview</div>
              <div className="grid grid-4 mb-20">
                <div className="card stat-card">
                  <div className="stat-icon" style={{ background: 'var(--success-light)' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
                  </div>
                  <div className="stat-value">{billingStats.activeSubscriptions || 0}</div>
                  <div className="stat-label">Active Subscriptions</div>
                </div>
                <div className="card stat-card">
                  <div className="stat-icon" style={{ background: 'var(--warning-light)' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  </div>
                  <div className="stat-value" style={{ color: 'var(--warning)' }}>{billingStats.trialing || 0}</div>
                  <div className="stat-label">Trialing</div>
                </div>
                <div className="card stat-card">
                  <div className="stat-icon" style={{ background: 'var(--danger-light)' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  </div>
                  <div className="stat-value" style={{ color: 'var(--danger)' }}>{billingStats.pastDue || 0}</div>
                  <div className="stat-label">Past Due</div>
                </div>
                <div className="card stat-card">
                  <div className="stat-icon" style={{ background: 'var(--info-light)' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--info)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                  </div>
                  <div className="stat-value" style={{ color: 'var(--info)' }}>Rs. {billingStats.estimatedMonthlyRevenue?.toLocaleString() || 0}</div>
                  <div className="stat-label">Estimated Monthly Revenue</div>
                </div>
              </div>
            </>
          )}

          <div className="grid grid-2 mb-20">
            <div className="card">
              <div className="flex-between" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-light)' }}>
                <h3 className="font-semibold">Recent Tenants</h3>
                <Link to="/admin/tenants" className="text-sm font-medium" style={{ color: 'var(--primary)' }}>View All</Link>
              </div>
              {analytics?.recentTenants?.length === 0 ? (
                <div className="empty-state"><p>No tenants registered yet.</p></div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Cafe</th><th>Subdomain</th><th>Status</th><th>Joined</th></tr></thead>
                    <tbody>{analytics?.recentTenants?.map(t => (
                      <tr key={t._id}>
                        <td className="font-medium">{t.name}</td>
                        <td className="text-muted">{t.subdomain}.cafesaas.com</td>
                        <td><span className={`badge badge-${t.status === 'active' ? 'success' : t.status === 'trial' ? 'info' : 'danger'}`}>{t.status}</span></td>
                        <td className="text-sm text-muted">{new Date(t.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card">
              <div className="flex-between" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-light)' }}>
                <h3 className="font-semibold">Recent Subscriptions</h3>
              </div>
              {billingStats?.recentSubscriptions?.length === 0 ? (
                <div className="empty-state"><p>No subscriptions yet.</p></div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Tenant</th><th>Plan</th><th>Status</th></tr></thead>
                    <tbody>{billingStats?.recentSubscriptions?.map(s => (
                      <tr key={s._id}>
                        <td className="font-medium">{s.tenant?.name || '-'}</td>
                        <td>{s.plan?.name || '-'}</td>
                        <td><span className={`badge badge-${s.status === 'active' ? 'success' : s.status === 'trialing' ? 'info' : s.status === 'past_due' ? 'warning' : 'danger'}`}>{s.status}</span></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="section-title">System Health</div>
          <div className="card">
            {health && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, padding: 4 }}>
                {[
                  { label: 'Status', value: health.status, badge: health.status === 'healthy' ? 'success' : 'danger' },
                  { label: 'Database', value: health.database, badge: health.database === 'connected' ? 'success' : 'danger' },
                  { label: 'Uptime', value: health.uptime },
                  { label: 'Memory', value: `${health.memory?.usagePercent}% used` },
                  { label: 'CPU Cores', value: health.cpu },
                  { label: "Today's Orders", value: health.stats?.todayOrders },
                ].map((item, i) => (
                  <div key={i} className="card" style={{ padding: '14px 16px', boxShadow: 'var(--shadow-sm)' }}>
                    <div className="text-sm text-muted mb-4">{item.label}</div>
                    {item.badge ? (
                      <span className={`badge badge-${item.badge}`}>{item.value}</span>
                    ) : (
                      <div className="font-semibold">{item.value}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
