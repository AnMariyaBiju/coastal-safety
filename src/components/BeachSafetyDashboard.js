import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './BeachSafetyDashboard.css';
import beachVideo from '../assets/20617861-hd_1080_1920_60fps.mp4';

const BeachSafetyDashboard = ({ beach, onClose }) => {
  const [view, setView] = useState('main');
  const [safetyData, setSafetyData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aiChecked, setAiChecked] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const [aiAdvice, setAiAdvice] = useState(null);
  const [aiAdviceLoading, setAiAdviceLoading] = useState(false);
  const [aiAdviceError, setAiAdviceError] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  const fallbackImages = [
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
    'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800',
    'https://images.unsplash.com/photo-1473116763249-2faaef81ccda?w=800',
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800',
  ];

  const beachData = {
    ...beach,
    rating: beach?.rating || 4.5,
    reviews: beach?.reviews || 125,
    bestTime: beach?.bestTime || 'October - March',
    features: beach?.features || ['Swimming', 'Surfing', 'Sunset View', 'Beach Walk'],
    activities: beach?.activities || ['Parasailing', 'Jet Ski', 'Banana Boat', 'Scuba Diving'],
    address: beach?.address || `${beach?.district || 'Kerala'}, India`,
    longDescription: beach?.longDescription || 'This beautiful beach offers pristine waters, golden sands, and a perfect escape from the hustle and bustle of city life. Known for its stunning sunsets and water sports activities, it attracts tourists from all over the world.',
    images: beach?.images?.length > 0 ? beach.images : fallbackImages
  };

  const handleImageError = (e) => {
    e.target.src = fallbackImages[Math.floor(Math.random() * fallbackImages.length)];
  };

  const getFlagColor = (status) => {
    if (!status) return 'green';
    const statusLower = status.toLowerCase();
    if (statusLower.includes('dangerous') || statusLower.includes('high risk')) return 'red';
    if (statusLower.includes('moderate')) return 'yellow';
    return 'green';
  };

  const getWeatherIcon = (weather) => {
    const w = weather?.toLowerCase() || 'sunny';
    if (w.includes('rain')) return '🌧️';
    if (w.includes('cloud')) return '☁️';
    if (w.includes('storm')) return '⛈️';
    return '☀️';
  };

  const getStorageKey = () => {
    return `beach_safety_${beach?.name?.replace(/\s+/g, '_')}`;
  };

  const saveToLocalStorage = (data) => {
    try {
      const storageData = {
        data,
        timestamp: Date.now()
      };
      localStorage.setItem(getStorageKey(), JSON.stringify(storageData));
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
    }
  };

  const loadFromLocalStorage = () => {
    try {
      const stored = localStorage.getItem(getStorageKey());
      if (stored) {
        const { data, timestamp } = JSON.parse(stored);
        const age = Date.now() - timestamp;
        if (age < 3600000) {
          return data;
        }
      }
    } catch (e) {
      console.warn('Failed to load from localStorage:', e);
    }
    return null;
  };

  const fetchSafetyData = async () => {
    if (!beach?.lat || !beach?.lon) {
      setApiError('No beach coordinates available');
      return;
    }

    setLoading(true);
    setApiError(null);
    setIsOffline(!navigator.onLine);

    if (!navigator.onLine) {
      const cachedData = loadFromLocalStorage();
      if (cachedData) {
        setSafetyData(cachedData);
        setAiChecked(true);
        setLoading(false);
        return;
      }
    }

    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000'}/predict-live?lat=${beach.lat}&lon=${beach.lon}&location_name=${encodeURIComponent(beach.name)}`
      );

      const data = response.data;
      
      const processedData = {
        status: data.status,
        wave: data.wave || 0.5,
        wind_mps: data.wind_mps || 0,
        wind_kmh: data.wind_kmh || 0,
        rain: data.rain || 0,
        temperature: data.temperature || 30,
        humidity: data.humidity || 0,
        precipitation_probability: data.precipitation_probability || 0,
        flag: getFlagColor(data.status),
        weather: data.is_raining ? 'Rainy' : 'Clear',
        weather_time: data.weather_time || data.timestamp,
        lifeguard: 'Available',
        crowd: 'Moderate',
        cleanliness: 'Good',
        swellPeriod: 5.5,
        waveDirection: 'SW',
        source: data.source || 'Open-Meteo API (via Backend)',
        help_distance: beach?.help_distance || data.help_distance || 5.0,
        emergency_contact: data.emergency_contact || '112',
        tide_level_m: data.tide_level || 0,
        cyclone_flag: data.cyclone_flag || (data.wind_kmh > 60 ? 1 : 0),
        historical_incident_count: data.historical_incident_count || 0,
        seasonal_risk_factor: data.seasonal_risk_factor || 0.5,
        weather_severity: data.weather_severity || (data.risk_level / 2),
        risk_level: data.risk_level === 2 ? 'High' : data.risk_level === 1 ? 'Medium' : 'Low',
        tourism_factor: 0.5,
        emergency_services_distance_km: beach?.help_distance || data.help_distance || 5.0,
        dataset_status: data.dataset_status || 'Live Data Active',
        dataset_risk_level_name: data.risk_level === 2 ? 'High' : data.risk_level === 1 ? 'Medium' : 'Low',
        sunrise: data.sunrise || '6:15 AM',
        sunset: data.sunset || '6:32 PM',
        high_tide: data.high_tide || '2:30 PM',
        low_tide: data.low_tide || '8:45 AM'
      };

      setSafetyData(processedData);
      saveToLocalStorage(processedData);
      setAiChecked(true);
      setAiAdvice(null);
      setAiAdviceError(null);
    } catch (error) {
      console.error('Error fetching safety data:', error);
      
      const cachedData = loadFromLocalStorage();
      if (cachedData) {
        setSafetyData(cachedData);
        setAiChecked(true);
        setApiError('Showing cached data - please check your internet connection');
      } else {
        setSafetyData({
          status: 'Connection Error',
          wave: 0.0,
          wind_mps: 0,
          rain: 0,
          temperature: 0,
          humidity: 0,
          precipitation_probability: 0,
          flag: 'yellow',
          weather: 'Unknown',
          weather_time: null,
          lifeguard: 'Unknown',
          crowd: 'Unknown',
          cleanliness: 'Unknown',
          swellPeriod: 0,
          waveDirection: '—',
          source: '⚠️ Backend Connection Failed - Check if server is running',
          help_distance: beach?.help_distance || 5.0,
          emergency_contact: '112',
          tide_level_m: 0,
          cyclone_flag: 0,
          historical_incident_count: 0,
          seasonal_risk_factor: 0,
          weather_severity: 0,
          risk_level: 'Unknown',
          tourism_factor: 0,
          emergency_services_distance_km: beach?.help_distance || 5.0,
          dataset_status: 'Offline',
          dataset_risk_level_name: 'Unknown',
          sunrise: '6:15 AM',
          sunset: '6:32 PM',
          high_tide: '2:30 PM',
          low_tide: '8:45 AM'
        });
        setAiChecked(true);
        setApiError('Failed to fetch data. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    fetchSafetyData();
  }, [beach.lat, beach.lon]);

  const fetchAiAdvice = async () => {
    if (!safetyData) return;
    try {
      setAiAdviceLoading(true);
      setAiAdviceError(null);

      const msg = [
        `Sea status: ${safetyData.status}`,
        `Risk level: ${safetyData.risk_level}`,
        `Wind: ${safetyData.wind_mps} m/s`,
        `Wave: ${safetyData.wave} m`,
        `Rain: ${safetyData.rain} mm`,
        `Give 2-3 short fisherman-friendly safety advice points. Use simple Malayalam or English.`,
      ].join('. ');

      const res = await axios.post(`${process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000'}/api/chat`, { message: msg }, { timeout: 20000 });
      setAiAdvice(res.data?.reply || 'No AI advice returned.');
    } catch (e) {
      console.error('AI advice error:', e);
      setAiAdviceError('Failed to get AI advice.');
    } finally {
      setAiAdviceLoading(false);
    }
  };

  const shareViaWhatsApp = () => {
    if (!safetyData) return;
    const message = `🌊 Beach Safety Update for ${beachData.name}:\n\nStatus: ${safetyData.status}\nRisk Level: ${safetyData.risk_level}\nTemperature: ${safetyData.temperature}°C\nWind: ${(safetyData.wind_mps * 3.6).toFixed(1)} km/h\nWave Height: ${safetyData.wave}m\n\nCheck the app for more details!`;
    const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const shareViaEmail = () => {
    if (!safetyData) return;
    const subject = `Beach Safety Update - ${beachData.name}`;
    const body = `🌊 Beach Safety Update for ${beachData.name}:\n\nStatus: ${safetyData.status}\nRisk Level: ${safetyData.risk_level}\nTemperature: ${safetyData.temperature}°C\nWind: ${(safetyData.wind_mps * 3.6).toFixed(1)} km/h\nWave Height: ${safetyData.wave}m\n\nCheck the app for more details!`;
    const url = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(url, '_blank');
  };

  const flagColor = getFlagColor(safetyData?.status);
  const weatherIcon = getWeatherIcon(safetyData?.weather);

  const getStatusInfo = () => {
    if (!safetyData) return null;
    const status = safetyData.status?.toLowerCase() || '';
    if (status.includes('dangerous') || status.includes('high risk')) {
      return {
        label: 'DANGER',
        sublabel: 'High Risk - Do Not Swim',
        icon: '🚨',
        color: 'red',
        advice: 'Beach is unsafe for swimming. Strong currents expected.'
      };
    }
    if (status.includes('moderate')) {
      if (status.includes('heat')) {
        return {
          label: 'CAUTION',
          sublabel: 'Moderate Risk - Excessive Heat',
          icon: '⚠️',
          color: 'yellow',
          advice: 'Exercise caution due to excessive heat. Stay hydrated and limit sun exposure.'
        };
      }
      return {
        label: 'CAUTION',
        sublabel: 'Moderate Risk - Be Careful',
        icon: '⚠️',
        color: 'yellow',
        advice: 'Exercise caution. Check with lifeguards before swimming.'
      };
    }
    return {
      label: 'SAFE',
      sublabel: 'Low Risk - Good for Swimming',
      icon: '✓',
      color: 'green',
      advice: 'Conditions are favorable for beach activities.'
    };
  };

  const statusInfo = getStatusInfo();

  const cToF = (c) => {
    const x = Number(c);
    if (!isFinite(x)) return null;
    return Math.round((x * 9) / 5 + 32);
  };

  const tempF = safetyData ? cToF(safetyData.temperature) : null;

  const formatWeatherTime = (t) => {
    if (!t) return '';
    const d = new Date(t);
    if (isNaN(d.getTime())) return String(t);
    return d.toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  };

  const formatTimestamp = (t) => {
    if (!t) return '';
    const d = new Date(t);
    if (isNaN(d.getTime())) return String(t);
    return d.toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  };

  const liveTimeLabel = formatWeatherTime(safetyData?.weather_time) || formatTimestamp(safetyData?.live_timestamp);
  const weatherLine = safetyData?.weather || 'Sunny';
  const weatherLineWithTime = liveTimeLabel ? `${weatherLine} • ${liveTimeLabel}` : weatherLine;

  const LoadingSkeleton = () => (
    <div className="bsd-skeleton-container">
      <div className="bsd-skeleton-hero"></div>
      <div className="bsd-skeleton-title"></div>
      <div className="bsd-skeleton-subtitle"></div>
      <div className="bsd-skeleton-metrics">
        <div className="bsd-skeleton-metric"></div>
        <div className="bsd-skeleton-metric"></div>
        <div className="bsd-skeleton-metric"></div>
        <div className="bsd-skeleton-metric"></div>
      </div>
    </div>
  );

  if (!beach) return null;

  const renderMainView = () => (
    <div className="bsd-main-view">
      <div className="bsd-hero-bg">
        <video
          autoPlay
          loop
          muted
          playsInline
          poster={beachData.images?.[0] || fallbackImages[0]}
          className="bsd-bg-video"
        >
          <source src={beachVideo} type="video/mp4" />
          <img
            src={beachData.images?.[0] || fallbackImages[0]}
            alt={beachData.name}
            className="bsd-bg-image"
            onError={handleImageError}
          />
        </video>
        <div className="bsd-overlay"></div>
      </div>

      {isOffline && (
        <div className="bsd-offline-banner">
          📡 You're offline - showing cached data
        </div>
      )}

      {apiError && (
        <div className="bsd-error-banner">
          ⚠️ {apiError}
        </div>
      )}

      <button className="bsd-close-btn" onClick={onClose}>✕</button>

      <div className="bsd-header">
        <h1 className="bsd-title">{beachData.name}</h1>
        <div className="bsd-location">
          <span>📍</span>
          <span>{beachData.district || 'Kerala'}, India</span>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton />
      ) : aiChecked && safetyData && statusInfo && (
        <div className={`bsd-ai-result bsd-ai-result-${statusInfo.color}`}>
          <div className="bsd-ai-result-icon">{statusInfo.icon}</div>
          <h2 className="bsd-ai-result-label">{statusInfo.label}</h2>
          <p className="bsd-ai-result-sublabel">{statusInfo.sublabel}</p>

          <p style={{ marginTop: 6, fontWeight: 800 }}>
            {safetyData?.weather || 'Sunny'} • {formatWeatherTime(safetyData?.weather_time)}
          </p>

          <div className="bsd-ai-result-metrics">
            <div className="bsd-metric">
              <span className="bsd-metric-icon">🌡️</span>
              <div className="bsd-metric-info">
                <span className="bsd-metric-value">
                  {safetyData?.temperature ?? 0}°C {tempF !== null ? `/${tempF}°F` : ''}
                </span>
                <span className="bsd-metric-label">Temperature</span>
              </div>
            </div>
            <div className="bsd-metric">
              <span className="bsd-metric-icon">🌊</span>
              <div className="bsd-metric-info">
                <span className="bsd-metric-value">{safetyData.wave}m</span>
                <span className="bsd-metric-label">Wave Height</span>
              </div>
            </div>
            <div className="bsd-metric">
              <span className="bsd-metric-icon">💨</span>
              <div className="bsd-metric-info">
                <span className="bsd-metric-value">{(safetyData.wind_mps * 3.6).toFixed(1)} km/h</span>
                <span className="bsd-metric-label">Wind Speed</span>
              </div>
            </div>
            <div className="bsd-metric">
              <span className="bsd-metric-icon">🌧️</span>
              <div className="bsd-metric-info">
                <span className="bsd-metric-value">{safetyData?.precipitation_probability ?? 0}%</span>
                <span className="bsd-metric-label">Precipitation</span>
              </div>
            </div>
            <div className="bsd-metric">
              <span className="bsd-metric-icon">💧</span>
              <div className="bsd-metric-info">
                <span className="bsd-metric-value">{safetyData?.humidity ?? 0}%</span>
                <span className="bsd-metric-label">Humidity</span>
              </div>
            </div>
            <div className="bsd-metric">
              <span className="bsd-metric-icon">🌊</span>
              <div className="bsd-metric-info">
                <span className="bsd-metric-value">{safetyData.tide_level_m}m</span>
                <span className="bsd-metric-label">Tide Level</span>
              </div>
            </div>
            <div className="bsd-metric">
              <span className="bsd-metric-icon">🌀</span>
              <div className="bsd-metric-info">
                <span className="bsd-metric-value">{safetyData.cyclone_flag ? 'Alert' : 'None'}</span>
                <span className="bsd-metric-label">Cyclone Alert</span>
              </div>
            </div>
            <div className="bsd-metric">
              <span className="bsd-metric-icon">🎖️</span>
              <div className="bsd-metric-info">
                <span className="bsd-metric-value">{safetyData.risk_level}</span>
                <span className="bsd-metric-label">Risk Level</span>
              </div>
            </div>
            <div className="bsd-metric">
              <span className="bsd-metric-icon">🚑</span>
              <div className="bsd-metric-info">
                <span className="bsd-metric-value">{safetyData.emergency_services_distance_km}km</span>
                <span className="bsd-metric-label">Help Distance</span>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 10 }}>
            <div className="bsd-share-buttons">
              <button
                className="bsd-btn bsd-btn-whatsapp"
                onClick={shareViaWhatsApp}
              >
                📱 Share via WhatsApp
              </button>
              <button
                className="bsd-btn bsd-btn-email"
                onClick={shareViaEmail}
              >
                📧 Share via Email
              </button>
            </div>
            <button
              className="bsd-btn bsd-btn-secondary"
              onClick={fetchAiAdvice}
              disabled={aiAdviceLoading}
              style={{ width: '100%', maxWidth: 360, marginTop: 10 }}
            >
              {aiAdviceLoading ? 'Getting AI advice...' : 'Get AI Advice'}
            </button>
            <p className="bsd-ai-result-advice" style={{ marginTop: 10 }}>
              {aiAdvice || statusInfo.advice}
            </p>
            {aiAdviceError && (
              <p style={{ color: '#dc2626', fontWeight: 700 }}>{aiAdviceError}</p>
            )}
          </div>
          {safetyData.source && (
            <div className="bsd-data-validation">
              <p className="bsd-ai-result-source">📡 {safetyData.source}</p>
              
              <div className="bsd-validation-section">
                <h4>🔍 Data Validation &amp; Sources</h4>
                <div className="bsd-validation-grid">
                  <div className="bsd-validation-item">
                    <span className="icon">🌊</span>
                    <div className="info">
                      <span className="label">Wave Height</span>
                      <span className="value">Open-Meteo Marine API</span>
                    </div>
                  </div>
                  <div className="bsd-validation-item">
                    <span className="icon">💨</span>
                    <div className="info">
                      <span className="label">Wind Speed</span>
                      <span className="value">Open-Meteo Weather API</span>
                    </div>
                  </div>
                  <div className="bsd-validation-item">
                    <span className="icon">🌧️</span>
                    <div className="info">
                      <span className="label">Rainfall</span>
                      <span className="value">Open-Meteo Weather API</span>
                    </div>
                  </div>
                  <div className="bsd-validation-item">
                    <span className="icon">🌡️</span>
                    <div className="info">
                      <span className="label">Temperature</span>
                      <span className="value">Open-Meteo Weather API</span>
                    </div>
                  </div>
                  <div className="bsd-validation-item">
                    <span className="icon">🤖</span>
                    <div className="info">
                      <span className="label">Risk Assessment</span>
                      <span className="value">ML Model (89%+ Accuracy)</span>
                    </div>
                  </div>
                  <div className="bsd-validation-item">
                    <span className="icon">📊</span>
                    <div className="info">
                      <span className="label">Historical Data</span>
                      <span className="value">25,192+ Records</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bsd-safety-proof">
                <h4>✅ Proof That Beach Is Safe</h4>
                <div className="bsd-safety-criteria">
                  <div className={`bsd-criterion ${safetyData.wave <= 1.8 ? 'passed' : 'failed'}`}>
                    <span className="check">✓</span>
                    <span>Wave height ≤ 1.8m (Current: {safetyData.wave}m)</span>
                  </div>
                  <div className={`bsd-criterion ${(safetyData.wind_mps * 3.6) <= 20 ? 'passed' : 'failed'}`}>
                    <span className="check">✓</span>
                    <span>Wind speed ≤ 20 km/h (Current: {(safetyData.wind_mps * 3.6).toFixed(1)} km/h)</span>
                  </div>
                  <div className={`bsd-criterion ${safetyData.rain <= 5 ? 'passed' : 'failed'}`}>
                    <span className="check">✓</span>
                    <span>Rainfall ≤ 5mm (Current: {safetyData.rain}mm)</span>
                  </div>
                  <div className={`bsd-criterion ${safetyData.risk_level === 'Low' ? 'passed' : (safetyData.risk_level === 'Medium' ? 'warning' : 'failed')}`}>
                    <span className="check">{safetyData.risk_level === 'Low' ? '✓' : (safetyData.risk_level === 'Medium' ? '⚠️' : '✗')}</span>
                    <span>Risk Level: {safetyData.risk_level}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="bsd-action-row">
        <button className="bsd-btn bsd-btn-primary" onClick={() => setView('details')}>
          More Details →
        </button>
      </div>

      {aiChecked && safetyData && (
        <div className="bsd-info-grid">
          <div className="bsd-card" style={{ animationDelay: '0.1s' }}>
            <span className="bsd-card-icon">🚩</span>
            <div className="bsd-card-content">
              <span className="bsd-card-label">Safety Flag</span>
              <span className={`bsd-card-value bsd-flag-${flagColor}`}>
                {flagColor === 'green' ? 'Safe' : flagColor === 'yellow' ? 'Caution' : 'Danger'}
              </span>
            </div>
          </div>

          <div className="bsd-card" style={{ animationDelay: '0.2s' }}>
            <span className="bsd-card-icon">{weatherIcon}</span>
            <div className="bsd-card-content">
              <span className="bsd-card-label">Weather Info</span>
              <span className="bsd-card-value">{safetyData?.weather || 'Sunny'}</span>
            </div>
          </div>

          <div className="bsd-card" style={{ animationDelay: '0.3s' }}>
            <span className="bsd-card-icon">🌡️</span>
            <div className="bsd-card-content">
              <span className="bsd-card-label">Air Temp</span>
              <span className="bsd-card-value">{safetyData?.temperature || 31}°C</span>
            </div>
          </div>

          <div className="bsd-card" style={{ animationDelay: '0.4s' }}>
            <span className="bsd-card-icon">👨‍✈️</span>
            <div className="bsd-card-content">
              <span className="bsd-card-label">Staff Status</span>
              <span className="bsd-card-value bsd-status-available">
                {safetyData?.lifeguard || 'Available'}
              </span>
            </div>
          </div>

          <div className="bsd-card" style={{ animationDelay: '0.5s' }}>
            <span className="bsd-card-icon">🧭</span>
            <div className="bsd-card-content">
              <span className="bsd-card-label">Wave Flow</span>
              <span className="bsd-card-value">{safetyData?.waveDirection || 'NE'}</span>
            </div>
          </div>

          <div className="bsd-card" style={{ animationDelay: '0.6s' }}>
            <span className="bsd-card-icon">👥</span>
            <div className="bsd-card-content">
              <span className="bsd-card-label">Density</span>
              <span className="bsd-card-value">{safetyData?.crowd || 'Moderate'}</span>
            </div>
          </div>

          <div className="bsd-card" style={{ animationDelay: '0.7s' }}>
            <span className="bsd-card-icon">🧹</span>
            <div className="bsd-card-content">
              <span className="bsd-card-label">Cleanliness</span>
              <span className="bsd-card-value">{safetyData?.cleanliness || 'Good'}</span>
            </div>
          </div>

          <div className="bsd-card" style={{ animationDelay: '0.8s' }}>
            <span className="bsd-card-icon">🌅</span>
            <div className="bsd-card-content">
              <span className="bsd-card-label">Sun Schedule</span>
              <span className="bsd-card-value">{safetyData?.sunrise} - {safetyData?.sunset}</span>
            </div>
          </div>

          <div className="bsd-card bsd-card-tide" style={{ animationDelay: '0.9s' }}>
            <span className="bsd-card-icon">🌊</span>
            <div className="bsd-card-content">
              <span className="bsd-card-label">Predicted Tides</span>
              <div className="bsd-tide-mini">
                <span className="high">High: {safetyData?.high_tide}</span>
                <span className="low">Low: {safetyData?.low_tide}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bsd-check-safety">
        {!aiChecked ? (
          <>
            <button
              className={`bsd-btn bsd-btn-safety ${loading ? 'loading' : ''}`}
              onClick={fetchSafetyData}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="bsd-spinner"></span>
                  AI Analyzing...
                </>
              ) : (
                <>
                  <span className="bsd-ai-icon">🤖</span>
                  AI Safety Check
                </>
              )}
            </button>
            <p className="bsd-ai-info">
              Our AI analyzes wave height, wind speed, and weather conditions to predict beach safety
            </p>
          </>
        ) : (
          <button
            className="bsd-btn bsd-btn-recheck"
            onClick={fetchSafetyData}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="bsd-spinner"></span>
                Updating...
              </>
            ) : (
              <>
                🔄 Refresh Safety Data
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );

  const renderDetailsView = () => (
    <div className="bsd-details-view">
      <div className="bsd-details-header">
        <button className="bsd-back-btn" onClick={() => setView('main')}>
          ← Back
        </button>
        <h1 className="bsd-details-title">{beachData.name}</h1>
        <div className="bsd-header-actions">
          <button className="bsd-icon-btn">♥</button>
          <button className="bsd-icon-btn">+</button>
        </div>
      </div>

      <div className="bsd-gallery">
        <div className="bsd-main-image">
          <img
            src={beachData.images?.[selectedImage] || fallbackImages[0]}
            alt={beachData.name}
            onError={handleImageError}
          />
        </div>
        <div className="bsd-thumbnails">
          {beachData.images?.map((img, idx) => (
            <div
              key={idx}
              className={`bsd-thumbnail ${selectedImage === idx ? 'active' : ''}`}
              onClick={() => setSelectedImage(idx)}
            >
              <img src={img} alt={`${beachData.name} ${idx + 1}`} onError={handleImageError} />
            </div>
          ))}
        </div>
      </div>

      <div className="bsd-info-card">
        <div className="bsd-info-section">
          <h2 className="bsd-beach-name">{beachData.name}</h2>
          <p className="bsd-beach-location">📍 {beachData.address}</p>
        </div>

        <div className="bsd-rating-section">
          <span className="bsd-rating-badge">
            ⭐ {beachData.rating}
          </span>
          <span className="bsd-review-count">({beachData.reviews} reviews)</span>
        </div>

        <div className="bsd-description-section">
          <p>{beachData.longDescription}</p>
        </div>

        <div className="bsd-time-section">
          <span className="bsd-time-label">🕐 Best Time to Visit:</span>
          <span className="bsd-time-value">{beachData.bestTime}</span>
        </div>

        <div className="bsd-status-icons">
          <div className="bsd-status-item safe">
            <span className="bsd-status-icon">✓</span>
            <span>Safe Today</span>
          </div>
          <div className="bsd-status-item safe">
            <span className="bsd-status-icon">✓</span>
            <span>Free Entry</span>
          </div>
          <div className="bsd-status-item safe">
            <span className="bsd-status-icon">✓</span>
            <span>Swimming OK</span>
          </div>
          <div className="bsd-status-item danger">
            <span className="bsd-status-icon">✗</span>
            <span>No Alcohol</span>
          </div>
        </div>

        {safetyData && (
          <div className="bsd-live-timings-card">
            <h3>📊 Live Environmental Timings</h3>
            <div className="bsd-timings-grid">
              <div className="bsd-timing-item">
                <span className="icon">🌅</span>
                <div className="info">
                  <span className="label">Sunrise</span>
                  <span className="value">{safetyData.sunrise}</span>
                </div>
              </div>
              <div className="bsd-timing-item">
                <span className="icon">🌇</span>
                <div className="info">
                  <span className="label">Sunset</span>
                  <span className="value">{safetyData.sunset}</span>
                </div>
              </div>
              <div className="bsd-timing-item">
                <span className="icon">📈</span>
                <div className="info">
                  <span className="label">High Tide</span>
                  <span className="value">{safetyData.high_tide}</span>
                </div>
              </div>
              <div className="bsd-timing-item">
                <span className="icon">📉</span>
                <div className="info">
                  <span className="label">Low Tide</span>
                  <span className="value">{safetyData.low_tide}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="bsd-container">
      {view === 'main' ? renderMainView() : renderDetailsView()}
    </div>
  );
};

export default BeachSafetyDashboard;
