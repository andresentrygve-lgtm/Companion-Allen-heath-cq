import { useNavigate } from 'react-router-dom';

/** Går tilbake i historikken – eller til en fallback hvis siden ble åpnet direkte. */
export function useGoBack(fallback = '/') {
  const navigate = useNavigate();
  return () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate(fallback, { replace: true }));
}
