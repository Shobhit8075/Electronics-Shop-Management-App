import { useEffect, useState } from 'react';
import { IndianRupee, ShoppingCart, TrendingDown } from 'lucide-react';
import api from '../api';
import EmptyState from '../components/EmptyState';
import LoadingState from '../components/LoadingState';
import Panel from '../components/Panel';
import { money } from '../utils';

const monthName = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date());

const Reports = () => {
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/reports')
      .then(({ data }) => {
        if (active) {
          setReport(data);
          setError('');
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Reports could not be loaded.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <div className="panel"><LoadingState message="Preparing your reports..." /></div>;
  if (error) return <p className="form-error" role="alert">{error}</p>;

  const days = report.salesByDay || [];
  const maxRevenue = Math.max(...days.map((day) => day.revenue), 1);
  const cards = [
    { label: 'Revenue this month', value: money(report.totals.revenue), icon: IndianRupee },
    { label: 'Bills this month', value: report.totals.orders, icon: ShoppingCart },
    { label: 'Expenses this month', value: money(report.totals.expenses), icon: TrendingDown },
  ];

  return (
    <>
      <div className="metric-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {cards.map(({ label, value, icon: Icon }) => <article className="metric-card" key={label}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={16} /></span></div><div className="metric-value">{value}</div><div className="metric-note">{monthName}</div></article>)}
      </div>
      <div className="dashboard-grid">
        <Panel title="Daily sales" subtitle={`Revenue by day · ${monthName}`} action={<span className="chart-total">{money(report.totals.revenue)}</span>}>
          {!days.length ? <EmptyState message="Sales will appear here once you create a bill." /> : (
            <div className="panel-body"><div className="chart-area">
              {days.map((day) => (
                <div className="chart-column" key={day._id} title={`${day._id}: ${money(day.revenue)} (${day.orders} bills)`}>
                  <div className="chart-bar-wrap"><span className="chart-bar" style={{ height: `${Math.max(3, (day.revenue / maxRevenue) * 100)}%` }} /></div>
                  <span className="chart-label">{new Date(`${day._id}T12:00:00`).getDate()}</span>
                </div>
              ))}
            </div></div>
          )}
        </Panel>

        <Panel title="Top sellers" subtitle="Products sold most this month">
          {!report.topProducts.length ? <EmptyState message="No product sales recorded this month." /> : (
            <div className="panel-body report-list">
              {report.topProducts.map((item, index) => {
                const max = report.topProducts[0].quantity || 1;
                return <div className="report-row" key={item._id}><span>{index + 1}. {item._id}</span><span className="report-track"><span style={{ width: `${(item.quantity / max) * 100}%` }} /></span><strong>{item.quantity} sold</strong></div>;
              })}
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Stock by category" subtitle="Inventory value is based on cost price" className="spaced-panel">
        {!report.categoryStock.length ? <EmptyState message="Add products to see inventory reports." /> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Category</th><th>Units in stock</th><th>Estimated stock value</th></tr></thead>
              <tbody>{report.categoryStock.map((item) => <tr key={item._id}><td data-label="Category">{item._id || 'Other'}</td><td data-label="Units in stock">{item.quantity}</td><td data-label="Estimated stock value" className="amount-cell">{money(item.value)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
};

export default Reports;
