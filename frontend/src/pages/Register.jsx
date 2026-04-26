import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const plans = [
  { id: 'starter', label: 'Starter', price: '₹499/mo', limit: '200 contacts' },
  { id: 'business', label: 'Business', price: '₹999/mo', limit: '1000 contacts' },
  { id: 'enterprise', label: 'Enterprise', price: '₹2499/mo', limit: 'Unlimited' },
];

const s = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: 20 },
  card: { background: '#fff', borderRadius: 20, padding: 40, width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.15)' },
  logo: { textAlign: 'center', marginBottom: 28 },
  logoText: { fontSize: 26, fontWeight: 700, color: '#667eea' },
  sub: { fontSize: 13, color: '#888', marginTop: 4 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#444', marginBottom: 6 },
  input: { width: '100%', padding: '12px 16px', borderRadius: 10, border: '1.5px solid #e0e0e0', fontSize: 14, outline: 'none', marginBottom: 16 },
  planGrid: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 20 },
  planCard: (sel) => ({ border: `2px solid ${sel ? '#667eea' : '#e0e0e0'}`, borderRadius: 12, padding: '12px 8px', textAlign: 'center', cursor: 'pointer', background: sel ? '#f0f0ff' : '#fff' }),
  planLabel: { fontWeight: 700, fontSize: 13, color: '#333' },
  planPrice: { fontSize: 12, color: '#667eea', fontWeight: 600, marginTop: 2 },
  planLimit: { fontSize: 11, color: '#888', marginTop: 2 },
  btn: { width: '100%', padding: 13, borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #667eea, #764ba2)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer' },
  notice: { background: '#fff8e1', border: '1px solid #ffe082', borderRadius: 10, padding: 12, fontSize: 12, color: '#795548', marginBottom: 18 },
  link: { textAlign: 'center', marginTop: 18, fontSize: 13, color: '#888' },
  a: { color: '#667eea', fontWeight: 600, textDecoration: 'none' },
};

export default function Register() {
  const [form, setForm] = useState({ business_name: '', email: '', password: '', whatsapp_number: '', plan: 'starter' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handle = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('/api/auth/register', form);
      toast.success('Registered! Our team will activate your account within 24 hours.');
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    }
    setLoading(false);
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>
          <div style={s.logoText}>🎉 FestiveSend</div>
          <div style={s.sub}>Create your business account</div>
        </div>
        <div style={s.notice}>
          ⚡ After registration, our team will contact you to set up your WhatsApp number. Service starts within 24 hours.
        </div>
        <form onSubmit={handle}>
          <label style={s.label}>Business Name</label>
          <input style={s.input} type="text" placeholder="Your Business Name"
            value={form.business_name} onChange={e => setForm({ ...form, business_name: e.target.value })} required />
          <label style={s.label}>Email</label>
          <input style={s.input} type="email" placeholder="you@business.com"
            value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          <label style={s.label}>Password</label>
          <input style={s.input} type="password" placeholder="Min 8 characters"
            value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
          <label style={s.label}>Your Business WhatsApp Number</label>
          <input style={s.input} type="text" placeholder="919876543210 (with country code, no +)"
            value={form.whatsapp_number} onChange={e => setForm({ ...form, whatsapp_number: e.target.value })} required />
          <label style={s.label}>Choose Plan</label>
          <div style={s.planGrid}>
            {plans.map(p => (
              <div key={p.id} style={s.planCard(form.plan === p.id)} onClick={() => setForm({ ...form, plan: p.id })}>
                <div style={s.planLabel}>{p.label}</div>
                <div style={s.planPrice}>{p.price}</div>
                <div style={s.planLimit}>{p.limit}</div>
              </div>
            ))}
          </div>
          <button style={s.btn} type="submit" disabled={loading}>
            {loading ? 'Registering...' : 'Register & Request Activation'}
          </button>
        </form>
        <div style={s.link}>
          Already have an account? <Link to="/login" style={s.a}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
