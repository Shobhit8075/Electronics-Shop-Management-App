import { useEffect, useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import api from '../api';
import Panel from '../components/Panel';
import EmptyState from '../components/EmptyState';
import LoadingState, { Spinner } from '../components/LoadingState';
import { listenForSearch, money } from '../utils';

const Products = ({ onChanged, onNavigate }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadProducts = async () => {
    try {
      const { data } = await api.get('/products');
      setProducts(data.products);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Products could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.get('/products')
      .then(({ data }) => {
        if (!active) return;
        setProducts(data.products);
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Products could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);
  useEffect(() => listenForSearch(setQuery), []);

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    return products.filter((product) =>
      [product.name, product.sku, product.brand, product.category].some((part) =>
        String(part || '').toLowerCase().includes(value)
      )
    );
  }, [products, query]);

  const openNew = () => {
    onNavigate('product-form', { mode: 'create' });
  };

  const openEdit = (product) => {
    onNavigate('product-form', { mode: 'edit', product });
  };

  const remove = async (product) => {
    setDeletingId(product._id);
    setError('');
    try {
      await api.delete(`/products/${product._id}`);
      setConfirmingId(null);
      await loadProducts();
      onChanged();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Product could not be removed.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="toolbar">
        <div className="toolbar-left">
          <label className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products, SKU or brand" /></label>
        </div>
        <div className="toolbar-right">
          <button type="button" className="button button-primary" onClick={openNew}><Plus size={15} /> Add product</button>
        </div>
      </div>
      <Panel title={`${filtered.length} products`} subtitle="Keep your prices, stock and warranty details up to date">
        {loading ? <LoadingState message="Loading products..." /> : filtered.length === 0 ? <EmptyState message={query ? 'No products match your search.' : 'Add your first product to start tracking stock.'} /> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Cost</th><th>Selling price</th><th>Stock</th><th>Warranty</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map((product) => {
                  const low = product.stock <= product.reorderLevel;
                  return (
                    <tr key={product._id}>
                      <td data-label="Product">{product.name}<span className="table-secondary">{product.brand || 'No brand'}</span></td>
                      <td data-label="SKU">{product.sku}</td><td data-label="Category">{product.category}</td><td data-label="Cost">{money(product.costPrice)}</td>
                      <td data-label="Selling price" className="amount-cell">{money(product.sellingPrice)}</td>
                      <td data-label="Stock"><span className={`status-pill ${low ? 'status-low' : ''}`}>{product.stock} in stock</span></td>
                      <td data-label="Warranty">{product.warrantyMonths ? `${product.warrantyMonths} mo` : '—'}</td>
                      <td data-label="Actions"><div className="toolbar-left product-actions">
                        <button type="button" className="icon-button" aria-label={`Edit ${product.name}`} onClick={() => openEdit(product)}><Edit3 size={15} /></button>
                        {confirmingId === product._id ? (
                          <div className="inline-confirm" role="group" aria-label={`Confirm deleting ${product.name}`}>
                            <button type="button" className="button button-danger button-small" onClick={() => remove(product)} disabled={deletingId === product._id}>
                              {deletingId === product._id ? <><Spinner size={13} /> Deleting</> : 'Delete'}
                            </button>
                            <button type="button" className="button button-secondary button-small" onClick={() => setConfirmingId(null)} disabled={deletingId === product._id}>Cancel</button>
                          </div>
                        ) : (
                          <button type="button" className="icon-button" aria-label={`Delete ${product.name}`} onClick={() => setConfirmingId(product._id)}><Trash2 size={15} /></button>
                        )}
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

    </>
  );
};

export default Products;
