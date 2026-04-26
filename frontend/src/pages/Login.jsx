import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const s = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  card: { background: '#fff', borderRadius: 20, padding: 40, width: '100%', maxWidth: 420, boxShadow: '0 20px 60px rgba(0,0,0,0.15)' },
  logo: { textAlign: 'center', marginBottom: 32 },
  logoText: { fontSize: 28, fontWeight: 700, color: '#667eea' },
  sub: { fontSize: 14, color: '#888', marginTop: 4 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#444', marginBottom: 6 },
  input: { width: '100%', padding: '12px 16px', borderRadius: 10, border: '1.5px solid #e0e0e0', fontSize: 14, outline: 'none', marginBottom: 18, transition: 'border 0.2s' },
  btn: { width: '100%', padding: '13px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #667eea, #764ba2)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer' },
  link: { textAlign: 'center', marginTop: 20, fontSize: 13, color: '#888' },
  a: { color: '#667eea', fontWeight: 600, textDecoration: 'none' },
};

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handle = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post('/api/auth/login', form);
      const accessToken = res.data.accessToken || res.data.token;

      if (res.data.role === 'admin') {
        localStorage.removeItem('token');
        localStorage.removeItem('client');
        localStorage.removeItem('adminRefreshToken');
        if (!accessToken) throw new Error('Missing access token in login response');
        localStorage.setItem('adminToken', accessToken);
        if (res.data.refreshToken) {
          localStorage.setItem('adminRefreshToken', res.data.refreshToken);
        }
        toast.success('Welcome, Admin!');
        navigate('/admin');
      } else {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('refreshToken');
        if (!accessToken) throw new Error('Missing access token in login response');
        localStorage.setItem('token', accessToken);
        if (res.data.refreshToken) {
          localStorage.setItem('refreshToken', res.data.refreshToken);
        }
        localStorage.setItem('client', JSON.stringify(res.data.client));
        toast.success('Welcome back!');
        navigate('/dashboard');
      }
    } catch (err) {
      const msg = err.response?.data?.error || (err.request ? 'Cannot reach server. Please start backend on port 5000.' : 'Login failed');
      toast.error(msg);
    }
    setLoading(false);
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>
          <div style={s.logoText}>🎉 FestiveSend</div>
          <div style={s.sub}>by GoMindz — Sign in to your account</div>
        </div>
        <form onSubmit={handle}>
          <label style={s.label}>Email</label>
          <input style={s.input} type="email" placeholder="you@business.com"
            value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          <label style={s.label}>Password</label>
          <input style={s.input} type="password" placeholder="••••••••"
            value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
          <button style={s.btn} type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <div style={s.link}>
          Don't have an account? <Link to="/register" style={s.a}>Register here</Link>
        </div>
      </div>
    </div>
  );
}
