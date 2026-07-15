import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function TopBar() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => {
        localStorage.removeItem('token');
        navigate('/login');
      });
  }, [navigate]);

  function handleLogout() {
    localStorage.removeItem('token');
    navigate('/login');
  }

  return (
    <div className="broadcast-bar">
      <div className="brand">
        <span className="dot" />
        WATCH INSIGHTS
      </div>
      {user && (
        <div className="user-chip">
          {user.avatar && <img src={user.avatar} alt="" />}
          <span>{user.name}</span>
          <button className="link-btn" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
