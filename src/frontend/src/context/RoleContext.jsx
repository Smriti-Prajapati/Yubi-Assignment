import { useAuth } from './AuthContext.jsx';

export function useRole() {
  const { user } = useAuth();
  const role = user?.role;
  return {
    isAdmin: role === 'ADMIN',
    isReviewer: role === 'REVIEWER',
    isViewer: role === 'VIEWER',
    canEdit: role === 'ADMIN' || role === 'REVIEWER',
    canAdminister: role === 'ADMIN',
  };
}
