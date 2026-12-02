import React, { useState, useEffect } from 'react';
import './PaymentGateway.css';

const generatePaymentId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = 'PAY';
  for (let i = 0; i < 9; i++) id += chars.charAt(Math.floor(Math.random() * chars.length));
  return id;
};
const generateUTR = () => { let u=''; for(let i=0;i<12;i++) u+=Math.floor(Math.random()*10); return u; };

const UPI_APPS = [
  {
    id: 'gpay', label: 'Google Pay',
    icon: (
      <svg width="22" height="22" viewBox="0 0 48 48" fill="none">
        <path d="M43.6 20.1H42V20H24v8h11.3C33.9 31.6 29.4 35 24 35c-6.1 0-11-4.9-11-11s4.9-11 11-11c2.8 0 5.3 1 7.2 2.7l5.7-5.7C33.5 7.2 29 5 24 5 13 5 4 14 4 25s9 20 20 20c11 0 20-9 20-20 0-1.3-.1-2.7-.4-4z" fill="#FFC107"/>
        <path d="M6.3 14.7l6.6 4.8C14.6 16 19 13 24 13c2.8 0 5.3 1 7.2 2.7l5.7-5.7C33.5 7.2 29 5 24 5c-7.7 0-14.3 4.4-17.7 9.7z" fill="#FF3D00"/>
        <path d="M24 45c4.9 0 9.3-1.9 12.7-4.9l-5.9-5c-1.7 1.3-3.9 2-6.8 2-5.3 0-9.8-3.4-11.4-8.1l-6.5 5C8 39.9 15.4 45 24 45z" fill="#4CAF50"/>
        <path d="M43.6 20.1H42V20H24v8h11.3c-.7 2-2 3.7-3.7 5l5.9 5C37 37.6 44 32 44 25c0-1.3-.1-2.7-.4-4z" fill="#1976D2"/>
      </svg>
    )
  },
  {
    id: 'phonepe', label: 'PhonePe',
    icon: (
      <svg width="22" height="22" viewBox="0 0 48 48" fill="none">
        <circle cx="24" cy="24" r="24" fill="#5f259f"/>
        <path d="M33 16.5c0-1.7-1.4-3-3-3H19.5L15 33h5.5l1.5-6h5.5c5 0 8.5-3.8 8.5-8.3-.1-.1-.1-.1-.5-2.2zM27 24h-5l1.5-6H27c1.7 0 3 1.3 3 3s-1.3 3-3 3z" fill="white"/>
      </svg>
    )
  },
  {
    id: 'paytm', label: 'Paytm',
    icon: (
      <svg width="22" height="22" viewBox="0 0 48 48" fill="none">
        <rect width="48" height="48" rx="10" fill="#00BAF2"/>
        <text x="50%" y="56%" dominantBaseline="middle" textAnchor="middle" fill="white" fontSize="13" fontWeight="bold" fontFamily="Arial">Pay</text>
      </svg>
    )
  },
  {
    id: 'bhim', label: 'BHIM UPI',
    icon: (
      <svg width="22" height="22" viewBox="0 0 48 48" fill="none">
        <circle cx="24" cy="24" r="24" fill="#00A859"/>
        <text x="50%" y="56%" dominantBaseline="middle" textAnchor="middle" fill="white" fontSize="11" fontWeight="bold" fontFamily="Arial">BHIM</text>
      </svg>
    )
  },
];

// 4 flow steps matching the design image
const FLOW_STEPS = ['Review Payment', 'Choose App', 'Confirm PIN', 'Payment Successful'];

// Loading sub-steps for animation
const LOADING_STEPS = [
  { label: 'Connecting to bank...', delay: 1100 },
  { label: 'Verifying transaction...', delay: 1300 },
  { label: 'Confirming with merchant...', delay: 1000 },
];

export default function PaymentGateway({
  amount = 499,
  merchantName = 'Coastal Safety Store',
  merchantUPI = 'coastalsafety@upi',
  onSuccess = null,
  onClose = null,
}) {
  // flow: review -> choose -> pin -> processing -> success | failed
  const [flow, setFlow]           = useState('review');   
  const [upiApp, setUpiApp]       = useState('gpay');
  const [pin, setPin]             = useState('');
  const [loadStep, setLoadStep]   = useState(0);
  const [loadMsg, setLoadMsg]     = useState('');
  const [payId, setPayId]         = useState('');
  const [utr, setUtr]             = useState('');
  const [countdown, setCountdown] = useState(4);

  const flowIndex = { review: 0, choose: 1, pin: 2, processing: 2, success: 3, failed: 3 };

  /* ── Loading progression ── */
  useEffect(() => {
    if (flow !== 'processing') return;
    setLoadMsg(LOADING_STEPS[0].label);
    const timers = [];
    let acc = 0;
    LOADING_STEPS.forEach((s, i) => {
      acc += s.delay;
      timers.push(setTimeout(() => setLoadMsg(s.label), acc - s.delay));
      if (i === LOADING_STEPS.length - 1) {
        timers.push(setTimeout(() => {
          const ok = Math.random() > 0.2;
          if (ok) { setPayId(generatePaymentId()); setUtr(generateUTR()); setFlow('success'); }
          else setFlow('failed');
        }, acc + 700));
      }
    });
    return () => timers.forEach(clearTimeout);
  }, [flow]);

  /* ── Countdown after success ── */
  useEffect(() => {
    if (flow !== 'success') return;
    if (countdown <= 0) { onSuccess && onSuccess(payId); return; }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [flow, countdown]);

  /* ── PIN auto-submit ── */
  const handlePinKey = (k) => {
    if (k === 'back') { setPin(p => p.slice(0, -1)); return; }
    if (pin.length >= 6) return;
    const next = pin + k;
    setPin(next);
    if (next.length === 6) setTimeout(() => setFlow('processing'), 350);
  };

  const handleRetry = () => {
    setFlow('review'); setPin(''); setLoadStep(0);
    setPayId(''); setUtr(''); setCountdown(4);
  };

  const selectedApp = UPI_APPS.find(a => a.id === upiApp);

  /* ── Step indicator ── */
  const StepBar = () => (
    <div className="pgx-stepbar">
      {FLOW_STEPS.map((label, i) => {
        const fi = flowIndex[flow];
        const done   = i < fi;
        const active = i === fi;
        return (
          <React.Fragment key={i}>
            <div className={`pgx-step-node ${done ? 'done' : active ? 'active' : 'wait'}`}>
              <div className="pgx-step-circle">{done ? '✓' : ''}</div>
              <span className="pgx-step-label">{label}</span>
            </div>
            {i < FLOW_STEPS.length - 1 && (
              <div className={`pgx-step-line ${done ? 'done' : ''}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );

  return (
    <div className="pgx-backdrop">
      {/* Background particles */}
      <div className="pgx-bg-geo pgx-geo1" />
      <div className="pgx-bg-geo pgx-geo2" />
      <div className="pgx-bg-geo pgx-geo3" />

      <div className="pgx-wrapper">

        {/* ── Top glow checkmark (always visible) ── */}
        <div className={`pgx-top-icon ${flow === 'success' ? 'pgx-top-icon-success' : ''}`}>
          <div className="pgx-icon-ring pgx-ring-outer" />
          <div className="pgx-icon-ring pgx-ring-inner" />
          {flow === 'processing' ? (
            <div className="pgx-proc-spinner" />
          ) : flow === 'failed' ? (
            <span className="pgx-top-cross">✕</span>
          ) : (
            <svg className="pgx-top-check" viewBox="0 0 52 52">
              <path fill="none" stroke="currentColor" strokeWidth="4"
                strokeLinecap="round" strokeLinejoin="round"
                d="M14 27 l8 8 l16-16"
                className={flow === 'success' ? 'pgx-tick-draw' : 'pgx-tick-idle'} />
            </svg>
          )}
        </div>

        <p className="pgx-secure-label">SECURE UPI PAYMENT</p>

        {/* ── Glassmorphism Card ── */}
        <div className="pgx-card">

          {/* ══ REVIEW ══ */}
          {flow === 'review' && (
            <>
              <div className="pgx-amount-section">
                <div className="pgx-big-amount">₹{amount.toLocaleString('en-IN')}</div>
                <div className="pgx-amount-sub">Amount to Pay</div>
                <div className="pgx-merchant-row">
                  <span className="pgx-merchant-dot">●</span>
                  <span className="pgx-merchant-txt">{merchantName}</span>
                  <span className="pgx-verified-chip">✔ Verified</span>
                </div>
              </div>

              <StepBar />

              <div className="pgx-action-label">Confirm & Pay</div>
              <button
                className="pgx-pay-btn"
                onClick={() => setFlow('choose')}
              >
                PAY ₹{amount.toLocaleString('en-IN')}
              </button>
              {onClose && <button className="pgx-ghost" onClick={onClose}>Cancel</button>}
            </>
          )}

          {/* ══ CHOOSE APP ══ */}
          {flow === 'choose' && (
            <>
              <div className="pgx-amount-section">
                <div className="pgx-big-amount">₹{amount.toLocaleString('en-IN')}</div>
                <div className="pgx-amount-sub">Amount to Pay</div>
              </div>

              <div className="pgx-upi-row">
                {UPI_APPS.map(app => (
                  <button
                    key={app.id}
                    className={`pgx-app-btn ${upiApp === app.id ? 'pgx-app-selected' : ''}`}
                    onClick={() => setUpiApp(app.id)}
                  >
                    {app.icon}
                    <span>{app.label}</span>
                    {upiApp === app.id && <span className="pgx-app-check">✓</span>}
                  </button>
                ))}
              </div>

              <StepBar />

              <div className="pgx-action-label">Continue with {selectedApp.label}</div>
              <button className="pgx-pay-btn" onClick={() => setFlow('pin')}>
                CONTINUE →
              </button>
              <button className="pgx-ghost" onClick={() => setFlow('review')}>← Back</button>
            </>
          )}

          {/* ══ PIN ══ */}
          {flow === 'pin' && (
            <>
              <div className="pgx-pin-section">
                <p className="pgx-pin-heading">Enter UPI PIN</p>
                <p className="pgx-pin-sub">Paying ₹{amount.toLocaleString('en-IN')} via {selectedApp.label}</p>
                <div className="pgx-dots">
                  {[0,1,2,3,4,5].map(i => (
                    <div key={i} className={`pgx-pin-dot ${i < pin.length ? 'filled' : ''}`} />
                  ))}
                </div>
              </div>

              <StepBar />

              <div className="pgx-numpad">
                {['1','2','3','4','5','6','7','8','9','','0','⌫'].map((k, idx) =>
                  k === '' ? <div key={idx} /> : (
                    <button
                      key={idx}
                      className={`pgx-num ${k === '⌫' ? 'pgx-num-back' : ''}`}
                      onClick={() => handlePinKey(k === '⌫' ? 'back' : k)}
                    >{k}</button>
                  )
                )}
              </div>

              <button className="pgx-ghost" onClick={() => { setFlow('choose'); setPin(''); }}>← Back</button>
            </>
          )}

          {/* ══ PROCESSING ══ */}
          {flow === 'processing' && (
            <>
              <div className="pgx-processing-section">
                <div className="pgx-proc-rings">
                  <div className="pgx-pr pgx-pr1" /><div className="pgx-pr pgx-pr2" /><div className="pgx-pr pgx-pr3" />
                </div>
                <p className="pgx-proc-label">Processing Payment...</p>
                <p className="pgx-proc-sub">{loadMsg}</p>
              </div>
              <StepBar />
              <p className="pgx-do-not">Please do not close this window</p>
            </>
          )}

          {/* ══ SUCCESS ══ */}
          {flow === 'success' && (
            <>
              <div className="pgx-success-section">
                <h2 className="pgx-success-title">Payment Successful!</h2>
                <p className="pgx-success-sub">₹{amount.toLocaleString('en-IN')} sent to {merchantName}</p>

                <div className="pgx-receipt">
                  <div className="pgx-rcpt-row"><span>Payment ID</span><strong className="pgx-pid">{payId}</strong></div>
                  <div className="pgx-rcpt-row"><span>UTR</span><strong>{utr}</strong></div>
                  <div className="pgx-rcpt-row"><span>Via</span><strong>{selectedApp.label}</strong></div>
                  <div className="pgx-rcpt-row"><span>Time</span><strong>{new Date().toLocaleTimeString('en-IN')}</strong></div>
                  <div className="pgx-rcpt-row"><span>Status</span><strong className="pgx-ok">✅ Completed</strong></div>
                </div>
              </div>

              <StepBar />

              <div className="pgx-cd-bar"><div className="pgx-cd-fill" /></div>
              <p className="pgx-cd-note">Redirecting in {countdown}s…</p>
            </>
          )}

          {/* ══ FAILED ══ */}
          {flow === 'failed' && (
            <>
              <div className="pgx-fail-section">
                <h2 className="pgx-fail-title">Payment Failed!</h2>
                <p className="pgx-fail-sub">Transaction was declined. Amount not debited.</p>
                <div className="pgx-fail-box">
                  <div className="pgx-rcpt-row"><span>Reason</span><strong>Bank server timeout</strong></div>
                  <div className="pgx-rcpt-row"><span>Code</span><strong>ERR_TXN_DECLINED</strong></div>
                </div>
              </div>

              <StepBar />

              <button className="pgx-pay-btn pgx-retry-btn" onClick={handleRetry}>🔄  Retry Payment</button>
              {onClose && <button className="pgx-ghost" onClick={onClose}>Cancel</button>}
            </>
          )}

        </div>
        {/* end card */}

      </div>
    </div>
  );
}
