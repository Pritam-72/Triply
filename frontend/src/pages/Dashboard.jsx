import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api';
import ThemeToggle from '../components/ThemeToggle';

export default function Dashboard() {
  const [joinCode, setJoinCode] = useState('');
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const createTrip = async () => {
    try {
      // For MVP: hardcoded destination, later use a map picker
      const res = await API.post('/api/trips', {
        destinationLat: 17.360589,
        destinationLng: 78.474235,
        destinationName: 'Charminar, Hyderabad'
      });
      navigate(`/trip/${res.data.id}`);
    } catch (error) {
      alert('Failed to create trip');
    }
  };

  const joinTrip = async () => {
    if (!joinCode.trim()) return;
    try {
      await API.post(`/api/trips/${joinCode}/join`);
      navigate(`/trip/${joinCode}`);
    } catch (error) {
      alert('Failed to join trip. Check the Trip ID.');
    }
  };

  return (
    <div style={{ maxWidth: 560, margin: '60px auto', padding: 24 }}>
      <div style={{
        background: 'var(--app-panel)',
        border: '1px solid var(--app-border)',
        borderRadius: 8,
        padding: 20
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <h2 style={{ margin: 0, fontSize: 22 }}>Slipstream Console</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <ThemeToggle />
            <button
              onClick={logout}
              style={{
                padding: '8px 12px',
                background: 'var(--app-panel)',
                color: '#f87171',
                border: '1px solid var(--app-border)',
                borderRadius: 4,
                cursor: 'pointer'
              }}
            >
              Logout
            </button>
          </div>
        </div>

        <p style={{ marginBottom: 18, color: 'var(--app-muted)' }}>Welcome, {user?.name}</p>

        <button 
          onClick={createTrip}
          style={{
            width: '100%',
            padding: 12,
            marginBottom: 16,
            background: '#3b82f6',
            color: '#fff',
            border: '1px solid #2f6fdb',
            borderRadius: 4,
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          Create New Trip
        </button>

        <div style={{ display: 'flex', gap: 8 }}>
          <input
            placeholder="Enter Trip ID"
            value={joinCode}
            onChange={e => setJoinCode(e.target.value)}
            style={{
              flex: 1,
              padding: '10px 0',
              background: 'transparent',
              color: 'var(--app-text)',
              border: 'none',
              borderBottom: '1px solid var(--app-border)',
              outline: 'none'
            }}
          />
          <button
            onClick={joinTrip}
            style={{
              padding: '10px 14px',
              background: 'var(--app-panel)',
              color: 'var(--app-text)',
              border: '1px solid var(--app-border)',
              borderRadius: 4,
              cursor: 'pointer'
            }}
          >
            Join
          </button>
        </div>
      </div>
    </div>
  );
}
