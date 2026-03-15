import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api';
import ThemeToggle from '../components/ThemeToggle';

export default function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/api/auth/signup', { name, email, password });
      login(res.data.user, res.data.token);
      navigate('/dashboard');
    } catch {
      setError('Email already in use or invalid data');
    }
  };

  return (
    <div style={{ maxWidth: 420, margin: '80px auto', padding: 24 }}>
      <div style={{ background: 'var(--app-panel)', border: '1px solid var(--app-border)', borderRadius: 8, padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <h2 style={{ margin: 0 }}>Create Account</h2>
          <ThemeToggle />
        </div>
        {error && <p style={{ color: '#f87171', marginBottom: 10 }}>{error}</p>}
        <form onSubmit={handleSignup}>
        <input
          type="text" 
          placeholder="Name" 
          value={name}
          onChange={e => setName(e.target.value)}
          style={{
            display: 'block',
            width: '100%',
            marginBottom: 12,
            padding: '10px 0',
            background: 'transparent',
            color: 'var(--app-text)',
            border: 'none',
            borderBottom: '1px solid var(--app-border)',
            outline: 'none'
          }}
          required
        />
        <input
          type="email" 
          placeholder="Email" 
          value={email}
          onChange={e => setEmail(e.target.value)}
          style={{
            display: 'block',
            width: '100%',
            marginBottom: 12,
            padding: '10px 0',
            background: 'transparent',
            color: 'var(--app-text)',
            border: 'none',
            borderBottom: '1px solid var(--app-border)',
            outline: 'none'
          }}
          required
        />
        <input
          type="password" 
          placeholder="Password" 
          value={password}
          onChange={e => setPassword(e.target.value)}
          style={{
            display: 'block',
            width: '100%',
            marginBottom: 16,
            padding: '10px 0',
            background: 'transparent',
            color: 'var(--app-text)',
            border: 'none',
            borderBottom: '1px solid var(--app-border)',
            outline: 'none'
          }}
          required
        />
        <button 
          type="submit"
          style={{
            width: '100%',
            padding: 11,
            background: '#3b82f6',
            color: 'white',
            border: '1px solid #2f6fdb',
            borderRadius: 4,
            cursor: 'pointer',
            fontWeight: 600
          }}
        >
          Sign Up
        </button>
      </form>
        <p style={{ marginTop: 16, textAlign: 'center', color: 'var(--app-muted)' }}>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}
