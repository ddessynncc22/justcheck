import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LeadFormModal from '../../components/LeadFormModal';

const LandingPage = () => {
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('active');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -50px 0px' }
    );

    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen">
      <header style={{ background: 'rgba(4, 5, 10, 0.5)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)', borderBottom: '1px solid rgba(255,255,255,0.04)' }} className="fixed top-0 w-full z-50">
        <div className="flex justify-between items-center px-margin-mobile h-14 w-full max-w-container-max mx-auto">
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-black tracking-tight text-white">Cafe</span>
            <span className="text-lg font-black tracking-tight text-[#8587f0]">SaaS</span>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="bg-white/10 text-white px-4 py-1.5 rounded-lg text-sm font-semibold hover:bg-white/15 active:scale-95 transition-all"
          >
            Get Started
          </button>
        </div>
      </header>

      <main>
        <section className="relative min-h-[100vh] text-white pt-24 pb-stack-xl px-margin-mobile overflow-hidden flex flex-col items-center text-center" style={{ background: '#04050a' }}>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] pointer-events-none z-0">
            <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle at center, rgba(70,72,212,0.3) 0%, rgba(70,72,212,0.1) 30%, transparent 60%)' }} />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow-[0_0_40px_12px_rgba(255,255,255,0.4)]" />
          </div>
          <div className="relative z-10 max-w-2xl mx-auto space-y-stack-md">
            <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-primary-fixed">Now in development — launching soon</span>
            </div>
            <h1 className="text-[40px] leading-[1.1] font-extrabold tracking-tight sm:text-6xl">
              The Future of Cafe <br />
              <span className="text-white">Management in Nepal.</span>
            </h1>
            <p className="text-lg text-slate-400 font-medium leading-relaxed px-4">
              The high-fidelity web-based POS, inventory, and reporting platform designed for the modern Nepali hospitality scene.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 pt-6 justify-center">
              <button
                onClick={() => setShowModal(true)}
                className="bg-primary text-white font-bold px-8 py-4 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all hover:bg-primary-container"
              >
                Start Free Trial <span className="material-symbols-outlined">arrow_forward</span>
              </button>
              <button className="bg-white/5 border border-white/10 text-white font-bold px-8 py-4 rounded-2xl backdrop-blur-md active:scale-95 transition-all hover:bg-white/10">
                Watch Demo
              </button>
            </div>
          </div>
          <div className="relative mt-20 max-w-4xl w-full mx-auto px-margin-mobile z-20">
            <div className="floating-preview animate-float rounded-2xl p-2 bg-slate-900 border-[6px] border-slate-800/80 overflow-hidden shadow-2xl">
              <img
                alt="CafeSaaS Web Dashboard"
                className="w-full h-auto object-cover rounded-lg"
                src="/images/dashboard-preview.png"
              />
            </div>
          </div>
        </section>

        <section className="bg-white py-12 border-b border-outline-variant/30 relative z-30">
          <div className="px-margin-mobile flex flex-wrap justify-center gap-x-12 gap-y-8 max-w-container-max mx-auto">
            {[
              { value: 'Modern', label: 'Tech Stack' },
              { value: 'NPR', label: 'Local Built' },
              { value: 'Beta', label: 'Phase Coming' },
            ].map((s, i) => (
              <div key={i} className="text-center group reveal">
                <div className="text-3xl font-black text-on-surface tracking-tighter group-hover:text-primary transition-colors">
                  {s.value}
                </div>
                <div className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="py-stack-xl px-margin-mobile bg-[#f8f9ff]">
          <div className="max-w-container-max mx-auto">
            <div className="mb-stack-lg text-center reveal">
              <span className="text-primary font-bold text-xs tracking-[0.3em] uppercase">Built for Scale</span>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight mt-4 text-on-surface">Precision-engineered tools.</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white p-6 rounded-2xl border border-outline-variant/50 transition-all group reveal">
                <div className="w-12 h-12 rounded-xl bg-primary/5 flex items-center justify-center mb-5 group-hover:bg-primary/10 transition-colors">
                  <span className="material-symbols-outlined text-primary text-2xl">point_of_sale</span>
                </div>
                <h3 className="text-lg font-extrabold mb-2 tracking-tight">Next-Gen POS Terminal</h3>
                <p className="text-on-surface-variant text-sm leading-relaxed">Table management, KOT printing, and bill splitting in seconds.</p>
                <div className="mt-5 flex gap-2">
                  <span className="px-3 py-1 bg-surface-container-low rounded-full text-[10px] font-bold text-on-surface-variant">Cloud-Sync</span>
                  <span className="px-3 py-1 bg-surface-container-low rounded-full text-[10px] font-bold text-on-surface-variant">Offline-Mode</span>
                </div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-outline-variant/50 transition-all group reveal">
                <div className="w-12 h-12 rounded-xl bg-primary/5 flex items-center justify-center mb-5 group-hover:bg-primary/10 transition-colors">
                  <span className="material-symbols-outlined text-primary text-2xl">analytics</span>
                </div>
                <h3 className="text-lg font-extrabold mb-2 tracking-tight">Real-time Insights</h3>
                <p className="text-on-surface-variant text-sm leading-relaxed">Track your margins and sales from anywhere in Nepal.</p>
                <div className="mt-5 flex gap-2">
                  <span className="px-3 py-1 bg-surface-container-low rounded-full text-[10px] font-bold text-on-surface-variant">Live-Dashboard</span>
                  <span className="px-3 py-1 bg-surface-container-low rounded-full text-[10px] font-bold text-on-surface-variant">Export</span>
                </div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-outline-variant/50 transition-all group reveal">
                <div className="w-12 h-12 rounded-xl bg-primary/5 flex items-center justify-center mb-5 group-hover:bg-primary/10 transition-colors">
                  <span className="material-symbols-outlined text-primary text-2xl">inventory_2</span>
                </div>
                <h3 className="text-lg font-extrabold mb-2 tracking-tight">Recipe-Based Inventory</h3>
                <p className="text-on-surface-variant text-sm leading-relaxed">Automatic ingredient deduction. Never run out of stock.</p>
                <div className="mt-5 flex gap-2">
                  <span className="px-3 py-1 bg-surface-container-low rounded-full text-[10px] font-bold text-on-surface-variant">Auto-Deduct</span>
                  <span className="px-3 py-1 bg-surface-container-low rounded-full text-[10px] font-bold text-on-surface-variant">Alerts</span>
                </div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-outline-variant/50 transition-all group reveal">
                <div className="w-12 h-12 rounded-xl bg-primary/5 flex items-center justify-center mb-5 group-hover:bg-primary/10 transition-colors">
                  <span className="material-symbols-outlined text-primary text-2xl">groups</span>
                </div>
                <h3 className="text-lg font-extrabold mb-2 tracking-tight">Staff Orchestration</h3>
                <p className="text-on-surface-variant text-sm leading-relaxed">Clock-ins, commissions, and task assignments from one dashboard.</p>
                <div className="mt-5 flex gap-2">
                  <span className="px-3 py-1 bg-surface-container-low rounded-full text-[10px] font-bold text-on-surface-variant">Clock-In</span>
                  <span className="px-3 py-1 bg-surface-container-low rounded-full text-[10px] font-bold text-on-surface-variant">Commissions</span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 justify-center mt-8">
              {[
                { icon: 'payments', text: 'eSewa & Khalti Ready' },
                { icon: 'receipt_long', text: 'VAT Compliant' },
                { icon: 'hub', text: 'Multi-Branch Sync' },
              ].map((f, i) => (
                <div key={i} className="px-5 py-2.5 bg-white border border-outline-variant/50 rounded-xl flex items-center gap-2 hover:border-primary transition-colors cursor-default reveal">
                  <span className="material-symbols-outlined text-primary text-lg">{f.icon}</span>
                  <span className="font-bold text-sm">{f.text}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-stack-xl px-margin-mobile bg-white">
          <div className="max-w-container-max mx-auto">
            <div className="text-center mb-16 reveal">
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-on-surface">Honest, scalable pricing.</h2>
              <p className="text-on-surface-variant mt-4 text-lg">No hidden fees. Support that speaks your language.</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="bg-surface-container-low p-10 rounded-[2.5rem] border border-outline-variant/50 flex flex-col justify-between hover:translate-y-[-4px] transition-transform reveal">
                <div>
                  <div className="text-sm font-black uppercase tracking-widest text-on-surface-variant mb-6">Free</div>
                  <div className="flex items-baseline gap-1 mb-8">
                    <span className="text-4xl font-black">Free</span>
                    <span className="text-on-surface-variant font-medium">forever</span>
                  </div>
                  <ul className="space-y-4 mb-10">
                    <li className="flex items-center gap-3 text-sm font-medium"><span className="material-symbols-outlined text-primary">done</span> 2 Staff Members</li>
                    <li className="flex items-center gap-3 text-sm font-medium"><span className="material-symbols-outlined text-primary">done</span> 5 Tables</li>
                    <li className="flex items-center gap-3 text-sm font-medium"><span className="material-symbols-outlined text-primary">done</span> Core POS Features</li>
                    <li className="flex items-center gap-3 text-sm font-medium opacity-40"><span className="material-symbols-outlined">close</span> Multi-branch Sync</li>
                  </ul>
                </div>
                <button onClick={() => setShowModal(true)} className="w-full py-4 rounded-2xl border-2 border-primary text-primary font-bold text-center hover:bg-primary/5 transition-all active:scale-95 block">Get Started Free</button>
              </div>
              <div className="bg-white p-10 rounded-[2.5rem] border-2 border-primary relative flex flex-col justify-between hover:translate-y-[-4px] transition-transform reveal">
                <div className="absolute top-6 right-6">
                  <span className="bg-primary text-white text-[10px] font-black py-1.5 px-4 rounded-full uppercase tracking-tighter">Most Popular</span>
                </div>
                <div>
                  <div className="text-sm font-black uppercase tracking-widest text-primary mb-6">Professional</div>
                  <div className="flex items-baseline gap-1 mb-8">
                    <span className="text-4xl font-black">Rs. 5,999</span>
                    <span className="text-on-surface-variant font-medium">/month</span>
                  </div>
                  <ul className="space-y-4 mb-10">
                    <li className="flex items-center gap-3 text-sm font-bold"><span className="material-symbols-outlined text-primary">verified</span> Unlimited Tables</li>
                    <li className="flex items-center gap-3 text-sm font-bold"><span className="material-symbols-outlined text-primary">verified</span> Full Inventory Management</li>
                    <li className="flex items-center gap-3 text-sm font-bold"><span className="material-symbols-outlined text-primary">verified</span> CRM & Loyalty Program</li>
                    <li className="flex items-center gap-3 text-sm font-bold"><span className="material-symbols-outlined text-primary">verified</span> WhatsApp Receipts</li>
                  </ul>
                </div>
                <button onClick={() => setShowModal(true)} className="w-full py-4 rounded-2xl bg-primary text-white font-bold text-center active:scale-95 transition-all block">Go Professional</button>
              </div>
              <div className="bg-surface-container-low p-10 rounded-[2.5rem] border border-outline-variant/50 flex flex-col justify-between hover:translate-y-[-4px] transition-transform reveal">
                <div>
                  <div className="text-sm font-black uppercase tracking-widest text-on-surface-variant mb-6">Scale</div>
                  <div className="flex items-baseline gap-1 mb-8">
                    <span className="text-4xl font-black">Custom</span>
                  </div>
                  <p className="text-sm text-on-surface-variant leading-relaxed mb-8">For restaurant groups and cafe chains across Nepal requiring custom integrations and reporting.</p>
                  <ul className="space-y-4 mb-10">
                    <li className="flex items-center gap-3 text-sm font-medium"><span className="material-symbols-outlined text-primary">done</span> Dedicated Manager</li>
                    <li className="flex items-center gap-3 text-sm font-medium"><span className="material-symbols-outlined text-primary">done</span> API Access</li>
                    <li className="flex items-center gap-3 text-sm font-medium"><span className="material-symbols-outlined text-primary">done</span> Custom VAT Reports</li>
                  </ul>
                </div>
                <button className="w-full py-4 rounded-2xl border-2 border-outline text-on-surface-variant font-bold hover:bg-on-surface/5 transition-all active:scale-95">Contact Sales</button>
              </div>
            </div>
          </div>
        </section>

        <section className="py-stack-xl px-margin-mobile">
          <div className="max-w-container-max mx-auto">
            <div className="mesh-gradient rounded-[3rem] p-12 text-center relative overflow-hidden reveal">
              <div className="relative z-10 space-y-8 max-w-xl mx-auto">
                <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight">Elevate your cafe experience today.</h2>
                <p className="text-slate-400 text-lg">Be among the first to experience the future of cafe management in Nepal.</p>
                <div className="pt-4">
                  <button
                    onClick={() => setShowModal(true)}
                    className="inline-block bg-white text-primary px-10 py-5 rounded-2xl font-black text-lg active:scale-95 transition-all hover:bg-slate-100"
                  >
                    Start Your Free Trial
                  </button>
                  <p className="text-slate-500 text-xs mt-6 font-bold uppercase tracking-widest">No credit card required • Setup in 15 mins</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <footer className="bg-[#04050a] text-slate-400 py-20 px-margin-mobile">
          <div className="max-w-container-max mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
            <div className="col-span-1 md:col-span-2 space-y-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/20 flex items-center justify-center rounded-xl">
                  <span className="material-symbols-outlined text-primary text-2xl font-bold">coffee</span>
                </div>
                <span className="text-2xl font-black tracking-tighter text-white">CafeSaaS</span>
              </div>
              <p className="max-w-sm text-slate-400 leading-relaxed font-medium">
                Building the digital backbone for the Nepali hospitality industry. Simple, powerful, and built for Nepal.
              </p>
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-primary/20 transition-colors cursor-pointer active:scale-95">
                  <span className="material-symbols-outlined text-sm">public</span>
                </div>
                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-primary/20 transition-colors cursor-pointer active:scale-95">
                  <span className="material-symbols-outlined text-sm">alternate_email</span>
                </div>
              </div>
            </div>
            <div className="space-y-6">
              <h5 className="text-white font-black text-xs uppercase tracking-widest">Product</h5>
              <ul className="space-y-4 font-medium text-sm">
                {['Features', 'Integrations', 'Hardware Shop', 'Pricing'].map((l, i) => (
                  <li key={i}><a className="text-slate-400 hover:text-primary transition-colors" href="#">{l}</a></li>
                ))}
              </ul>
            </div>
            <div className="space-y-6">
              <h5 className="text-white font-black text-xs uppercase tracking-widest">Company</h5>
              <ul className="space-y-4 font-medium text-sm">
                {['About Us', 'Customer Stories', 'Careers', 'Support'].map((l, i) => (
                  <li key={i}><a className="text-slate-400 hover:text-primary transition-colors" href="#">{l}</a></li>
                ))}
              </ul>
            </div>
          </div>
          <div className="max-w-container-max mx-auto mt-20 pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between gap-6">
            <div className="flex gap-8 font-bold text-[11px] uppercase tracking-widest">
              <a className="text-slate-400 hover:text-white transition-colors" href="#">Privacy Policy</a>
              <a className="text-slate-400 hover:text-white transition-colors" href="#">Terms of Service</a>
            </div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">© 2026 CafeSaaS Nepal • Built with Pride in Kathmandu</p>
          </div>
        </footer>
      </main>

      <LeadFormModal show={showModal} onClose={() => setShowModal(false)} />
    </div>
  );
};

export default LandingPage;
