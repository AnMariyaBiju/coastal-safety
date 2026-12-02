import React, { useState, useEffect } from 'react';
import './RefundGateway.css';

const generateRefundId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = 'RFD';
  for (let i = 0; i < 9; i++) id += chars.charAt(Math.floor(Math.random() * chars.length));
  return id;
};

const FLOW_STEPS = ['Confirm Refund', 'Bank Verification', 'Money Returned'];

const LOADING_STEPS = [
  { label: 'Initiating reverse transaction...', delay: 1200 },
  { label: 'Processing through gateway...', delay: 1400 },
  { label: 'Verifying banking nodes...', delay: 1000 },
];

export default function RefundGateway({
  amount = 0,
  orderId = '',
  onSuccess = null,
  onClose = null,
}) {
  const [flow, setFlow] = useState('review');   
  const [loadMsg, setLoadMsg] = useState('');
  const [refundId, setRefundId] = useState('');
  const [countdown, setCountdown] = useState(5);

  const flowIndex = { review: 0, processing: 1, success: 2, failed: 2 };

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
          setRefundId(generateRefundId());
          setFlow('success');
        }, acc + 800));
      }
    });
    return () => timers.forEach(clearTimeout);
  }, [flow]);

  useEffect(() => {
    if (flow !== 'success') return;
    if (countdown <= 0) { onSuccess && onSuccess(refundId); return; }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [flow, countdown]);

  const StepBar = () => (
    <div className="rgx-stepbar">
      {FLOW_STEPS.map((label, i) => {
        const fi = flowIndex[flow];
        const done = i < fi;
        const active = i === fi;
        return (
          <React.Fragment key={label}>
            <div className={`rgx-step-node ${done ? 'done' : active ? 'active' : 'wait'}`}>
              <div className="rgx-step-circle">{done ? '✓' : ''}</div>
              <span className="rgx-step-label">{label}</span>
            </div>
            {i < FLOW_STEPS.length - 1 && (
              <div className={`rgx-step-line ${done ? 'done' : ''}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );

  return (
    <div className="rgx-backdrop">
      <div className="rgx-bg-geo rgx-geo1" />
      <div className="rgx-bg-geo rgx-geo2" />
      
      <div className="rgx-wrapper">
        <div className={`rgx-top-icon ${flow === 'success' ? 'rgx-top-icon-success' : ''}`}>
          <div className="rgx-icon-ring rgx-ring-outer" />
          <div className="rgx-icon-ring rgx-ring-inner" />
          {flow === 'processing' ? (
            <div className="rgx-proc-spinner" />
          ) : (
            <svg className="rgx-top-check" viewBox="0 0 52 52">
              <path fill="none" stroke="currentColor" strokeWidth="4"
                strokeLinecap="round" strokeLinejoin="round"
                d="M14 27 l8 8 l16-16"
                className={flow === 'success' ? 'rgx-tick-draw' : 'rgx-tick-idle'} />
            </svg>
          )}
        </div>

        <p className="rgx-secure-label">SECURE BANK REFUND</p>

        <div className="rgx-card">
          {flow === 'review' && (
            <>
              <div className="rgx-amount-section">
                <div className="rgx-big-amount">₹{amount.toLocaleString('en-IN')}</div>
                <div className="rgx-amount-sub">Amount to be Refunded</div>
                <div className="rgx-order-row">
                  <span className="rgx-order-txt">Order ID: #{orderId.slice(-6).toUpperCase()}</span>
                </div>
              </div>
              <StepBar />
              <div className="rgx-action-label">Ready to return funds?</div>
              <button className="rgx-pay-btn" onClick={() => setFlow('processing')}>
                CONFIRM REFUND
              </button>
              {onClose && <button className="rgx-ghost" onClick={onClose}>Cancel</button>}
            </>
          )}

          {flow === 'processing' && (
            <>
              <div className="rgx-processing-section">
                <div className="rgx-proc-rings">
                  <div className="rgx-pr rgx-pr1" /><div className="rgx-pr rgx-pr2" /><div className="rgx-pr rgx-pr3" />
                </div>
                <p className="rgx-proc-label">Processing Your Refund...</p>
                <p className="rgx-proc-sub">{loadMsg}</p>
              </div>
              <StepBar />
              <p className="rgx-do-not">Your safety is our priority</p>
            </>
          )}

          {flow === 'success' && (
            <>
              <div className="rgx-success-section">
                <h2 className="rgx-success-title">Refund Successful!</h2>
                <p className="rgx-success-sub">₹{amount.toLocaleString('en-IN')} returned successfully</p>
                <div className="rgx-receipt">
                  <div className="rgx-rcpt-row"><span>Refund ID</span><strong className="rgx-pid">{refundId}</strong></div>
                  <div className="rgx-rcpt-row"><span>Transaction</span><strong>REVERSAL</strong></div>
                  <div className="rgx-rcpt-row"><span>Time</span><strong>{new Date().toLocaleTimeString('en-IN')}</strong></div>
                  <div className="rgx-rcpt-row"><span>Status</span><strong className="rgx-ok">✅ Credited</strong></div>
                </div>
              </div>
              <StepBar />
              <div className="rgx-cd-bar"><div className="rgx-cd-fill" /></div>
              <p className="rgx-cd-note">Closing in {countdown}s…</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
