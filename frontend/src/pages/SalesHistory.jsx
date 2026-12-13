import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import api from '../api';
import EmptyState from '../components/EmptyState';
import LoadingState from '../components/LoadingState';
import Panel from '../components/Panel';
import { listenForSearch, money, dateLabel } from '../utils';

const pageSize = 12;

const SalesHistory = ({ onNavigate }) => {
  const [sales, setSales] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => listenForSearch((value) => {
    setPage(1);
    setLoading(true);
    setSearch(value);
  }), []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      api.get('/sales', { params: { page, limit: pageSize, search } })
        .then(({ data }) => {
          if (!active) return;
          setSales(data.sales);
          setPagination(data.pagination);
          setError('');
        })
        .catch((requestError) => {
          if (active) setError(requestError.response?.data?.message || 'Sales history could not be loaded.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, search ? 250 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, search]);

  const start = pagination.total ? (page - 1) * pageSize + 1 : 0;
  const end = Math.min(page * pageSize, pagination.total);

  return (
    <>
      {error && <p className="form-error" role="alert">{error}</p>}
      <Panel title="All sales" subtitle="Open any bill to view the full details or print its invoice">
        {loading ? <LoadingState message="Loading sales history..." /> : !sales.length ? (
          <EmptyState message={search ? 'No sales match your search.' : 'Completed sales will appear here.'} />
        ) : (
          <div className="history-list">
            {sales.map((sale) => (
              <article className="history-card" key={sale._id}>
                <div className="history-card-top">
                  <div><strong>{sale.invoiceNo}</strong><small>{dateLabel(sale.createdAt)}</small></div>
                  <strong className="history-amount">{money(sale.total)}</strong>
                </div>
                <div className="history-card-details">
                  <span>{sale.customerName || 'Walk-in customer'}</span>
                  <span className="status-pill">{sale.paymentMethod}</span>
                  <span>{sale.items.length} {sale.items.length === 1 ? 'item' : 'items'}</span>
                </div>
                <button type="button" className="button button-secondary history-action" onClick={() => onNavigate('sale-detail', sale)}>
                  <Eye size={15} /> View details &amp; invoice
                </button>
              </article>
            ))}
          </div>
        )}
        {!loading && pagination.total > 0 && (
          <div className="history-pagination">
            <span>Showing {start}–{end} of {pagination.total} sales</span>
            <div>
              <button type="button" className="button button-secondary" onClick={() => { setLoading(true); setPage((value) => value - 1); }} disabled={page <= 1}>
                <ChevronLeft size={15} /> Previous
              </button>
              <button type="button" className="button button-secondary" onClick={() => { setLoading(true); setPage((value) => value + 1); }} disabled={page >= pagination.totalPages}>
                Next <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </Panel>
    </>
  );
};

export default SalesHistory;
