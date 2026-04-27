import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const normalizePhone = (value = '') => value.replace(/\D/g, '');

const getErrorMessage = (err, fallback = 'Failed') => {
  const details = err?.response?.data?.details;
  if (Array.isArray(details) && details.length > 0) {
    return details.map(d => d.message).join(', ');
  }
  return err?.response?.data?.error || fallback;
};

const s = {
  page: { minHeight: '100vh', background: 'radial-gradient(circle at 90% 0%, #f0f6ff 0%, #edf2fb 35%, #f8f6f1 100%)' },
  nav: { background: 'linear-gradient(135deg, #13263f, #224b5e)', padding: '0 22px', minHeight: 76, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, borderBottom: '1px solid #254e68' },
  navLogo: { fontSize: 21, fontWeight: 800, color: '#f0fbff', letterSpacing: 0.3 },
  navRight: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  badge: { background: '#efb949', color: '#213548', fontSize: 11, fontWeight: 800, padding: '4px 11px', borderRadius: 999 },
  logoutBtn: { padding: '8px 16px', borderRadius: 10, border: '1.5px solid #f0fbff', background: 'transparent', color: '#f0fbff', cursor: 'pointer', fontWeight: 700, fontSize: 13 },
  main: { maxWidth: 1240, margin: '0 auto', padding: '28px 16px 36px' },
  title: { fontSize: 30, fontWeight: 800, color: '#1c3349', marginBottom: 6, letterSpacing: 0.2 },
  subTitle: { fontSize: 13, color: '#637589', marginBottom: 22 },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: 16, marginBottom: 22 },
  statCard: { background: '#fff', borderRadius: 16, padding: 20, border: '1px solid #d9e4ef', boxShadow: '0 12px 24px rgba(15,43,71,0.08)' },
  statNum: { fontSize: 34, fontWeight: 800, color: '#1d5173', lineHeight: 1 },
  statLabel: { fontSize: 12, color: '#6f7f90', marginTop: 8, fontWeight: 600 },
  tableShell: { background: '#fff', borderRadius: 18, boxShadow: '0 12px 24px rgba(15,43,71,0.08)', border: '1px solid #d9e4ef', overflow: 'hidden' },
  tableTop: { padding: '14px 16px', borderBottom: '1px solid #e7edf4', fontSize: 13, color: '#4f6478', fontWeight: 600 },
  tableScroll: { overflowX: 'auto' },
  table: { minWidth: 1080 },
  tableHeader: { display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr 1fr 1.5fr 1.8fr', background: '#1a354f', padding: '14px 16px', gap: 10 },
  thCell: { fontSize: 11, fontWeight: 800, color: '#d9ebf6', textTransform: 'uppercase', letterSpacing: 0.5 },
  row: (i) => ({ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr 1fr 1.5fr 1.8fr', padding: '15px 16px', gap: 10, background: i % 2 === 0 ? '#f8fbff' : '#fff', borderBottom: '1px solid #edf2f8', alignItems: 'center' }),
  cell: { fontSize: 13, color: '#1f2f40' },
  cellSub: { fontSize: 11, color: '#6f7f90', marginTop: 2 },
  statusBadge: (a) => ({ display: 'inline-block', padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 800, background: a ? '#e4f5eb' : '#fff1dc', color: a ? '#186d46' : '#a75d13' }),
  planBadge: { display: 'inline-block', padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 800, background: '#e8f2ff', color: '#255783' },
  actionWrap: { display: 'flex', gap: 6, flexWrap: 'wrap' },
  actionBtn: (c) => ({ padding: '6px 11px', borderRadius: 8, border: 'none', background: c, color: '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 700 }),
  modal: { position: 'fixed', inset: 0, background: 'rgba(8, 20, 34, 0.56)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 14 },
  modalCard: { background: '#fff', borderRadius: 18, padding: 24, width: '100%', maxWidth: 510, border: '1px solid #d9e4ef', boxShadow: '0 20px 52px rgba(7, 23, 39, 0.3)' },
  modalTitle: { fontSize: 19, fontWeight: 800, color: '#20374c', marginBottom: 16 },
  label: { display: 'block', fontSize: 13, fontWeight: 700, color: '#3a4d62', marginBottom: 6 },
  input: { width: '100%', padding: '10px 13px', borderRadius: 10, border: '1.5px solid #c9d8e6', fontSize: 14, outline: 'none', marginBottom: 12, color: '#1f2f40' },
  textarea: { width: '100%', padding: '10px 13px', borderRadius: 10, border: '1.5px solid #c9d8e6', fontSize: 14, outline: 'none', marginBottom: 12, minHeight: 100, resize: 'vertical', color: '#1f2f40' },
  modalBtns: { display: 'flex', gap: 10, marginTop: 6, flexWrap: 'wrap' },
  saveBtn: { flex: 1, minWidth: 160, padding: 12, borderRadius: 10, border: 'none', background: '#1b5277', color: '#fff', fontWeight: 800, cursor: 'pointer' },
  cancelBtn: { flex: 1, minWidth: 120, padding: 12, borderRadius: 10, border: '1.5px solid #d2dce8', background: '#fff', color: '#536579', fontWeight: 700, cursor: 'pointer' },
  logsModal: { position: 'fixed', inset: 0, background: 'rgba(8, 20, 34, 0.56)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 14 },
  logsCard: { background: '#fff', borderRadius: 18, padding: 22, width: '100%', maxWidth: 760, maxHeight: '84vh', overflowY: 'auto', border: '1px solid #d9e4ef', boxShadow: '0 20px 52px rgba(7, 23, 39, 0.3)' },
  logItem: { padding: '12px 13px', borderRadius: 11, background: '#f7fbff', marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #e2ebf5', gap: 10 },
  logBadge: (st) => ({ padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 800, background: st === 'sent' ? '#e4f5eb' : '#ffe8e5', color: st === 'sent' ? '#186d46' : '#a53a2d' }),
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const http = useMemo(() => {
    const instance = axios.create({ baseURL: '/api' });

    instance.interceptors.request.use((config) => {
      const token = localStorage.getItem('adminToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    instance.interceptors.response.use(
      (response) => response,
      async (error) => {
        const original = error.config;
        const status = error?.response?.status;

        if (status === 401 && !original._retry) {
          original._retry = true;
          const refreshToken = localStorage.getItem('adminRefreshToken');

          if (!refreshToken) {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminRefreshToken');
            toast.error('Admin session expired. Please login again.');
            navigate('/login');
            return Promise.reject(error);
          }

          try {
            const refreshRes = await axios.post('/api/auth/refresh', { refreshToken });
            const newAccessToken = refreshRes.data?.accessToken;

            if (!newAccessToken) {
              throw new Error('No access token returned from refresh');
            }

            localStorage.setItem('adminToken', newAccessToken);
            original.headers.Authorization = `Bearer ${newAccessToken}`;
            return instance(original);
          } catch (refreshErr) {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminRefreshToken');
            toast.error('Admin session expired. Please login again.');
            navigate('/login');
            return Promise.reject(refreshErr);
          }
        }

        return Promise.reject(error);
      }
    );

    return instance;
  }, [navigate]);
  const [clients, setClients] = useState([]);
  const [activateModal, setActivateModal] = useState(null);
  const [credentialModalMode, setCredentialModalMode] = useState('activate');
  const [sendModal, setSendModal] = useState(null);
  const [logsModal, setLogsModal] = useState(null);
  const [logs, setLogs] = useState([]);
  const [activateForm, setActivateForm] = useState({ phone_number_id: '', access_token: '', whatsapp_number: '' });
  const [customMsg, setCustomMsg] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => { loadClients(); }, []);

  const loadClients = async () => {
    try {
      const res = await http.get('/admin/clients');
      setClients(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load clients'));
    }
  };

  const saveClientCredentials = async () => {
    const isActivateMode = credentialModalMode === 'activate';
    const cleanedWhatsappNumber = normalizePhone(activateForm.whatsapp_number);

    try {
      if (isActivateMode) {
        if (!activateForm.phone_number_id || !activateForm.access_token || !cleanedWhatsappNumber)
          return toast.error('All fields required');

        if (cleanedWhatsappNumber.length < 10 || cleanedWhatsappNumber.length > 15) {
          return toast.error('WhatsApp number must be 10-15 digits');
        }

        await http.put(`/admin/clients/${activateModal.id}/activate`, {
          ...activateForm,
          whatsapp_number: cleanedWhatsappNumber,
        });
        toast.success(`✅ ${activateModal.business_name} activated!`);
      } else {
        const payload = {};

        if (activateForm.phone_number_id?.trim()) {
          payload.phone_number_id = activateForm.phone_number_id.trim();
        }

        if (activateForm.access_token?.trim()) {
          payload.access_token = activateForm.access_token.trim();
        }

        if (activateForm.whatsapp_number?.trim()) {
          if (cleanedWhatsappNumber.length < 10 || cleanedWhatsappNumber.length > 15) {
            return toast.error('WhatsApp number must be 10-15 digits');
          }
          payload.whatsapp_number = cleanedWhatsappNumber;
        }

        if (Object.keys(payload).length === 0) {
          return toast.error('Enter at least one field to update');
        }

        await http.put(`/admin/clients/${activateModal.id}/details`, payload);
        toast.success(`✅ ${activateModal.business_name} details updated!`);
      }

      setActivateModal(null);
      setCredentialModalMode('activate');
      setActivateForm({ phone_number_id: '', access_token: '', whatsapp_number: '' });
      loadClients();
    } catch (err) {
      toast.error(getErrorMessage(err, isActivateMode ? 'Failed to activate client' : 'Failed to update details'));
    }
  };

  const deactivate = async (client) => {
    if (!window.confirm(`Deactivate ${client.business_name}?`)) return;
    try {
      await http.put(`/admin/clients/${client.id}/deactivate`);
      toast.success('Deactivated');
      loadClients();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to deactivate client'));
    }
  };

  const sendMsg = async () => {
    if (!customMsg.trim()) return toast.error('Enter a message');
    setSending(true);
    try {
      const res = await http.post(`/admin/clients/${sendModal.id}/send`, { message: customMsg });
      toast.success(res.data.message);
      setSendModal(null);
      setCustomMsg('');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send message'));
    }
    setSending(false);
  };

  const viewLogs = async (client) => {
    try {
      const res = await http.get(`/admin/clients/${client.id}/logs`);
      setLogs(res.data);
      setLogsModal(client);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load logs'));
    }
  };

  const logout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminRefreshToken');
    navigate('/login');
  };

  const active = clients.filter(c => c.is_active).length;
  const pending = clients.filter(c => !c.is_active).length;

  return (
    <div style={s.page}>
      <nav style={s.nav}>
        <div style={s.navLogo}>🛡️ GoMindz Admin Panel</div>
        <div style={s.navRight}>
          <span style={s.badge}>ADMIN</span>
          <button style={s.logoutBtn} onClick={logout}>Logout</button>
        </div>
      </nav>

      <div style={s.main}>
        <div style={s.title}>Client Management</div>
        <div style={s.subTitle}>Approve client accounts, monitor activity, and run manual campaigns from a single admin command center.</div>

        {/* Stats */}
        <div style={s.statsGrid}>
          <div style={s.statCard}>
            <div style={s.statNum}>{clients.length}</div>
            <div style={s.statLabel}>Total Registered Clients</div>
          </div>
          <div style={s.statCard}>
            <div style={{ ...s.statNum, color: '#2e7d32' }}>{active}</div>
            <div style={s.statLabel}>Active Clients</div>
          </div>
          <div style={s.statCard}>
            <div style={{ ...s.statNum, color: '#e65100' }}>{pending}</div>
            <div style={s.statLabel}>Pending Activation</div>
          </div>
        </div>

        {/* Clients Table */}
        <div style={s.tableShell}>
          <div style={s.tableTop}>Registered Clients</div>
          <div style={s.tableScroll}>
            <div style={s.table}>
              <div style={s.tableHeader}>
                <div style={s.thCell}>Business</div>
                <div style={s.thCell}>Email / WhatsApp</div>
                <div style={s.thCell}>Plan</div>
                <div style={s.thCell}>Contacts</div>
                <div style={s.thCell}>Status</div>
                <div style={s.thCell}>Registered</div>
                <div style={s.thCell}>Actions</div>
              </div>

              {clients.length === 0
                ? <div style={{ textAlign: 'center', padding: 40, color: '#90a0ae', fontWeight: 600 }}>No clients registered yet</div>
                : clients.map((c, i) => (
                  <div key={c.id} style={s.row(i)}>
                    <div>
                      <div style={{ ...s.cell, fontWeight: 800 }}>{c.business_name}</div>
                      <div style={s.cellSub}>ID: {c.id}</div>
                    </div>
                    <div>
                      <div style={s.cell}>{c.email}</div>
                      <div style={s.cellSub}>📱 {c.whatsapp_number || 'Not provided'}</div>
                    </div>
                    <div><span style={s.planBadge}>{c.plan}</span></div>
                    <div style={{ ...s.cell, fontWeight: 800 }}>{c.contact_count}</div>
                    <div><span style={s.statusBadge(c.is_active)}>{c.is_active ? '✅ Active' : '⏳ Pending'}</span></div>
                    <div style={s.cellSub}>{new Date(c.created_at).toLocaleDateString('en-IN')}</div>
                    <div style={s.actionWrap}>
                      {!c.is_active
                        ? <button style={s.actionBtn('#186d46')} onClick={() => {
                            setCredentialModalMode('activate');
                            setActivateModal(c);
                            setActivateForm({ phone_number_id: '', access_token: '', whatsapp_number: c.whatsapp_number || '' });
                          }}>
                            Activate
                          </button>
                        : <>
                            <button style={s.actionBtn('#2f7b9f')} onClick={() => {
                              setCredentialModalMode('edit');
                              setActivateModal(c);
                              setActivateForm({
                                phone_number_id: c.phone_number_id || '',
                                access_token: '',
                                whatsapp_number: c.whatsapp_number || ''
                              });
                            }}>
                              Edit Details
                            </button>
                            <button style={s.actionBtn('#b13f34')} onClick={() => deactivate(c)}>Deactivate</button>
                          </>
                      }
                      <button style={s.actionBtn('#1b5277')} onClick={() => setSendModal(c)}>Send Msg</button>
                      <button style={s.actionBtn('#576b80')} onClick={() => viewLogs(c)}>Logs</button>
                    </div>
                  </div>
                ))}
            </div>
        </div>
      </div>

      {/* Activate Modal */}
      {activateModal && (
        <div style={s.modal}>
          <div style={s.modalCard}>
            <div style={s.modalTitle}>
              {credentialModalMode === 'activate' ? '✅ Activate' : '✏️ Edit Details'}: {activateModal.business_name}
            </div>
            <label style={s.label}>Their WhatsApp Number (with country code)</label>
            <input style={s.input} placeholder="919876543210" value={activateForm.whatsapp_number}
              onChange={e => setActivateForm({ ...activateForm, whatsapp_number: e.target.value })} />
            <label style={s.label}>Meta Phone Number ID</label>
            <input style={s.input} placeholder="1131421096713433" value={activateForm.phone_number_id}
              onChange={e => setActivateForm({ ...activateForm, phone_number_id: e.target.value })} />
            <label style={s.label}>Meta Access Token</label>
            <input style={s.input} placeholder="EAAOHpg..." value={activateForm.access_token}
              onChange={e => setActivateForm({ ...activateForm, access_token: e.target.value })} />
            {credentialModalMode === 'edit' && (
              <div style={{ fontSize: 12, color: '#6f7f90', marginTop: -4, marginBottom: 10 }}>
                Leave any field unchanged if you do not want to update it.
              </div>
            )}
            <div style={s.modalBtns}>
              <button style={s.saveBtn} onClick={saveClientCredentials}>
                {credentialModalMode === 'activate' ? 'Activate Client ✅' : 'Save Changes ✅'}
              </button>
              <button style={s.cancelBtn} onClick={() => {
                setActivateModal(null);
                setCredentialModalMode('activate');
              }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Message Modal */}
      {sendModal && (
        <div style={s.modal}>
          <div style={s.modalCard}>
            <div style={s.modalTitle}>📤 Send Message to: {sendModal.business_name}</div>
            <div style={{ fontSize: 13, color: '#888', marginBottom: 14 }}>
              This will send to all {sendModal.contact_count} contacts of this client.
            </div>
            <label style={s.label}>Your Message</label>
            <textarea style={s.textarea} placeholder="Type your message here..."
              value={customMsg} onChange={e => setCustomMsg(e.target.value)} />
            <div style={s.modalBtns}>
              <button style={s.saveBtn} onClick={sendMsg} disabled={sending}>
                {sending ? 'Sending...' : `Send to ${sendModal.contact_count} contacts`}
              </button>
              <button style={s.cancelBtn} onClick={() => { setSendModal(null); setCustomMsg(''); }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Logs Modal */}
      {logsModal && (
        <div style={s.logsModal}>
          <div style={s.logsCard}>
            <div style={{ ...s.modalTitle, marginBottom: 16 }}>📋 Logs: {logsModal.business_name}</div>
            {logs.length === 0
              ? <div style={{ textAlign: 'center', color: '#90a0ae', padding: 40 }}>No messages sent yet</div>
              : logs.map(l => (
                <div key={l.id} style={s.logItem}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>🎊 {l.festival_name}</div>
                    <div style={{ fontSize: 12, color: '#536579' }}>{l.contact_name || 'Unknown'} — +{l.phone_number}</div>
                    <div style={{ fontSize: 11, color: '#90a0ae' }}>{new Date(l.sent_at).toLocaleString('en-IN')}</div>
                  </div>
                  <span style={s.logBadge(l.status)}>{l.status}</span>
                </div>
              ))}
            <button style={{ ...s.cancelBtn, marginTop: 16 }} onClick={() => setLogsModal(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
    </div>
  );
}
