import { PackageSearch } from 'lucide-react';

const EmptyState = ({ message = 'Nothing here yet.' }) => (
  <div className="empty-state">
    <span className="empty-icon"><PackageSearch size={19} /></span>
    {message}
  </div>
);

export default EmptyState;
