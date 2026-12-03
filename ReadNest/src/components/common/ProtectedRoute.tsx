import { useEffect, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { hydrateUserSession } from '../../features/auth/authSlice';
import { LoadingSpinner } from './LoadingSpinner';

export function ProtectedUserRoute({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const { user, authChecked } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (!authChecked) {
      void dispatch(hydrateUserSession());
    }
  }, [authChecked, dispatch]);

  if (!authChecked) {
    return <LoadingSpinner fullPage message="Checking session..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  return <>{children}</>;
}
