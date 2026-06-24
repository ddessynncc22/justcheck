import { useState } from 'react';
import { leadAPI } from '../api/axios';

const LeadFormModal = ({ show, onClose }) => {
  const [form, setForm] = useState({ fullName: '', cafeName: '', email: '', phone: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName || !form.email) return;
    setLoading(true);
    setError('');
    try {
      await leadAPI.create(form);
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSubmitted(false);
    setForm({ fullName: '', cafeName: '', email: '', phone: '', message: '' });
    setError('');
    onClose();
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={handleClose}>
      <div className="absolute inset-0 bg-black/60" />
      <div className="relative bg-[#0f1117] rounded-2xl p-8 w-full max-w-md border border-white/10 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button onClick={handleClose} className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors">
          <span className="material-symbols-outlined">close</span>
        </button>
        {submitted ? (
          <div className="text-center py-8">
            <div className="w-14 h-14 mx-auto rounded-full bg-primary/20 flex items-center justify-center mb-5">
              <span className="material-symbols-outlined text-primary text-3xl">check</span>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Thank you!</h3>
            <p className="text-slate-400 text-sm">We'll reach out to you within 24 hours.</p>
            <button onClick={handleClose} className="mt-6 bg-primary text-white px-6 py-2.5 rounded-xl font-semibold text-sm hover:opacity-90 transition-all">
              Done
            </button>
          </div>
        ) : (
          <>
            <h3 className="text-xl font-bold text-white mb-1">Get Started</h3>
            <p className="text-slate-400 text-sm mb-6">Tell us about your cafe and we'll be in touch.</p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Full Name *</label>
                <input name="fullName" value={form.fullName} onChange={handleChange} required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-primary transition-colors" placeholder="Your name" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Cafe Name</label>
                <input name="cafeName" value={form.cafeName} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-primary transition-colors" placeholder="Your cafe" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Email *</label>
                <input name="email" type="email" value={form.email} onChange={handleChange} required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-primary transition-colors" placeholder="you@example.com" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Phone</label>
                <input name="phone" value={form.phone} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-primary transition-colors" placeholder="98XXXXXXXX" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Message</label>
                <textarea name="message" value={form.message} onChange={handleChange} rows={3} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-primary transition-colors resize-none" placeholder="Any specific requirements?" />
              </div>
              {error && <p className="text-red-400 text-xs">{error}</p>}
              <button type="submit" disabled={loading} className="w-full bg-primary text-white font-semibold py-3 rounded-xl hover:opacity-90 transition-all active:scale-95 disabled:opacity-50">
                {loading ? 'Sending...' : 'Submit'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default LeadFormModal;
