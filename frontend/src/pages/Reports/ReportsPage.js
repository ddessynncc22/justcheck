import React, { useState, useEffect } from 'react';
import { reportAPI } from '../../api/axios';
import { toast } from 'react-toastify';
import Sidebar from '../../components/common/Sidebar';

const printWindow = (title, html) => {
  const win = window.open('', title, 'width=400,height=600');
  win.document.write(`<html><head><title>${title}</title><style>body{font-family:monospace;padding:20px;font-size:12px}table{width:100%;border-collapse:collapse}td,th{padding:4px 2px;text-align:left}th{border-bottom:1px solid #000}.right{text-align:right}.center{text-align:center}.total{border-top:2px solid #000;font-weight:bold}hr{border:none;border-top:1px dashed #000}.flex-between{display:flex;justify-content:space-between;padding:2px 0}</style></head><body>${html}<script>window.print();window.close();</script></body></html>`);
  win.document.close();
};

const ReportsPage = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [salesData, setSalesData] = useState(null);
  const [topItems, setTopItems] = useState([]);
  const [profitData, setProfitData] = useState(null);
  const [vatData, setVatData] = useState(null);
  const [invReport, setInvReport] = useState(null);
  const [staffPerf, setStaffPerf] = useState([]);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [loading, setLoading] = useState(true);
  const [viewBill, setViewBill] = useState(null);

  const printBill = (bill) => {
    const itemsHtml = bill.items.map(i =>
      `<tr><td>${i.name}${i.modifiers?.[0]?.options?.length ? `<br/><em style="font-size:11px">+ ${i.modifiers[0].options.map(o => o.name).join(', ')}</em>` : ''}${i.notes ? `<br/><em style="font-size:11px">Note: ${i.notes}</em>` : ''}</td><td class="right">x${i.quantity}</td><td class="right">Rs. ${(i.unitPrice * i.quantity).toLocaleString()}</td></tr>`
    ).join('');
    const paymentsHtml = bill.payments?.filter(p => p.status === 'completed').map(p =>
      `<div class="flex-between"><span>${p.method.replace('_', ' ').toUpperCase()}</span><span>Rs. ${p.amount.toLocaleString()}</span></div>`
    ).join('') || '';
    printWindow('Bill',
      `<h2 class="center">Bill #${bill.orderNumber}</h2>
      <p class="center">${new Date(bill.createdAt).toLocaleDateString()} ${new Date(bill.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}<br/>Table ${bill.table?.number || '-'} · ${bill.customerName || bill.customerPhone || 'Walk-in'}</p>
      <hr/><table><tr><th>Item</th><th class="right">Qty</th><th class="right">Amount</th></tr>${itemsHtml}</table><hr/>
      <div class="flex-between"><span>Subtotal</span><span>Rs. ${bill.subtotal?.toLocaleString()}</span></div>
      <div class="flex-between"><span>Tax</span><span>Rs. ${bill.taxAmount?.toLocaleString()}</span></div>
      ${bill.discountAmount > 0 ? `<div class="flex-between" style="color:red"><span>Discount</span><span>-Rs. ${bill.discountAmount.toLocaleString()}</span></div>` : ''}
      <div class="flex-between total"><span>TOTAL</span><span>Rs. ${bill.totalAmount?.toLocaleString()}</span></div>
      <hr/>${paymentsHtml}
      <hr/><p class="center">Thank you!</p>`
    );
  };

  useEffect(() => {
    reportAPI.getDashboard().then(res => setDashboard(res.data.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  const fetchAll = async () => {
    const params = {};
    if (dateRange.start) params.startDate = dateRange.start;
    if (dateRange.end) params.endDate = dateRange.end;
    try {
      const [salesRes, itemsRes, profitRes, vatRes, invRes, perfRes] = await Promise.all([
        reportAPI.getSales(params), reportAPI.getTopItems(params),
        reportAPI.getProfit(params), reportAPI.getVat(params),
        reportAPI.getInventory(), reportAPI.getStaffPerformance(params),
      ]);
      setSalesData(salesRes.data.data); setTopItems(itemsRes.data.data);
      setProfitData(profitRes.data.data); setVatData(vatRes.data.data);
      setInvReport(invRes.data.data); setStaffPerf(perfRes.data.data || []);
    } catch (err) { console.error(err); toast.error('Failed to load reports'); }
  };

  useEffect(() => { if (activeTab !== 'overview') fetchAll(); }, [activeTab]);

  const exportTable = (tableId, filename) => {
    const table = document.getElementById(tableId);
    if (!table) return;
    let csv = '';
    for (const row of table.querySelectorAll('tr')) {
      const cells = row.querySelectorAll('th, td');
      csv += Array.from(cells).map(c => `"${c.innerText.replace(/"/g, '""')}"`).join(',') + '\n';
    }
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `${filename}.csv`;
    a.click(); URL.revokeObjectURL(url); toast.success(`${filename}.csv exported`);
  };

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="spinner" /></main></div>;

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'sales', label: 'Sales' },
    { key: 'items', label: 'Top Items' },
    { key: 'profit', label: 'Profit' },
    { key: 'vat', label: 'VAT' },
    { key: 'inventory', label: 'Inventory' },
    { key: 'staff', label: 'Staff' },
  ];

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="topbar"><h2>Reports</h2></div>
        <div className="page-content">
          <div className="tabs">
            {tabs.map(tab => (
              <button key={tab.key} className={`tab ${activeTab === tab.key ? 'active' : ''}`} onClick={() => setActiveTab(tab.key)}>
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-between mb-16">
            <div className="flex-center gap-8">
              <div className="form-group" style={{ margin: 0 }}>
                <input type="date" value={dateRange.start} onChange={e => setDateRange({...dateRange, start: e.target.value})} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <input type="date" value={dateRange.end} onChange={e => setDateRange({...dateRange, end: e.target.value})} />
              </div>
              {activeTab !== 'overview' && <button className="btn btn-primary btn-sm" onClick={fetchAll}>Filter</button>}
            </div>
            {activeTab !== 'overview' && (
              <button className="btn btn-outline btn-sm" onClick={() => exportTable(`report-${activeTab}`, `report-${activeTab}-${dateRange.start || 'all'}`)}>
                Export CSV
              </button>
            )}
          </div>

          {activeTab === 'overview' && dashboard && (
            <div className="grid grid-4 mb-20">
              <div className="card stat-card">
                <div className="stat-icon" style={{ background: 'var(--primary-light)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                </div>
                <div className="stat-value">Rs. {dashboard.todayRevenue?.toLocaleString()}</div>
                <div className="stat-label">Today's Revenue</div>
              </div>
              <div className="card stat-card">
                <div className="stat-icon" style={{ background: 'var(--success-light)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                </div>
                <div className="stat-value">{dashboard.todayOrders}</div>
                <div className="stat-label">Today's Orders</div>
              </div>
              <div className="card stat-card">
                <div className="stat-icon" style={{ background: 'var(--info-light)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--info)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                </div>
                <div className="stat-value">{dashboard.totalCustomers}</div>
                <div className="stat-label">Total Customers</div>
              </div>
              <div className="card stat-card">
                <div className="stat-icon" style={{ background: dashboard.lowStockAlerts > 0 ? 'var(--danger-light)' : 'var(--success-light)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={dashboard.lowStockAlerts > 0 ? 'var(--danger)' : 'var(--success)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                </div>
                <div className="stat-value" style={{ color: dashboard.lowStockAlerts > 0 ? 'var(--danger)' : 'var(--success)' }}>{dashboard.lowStockAlerts}</div>
                <div className="stat-label">Low Stock Items</div>
              </div>
            </div>
          )}

          {activeTab === 'sales' && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Sales Report — Individual Bills</h3></div>
              {salesData ? (
                <>
                  {salesData.totals && (
                    <div className="flex-center gap-16" style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
                      <span><strong>{salesData.totals.totalOrders}</strong> bills</span>
                      <span>Total: <strong>Rs. {salesData.totals.totalSales?.toLocaleString()}</strong></span>
                      <span>Items: <strong>{salesData.totals.totalItems}</strong></span>
                    </div>
                  )}
                  <div className="table-wrapper" style={{ maxHeight: 'calc(100vh - 300px)', overflowY: 'auto' }}>
                    <table id="report-sales">
                      <thead><tr>
                        <th>Bill #</th><th>Date</th><th>Table</th><th>Customer</th><th>Items</th><th>Subtotal</th><th>Tax</th><th>Discount</th><th>Total</th><th>Payment</th><th></th>
                      </tr></thead>
                      <tbody>{salesData.bills?.map(b => (
                        <tr key={b._id}>
                          <td className="font-medium">#{b.orderNumber}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{new Date(b.createdAt).toLocaleDateString()} {new Date(b.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                          <td>{b.table?.number || '-'}</td>
                          <td>{b.customerName || b.customerPhone || '-'}</td>
                          <td>{b.items?.length}</td>
                          <td>Rs. {b.subtotal?.toLocaleString()}</td>
                          <td>Rs. {b.taxAmount?.toLocaleString()}</td>
                          <td>{b.discountAmount > 0 ? `Rs. ${b.discountAmount.toLocaleString()}` : '-'}</td>
                          <td className="font-semibold">Rs. {b.totalAmount?.toLocaleString()}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            {b.payments?.filter(p => p.status === 'completed').map((p, i) => (
                              <span key={i} className={`badge`} style={{ textTransform: 'capitalize', background: '#f1f5f9', color: '#475569', margin: '1px 2px', fontSize: 10 }}>
                                {p.method.replace('_', ' ')} Rs. {p.amount.toLocaleString()}
                              </span>
                            ))}
                          </td>
                          <td><button className="btn btn-sm btn-ghost" style={{ fontSize: 12, whiteSpace: 'nowrap' }} onClick={() => setViewBill(b)}>View</button></td>
                        </tr>
                      ))}
                      {(!salesData.bills || salesData.bills.length === 0) && (
                        <tr><td colSpan={11} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>No bills found for this period.</td></tr>
                      )}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : <div className="empty-state"><p>Select a date range and click Filter.</p></div>}
            </div>
          )}

          {activeTab === 'items' && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Best Selling Items</h3></div>
              {topItems.length === 0 ? <div className="empty-state"><p>No data available.</p></div> : (
                <div className="table-wrapper"><table id="report-items">
                  <thead><tr><th>#</th><th>Item</th><th>Quantity Sold</th><th>Revenue</th><th>Orders</th></tr></thead>
                  <tbody>{topItems.map((item, i) => (
                    <tr key={item._id}>
                      <td className="text-muted">{i + 1}</td>
                      <td className="font-medium">{item.name}</td>
                      <td><span className="badge badge-default">{item.totalQuantity}</span></td>
                      <td className="font-semibold">Rs. {item.totalRevenue?.toLocaleString()}</td>
                      <td>{item.orderCount}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </div>
          )}

          {activeTab === 'profit' && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Profit Report</h3></div>
              {profitData ? (
                <div>
                  <div className="grid grid-3 mb-16">
                    <div className="card stat-card">
                      <div className="stat-icon" style={{ background: 'var(--success-light)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                      </div>
                      <div className="stat-value" style={{ color: 'var(--success)' }}>Rs. {profitData.totalRevenue?.toLocaleString() || 0}</div>
                      <div className="stat-label">Revenue</div>
                    </div>
                    <div className="card stat-card">
                      <div className="stat-icon" style={{ background: 'var(--danger-light)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                      </div>
                      <div className="stat-value" style={{ color: 'var(--danger)' }}>Rs. {profitData.totalCost?.toLocaleString() || 0}</div>
                      <div className="stat-label">Estimated Cost</div>
                    </div>
                    <div className="card stat-card">
                      <div className="stat-icon" style={{ background: 'var(--primary-light)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
                      </div>
                      <div className="stat-value" style={{ color: 'var(--primary)' }}>Rs. {profitData.grossProfit?.toLocaleString() || 0}</div>
                      <div className="stat-label">Gross Profit</div>
                    </div>
                  </div>
                  <div className="table-wrapper"><table id="report-profit">
                    <thead><tr><th>Period</th><th>Revenue</th><th>Cost</th><th>Profit</th><th>Margin</th></tr></thead>
                    <tbody>{profitData.breakdown?.map(b => (
                      <tr key={b._id}>
                        <td className="font-medium">{b._id}</td>
                        <td>Rs. {b.revenue?.toLocaleString()}</td>
                        <td>Rs. {b.cost?.toLocaleString()}</td>
                        <td className="font-semibold" style={{ color: b.profit >= 0 ? 'var(--success)' : 'var(--danger)' }}>Rs. {b.profit?.toLocaleString()}</td>
                        <td>{b.margin?.toFixed(1)}%</td>
                      </tr>
                    ))}</tbody>
                  </table></div>
                </div>
              ) : <div className="empty-state"><p>No data available.</p></div>}
            </div>
          )}

          {activeTab === 'vat' && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">VAT / Tax Report</h3></div>
              {vatData ? (
                <div>
                  <div className="grid grid-2 mb-16">
                    <div className="card stat-card">
                      <div className="stat-icon" style={{ background: 'var(--info-light)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--info)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                      </div>
                      <div className="stat-value">Rs. {vatData.totalSales?.toLocaleString() || 0}</div>
                      <div className="stat-label">Total Sales (Taxable)</div>
                    </div>
                    <div className="card stat-card">
                      <div className="stat-icon" style={{ background: 'var(--warning-light)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
                      </div>
                      <div className="stat-value" style={{ color: 'var(--warning)' }}>Rs. {vatData.totalTax?.toLocaleString() || 0}</div>
                      <div className="stat-label">Total Tax Collected</div>
                    </div>
                  </div>
                  <div className="table-wrapper"><table id="report-vat">
                    <thead><tr><th>Period</th><th>Taxable Sales</th><th>Tax Collected</th><th>Rate</th></tr></thead>
                    <tbody>{vatData.breakdown?.map(b => (
                      <tr key={b._id}>
                        <td className="font-medium">{b._id}</td>
                        <td>Rs. {b.taxableSales?.toLocaleString()}</td>
                        <td className="font-semibold">Rs. {b.taxCollected?.toLocaleString()}</td>
                        <td>{b.taxRate}%</td>
                      </tr>
                    ))}</tbody>
                  </table></div>
                </div>
              ) : <div className="empty-state"><p>No data available.</p></div>}
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Inventory Report</h3></div>
              {invReport ? (
                <div>
                  <div className="grid grid-3 mb-16">
                    <div className="card stat-card">
                      <div className="stat-icon" style={{ background: 'var(--primary-light)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
                      </div>
                      <div className="stat-value">{invReport.totalIngredients}</div>
                      <div className="stat-label">Total Ingredients</div>
                    </div>
                    <div className="card stat-card">
                      <div className="stat-icon" style={{ background: invReport.lowStockCount > 0 ? 'var(--danger-light)' : 'var(--success-light)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={invReport.lowStockCount > 0 ? 'var(--danger)' : 'var(--success)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                      </div>
                      <div className="stat-value" style={{ color: invReport.lowStockCount > 0 ? 'var(--danger)' : 'var(--success)' }}>{invReport.lowStockCount}</div>
                      <div className="stat-label">Low Stock Items</div>
                    </div>
                    <div className="card stat-card">
                      <div className="stat-icon" style={{ background: 'var(--info-light)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--info)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                      </div>
                      <div className="stat-value">Rs. {invReport.totalStockValue?.toLocaleString() || 0}</div>
                      <div className="stat-label">Total Stock Value</div>
                    </div>
                  </div>
                  <div className="table-wrapper"><table id="report-inventory">
                    <thead><tr><th>Category</th><th>Count</th><th>Stock Value</th></tr></thead>
                    <tbody>{invReport.byCategory?.map(c => (
                      <tr key={c._id}>
                        <td className="font-medium" style={{ textTransform: 'capitalize' }}>{c._id}</td>
                        <td>{c.count}</td>
                        <td className="font-semibold">Rs. {c.totalValue?.toLocaleString()}</td>
                      </tr>
                    ))}</tbody>
                  </table></div>
                </div>
              ) : <div className="empty-state"><p>No data available.</p></div>}
            </div>
          )}

          {activeTab === 'staff' && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Staff Performance</h3></div>
              {staffPerf.length === 0 ? <div className="empty-state"><p>No data available.</p></div> : (
                <div className="table-wrapper"><table id="report-staff">
                  <thead><tr><th>Staff</th><th>Orders</th><th>Total Sales</th><th>Avg Order</th><th>Target</th><th>Achieved</th><th>Commission</th></tr></thead>
                  <tbody>{staffPerf.map((p, idx) => (
                    <tr key={idx}>
                      <td className="font-medium">{p._id?.name || 'Unknown'}</td>
                      <td>{p.orderCount}</td>
                      <td className="font-semibold">Rs. {p.totalSales?.toLocaleString()}</td>
                      <td>Rs. {p.avgOrderValue?.toFixed(0)}</td>
                      <td className="text-sm">{p.salesTarget ? `Rs. ${p.salesTarget.toLocaleString()}` : '-'}</td>
                      <td>{p.salesTarget ? `${Math.round((p.totalSales / p.salesTarget) * 100)}%` : '-'}</td>
                      <td className="font-semibold" style={{ color: 'var(--success)' }}>{p.commissionEarned ? `Rs. ${p.commissionEarned.toLocaleString()}` : '-'}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </div>
          )}
        </div>
      </main>

      {viewBill && (
        <div className="modal-overlay" onClick={() => setViewBill(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h3 className="modal-title">Bill #{viewBill.orderNumber}</h3>
              <div className="flex-center gap-8">
                <button className="btn btn-sm btn-outline" onClick={() => printBill(viewBill)}>🖨 Print</button>
                <button className="modal-close" onClick={() => setViewBill(null)}>✕</button>
              </div>
            </div>
            <div style={{ padding: '0 24px 20px', fontSize: 14 }}>
              <div className="flex-between" style={{ marginBottom: 16, color: 'var(--text-secondary)', fontSize: 13 }}>
                <span>{new Date(viewBill.createdAt).toLocaleDateString()} {new Date(viewBill.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                <span>Table {viewBill.table?.number || '-'} · {viewBill.customerName || viewBill.customerPhone || 'Walk-in'}</span>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead><tr style={{ borderBottom: '2px solid var(--border)' }}>
                  <th style={{ padding: '8px 4px', textAlign: 'left' }}>Item</th>
                  <th style={{ padding: '8px 4px', textAlign: 'center' }}>Qty</th>
                  <th style={{ padding: '8px 4px', textAlign: 'right' }}>Price</th>
                  <th style={{ padding: '8px 4px', textAlign: 'right' }}>Total</th>
                </tr></thead>
                <tbody>{viewBill.items?.map((item, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '8px 4px' }}>
                      <div style={{ fontWeight: 500 }}>{item.name}</div>
                      {item.modifiers?.[0]?.options?.length > 0 && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>+ {item.modifiers[0].options.map(o => o.name).join(', ')}</div>
                      )}
                      {item.notes && <div style={{ fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic' }}>Note: {item.notes}</div>}
                    </td>
                    <td style={{ padding: '8px 4px', textAlign: 'center' }}>{item.quantity}</td>
                    <td style={{ padding: '8px 4px', textAlign: 'right' }}>Rs. {item.unitPrice?.toLocaleString()}</td>
                    <td style={{ padding: '8px 4px', textAlign: 'right', fontWeight: 600 }}>Rs. {(item.unitPrice * item.quantity).toLocaleString()}</td>
                  </tr>
                ))}</tbody>
              </table>
              <div style={{ borderTop: '2px solid var(--border)', marginTop: 12, paddingTop: 12 }}>
                <div className="flex-between" style={{ fontSize: 13, padding: '2px 0' }}><span>Subtotal</span><span>Rs. {viewBill.subtotal?.toLocaleString()}</span></div>
                <div className="flex-between" style={{ fontSize: 13, padding: '2px 0' }}><span>Tax</span><span>Rs. {viewBill.taxAmount?.toLocaleString()}</span></div>
                {viewBill.discountAmount > 0 && <div className="flex-between" style={{ fontSize: 13, padding: '2px 0', color: 'var(--danger)' }}><span>Discount</span><span>- Rs. {viewBill.discountAmount.toLocaleString()}</span></div>}
                <div className="flex-between" style={{ fontSize: 16, fontWeight: 700, padding: '6px 0', borderTop: '1px solid var(--border)', marginTop: 4 }}>
                  <span>Total</span><span>Rs. {viewBill.totalAmount?.toLocaleString()}</span>
                </div>
                <div style={{ marginTop: 10 }}>
                  {viewBill.payments?.filter(p => p.status === 'completed').map((p, i) => (
                    <div key={i} className="flex-between" style={{ fontSize: 13, padding: '2px 0', color: 'var(--text-secondary)' }}>
                      <span style={{ textTransform: 'capitalize' }}>{p.method.replace('_', ' ')}</span>
                      <span>Rs. {p.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
