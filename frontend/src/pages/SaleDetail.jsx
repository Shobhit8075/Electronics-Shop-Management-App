import { ArrowLeft, Printer } from 'lucide-react';
import Panel from '../components/Panel';
import { dateLabel, money } from '../utils';

const SaleDetail = ({ sale, owner, onBack }) => (
  <Panel
    title={`Invoice ${sale.invoiceNo}`}
    subtitle="Sale details and printable customer invoice"
    className="sale-detail-panel"
    action={(
      <div className="sale-detail-actions">
        <button type="button" className="button button-secondary" onClick={onBack}><ArrowLeft size={15} /> Back</button>
        <button type="button" className="button button-primary" onClick={() => window.print()}><Printer size={15} /> Print invoice</button>
      </div>
    )}
  >
    <article className={`receipt-print ${sale.items.length > 12 ? 'receipt-print-compact' : ''}`}>
      <header className="receipt-brand">
        <span className="brand-mark"><strong>CE</strong></span>
        <div>
          <h2>Chaurasia Electronics</h2>
          <p>Electronics · Sales receipt</p>
          {(owner?.phone || owner?.address) && (
            <p className="receipt-contact">{[owner.phone, owner.address].filter(Boolean).join(' · ')}</p>
          )}
        </div>
      </header>
      <div className="receipt-meta">
        <div><span>Invoice no.</span><strong>{sale.invoiceNo}</strong></div>
        <div><span>Date</span><strong>{dateLabel(sale.createdAt)}</strong></div>
        <div><span>Customer</span><strong>{sale.customerName}</strong></div>
        {sale.customerPhone && <div><span>Customer phone</span><strong>{sale.customerPhone}</strong></div>}
        <div><span>Payment</span><strong>{sale.paymentMethod}</strong></div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
          <tbody>{sale.items.map((item, index) => (
            <tr key={`${item.sku}-${index}`}>
              <td data-label="Item">{item.name}<span className="table-secondary">SKU: {item.sku}{item.warrantyMonths ? ` · ${item.warrantyMonths} month warranty` : ''}</span></td>
              <td data-label="Qty">{item.quantity}</td>
              <td data-label="Price">{money(item.unitPrice)}</td>
              <td data-label="Total" className="amount-cell">{money(item.quantity * item.unitPrice)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="receipt-totals">
        <div><span>Subtotal</span><strong>{money(sale.subtotal)}</strong></div>
        <div><span>Discount</span><strong>− {money(sale.discount)}</strong></div>
        <div className="receipt-total"><span>Total paid</span><strong>{money(sale.total)}</strong></div>
      </div>
      <p className="receipt-thanks">Thank you for shopping with us.</p>
    </article>
  </Panel>
);

export default SaleDetail;
