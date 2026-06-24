import React, { useState, useEffect } from 'react';
import { billingAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';

const BillingPage = () => {
  const [plans, setPlans] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      billingAPI.getPlans(),
      billingAPI.getSubscription().catch(() => null),
      billingAPI.getInvoices().catch(() => []),
    ]).then(([plansRes, subRes, invRes]) => {
      setPlans(plansRes.data.data);
      if (subRes) setSubscription(subRes.data.data);
      setInvoices(Array.isArray(invRes) ? invRes : invRes?.data || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const handleSelectPlan = async (planId) => {
    try { await billingAPI.selectPlan({ planId }); toast.success('Plan updated!'); window.location.reload(); }
    catch (err) { toast.error('Failed to select plan'); }
  };

  const handleCancel = async () => {
    if (!window.confirm('Cancel your subscription?')) return;
    try { await billingAPI.cancelSubscription({ reason: 'User requested' }); toast.success('Subscription cancelled'); window.location.reload(); }
    catch (err) { toast.error('Failed to cancel'); }
  };

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar"><h2>Billing</h2></div>
        <div className="page-content">
          {subscription && (
            <>
              <div className="grid grid-3" style={{ gap: 16, marginBottom: 24 }}>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: 'var(--primary-light)' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /></svg>
                  </div>
                  <div className="stat-value" style={{ fontSize: 18 }}>{subscription.plan?.name || '-'}</div>
                  <div className="stat-label">Current Plan</div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: 'var(--info-light)' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--info)" strokeWidth="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" /></svg>
                  </div>
                  <div className="stat-value" style={{ fontSize: 18 }}>{subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd).toLocaleDateString() : '-'}</div>
                  <div className="stat-label">Renewal Date</div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: 'var(--success-light)' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
                  </div>
                  <div className="stat-value" style={{ fontSize: 18, color: 'var(--primary)' }}>Rs. {subscription.plan?.price?.toLocaleString()}/{subscription.plan?.interval}</div>
                  <div className="stat-label">Amount</div>
                </div>
              </div>

              <div className="card" style={{ marginBottom: 24, border: subscription.status !== 'canceled' ? '2px solid var(--primary)' : undefined }}>
                <div className="flex-between" style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
                  <div className="flex-center" style={{ gap: 12 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 'var(--radius)', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /></svg>
                    </div>
                    <div>
                      <h3 className="font-semibold" style={{ margin: 0 }}>{subscription.plan?.name || 'No Plan'}</h3>
                      <span className="text-sm text-muted">{subscription.plan?.description || ''}</span>
                    </div>
                  </div>
                  <div className="flex-center" style={{ gap: 8 }}>
                    <span className={`badge badge-${subscription.status === 'active' ? 'success' : subscription.status === 'trialing' ? 'info' : 'danger'}`} style={{ textTransform: 'capitalize' }}>{subscription.status}</span>
                    {subscription.status !== 'canceled' && <button className="btn btn-sm btn-outline btn-danger" onClick={handleCancel}>Cancel</button>}
                  </div>
                </div>
                <div style={{ padding: '16px 24px' }}>
                  <div className="grid grid-2" style={{ gap: 8 }}>
                    <div><span className="text-sm text-muted">Period Start</span><p className="font-medium" style={{ margin: '4px 0 0' }}>{subscription.currentPeriodStart ? new Date(subscription.currentPeriodStart).toLocaleDateString() : '-'}</p></div>
                    <div><span className="text-sm text-muted">Period End</span><p className="font-medium" style={{ margin: '4px 0 0' }}>{subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd).toLocaleDateString() : '-'}</p></div>
                  </div>
                </div>
                {subscription.cancelAtPeriodEnd && (
                  <div style={{ padding: '12px 24px', borderTop: '1px solid var(--border)' }}>
                    <div className="alert" style={{ background: 'var(--warning-light)', color: 'var(--warning)', border: '1px solid var(--warning)', marginBottom: 0 }}>Your subscription will cancel at the end of the current period.</div>
                  </div>
                )}
              </div>
            </>
          )}

          <div className="section" style={{ marginBottom: 24 }}>
            <h3 className="section-title">Available Plans</h3>
            <div className="grid grid-3" style={{ gap: 16 }}>
              {plans.map(plan => {
                const isCurrent = subscription?.plan?._id === plan._id;
                return (
                  <div key={plan._id} className="card" style={{
                    position: 'relative', overflow: 'visible',
                    border: isCurrent ? '2px solid var(--primary)' : '1px solid var(--border)',
                    boxShadow: isCurrent ? 'var(--shadow-md)' : 'var(--shadow-sm)',
                  }}>
                    {isCurrent && (
                      <div style={{
                        position: 'absolute', top: -10, left: '50%', transform: 'translateX(-50%)',
                        background: 'var(--primary)', color: '#fff', padding: '2px 14px',
                        borderRadius: 'var(--radius-full)', fontSize: 12, fontWeight: 600,
                        whiteSpace: 'nowrap',
                      }}>Current Plan</div>
                    )}
                    <div style={{ padding: 24, paddingTop: isCurrent ? 28 : 24 }}>
                      <h3 className="font-bold" style={{ fontSize: 20, marginBottom: 4 }}>{plan.name}</h3>
                      <p className="text-sm text-muted" style={{ marginBottom: 16, minHeight: 36 }}>{plan.description}</p>
                      <div style={{ marginBottom: 20 }}>
                        <span className="font-bold" style={{ fontSize: 32 }}>Rs. {plan.price}</span>
                        <span className="text-sm text-muted">/{plan.interval}</span>
                      </div>
                      <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24', fontSize: 14 }}>
                        {Object.entries(plan.limits || {}).filter(([k]) => k !== 'storageGB').map(([k, v]) => (
                          <li key={k} style={{ padding: '6px 0', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', gap: 10 }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                            <span>{k.replace('max', '').replace(/([A-Z])/g, ' $1').trim()}: {v === 999 ? 'Unlimited' : v}</span>
                          </li>
                        ))}
                      </ul>
                      <button
                        className={`btn ${isCurrent ? 'btn-outline' : 'btn-primary'}`}
                        style={{ width: '100%', justifyContent: 'center' }}
                        disabled={isCurrent}
                        onClick={() => handleSelectPlan(plan._id)}
                      >
                        {isCurrent ? 'Current Plan' : 'Select Plan'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {invoices.length > 0 && (
            <div className="section">
              <h3 className="section-title">Invoice History</h3>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Invoice #</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Due Date</th>
                      <th>Paid Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv, i) => (
                      <tr key={i}>
                        <td className="font-medium">{inv.invoiceNumber}</td>
                        <td className="font-semibold">Rs. {inv.amount?.toLocaleString()}</td>
                        <td><span className={`badge badge-${inv.status === 'paid' ? 'success' : 'danger'}`}>{inv.status}</span></td>
                        <td>{inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : '-'}</td>
                        <td>{inv.paidAt ? new Date(inv.paidAt).toLocaleDateString() : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default BillingPage;
