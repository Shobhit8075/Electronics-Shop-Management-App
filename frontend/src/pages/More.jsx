import {
  BarChart3,
  ClipboardList,
  FileText,
  Headphones,
  QrCode,
  ShoppingBag,
  UserRound,
  Users,
} from 'lucide-react';

const links = [
  { id: 'sales-history', label: 'Sales history', detail: 'Find bills and print invoices', icon: FileText },
  { id: 'purchase-history', label: 'Purchase history', detail: 'Review received stock', icon: ClipboardList },
  { id: 'customers', label: 'Customers', detail: 'Customer contact list', icon: Users },
  { id: 'suppliers', label: 'Suppliers', detail: 'Supplier contact list', icon: ShoppingBag },
  { id: 'service', label: 'Warranty & service', detail: 'Track repairs and warranty jobs', icon: Headphones },
  { id: 'expenses', label: 'Expenses', detail: 'Record shop costs', icon: ClipboardList },
  { id: 'reports', label: 'Reports', detail: 'Monthly sales and stock summary', icon: BarChart3 },
  { id: 'receive-payment', label: 'Receive payment', detail: 'Create a customer payment QR', icon: QrCode },
  { id: 'profile', label: 'Shop profile', detail: 'Contact details and password', icon: UserRound },
];

const More = ({ onNavigate }) => (
  <div className="more-grid">
    {links.map(({ id, label, detail, icon: Icon }) => (
      <button type="button" className="more-link-card" key={id} onClick={() => onNavigate(id)}>
        <span className="more-link-icon"><Icon size={20} /></span>
        <span><strong>{label}</strong><small>{detail}</small></span>
      </button>
    ))}
  </div>
);

export default More;
