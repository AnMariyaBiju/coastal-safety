import React, { useState } from 'react';
import PaymentGateway from './PaymentGateway';


const PaymentGatewayDemo = () => {
  const [showPayment, setShowPayment] = useState(false);
  const [lastPaymentId, setLastPaymentId] = useState(null);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f0f4f8 0%, #e2e8f0 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      gap: '20px',
      fontFamily: 'Inter, sans-serif',
    }}>
      <h1 style={{ color: '#1e293b', fontSize: '2rem', fontWeight: 800, margin: 0 }}>
        🌊 Coastal Safety Pay
      </h1>
      <p style={{ color: '#64748b', margin: 0 }}>
        Dummy payment demo — no real money involved
      </p>

      {lastPaymentId && (
        <div style={{
          background: 'rgba(0,0,0,0.03)',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          padding: '14px 24px',
          color: '#059669',
          fontWeight: 600,
          fontSize: '0.9rem',
        }}>
          ✅ Last Payment: <span style={{ fontFamily: 'monospace', color: '#1e293b' }}>{lastPaymentId}</span>
        </div>
      )}

      <button
        onClick={() => setShowPayment(true)}
        style={{
          background: '#4285f4',
          color: 'white',
          border: 'none',
          borderRadius: '16px',
          padding: '16px 36px',
          fontSize: '1.05rem',
          fontWeight: 800,
          cursor: 'pointer',
          boxShadow: '0 8px 24px rgba(66, 133, 244, 0.2)',
          transition: 'all 0.3s ease',
        }}
      >
        💳 Pay ₹499
      </button>

      {showPayment && (
        <PaymentGateway
          amount={499}
          merchantName="Coastal Safety Store"
          merchantUPI="coastalsafety@upi"
          onSuccess={(id) => {
            setLastPaymentId(id);
            setShowPayment(false);
          }}
          onClose={() => setShowPayment(false)}
        />
      )}
    </div>
  );
};

export default PaymentGatewayDemo;
