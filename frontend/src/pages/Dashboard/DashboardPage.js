import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { reportAPI, orderAPI } from '../../api/axios';
import Sidebar from '../../components/common/Sidebar';
import Icon from '../../components/common/Icons';

const roleLabels = {
  owner: 'Owner',
  manager: 'Manager',
  cashier: 'Cashier',
  waiter: 'Waiter',
};

const allQuickActions = {
  owner: [
    { label: 'New Order', path: '/pos', icon: 'pos', color: '#6366f1', bg: '#eef2ff' },
    { label: 'Manage Menu', path: '/menu', icon: 'menu', color: '#10b981', bg: '#ecfdf5' },
    { label: 'View Reports', path: '/reports', icon: 'reports', color: '#f59e0b', bg: '#fffbeb' },
    { label: 'Inventory', path: '/inventory', icon: 'inventory', color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Tables', path: '/tables', icon: 'tables', color: '#8b5cf6', bg: '#f5f3ff' },
    { label: 'Staff', path: '/staff', icon: 'staff', color: '#ec4899', bg: '#fdf2f8' },
  ],
  manager: [
    { label: 'New Order', path: '/pos', icon: 'pos', color: '#6366f1', bg: '#eef2ff' },
    { label: 'Manage Menu', path: '/menu', icon: 'menu', color: '#10b981', bg: '#ecfdf5' },
    { label: 'View Reports', path: '/reports', icon: 'reports', color: '#f59e0b', bg: '#fffbeb' },
    { label: 'Inventory', path: '/inventory', icon: 'inventory', color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Tables', path: '/tables', icon: 'tables', color: '#8b5cf6', bg: '#f5f3ff' },
    { label: 'Staff', path: '/staff', icon: 'staff', color: '#ec4899', bg: '#fdf2f8' },
  ],
  cashier: [
    { label: 'New Order', path: '/pos', icon: 'pos', color: '#6366f1', bg: '#eef2ff' },
    { label: 'Menu', path: '/menu', icon: 'menu', color: '#10b981', bg: '#ecfdf5' },
    { label: 'Inventory', path: '/inventory', icon: 'inventory', color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Reports', path: '/reports', icon: 'reports', color: '#f59e0b', bg: '#fffbeb' },
    { label: 'Tables', path: '/tables', icon: 'tables', color: '#8b5cf6', bg: '#f5f3ff' },
  ],
  waiter: [
    { label: 'Take Order', path: '/tables', icon: 'pos', color: '#6366f1', bg: '#eef2ff' },
    { label: 'View Tables', path: '/tables', icon: 'tables', color: '#8b5cf6', bg: '#f5f3ff' },
  ],
};

const statusColors = { completed: 'success', pending: 'warning', preparing: 'info', ready: 'info', served: 'success', cancelled: 'danger' };

const roleBadge = { owner: 'info', manager: 'success', cashier: 'default', waiter: 'info' };

const DashboardPage = () => {
  const { user, logout } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [summaryRes, ordersRes] = await Promise.all([
          reportAPI.getDashboard(),
          orderAPI.getOrders({ limit: 5 }),
        ]);
        setSummary(summaryRes.data.data);
        setRecentOrders(ordersRes.data.data);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetchData();
  }, []);

  if (loading) return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="spinner" />
      </main>
    </div>
  );

  const actions = allQuickActions[user?.role] || allQuickActions.owner;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar">
          <div>
            <h2>{greeting}, {user?.name?.split(' ')[0] || 'there'}</h2>
            <p className="text-sm text-muted mt-4">Here's what's happening at your cafe today.</p>
          </div>
          <div className="flex-center gap-16">
            <span className="text-sm text-muted">{user?.email}</span>
            <span className={`badge badge-${roleBadge[user?.role] || 'default'}`}>
              {roleLabels[user?.role] || user?.role}
            </span>
            <button onClick={logout} className="btn btn-outline btn-sm">Logout</button>
          </div>
        </div>

        <div className="page-content">
          <div className="section">
            <h3 className="section-title">Quick Actions</h3>
            <div className="grid grid-3">
              {actions.map((action, i) => (
                <Link
                  key={i}
                  to={action.path}
                  className="card"
                  style={{
                    padding: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    textDecoration: 'none',
                    cursor: 'pointer',
                    transition: 'all var(--transition)',
                    border: '1px solid var(--border)',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; e.currentTarget.style.borderColor = action.color; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; e.currentTarget.style.borderColor = 'var(--border)'; }}
                >
                  <div style={{
                    width: 44, height: 44, borderRadius: 'var(--radius-md)',
                    background: action.bg, color: action.color,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <Icon name={action.icon} size={20} />
                  </div>
                  <div>
                    <div className="font-medium" style={{ color: 'var(--text)', fontSize: 14 }}>{action.label}</div>
                    <div className="text-xs text-muted mt-4">Navigate to {action.label.toLowerCase()}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="section">
            <h3 className="section-title">Overview</h3>
            <div className="grid grid-4">
              <div className="card stat-card">
                <div className="stat-icon" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>
                  <Icon name="revenue" size={22} />
                </div>
                <div className="stat-value">Rs. {summary?.todayRevenue?.toLocaleString() || 0}</div>
                <div className="stat-label">Today's Revenue</div>
                {summary?.todayRevenue > 0 && <div className="stat-trend up">{summary?.todayOrders || 0} orders today</div>}
              </div>
              <div className="card stat-card">
                <div className="stat-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}>
                  <Icon name="orders" size={22} />
                </div>
                <div className="stat-value">{summary?.todayOrders || 0}</div>
                <div className="stat-label">Today's Orders</div>
                {summary?.activeOrders > 0 && <div className="stat-trend" style={{ color: 'var(--warning)' }}>{summary.activeOrders} active</div>}
              </div>
              <div className="card stat-card">
                <div className="stat-icon" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}>
                  <Icon name="occupancy" size={22} />
                </div>
                <div className="stat-value">{summary?.tableOccupancy || 0}%</div>
                <div className="stat-label">Table Occupancy</div>
                <div className="stat-trend up">{summary?.totalCustomers || 0} total customers</div>
              </div>
              <div className="card stat-card">
                <div className="stat-icon" style={{
                  background: summary?.lowStockAlerts > 0 ? 'var(--danger-light)' : 'var(--success-light)',
                  color: summary?.lowStockAlerts > 0 ? 'var(--danger)' : 'var(--success)',
                }}>
                  <Icon name="alert" size={22} />
                </div>
                <div className="stat-value" style={{ color: summary?.lowStockAlerts > 0 ? 'var(--danger)' : 'var(--success)' }}>
                  {summary?.lowStockAlerts || 0}
                </div>
                <div className="stat-label">Low Stock Alerts</div>
                {summary?.lowStockAlerts > 0 && <div className="stat-trend down">Needs attention</div>}
              </div>
            </div>
          </div>

          <div className="section">
            <div className="flex-between mb-16">
              <h3 className="section-title" style={{ marginBottom: 0 }}>Recent Orders</h3>
              {recentOrders.length > 0 && (
                <Link to="/pos" className="text-sm font-medium" style={{ color: 'var(--primary)' }}>View All</Link>
              )}
            </div>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {recentOrders.length === 0 ? (
                <div className="empty-state">
                  <div style={{ fontSize: 40, marginBottom: 16, opacity: 0.3, color: 'var(--text-muted)' }}>
                    <Icon name="orders" size={40} />
                  </div>
                  <h3>No orders yet</h3>
                  <p className="text-sm text-muted mt-8">Start taking orders from the POS.</p>
                  <Link to="/pos" className="btn btn-primary btn-sm mt-16">New Order</Link>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Type</th>
                        <th>Items</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentOrders.map(order => (
                        <tr key={order._id}>
                          <td className="font-medium">{order.orderNumber}</td>
                          <td style={{ textTransform: 'capitalize' }}>{order.type}</td>
                          <td>{order.items?.length || 0}</td>
                          <td className="font-semibold">Rs. {order.totalAmount?.toLocaleString()}</td>
                          <td><span className={`badge badge-${statusColors[order.status] || 'default'}`}>{order.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DashboardPage;
