import React from 'react';
import { Link } from 'react-router-dom';

const RegisterPage = () => (
  <div style={{
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg)',
    padding: 24,
    fontFamily: 'var(--font)'
  }}>
    <div className="card" style={{
      width: '100%',
      maxWidth: 420,
      textAlign: 'center',
      padding: '48px 36px',
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)',
      boxShadow: 'var(--shadow-lg)'
    }}>
      <div style={{
        width: 72,
        height: 72,
        margin: '0 auto 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '50%',
        background: 'var(--primary)',
        opacity: 0.12
      }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </div>
      <h2 style={{
        fontSize: 24,
        fontWeight: 700,
        margin: '0 0 8px',
        color: 'var(--text)'
      }}>
        Registration Closed
      </h2>
      <p style={{
        fontSize: 14,
        color: 'var(--text-secondary)',
        lineHeight: 1.7,
        margin: '0 0 32px'
      }}>
        New cafe accounts can only be created by the system administrator. Please contact your admin to get started.
      </p>
      <Link
        to="/login"
        className="btn btn-primary"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '12px 32px',
          fontSize: 15,
          fontWeight: 600,
          borderRadius: 'var(--radius-lg)',
          textDecoration: 'none',
          transition: 'var(--transition)'
        }}
      >
        Back to Login
      </Link>
    </div>
  </div>
);

export default RegisterPage;
