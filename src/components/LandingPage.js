import React, { useState } from 'react';
import beachPin from '../assets/beach-pin.jpg';
import './LandingPage.css';

const LandingPage = ({
    handleAuth,
    formData,
    setFormData,
    isRegistering,
    setIsRegistering
}) => {
    const [showOffline, setShowOffline] = useState(false);

    return (
        <div className="landing-container">
            {/* Hero Section */}
            <section
                className="landing-hero"
                style={{ backgroundImage: `url(${beachPin})` }}
            >
                <div className="hero-overlay-dark"></div>
                <div className="hero-content">
                    <div className="hero-text">
                        <h1>CoastalGuard AI <br/>for Fishermen and Tourists</h1>
                        <p>
                            Experience the future of coastal safety. Our AI-powered system
                            protects tourists, empowers fishermen, and streamlines authority
                            management for a safer coastline.
                        </p>
                        <div className="hero-stats" style={{ display: 'flex', gap: '30px' }}>
                            <div>
                                <h4 style={{ color: '#159dd7', fontSize: '2rem', margin: '0' }}></h4>
                                <p style={{ margin: '5px 0' }}></p>
                            </div>
                            <div>
                                <h4 style={{ color: '#818cf8', fontSize: '2rem', margin: '0' }}></h4>
                                <p style={{ margin: '5px 0' }}></p>
                            </div>
                        </div>
                    </div>

                    <div className="auth-card-landing">
                        <h2>⚓ {isRegistering ? 'Create Account' : 'Welcome Back'}</h2>
                        <form onSubmit={(e) => { e.preventDefault(); handleAuth(); }}>
                            <input
                                type="text"
                                placeholder="Username"
                                className="landing-input"
                                onChange={e => setFormData({ ...formData, username: e.target.value })}
                                required
                            />
                            {isRegistering && (
                                <>
                                    <input
                                        type="tel"
                                        placeholder="Phone Number (e.g., +91-9876543210)"
                                        className="landing-input"
                                        onChange={e => setFormData({ ...formData, phone_number: e.target.value })}
                                        required
                                    />
                                    <input
                                        type="text"
                                        placeholder="Current Location / Beach Name"
                                        className="landing-input"
                                        onChange={e => setFormData({ ...formData, current_location: e.target.value })}
                                        required
                                    />
                                </>
                            )}
                            <input
                                type="password"
                                placeholder="Password"
                                className="landing-input"
                                onChange={e => setFormData({ ...formData, password: e.target.value })}
                                required
                            />
                            <select
                                className="landing-input"
                                value={formData.role || 'tourist'}
                                onChange={e => setFormData({ ...formData, role: e.target.value })}
                            >
                                <option value="tourist">Tourist</option>
                                <option value="fisherman">Fisherman</option>
                                <option value="authority">Control Authority</option>
                            </select>
                            <button type="submit" className="landing-btn">
                                {isRegistering ? 'SIGN UP NOW' : 'SECURE LOGIN'}
                            </button>
                        </form>
                        <p
                            onClick={() => setIsRegistering(!isRegistering)}
                            style={{
                                textAlign: 'center',
                                cursor: 'pointer',
                                fontSize: '0.9rem',
                                marginTop: '25px',
                                color: '#d4de1c'
                            }}
                        >
                            {isRegistering ? 'Already have an account? Login' : "New here? Join the coastal network"}
                        </p>
                        
                        <button 
                            className="landing-btn" 
                            style={{ 
                                marginTop: '15px', 
                                background: 'transparent', 
                                border: '1px solid #159dd7', 
                                color: '#159dd7' 
                            }}
                            onClick={() => setShowOffline(true)}
                            type="button"
                        >
                            ACCESS OFFLINE MODE
                        </button>
                    </div>
                </div>
            </section>

            {/* Offline Mode Modal */}
            {showOffline && (
                <div style={{
                    position: 'fixed',
                    top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.8)',
                    zIndex: 9999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}>
                    <div style={{
                        background: '#1e293b',
                        color: 'white',
                        padding: '30px',
                        borderRadius: '12px',
                        maxWidth: '500px',
                        width: '90%',
                        position: 'relative',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                    }}>
                        <button 
                            onClick={() => setShowOffline(false)}
                            style={{
                                position: 'absolute',
                                top: '15px',
                                right: '15px',
                                background: 'transparent',
                                border: 'none',
                                color: '#94a3b8',
                                fontSize: '1.5rem',
                                cursor: 'pointer'
                            }}
                        >
                            ×
                        </button>
                        <h2 style={{ color: '#38bdf8', marginTop: 0, marginBottom: '20px', display: 'flex', alignItems: 'center' }}>
                            <span style={{ marginRight: '10px', fontSize: '1.5rem' }}>📡</span>
                            Offline Mode
                        </h2>
                        
                        <div style={{ background: '#0f172a', padding: '20px', borderRadius: '8px', border: '1px solid #334155', maxHeight: '60vh', overflowY: 'auto' }}>
                            <h3 style={{ color: '#d4de1c', marginTop: 0, marginBottom: '15px', borderBottom: '1px solid #334155', paddingBottom: '10px' }}>General Safety Guidelines</h3>
                            <ul style={{ paddingLeft: '20px', lineHeight: '1.6', margin: 0, color: '#e2e8f0', marginBottom: '20px' }}>
                                <li style={{ marginBottom: '8px' }}>Swim only in designated areas with lifeguard supervision</li>
                                <li style={{ marginBottom: '8px' }}>Avoid high tides, strong waves, and red-flag zones</li>
                                <li style={{ marginBottom: '8px' }}>Never swim alone — always stay in groups</li>
                                <li style={{ marginBottom: '8px' }}>Stay hydrated and use sunscreen to prevent dehydration and sunburn</li>
                                <li style={{ marginBottom: '8px' }}>Do not enter the sea after consuming alcohol</li>
                                <li>Keep the beach clean — dispose waste responsibly</li>
                            </ul>

                            <h3 style={{ color: '#f87171', marginTop: '20px', marginBottom: '15px', borderBottom: '1px solid #334155', paddingBottom: '10px' }}>Sea Awareness (Very Important)</h3>
                            <ul style={{ paddingLeft: '20px', lineHeight: '1.6', margin: 0, color: '#e2e8f0', marginBottom: '20px' }}>
                                <li style={{ marginBottom: '8px' }}>If waves suddenly become stronger → <b>move back immediately</b></li>
                                <li style={{ marginBottom: '8px' }}>If water pulls you outward → <b>possible rip current, don’t panic</b></li>
                                <li style={{ marginBottom: '8px' }}>Dark clouds + strong winds = <b>possible storm, leave early</b></li>
                                <li>Avoid deep or unfamiliar areas</li>
                            </ul>

                            <h3 style={{ color: '#fbbf24', marginTop: '20px', marginBottom: '15px', borderBottom: '1px solid #334155', paddingBottom: '10px' }}>⚠️ Emergency Guidelines</h3>
                            <div style={{ color: '#e2e8f0', marginBottom: '20px' }}>
                                <p style={{ margin: '0 0 5px 0' }}><b>Caught in rough sea?</b></p>
                                <ul style={{ paddingLeft: '20px', margin: '0 0 10px 0' }}>
                                    <li>Stay calm, don’t fight waves</li>
                                    <li>Move diagonally, not directly against waves</li>
                                </ul>
                                <p style={{ margin: '0 0 5px 0' }}><b>Rip Current?</b></p>
                                <ul style={{ paddingLeft: '20px', margin: '0 0 10px 0' }}>
                                    <li>Don’t swim against it</li>
                                    <li>Swim parallel to shore, then return</li>
                                </ul>
                                <p style={{ margin: '0 0 5px 0' }}><b>Someone drowning?</b></p>
                                <ul style={{ paddingLeft: '20px', margin: '0 0 10px 0' }}>
                                    <li>Call for help immediately</li>
                                    <li>Throw floating object — don’t jump blindly</li>
                                </ul>
                                <p style={{ margin: '0 0 5px 0' }}><b>Injury or emergency?</b></p>
                                <ul style={{ paddingLeft: '20px', margin: '0 0 10px 0' }}>
                                    <li>Move to safe area</li>
                                    <li>Use first aid if available</li>
                                </ul>
                            </div>

                            <h3 style={{ color: '#34d399', marginTop: '20px', marginBottom: '15px', borderBottom: '1px solid #334155', paddingBottom: '10px' }}>🗺️ Offline Emergency Plan</h3>
                            <ul style={{ paddingLeft: '20px', lineHeight: '1.6', margin: 0, color: '#e2e8f0', marginBottom: '20px' }}>
                                <li style={{ marginBottom: '8px' }}>Identify nearest exit routes before entering beach</li>
                                <li style={{ marginBottom: '8px' }}>Know safe assembly points</li>
                                <li style={{ marginBottom: '8px' }}>Follow instructions from local authorities or lifeguards</li>
                                <li>Stay alert and act quickly</li>
                            </ul>

                            <h3 style={{ color: '#a78bfa', marginTop: '20px', marginBottom: '15px', borderBottom: '1px solid #334155', paddingBottom: '10px' }}>📞 Emergency Contacts (India)</h3>
                            <ul style={{ paddingLeft: '20px', lineHeight: '1.6', margin: 0, color: '#e2e8f0', marginBottom: '20px' }}>
                                <li style={{ marginBottom: '8px' }}><b>Police:</b> 100</li>
                                <li style={{ marginBottom: '8px' }}><b>Ambulance:</b> 102 / 108</li>
                                <li style={{ marginBottom: '8px' }}><b>Coast Guard:</b> 1091</li>
                                <li><b>Tourist Helpline:</b> 1800-11-1363</li>
                            </ul>

                            <h3 style={{ color: '#fb923c', marginTop: '20px', marginBottom: '15px', borderBottom: '1px solid #334155', paddingBottom: '10px' }}>🛟 Smart Precautions (Offline Mode)</h3>
                            <ul style={{ paddingLeft: '20px', lineHeight: '1.6', margin: 0, color: '#e2e8f0' }}>
                                <li style={{ marginBottom: '8px' }}>Inform someone before entering the sea</li>
                                <li style={{ marginBottom: '8px' }}>Carry water, basic first aid, and a whistle</li>
                                <li style={{ marginBottom: '8px' }}>Keep your phone charged (even if offline)</li>
                                <li>Avoid staying in water during sunset/night</li>
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {/* Features Section */}
            <section className="features-section">
                <div className="section-title">
                    <h2>Everything you need for the coast</h2>
                    <p>Built with AI to ensure security and prosperity for Kerala's coastline</p>
                </div>

                <div className="features-grid">
                    <div className="feature-card">
                        <span className="feature-icon">🛡️</span>
                        <h3>Risk Prediction</h3>
                        <p>Advanced machine learning models analyze sea conditions, wind, and waves to predict safety levels in real-time.</p>
                    </div>

                    <div className="feature-card">
                        <span className="feature-icon">🐟</span>
                        <h3>Direct Marketplace</h3>
                        <p>Fishermen can list their fresh catch directly to tourists and hotels, ensuring better prices and fresher seafood.</p>
                    </div>

                    <div className="feature-card">
                        <span className="feature-icon">🚤</span>
                        <h3>Elite Guides</h3>
                        <p>Verified local fishermen act as coastal guides, offering unique experiences while maintaining the highest safety standards.</p>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer style={{ padding: '60px 20px', textAlign: 'center', background: '#020617', color: '#64748b' }}>
                <p>© 2026 Kerala Coastal Safety Monitoring System. Powered by Advanced AI.</p>
            </footer>
        </div>
    );
};

export default LandingPage;
