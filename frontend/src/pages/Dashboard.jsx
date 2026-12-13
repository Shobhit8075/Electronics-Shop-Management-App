import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowUpRight, Boxes, Headphones, IndianRupee, ShoppingCart } from 'lucide-react';
import api from '../api';
import Panel from '../components/Panel';
import EmptyState from '../components/EmptyState';
import LoadingState from '../components/LoadingState';
import { money } from '../utils';

const Dashboard = ({ refreshKey }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/dashboard')
      .then(({ data: result }) => {
        if (active) {
          setData(result);
          setError('');
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Dashboard data could not be loaded.');
      });
    return () => { active = false; };
  }, [refreshKey]);

  const metrics = data?.metrics || {};
  const cards = [
    { label: "Today's sales", value: money(metrics.todayRevenue), note: `${metrics.todaySaleCount || 0} bills today`, icon: IndianRupee },
    { label: 'Products in catalogue', value: metrics.productCount || 0, note: 'Across all categories', icon: Boxes },
    { label: 'Low stock items', value: metrics.lowStockCount || 0, note: 'Need a restock check', icon: AlertTriangle, alert: metrics.lowStockCount > 0 },
    { label: 'Open service jobs', value: metrics.openServiceJobs || 0, note: 'Awaiting customer pickup', icon: Headphones },
  ];

  if (!data && !error) {
    return <LoadingState message="Loading your shop dashboard..." />;
  }

  return (
    <>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="metric-grid">
        {cards.map(({ label, value, note, icon: Icon, alert }) => (
          <article className="metric-card" key={label}>
            <div className="metric-top"><span>{label}</span><span className="metric-icon" style={alert ? { color: '#b7642b', background: '#fff0df' } : undefined}><Icon size={16} /></span></div>
            <div className="metric-value">{value}</div>
            <div className={`metric-note ${alert ? 'status-low' : ''}`}>{note}</div>
          </article>
        ))}
      </div>

      <div className="metric-grid">
        <article className="metric-card">
          <div className="metric-top"><span>This month's revenue</span><span className="metric-icon"><ArrowUpRight size={16} /></span></div>
          <div className="metric-value">{money(metrics.monthRevenue)}</div>
          <div className="metric-note metric-note-positive">Sales recorded this month</div>
        </article>
        <article className="metric-card">
          <div className="metric-top"><span>This month's expenses</span><span className="metric-icon"><ShoppingCart size={16} /></span></div>
          <div className="metric-value">{money(metrics.monthExpenses)}</div>
          <div className="metric-note">Business expenses recorded</div>
        </article>
      </div>

      <div className="dashboard-grid">
        <Panel title="Recent sales" subtitle="Latest invoices from your store">
          {!data.recentSales?.length ? <EmptyState message="No sales yet. Your first bill will appear here." /> : (
            <div className="dashboard-recent-sales">
              {data.recentSales.slice(0, 3).map((sale) => (
                <div className="dashboard-recent-sale" key={sale._id}>
                  <strong>{sale.invoiceNo}</strong>
                  <strong className="amount-cell">{money(sale.total)}</strong>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Restock reminders" subtitle="Products at or below their alert level">
          {!data.lowStock?.length ? <EmptyState message="Everything is stocked up." /> : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Product</th><th>Stock</th></tr></thead>
                <tbody>
                  {data.lowStock.map((product) => (
                    <tr key={product._id}>
                      <td data-label="Product">{product.name}<span className="table-secondary">{product.sku}</span></td>
                      <td data-label="Stock"><span className="status-pill status-low">{product.stock} left</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
};

export default Dashboard;
