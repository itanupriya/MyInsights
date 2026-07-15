import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export default function AuthCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const token = params.get('token');
    if (token) {
      localStorage.setItem('token', token);
      navigate('/upload', { replace: true });
    } else {
      navigate('/login?error=1', { replace: true });
    }
  }, [params, navigate]);

  return (
    <div className="center-stage">
      <div className="loading-state">SIGNING YOU IN…</div>
    </div>
  );
}
