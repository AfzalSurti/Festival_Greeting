import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const s = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' },
  card: { background: '#fff', borderRadius: 20, padding: 40, width: '100%', maxWidth: 400, boxShadow: '0 20px 60px rgba(0,0,0,0.4)' },
  logo: { textAlign: 'center', marginBottom: 28 },
  logoText: { fontSize: 26, fontWeight: 700, color: '#1a1a2e' },
  sub: { fontSize: 13, color: '#888', marginTop: 4 },
  badge: { display: 'inline-block', background: '#fff0f0', color: '#c62828', fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, marginTop: 6 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#444', marginBottom: 6 },
  input: { width: '100%', padding: '12px 16px', borderRadius: 10, border: '1.5px solid #e0e0e0', fontSize: 14, outline: 'none', marginBottom: 16 },
  btn: { width: '100%', padding: 13, borderRadius: 10, border: 'none', background: '#1a1a2e', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer' },
};

export default function AdminLogin() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handle = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post('/api/admin/login', form);
      localStorage.setItem('adminToken', res.data.token);
      toast.success('Welcome, Admin!');
      navigate('/admin');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed');
    }
    setLoading(false);
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>
          <div style={s.logoText}>🛡️ GoMindz Admin</div>
          <div style={s.sub}>Internal Management Panel</div>
          <div style={s.badge}>ADMIN ONLY</div>
        </div>
        <form onSubmit={handle}>
          <label style={s.label}>Admin Email</label>
          <input style={s.input} type="email" placeholder="admin@gomindz.com"
            value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          <label style={s.label}>Password</label>
          <input style={s.input} type="password" placeholder="••••••••"
            value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
          <button style={s.btn} type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In as Admin'}
          </button>
        </form>
      </div>
    </div>
  );
}
