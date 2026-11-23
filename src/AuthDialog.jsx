import React, { useState } from 'react';
import { ArrowRight, LockKeyhole, Mail, UserRound, X } from 'lucide-react';
import { apiRequest } from './api.js';

export default function AuthDialog({ onClose, onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const result = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      onAuthenticated(result.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop auth-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="booking-modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <div className="modal-header">
          <div><span className="section-kicker">VIBE CINEMAS · THÀNH VIÊN</span><h2 id="auth-title">{mode === 'login' ? 'Chào mừng bạn trở lại.' : 'Tạo tài khoản mới.'}</h2></div>
          <button className="modal-close" onClick={onClose} type="button" aria-label="Đóng"><X size={20} /></button>
        </div>
        <form className="auth-form" onSubmit={submit}>
          {mode === 'register' && <label><span>Họ và tên</span><div><UserRound size={17} /><input autoComplete="name" required minLength={2} maxLength={60} value={name} onChange={(event) => setName(event.target.value)} placeholder="Tên của bạn" /></div></label>}
          <label><span>Email</span><div><Mail size={17} /><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="ban@email.com" /></div></label>
          <label><span>Mật khẩu</span><div><LockKeyhole size={17} /><input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Ít nhất 8 ký tự" /></div></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={submitting}>{submitting ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'} <ArrowRight size={16} /></button>
        </form>
        <p className="auth-switch">{mode === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'} <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Đăng ký' : 'Đăng nhập'}</button></p>
      </section>
    </div>
  );
}
