import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const api = (token) => axios.create({ baseURL: '/api', headers: { Authorization: `Bearer ${token}` } });

const s = {
  page: { minHeight: '100vh', background: 'radial-gradient(circle at 10% 10%, #f4efe6 0%, #f6f8fc 45%, #eaf4f3 100%)' },
  nav: { backdropFilter: 'blur(8px)', background: 'rgba(255,255,255,0.88)', borderBottom: '1px solid #d9e5e3', padding: '0 24px', minHeight: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, position: 'sticky', top: 0, zIndex: 20 },
  logo: { fontSize: 22, fontWeight: 800, color: '#0f5c57', letterSpacing: 0.4 },
  navRight: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  bizName: { fontWeight: 700, color: '#1c2a39', fontSize: 13, background: '#ecf4f3', border: '1px solid #d2e6e4', padding: '6px 12px', borderRadius: 999 },
  logoutBtn: { padding: '8px 16px', borderRadius: 10, border: '1.5px solid #0f5c57', background: '#fff', color: '#0f5c57', cursor: 'pointer', fontWeight: 700, fontSize: 13 },
  main: { maxWidth: 1180, margin: '0 auto', padding: '30px 18px 36px' },
  topTitle: { fontSize: 29, fontWeight: 800, color: '#1b2e3b', letterSpacing: 0.2, marginBottom: 6 },
  topSub: { fontSize: 13, color: '#5d6f7f', marginBottom: 22 },
  statusBanner: (a) => ({
    background: a ? 'linear-gradient(135deg, #e7f7f3, #f4fffc)' : 'linear-gradient(135deg, #fff5e8, #fffdf8)',
    border: `1px solid ${a ? '#abd9ce' : '#f1c891'}`,
    borderLeft: `6px solid ${a ? '#1f8a70' : '#d97b1f'}`,
    borderRadius: 16,
    padding: '16px 18px',
    marginBottom: 22,
    fontSize: 14,
    color: '#2f3f52',
    boxShadow: '0 8px 24px rgba(27,46,59,0.06)'
  }),
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 22 },
  statCard: { background: '#ffffff', borderRadius: 16, padding: '18px 18px 16px', border: '1px solid #dbe7e5', boxShadow: '0 10px 26px rgba(16,43,58,0.08)' },
  statNum: { fontSize: 34, fontWeight: 800, color: '#0f5c57', lineHeight: 1 },
  statLabel: { fontSize: 12, color: '#5d6f7f', marginTop: 8, fontWeight: 600, letterSpacing: 0.2 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, marginBottom: 24 },
  card: { background: '#fff', borderRadius: 18, padding: 22, border: '1px solid #dbe7e5', boxShadow: '0 12px 28px rgba(16,43,58,0.08)' },
  cardTitle: { fontSize: 18, fontWeight: 800, color: '#163042', marginBottom: 8 },
  cardSub: { fontSize: 12, color: '#758697', marginBottom: 18 },
  inputRow: { display: 'flex', gap: 10, marginBottom: 10, flexWrap: 'wrap' },
  input: { flex: 1, minWidth: 180, padding: '11px 13px', borderRadius: 10, border: '1.5px solid #cddedb', fontSize: 14, outline: 'none', color: '#1c2a39', background: '#fcfefd' },
  addBtn: { padding: '11px 18px', borderRadius: 10, border: 'none', background: '#0f5c57', color: '#fff', fontWeight: 700, cursor: 'pointer' },
  divider: { display: 'flex', alignItems: 'center', gap: 10, margin: '14px 0', color: '#90a0ae', fontSize: 12, fontWeight: 600 },
  line: { flex: 1, height: 1, background: '#dbe7e5' },
  csvBtn: { width: '100%', padding: 11, borderRadius: 10, border: '1.5px dashed #0f5c57', background: '#eff8f7', color: '#0f5c57', fontWeight: 700, cursor: 'pointer' },
  contactList: { maxHeight: 320, overflowY: 'auto', marginTop: 14, paddingRight: 4 },
  contactItem: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 12px', borderRadius: 11, background: '#f7fbfb', marginBottom: 8, border: '1px solid #e2efec' },
  contactName: { fontWeight: 700, fontSize: 13, color: '#1e3246' },
  contactNum: { fontSize: 12, color: '#66798a', marginTop: 3 },
  delBtn: { padding: '5px 10px', borderRadius: 7, border: 'none', background: '#ffe9e4', color: '#a53a2d', cursor: 'pointer', fontSize: 12, fontWeight: 700 },
  logList: { maxHeight: 400, overflowY: 'auto', paddingRight: 4 },
  logItem: { padding: '12px 13px', borderRadius: 12, background: '#f7fbfb', marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #e2efec', gap: 10 },
  badge: (st) => ({ padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 800, background: st === 'sent' ? '#e4f5eb' : '#ffe8e5', color: st === 'sent' ? '#186d46' : '#a53a2d', whiteSpace: 'nowrap' }),
  empty: { textAlign: 'center', color: '#90a0ae', padding: '32px 0', fontSize: 14, fontWeight: 600 },
  sendCard: { background: '#fff', borderRadius: 18, padding: 22, border: '1px solid #dbe7e5', boxShadow: '0 12px 28px rgba(16,43,58,0.08)', marginBottom: 20 },
  textarea: { width: '100%', padding: '12px 13px', borderRadius: 10, border: '1.5px solid #cddedb', fontSize: 14, outline: 'none', minHeight: 100, resize: 'vertical', marginBottom: 12, color: '#1c2a39', background: '#fcfefd' },
  sendBtn: { padding: '11px 22px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#0f5c57,#3b7d77)', color: '#fff', fontWeight: 800, cursor: 'pointer', fontSize: 14 },
};

export default function Dashboard() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const client = JSON.parse(localStorage.getItem('client') || '{}');
  const http = api(token);
  const fileRef = useRef();

  const [contacts, setContacts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({});
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: '', phone_number: '' });
  const [customMsg, setCustomMsg] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    try {
      const [c, l, st, p] = await Promise.all([
        http.get('/contacts'), http.get('/logs'),
        http.get('/logs/stats'), http.get('/auth/me'),
      ]);
      setContacts(c.data); setLogs(l.data);
      setStats(st.data); setProfile(p.data);
    } catch { toast.error('Failed to load data'); }
  };

  const addContact = async (e) => {
    e.preventDefault();
    if (!form.phone_number) return;
    try {
      await http.post('/contacts', form);
      toast.success('Contact added');
      setForm({ name: '', phone_number: '' });
      loadAll();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const deleteContact = async (id) => {
    try { await http.delete(`/contacts/${id}`); toast.success('Deleted'); loadAll(); }
    catch { toast.error('Failed'); }
  };

  const handleCSV = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const lines = ev.target.result.split('\n').filter(l => l.trim());
      const parsed = lines.slice(1).map(line => {
        const [name, phone_number] = line.split(',').map(x => x.trim());
        return { name: name || '', phone_number };
      }).filter(c => c.phone_number);
      try {
        const res = await http.post('/contacts/bulk', { contacts: parsed });
        toast.success(res.data.message); loadAll();
      } catch { toast.error('CSV import failed'); }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const sendCustomMsg = async () => {
    if (!customMsg.trim()) return toast.error('Enter a message');
    setSending(true);
    try {
      const res = await http.post('/messages/send', { message: customMsg });
      toast.success(res.data.message);
      setCustomMsg('');
      loadAll();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to send'); }
    setSending(false);
  };

  const logout = () => { localStorage.clear(); navigate('/login'); };
  const isActive = profile?.is_active;

  return (
    <div style={s.page}>
      <nav style={s.nav}>
        <div style={s.logo}>🎉 FestiveSend</div>
        <div style={s.navRight}>
          <span style={s.bizName}>{client.business_name}</span>
          <button style={s.logoutBtn} onClick={logout}>Logout</button>
        </div>
      </nav>

      <div style={s.main}>
        <div style={s.topTitle}>Customer Workspace</div>
        <div style={s.topSub}>Manage contacts, send campaigns, and track delivery performance from one clean panel.</div>

        {/* Status */}
        <div style={s.statusBanner(isActive)}>
          {isActive
            ? '✅ Your account is active. Messages will be sent automatically at 8:00 AM on every festival day.'
            : '⏳ Your account is pending activation. Our team will activate it within 24 hours after payment verification.'}
        </div>

        {/* Stats */}
        <div style={s.statsGrid}>
          <div style={s.statCard}><div style={s.statNum}>{stats.total_contacts || 0}</div><div style={s.statLabel}>Total Contacts</div></div>
          <div style={s.statCard}><div style={s.statNum}>{stats.total_sent || 0}</div><div style={s.statLabel}>Messages Sent</div></div>
          <div style={s.statCard}><div style={s.statNum}>{stats.total_failed || 0}</div><div style={s.statLabel}>Failed</div></div>
        </div>

        {/* Manual Send */}
        <div style={s.sendCard}>
          <div style={s.cardTitle}>📨 Send Custom Message Now</div>
          <div style={{ fontSize: 13, color: '#758697', marginBottom: 12 }}>
            Send any message immediately to all your {stats.total_contacts || 0} contacts. Use this for promotions, announcements, or special occasions.
          </div>
          <textarea style={s.textarea} placeholder="Type your message here..."
            value={customMsg} onChange={e => setCustomMsg(e.target.value)} disabled={!isActive} />
          <button style={{ ...s.sendBtn, opacity: isActive ? 1 : 0.5, cursor: isActive ? 'pointer' : 'not-allowed' }}
            onClick={sendCustomMsg} disabled={!isActive || sending}>
            {sending ? 'Sending...' : `📤 Send to All ${stats.total_contacts || 0} Contacts`}
          </button>
          {!isActive && <span style={{ fontSize: 12, color: '#e65100', marginLeft: 12 }}>Account must be active to send messages</span>}
        </div>

        <div style={s.grid}>
          {/* Contacts */}
          <div style={s.card}>
            <div style={s.cardTitle}>👥 Manage Contacts</div>
            <div style={s.cardSub}>Add contacts one by one or upload them with a CSV file.</div>
            <form onSubmit={addContact}>
              <div style={s.inputRow}>
                <input style={s.input} placeholder="Name (optional)"
                  value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div style={s.inputRow}>
                <input style={s.input} placeholder="Phone (e.g. 919876543210)"
                  value={form.phone_number} onChange={e => setForm({ ...form, phone_number: e.target.value })} required />
                <button style={s.addBtn} type="submit">Add</button>
              </div>
            </form>
            <div style={s.divider}><div style={s.line} /><span>or import CSV</span><div style={s.line} /></div>
            <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleCSV} />
            <button style={s.csvBtn} onClick={() => fileRef.current.click()}>📁 Upload CSV (name, phone_number)</button>
            <div style={s.contactList}>
              {contacts.length === 0
                ? <div style={s.empty}>No contacts yet.</div>
                : contacts.map(c => (
                  <div key={c.id} style={s.contactItem}>
                    <div>
                      <div style={s.contactName}>{c.name || 'No name'}</div>
                      <div style={s.contactNum}>+{c.phone_number}</div>
                    </div>
                    <button style={s.delBtn} onClick={() => deleteContact(c.id)}>Delete</button>
                  </div>
                ))}
            </div>
          </div>

          {/* Logs */}
          <div style={s.card}>
            <div style={s.cardTitle}>📋 Message History</div>
            <div style={s.cardSub}>Latest outgoing messages and delivery status updates.</div>
            <div style={s.logList}>
              {logs.length === 0
                ? <div style={s.empty}>No messages sent yet.</div>
                : logs.map(l => (
                  <div key={l.id} style={s.logItem}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>🎊 {l.festival_name}</div>
                      <div style={{ fontSize: 12, color: '#666' }}>{l.contact_name || 'Unknown'} — +{l.phone_number}</div>
                      <div style={{ fontSize: 11, color: '#aaa' }}>{new Date(l.sent_at).toLocaleString('en-IN')}</div>
                    </div>
                    <div style={s.badge(l.status)}>{l.status}</div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
