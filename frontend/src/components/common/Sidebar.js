import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Icon from './Icons';

const roleNav = {
  owner: [
    { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/pos', label: 'POS', icon: 'pos' },
    { path: '/orders', label: 'Orders', icon: 'orders' },
    { path: '/tables', label: 'Tables', icon: 'tables' },
    { path: '/menu', label: 'Menu', icon: 'menu' },
    { path: '/inventory', label: 'Inventory', icon: 'inventory' },
    { path: '/staff', label: 'Staff', icon: 'staff' },
    { path: '/customers', label: 'Customers', icon: 'customers' },
    { path: '/reports', label: 'Reports', icon: 'reports' },
    { path: '/billing', label: 'Billing', icon: 'billing' },
    { path: '/branches', label: 'Branches', icon: 'branches' },
    { path: '/settings', label: 'Settings', icon: 'settings' },
    { path: '/support', label: 'Support', icon: 'support' },
  ],
  manager: [
    { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/pos', label: 'POS', icon: 'pos' },
    { path: '/orders', label: 'Orders', icon: 'orders' },
    { path: '/tables', label: 'Tables', icon: 'tables' },
    { path: '/menu', label: 'Menu', icon: 'menu' },
    { path: '/inventory', label: 'Inventory', icon: 'inventory' },
    { path: '/staff', label: 'Staff', icon: 'staff' },
    { path: '/customers', label: 'Customers', icon: 'customers' },
    { path: '/reports', label: 'Reports', icon: 'reports' },
    { path: '/branches', label: 'Branches', icon: 'branches' },
    { path: '/settings', label: 'Settings', icon: 'settings' },
    { path: '/support', label: 'Support', icon: 'support' },
  ],
  cashier: [
    { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/pos', label: 'POS', icon: 'pos' },
    { path: '/orders', label: 'Orders', icon: 'orders' },
    { path: '/tables', label: 'Tables', icon: 'tables' },
    { path: '/menu', label: 'Menu', icon: 'menu' },
    { path: '/inventory', label: 'Inventory', icon: 'inventory' },
    { path: '/customers', label: 'Customers', icon: 'customers' },
    { path: '/reports', label: 'Reports', icon: 'reports' },
    { path: '/support', label: 'Support', icon: 'support' },
  ],
  waiter: [
    { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/orders', label: 'Orders', icon: 'orders' },
    { path: '/tables', label: 'Tables', icon: 'tables' },
    { path: '/support', label: 'Support', icon: 'support' },
  ],
};

const adminNavItems = [
  { path: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { path: '/admin/tenants', label: 'Tenants', icon: 'tenants' },
  { path: '/admin/plans', label: 'Plans', icon: 'plans' },
  { path: '/support', label: 'Support', icon: 'support' },
];

const Sidebar = () => {
  const { user, logout } = useAuth();
  const isSuperAdmin = user?.role === 'superadmin';
  const items = isSuperAdmin ? adminNavItems : (roleNav[user?.role] || roleNav.owner);

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo">
          <Icon name={isSuperAdmin ? 'zap' : 'cafe'} size={24} />
          <span>{isSuperAdmin ? 'CafeSaaS' : user?.tenant?.name || 'Cafe'}</span>
        </div>
        <div className="sidebar-subtitle">{isSuperAdmin ? 'Super Admin' : user?.role || 'User'}</div>
      </div>
      <div className="sidebar-divider" />
      <nav className="sidebar-nav">
        {items.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-icon"><Icon name={item.icon} /></span>
            <span className="sidebar-label">{item.label}</span>
            <span className="sidebar-indicator" />
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-divider" />
      <div className="sidebar-footer">
        <button onClick={logout} className="sidebar-link sidebar-logout">
          <span className="sidebar-icon"><Icon name="logout" /></span>
          <span className="sidebar-label">Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
