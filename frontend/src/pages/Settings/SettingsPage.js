import React, { useState, useEffect } from 'react';
import { settingsAPI, authAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';

const SettingsPage = () => {
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [notifications, setNotifications] = useState({ lowStock: true, dailySummary: true, billingAlerts: true, newOrder: true });
  const [printer, setPrinter] = useState({ enabled: false, type: 'thermal', ipAddress: '', port: 9100 });
  const [twoFA, setTwoFA] = useState({ enabled: false, qrCode: '', secret: '', code: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      settingsAPI.getSettings(),
      settingsAPI.getAuditLogs({ limit: 20 }),
      settingsAPI.getNotifications().catch(() => ({ data: { data: {} } })),
      settingsAPI.getPrivacy().catch(() => ({ data: { data: { twoFactorEnabled: false } } })),
    ])
      .then(([settingsRes, auditRes, notifRes, privacyRes]) => {
        setSettings(settingsRes.data.data);
        setAuditLogs(auditRes.data.data);
        setNotifications({ lowStock: true, dailySummary: true, billingAlerts: true, newOrder: true, ...notifRes.data.data });
        setTwoFA(prev => ({ ...prev, enabled: privacyRes.data.data.twoFactorEnabled }));
        if (settingsRes.data.data.printerConfig) setPrinter(settingsRes.data.data.printerConfig);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSaveGeneral = async () => {
    try {
      await settingsAPI.updateSettings({
        name: settings.name, vatNumber: settings.vatNumber, currency: settings.currency,
        taxRate: settings.taxRate, timezone: settings.timezone, contactEmail: settings.contactEmail,
        contactPhone: settings.contactPhone, receiptFooter: settings.receiptFooter,
        printerConfig: printer, address: settings.address,
      });
      toast.success('Settings saved');
    } catch (err) { toast.error('Failed to save'); }
  };

  const handleChangePassword = async () => {
    try { await authAPI.changePassword(passwordForm); toast.success('Password changed'); setPasswordForm({ currentPassword: '', newPassword: '' }); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleSaveNotifications = async () => {
    try { await settingsAPI.updateNotifications(notifications); toast.success('Notification preferences saved'); }
    catch (err) { toast.error('Failed to save'); }
  };

  const handleSetup2FA = async () => {
    try {
      if (!twoFA.enabled) {
        const res = await authAPI.setup2FA();
        setTwoFA({ ...twoFA, qrCode: res.data.data.qrCode, secret: res.data.data.secret, awaitingVerification: true });
      } else {
        await authAPI.disable2FA();
        setTwoFA({ enabled: false, qrCode: '', secret: '', code: '' });
        toast.success('2FA disabled');
      }
    } catch (err) { toast.error('Failed to setup 2FA'); }
  };

  const handleVerify2FA = async () => {
    try {
      await authAPI.verify2FA({ code: twoFA.code, secret: twoFA.secret });
      setTwoFA({ ...twoFA, enabled: true, awaitingVerification: false, qrCode: '', secret: '' });
      toast.success('2FA enabled successfully');
    } catch (err) { toast.error('Invalid code'); }
  };

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar"><h2>Settings</h2></div>
        <div className="page-content">
          <div className="tabs">
            {['general', 'printer', 'notifications', 'security', 'audit'].map(tab => (
              <button key={tab} className={`tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
                {tab === 'general' ? 'General' : tab === 'printer' ? 'Printer' : tab === 'notifications' ? 'Notifications' : tab === 'security' ? 'Security' : 'Audit Logs'}
              </button>
            ))}
          </div>

          {activeTab === 'general' && settings && (
            <div className="card">
              <h3 className="section-title">General Settings</h3>
              <div className="grid grid-2">
                <div className="form-group">
                  <label>Cafe Name</label>
                  <input value={settings.name || ''} onChange={e => setSettings({...settings, name: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>VAT Number</label>
                  <input value={settings.vatNumber || ''} onChange={e => setSettings({...settings, vatNumber: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Currency</label>
                  <select value={settings.currency} onChange={e => setSettings({...settings, currency: e.target.value})}>
                    <option value="NPR">NPR - Nepalese Rupee</option>
                    <option value="USD">USD</option>
                    <option value="INR">INR</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Tax Rate (%)</label>
                  <input type="number" value={settings.taxRate} onChange={e => setSettings({...settings, taxRate: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label>Timezone</label>
                  <select value={settings.timezone} onChange={e => setSettings({...settings, timezone: e.target.value})}>
                    <option value="Asia/Kathmandu">Asia/Kathmandu</option>
                    <option value="Asia/Kolkata">Asia/Kolkata</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Contact Email</label>
                  <input type="email" value={settings.contactEmail || ''} onChange={e => setSettings({...settings, contactEmail: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Contact Phone</label>
                  <input value={settings.contactPhone || ''} onChange={e => setSettings({...settings, contactPhone: e.target.value})} />
                </div>
              </div>
              <h4 className="section-title" style={{ marginTop: 20, fontSize: 14 }}>Address</h4>
              <div className="grid grid-2">
                <div className="form-group">
                  <label>Street</label>
                  <input value={settings.address?.street || ''} onChange={e => setSettings({...settings, address: { ...settings.address, street: e.target.value }})} placeholder="Street address" />
                </div>
                <div className="form-group">
                  <label>City</label>
                  <input value={settings.address?.city || ''} onChange={e => setSettings({...settings, address: { ...settings.address, city: e.target.value }})} placeholder="City" />
                </div>
                <div className="form-group">
                  <label>State</label>
                  <input value={settings.address?.state || ''} onChange={e => setSettings({...settings, address: { ...settings.address, state: e.target.value }})} placeholder="State" />
                </div>
                <div className="form-group">
                  <label>Zip Code</label>
                  <input value={settings.address?.zip || ''} onChange={e => setSettings({...settings, address: { ...settings.address, zip: e.target.value }})} placeholder="Zip code" />
                </div>
              </div>
              <div className="form-group" style={{ marginTop: 16 }}>
                <label>Receipt Footer</label>
                <textarea value={settings.receiptFooter || ''} onChange={e => setSettings({...settings, receiptFooter: e.target.value})} rows={3} placeholder="Thank you for visiting!" />
              </div>
              <button className="btn btn-primary mt-16" onClick={handleSaveGeneral}>Save Settings</button>
            </div>
          )}

          {activeTab === 'printer' && (
            <div className="card" style={{ maxWidth: 560 }}>
              <h3 className="section-title">Printer Configuration</h3>
              <div className="form-group">
                <label className="checkbox-label">
                  <input type="checkbox" checked={printer.enabled} onChange={e => setPrinter({...printer, enabled: e.target.checked})} />
                  Enable Printer
                </label>
              </div>
              {printer.enabled && (
                <>
                  <div className="form-group">
                    <label>Printer Type</label>
                    <select value={printer.type} onChange={e => setPrinter({...printer, type: e.target.value})}>
                      <option value="thermal">Thermal</option>
                      <option value="usb">USB</option>
                      <option value="network">Network</option>
                    </select>
                  </div>
                  <div className="grid grid-2">
                    <div className="form-group">
                      <label>IP Address</label>
                      <input value={printer.ipAddress || ''} onChange={e => setPrinter({...printer, ipAddress: e.target.value})} placeholder="192.168.1.100" />
                    </div>
                    <div className="form-group">
                      <label>Port</label>
                      <input type="number" value={printer.port} onChange={e => setPrinter({...printer, port: Number(e.target.value)})} placeholder="9100" />
                    </div>
                  </div>
                </>
              )}
              <button className="btn btn-primary mt-16" onClick={handleSaveGeneral}>Save Printer Settings</button>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="card" style={{ maxWidth: 560 }}>
              <h3 className="section-title">Notification Preferences</h3>
              {['lowStock', 'dailySummary', 'billingAlerts', 'newOrder'].map(key => (
                <div key={key} className="form-group">
                  <label className="checkbox-label">
                    <input type="checkbox" checked={notifications[key]} onChange={e => setNotifications({...notifications, [key]: e.target.checked})} />
                    {key === 'lowStock' ? 'Low Stock Alerts' : key === 'dailySummary' ? 'Daily Summary Report' : key === 'billingAlerts' ? 'Billing & Invoice Alerts' : 'New Order Notifications'}
                  </label>
                </div>
              ))}
              <button className="btn btn-primary mt-16" onClick={handleSaveNotifications}>Save Preferences</button>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="grid grid-2">
              <div className="card">
                <h3 className="section-title">Change Password</h3>
                <div className="form-group">
                  <label>Current Password</label>
                  <input type="password" value={passwordForm.currentPassword} onChange={e => setPasswordForm({...passwordForm, currentPassword: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>New Password</label>
                  <input type="password" value={passwordForm.newPassword} onChange={e => setPasswordForm({...passwordForm, newPassword: e.target.value})} />
                </div>
                <button className="btn btn-primary" onClick={handleChangePassword}>Change Password</button>
              </div>
              <div className="card">
                <h3 className="section-title">Two-Factor Authentication</h3>
                <p className="text-muted" style={{ marginBottom: 16 }}>Add an extra layer of security to your account using an authenticator app.</p>
                {!twoFA.awaitingVerification ? (
                  <div>
                    <span className={`badge badge-${twoFA.enabled ? 'success' : 'default'}`} style={{ marginBottom: 16, display: 'inline-block' }}>
                      {twoFA.enabled ? '2FA Enabled' : '2FA Disabled'}
                    </span>
                    <button className="btn btn-primary" style={{ display: 'block' }} onClick={handleSetup2FA}>
                      {twoFA.enabled ? 'Disable 2FA' : 'Setup 2FA'}
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="text-muted" style={{ marginBottom: 16 }}>Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)</p>
                    {twoFA.qrCode && (
                      <div style={{ textAlign: 'center', marginBottom: 16, background: 'var(--bg)', borderRadius: 'var(--radius)', padding: 16, border: '1px solid var(--border-light)' }}>
                        <img src={twoFA.qrCode} alt="QR Code" style={{ width: 180, height: 180 }} />
                      </div>
                    )}
                    {twoFA.secret && (
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', marginBottom: 16 }}>
                        Or enter manually: <code style={{ background: 'var(--bg)', padding: '4px 8px', borderRadius: 'var(--radius-sm)' }}>{twoFA.secret}</code>
                      </div>
                    )}
                    <div className="form-group">
                      <label>Enter 6-digit code</label>
                      <input value={twoFA.code} onChange={e => setTwoFA({...twoFA, code: e.target.value})} placeholder="000000" maxLength={6} />
                    </div>
                    <button className="btn btn-primary" onClick={handleVerify2FA}>Verify & Enable</button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="card">
              <h3 className="section-title">Audit Logs</h3>
              {auditLogs.length === 0 ? (
                <div className="empty-state"><p>No audit logs yet.</p></div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Action</th>
                        <th>Resource</th>
                        <th>User</th>
                        <th>Details</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map(log => (
                        <tr key={log._id}>
                          <td><span className="badge badge-default">{log.action}</span></td>
                          <td className="text-sm">{log.resource}</td>
                          <td className="text-sm">{log.user?.name || 'System'}</td>
                          <td className="text-muted text-sm">{log.details ? Object.keys(log.details).join(', ') : '-'}</td>
                          <td className="text-muted text-sm">{new Date(log.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default SettingsPage;
