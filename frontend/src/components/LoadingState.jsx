import { LoaderCircle } from 'lucide-react';

export const Spinner = ({ size = 16 }) => (
  <LoaderCircle className="loading-spinner" size={size} aria-hidden="true" />
);

const LoadingState = ({ message = 'Loading...' }) => (
  <div className="loading-state" role="status">
    <Spinner size={22} />
    <span>{message}</span>
  </div>
);

export default LoadingState;
