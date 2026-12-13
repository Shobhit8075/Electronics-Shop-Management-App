import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api';
import EmptyState from '../components/EmptyState';
import LoadingState from '../components/LoadingState';
import Panel from '../components/Panel';
import { listenForSearch, money, dateLabel } from '../utils';

const pageSize = 12;

const PurchaseHistory = () => {
  const [purchases, setPurchases] = useState([]);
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
      api.get('/purchases', { params: { page, limit: pageSize, search } })
        .then(({ data }) => {
          if (!active) return;
          setPurchases(data.purchases);
          setPagination(data.pagination);
          setError('');
        })
        .catch((requestError) => {
          if (active) setError(requestError.response?.data?.message || 'Purchase history could not be loaded.');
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
      <Panel title="All purchases" subtitle="Review every stock receipt recorded for the shop">
        {loading ? <LoadingState message="Loading purchase history..." /> : !purchases.length ? (
          <EmptyState message={search ? 'No purchases match your search.' : 'Stock receipts will appear here.'} />
        ) : (
          <div className="history-list">
            {purchases.map((purchase) => {
              const quantity = purchase.items.reduce((sum, item) => sum + item.quantity, 0);
              return (
                <article className="history-card" key={purchase._id}>
                  <div className="history-card-top">
                    <div><strong>{purchase.referenceNo}</strong><small>{dateLabel(purchase.createdAt)}</small></div>
                    <strong className="history-amount">{money(purchase.total)}</strong>
                  </div>
                  <div className="history-card-details">
                    <span>{purchase.supplierName || 'Unspecified supplier'}</span>
                    <span>{purchase.items.map((item) => item.name).join(', ')}</span>
                    <span>{quantity} {quantity === 1 ? 'unit' : 'units'}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        {!loading && pagination.total > 0 && (
          <div className="history-pagination">
            <span>Showing {start}–{end} of {pagination.total} purchases</span>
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

export default PurchaseHistory;
