import React, { useState } from 'react';
import axios from 'axios';

const FishermanGuideRegistration = ({ onRegistrationSuccess, btn }) => {
  const [formData, setFormData] = useState({
    username: '',
    phone_number: '',
    current_location: '',
    boat_details: {
      name: '',
      type: 'traditional_boat',
      capacity: '',
      safety_equipment: [],
      description: ''
    },
    available_slots: [],
    pricing: {
      boat_ride: '',
      fishing_experience: '',
      sunset_ride: ''
    },
    tour_types: []
  });

  const [showForm, setShowForm] = useState(false);

  const tourOptions = [
    { id: 'boat_ride', name: 'Boat Ride', icon: '🚤' },
    { id: 'fishing_experience', name: 'Fishing Experience', icon: '🎣' },
    { id: 'sunset_ride', name: 'Sunset Ride', icon: '🌅' },
    { id: 'coastal_tour', name: 'Coastal Tour', icon: '🏖️' }
  ];

  const safetyOptions = [
    'Life Jackets',
    'First Aid Kit',
    'Communication Device',
    'Fire Extinguisher',
    'Navigation GPS'
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleBoatDetailChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      boat_details: {
        ...prev.boat_details,
        [field]: value
      }
    }));
  };

  const handlePricingChange = (tourType, price) => {
    setFormData(prev => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        [tourType]: price
      }
    }));
  };

  const handleTourTypeToggle = (tourType) => {
    setFormData(prev => ({
      ...prev,
      tour_types: prev.tour_types.includes(tourType)
        ? prev.tour_types.filter(t => t !== tourType)
        : [...prev.tour_types, tourType]
    }));
  };

  const handleSafetyToggle = (equipment) => {
    setFormData(prev => ({
      ...prev,
      boat_details: {
        ...prev.boat_details,
        safety_equipment: prev.boat_details.safety_equipment.includes(equipment)
          ? prev.boat_details.safety_equipment.filter(e => e !== equipment)
          : [...prev.boat_details.safety_equipment, equipment]
      }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Phone validation
    if (formData.phone) {
      const cleanPhone = formData.phone.replace(/[\s-]/g, "");
      const phoneRegex = /^[+]?[0-9]{10}$/;
      if (!phoneRegex.test(cleanPhone)) {
        alert("Please enter a valid 10-digit phone number!");
        return;
      }
    }

    const registrationData = {
      ...formData,
      username: localStorage.getItem('username') || 'fisherman_user',
      status: 'pending',
      created_at: new Date().toISOString()
    };

    try {
      const response = await axios.post('http://127.0.0.1:8000/api/tour-guides/register', registrationData);

      if (response.data.success) {
        alert('📝 Registration submitted successfully! Awaiting authority approval.');
        onRegistrationSuccess();
        setShowForm(false);
      }
    } catch (error) {
      console.error('Registration error:', error);
      alert('Failed to submit registration. Please try again.');
    }
  };

  if (!showForm) {
    return (
      <button
        onClick={() => setShowForm(true)}
        className={btn?.className || ''}
        style={!btn?.className ? { ...btn, background: '#28a745', marginTop: '10px' } : { marginTop: '10px' }}
      >
        🎣 Register as Tour Guide
      </button>
    );
  }

  return (
    <div style={{ marginTop: '20px', padding: '30px', background: '#ffffff', borderRadius: '20px', border: '1px solid #e0e0e0', boxShadow: '0 10px 25px rgba(0,0,0,0.05)' }}>
      <h3 style={{ color: '#2ecc71', textAlign: 'center', marginTop: '0', fontSize: '1.8rem' }}>🎣 Tour Guide Registration</h3>
      <p style={{ textAlign: 'center', color: '#7f8c8d', fontSize: '0.95rem', marginBottom: '30px' }}>Status: <span style={{ background: '#f1c40f', padding: '2px 10px', borderRadius: '15px', color: '#000' }}>⏳ Pending Approval</span></p>

      <form onSubmit={handleSubmit}>
        {/* Contact Information Section */}
        <div style={{ marginBottom: '30px', background: '#f8f9fa', padding: '20px', borderRadius: '15px' }}>
          <h4 style={{ color: '#2ecc71', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '10px' }}>📋 Contact Information</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <input
              type="tel"
              placeholder="Phone Number (e.g., +91-9876543210)"
              value={formData.phone_number}
              onChange={(e) => handleInputChange('phone_number', e.target.value)}
              style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ddd' }}
              required
            />
            <input
              type="text"
              placeholder="Current Location/Beach Name"
              value={formData.current_location}
              onChange={(e) => handleInputChange('current_location', e.target.value)}
              style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ddd' }}
              required
            />
          </div>
        </div>

        {/* Boat Details Section */}
        <div style={{ marginBottom: '30px', background: '#f8f9fa', padding: '20px', borderRadius: '15px' }}>
          <h4 style={{ color: '#3498db', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '10px' }}>🚤 Boat Details</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <input
              type="text"
              placeholder="Boat Name"
              value={formData.boat_details.name}
              onChange={(e) => handleBoatDetailChange('name', e.target.value)}
              style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ddd' }}
              required
            />
            <select
              value={formData.boat_details.type}
              onChange={(e) => handleBoatDetailChange('type', e.target.value)}
              style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ddd' }}
            >
              <option value="traditional_boat">Traditional Boat</option>
              <option value="motor_boat">Motor Boat</option>
              <option value="fishing_boat">Fishing Boat</option>
              <option value="luxury_boat">Luxury Boat</option>
            </select>
          </div>

          <input
            type="number"
            placeholder="Boat Capacity (persons)"
            value={formData.boat_details.capacity}
            onChange={(e) => handleBoatDetailChange('capacity', e.target.value)}
            style={{ width: '100%', padding: '12px', marginTop: '15px', borderRadius: '8px', border: '1px solid #ddd' }}
            required
          />

          <textarea
            placeholder="Describe your boat and experience..."
            value={formData.boat_details.description}
            onChange={(e) => handleBoatDetailChange('description', e.target.value)}
            style={{ width: '100%', padding: '12px', marginTop: '15px', borderRadius: '8px', border: '1px solid #ddd', minHeight: '80px' }}
          />
        </div>

        {/* Safety Equipment */}
        <div style={{ marginBottom: '30px', padding: '0 10px' }}>
          <h4 style={{ color: '#e74c3c', marginBottom: '15px' }}>🛡️ Safety Equipment</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
            {safetyOptions.map(equipment => (
              <label key={equipment} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px' }}>
                <input
                  type="checkbox"
                  checked={formData.boat_details.safety_equipment.includes(equipment)}
                  onChange={() => handleSafetyToggle(equipment)}
                />
                {equipment}
              </label>
            ))}
          </div>
        </div>

        {/* Tour Types */}
        <div style={{ marginBottom: '30px', padding: '0 10px' }}>
          <h4 style={{ color: '#3498db', marginBottom: '15px' }}>🎯 Tour Types</h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {tourOptions.map(tour => (
              <button
                key={tour.id}
                type="button"
                onClick={() => handleTourTypeToggle(tour.id)}
                style={{
                  padding: '10px 20px',
                  borderRadius: '25px',
                  border: formData.tour_types.includes(tour.id) ? '2px solid #3498db' : '1px solid #ddd',
                  background: formData.tour_types.includes(tour.id) ? '#e3f2fd' : 'white',
                  color: formData.tour_types.includes(tour.id) ? '#3498db' : '#555',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                {tour.icon} {tour.name}
              </button>
            ))}
          </div>
        </div>

        {/* Pricing */}
        {formData.tour_types.length > 0 && (
          <div style={{ marginBottom: '30px', background: '#f0fff4', padding: '20px', borderRadius: '15px' }}>
            <h4 style={{ color: '#27ae60', marginBottom: '15px' }}>💰 Pricing (per trip)</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
              {formData.tour_types.map(tourType => {
                const tour = tourOptions.find(t => t.id === tourType);
                return (
                  <div key={tourType}>
                    <label style={{ fontSize: '12px', color: '#555', marginBottom: '5px', display: 'block' }}>{tour.icon} {tour.name}</label>
                    <input
                      type="number"
                      placeholder="Price (₹)"
                      value={formData.pricing[tourType] || ''}
                      onChange={(e) => handlePricingChange(tourType, e.target.value)}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}
                      required
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Submit Buttons */}
        <div style={{ display: 'flex', gap: '15px', marginTop: '40px' }}>
          <button
            type="submit"
            className={btn?.className || ''}
            style={!btn?.className ? { ...btn, background: '#2ecc71', flex: 1, height: '50px' } : { flex: 1, height: '50px' }}
          >
            📤 Submit Registration
          </button>
          <button
            type="button"
            onClick={() => setShowForm(false)}
            className={btn?.className || ''}
            style={!btn?.className ? { ...btn, background: '#95a5a6', flex: 1, height: '50px' } : { flex: 1, height: '50px', background: '#95a5a6' }}
          >
            ❌ Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default FishermanGuideRegistration;
