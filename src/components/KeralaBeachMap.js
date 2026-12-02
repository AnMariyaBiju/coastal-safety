import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, Tooltip, Polyline } from 'react-leaflet';
import L from 'leaflet';
import axios from 'axios';
import 'leaflet/dist/leaflet.css';
import './KeralaBeachMap.css';
import BeachSafetyDashboard from './BeachSafetyDashboard';

// Fix for default Leaflet marker icon in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const KeralaBeachMap = ({ activeVoyages = [], trackingBoat = null }) => {
  const [selectedBeach, setSelectedBeach] = useState(null);
  const [showDashboard, setShowDashboard] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [loadingPrediction, setLoadingPrediction] = useState(false);
  const [showRisk, setShowRisk] = useState(false);
  const [beachRisk, setBeachRisk] = useState([]);
  const [showAllLabels, setShowAllLabels] = useState(false); // Default to false to avoid congestion, can be toggled in UI

  // Kerala beach locations with coordinates and images
  // Using Unsplash for reliable image loading
  const getBeachImages = (beachName) => {
    const imageMap = {
      'Bekal Beach': [
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
        'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800'
      ],
      'Kovalam Beach': [
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800',
        'https://images.unsplash.com/photo-1473116763249-2faaef81ccda?w=800'
      ],
      'Varkala Beach': [
        'https://images.unsplash.com/photo-1471922694854-ff1b63b20054?w=800',
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800'
      ],
      'Cherai Beach': [
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800',
        'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800'
      ],
      'Alappuzha Beach': [
        'https://images.unsplash.com/photo-1473116763249-2faaef81ccda?w=800',
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800'
      ],
      'Kollam Beach': [
        'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800',
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800'
      ],
      'Kozhikode Beach': [
        'https://images.unsplash.com/photo-1471922694854-ff1b63b20054?w=800',
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800'
      ]
    };

    return imageMap[beachName] || [
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
      'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800',
      'https://images.unsplash.com/photo-1473116763249-2faaef81ccda?w=800'
    ];
  };

  const keralaBeaches = [
    // Kasaragod District
    {
      id: 1,
      name: "Bekal Beach",
      lat: 12.4204,
      lon: 75.0231,
      description: "Pristine beach near historic Bekal Fort",
      district: "Kasaragod",
      images: getBeachImages('Bekal Beach'),
      help_distance: 3.2
    },
    {
      id: 2,
      name: "Chembirika Beach",
      lat: 12.3987,
      lon: 75.0586,
      description: "Serene beach with golden sands",
      district: "Kasaragod",
      images: getBeachImages('Chembirika Beach'),
      help_distance: 4.5
    },
    {
      id: 3,
      name: "Kanhangad Hosdurg Beach",
      lat: 12.3187,
      lon: 75.0886,
      description: "Beautiful beach near Hosdurg Fort",
      district: "Kasaragod",
      images: getBeachImages('Kanhangad Hosdurg Beach'),
      help_distance: 2.8
    },
    {
      id: 4,
      name: "Valiyaparamba Beach",
      lat: 12.2587,
      lon: 75.1186,
      description: "Scenic backwater island beach",
      district: "Kasaragod",
      images: getBeachImages('Valiyaparamba Beach'),
      help_distance: 6.1
    },
    {
      id: 5,
      name: "Cherangai Kappil Beach",
      lat: 12.2187,
      lon: 75.1486,
      description: "Quiet beach with coconut groves",
      district: "Kasaragod",
      images: getBeachImages('Cherangai Kappil Beach'),
      help_distance: 5.3
    },
    {
      id: 6,
      name: "Pallikere Beach",
      lat: 12.1787,
      lon: 75.1786,
      description: "Clean beach near Bekal",
      district: "Kasaragod",
      images: getBeachImages('Pallikere Beach'),
      help_distance: 3.8
    },

    // Kannur District
    {
      id: 7,
      name: "Kannur Beach",
      lat: 11.8745,
      lon: 75.3704,
      description: "Pristine beach with fort view",
      district: "Kannur",
      images: getBeachImages('Kannur Beach'),
      help_distance: 1.5
    },
    {
      id: 8,
      name: "Payyambalam Beach",
      lat: 11.8680,
      lon: 75.3566,
      description: "Beautiful beach with garden",
      district: "Kannur",
      images: getBeachImages('Payyambalam Beach'),
      help_distance: 1.2
    },
    {
      id: 9,
      name: "Meenkunnu Beach",
      lat: 11.8380,
      lon: 75.3466,
      description: "Golden sand beach with clear waters",
      district: "Kannur",
      images: getBeachImages('Meenkunnu Beach'),
      help_distance: 2.3
    },
    {
      id: 10,
      name: "Muzhappilangad Beach",
      lat: 11.9079,
      lon: 75.4265,
      description: "Longest drive-in beach in Kerala",
      district: "Kannur",
      images: getBeachImages('Muzhappilangad Beach'),
      help_distance: 3.7
    },

    // Kozhikode District
    {
      id: 11,
      name: "Kozhikode Beach",
      lat: 11.2561,
      lon: 75.7694,
      description: "Historic beach where Vasco da Gama landed",
      district: "Kozhikode",
      images: getBeachImages('Kozhikode Beach'),
      help_distance: 0.8
    },
    {
      id: 12,
      name: "Kadalundi Beach",
      lat: 11.1288,
      lon: 75.7604,
      description: "Bird sanctuary beach with estuary",
      district: "Kozhikode",
      images: getBeachImages('Kadalundi Beach'),
      help_distance: 4.2
    },
    {
      id: 13,
      name: "Kappad Beach",
      lat: 11.3850,
      lon: 75.7175,
      description: "Historic landing site of Vasco da Gama",
      district: "Kozhikode",
      images: getBeachImages('Kappad Beach'),
      help_distance: 2.9
    },
    {
      id: 14,
      name: "Kappkadavu Beach",
      lat: 11.1888,
      lon: 75.7504,
      description: "Scenic beach with fishing activities",
      district: "Kozhikode",
      images: getBeachImages('Kappkadavu Beach'),
      help_distance: 3.4
    },
    {
      id: 15,
      name: "Payyoli Beach",
      lat: 11.5333,
      lon: 75.6667,
      description: "Famous for turtle nesting",
      district: "Kozhikode",
      images: getBeachImages('Payyoli Beach'),
      help_distance: 4.8
    },

    // Malappuram District
    {
      id: 16,
      name: "Padinjarekkara Beach",
      lat: 10.8288,
      lon: 75.9204,
      description: "Beach at the confluence of Bharathapuzha river",
      district: "Malappuram",
      images: getBeachImages('Padinjarekkara Beach'),
      help_distance: 5.6
    },
    {
      id: 17,
      name: "Ponnani Beach",
      lat: 10.7788,
      lon: 75.9104,
      description: "Historic port town beach",
      district: "Malappuram",
      images: getBeachImages('Ponnani Beach'),
      help_distance: 2.1
    },
    {
      id: 18,
      name: "Tanur Beach",
      lat: 10.9388,
      lon: 75.9304,
      description: "Ancient trading port beach",
      district: "Malappuram",
      images: getBeachImages('Tanur Beach'),
      help_distance: 3.9
    },

    // Thrissur District
    {
      id: 19,
      name: "Chavakkad Beach",
      lat: 10.5288,
      lon: 76.0404,
      description: "Beach with estuary and backwaters",
      district: "Thrissur",
      images: getBeachImages('Chavakkad Beach'),
      help_distance: 4.5
    },
    {
      id: 20,
      name: "Munakkal Beach",
      lat: 10.4788,
      lon: 76.0304,
      description: "Long sandy beach in Azhikode",
      district: "Thrissur",
      images: getBeachImages('Munakkal Beach'),
      help_distance: 5.2
    },
    {
      id: 21,
      name: "Snehatheeram Beach",
      lat: 10.4288,
      lon: 76.0204,
      description: "Beautiful beach with park facilities",
      district: "Thrissur",
      images: getBeachImages('Snehatheeram Beach'),
      help_distance: 1.8
    },

    // Ernakulam District
    {
      id: 22,
      name: "Cherai Beach",
      lat: 10.1423,
      lon: 76.1783,
      description: "Beach with backwaters and coconut groves",
      district: "Ernakulam",
      images: getBeachImages('Cherai Beach'),
      help_distance: 2.5
    },
    {
      id: 23,
      name: "Vypin Beach",
      lat: 10.1207,
      lon: 76.1945,
      description: "Scenic beach on Vypin island",
      district: "Ernakulam",
      images: getBeachImages('Vypin Beach'),
      help_distance: 3.3
    },
    {
      id: 24,
      name: "Puthuvype Beach",
      lat: 10.0907,
      lon: 76.1845,
      description: "Beach with lighthouse view",
      district: "Ernakulam",
      images: getBeachImages('Puthuvype Beach'),
      help_distance: 4.7
    },
    {
      id: 25,
      name: "Kuzhuppilly Beach",
      lat: 10.0607,
      lon: 76.1745,
      description: "Quiet beach with fishing village",
      district: "Ernakulam",
      images: getBeachImages('Kuzhuppilly Beach'),
      help_distance: 5.8
    },
    {
      id: 26,
      name: "Chellanam Beach",
      lat: 10.0307,
      lon: 76.1645,
      description: "Traditional fishing beach",
      district: "Ernakulam",
      images: getBeachImages('Chellanam Beach'),
      help_distance: 4.1
    },

    // Alappuzha District
    {
      id: 27,
      name: "Alappuzha Beach",
      lat: 9.4981,
      lon: 76.3288,
      description: "Historic beach with pier",
      district: "Alappuzha",
      images: getBeachImages('Alappuzha Beach'),
      help_distance: 1.1
    },
    {
      id: 28,
      name: "Marari Beach",
      lat: 9.6010,
      lon: 76.2988,
      description: "Quiet fishing village beach",
      district: "Alappuzha",
      images: getBeachImages('Marari Beach'),
      help_distance: 3.6
    },
    {
      id: 29,
      name: "Azheekal Beach",
      lat: 9.5481,
      lon: 76.3288,
      description: "Beach at the mouth of backwaters",
      district: "Alappuzha",
      images: getBeachImages('Azheekal Beach'),
      help_distance: 4.9
    },
    {
      id: 30,
      name: "Arthunkal Beach",
      lat: 9.5681,
      lon: 76.3188,
      description: "Famous pilgrimage beach",
      district: "Alappuzha",
      images: getBeachImages('Arthunkal Beach'),
      help_distance: 2.4
    },
    {
      id: 31,
      name: "Thottappally Beach",
      lat: 9.5281,
      lon: 76.3488,
      description: "Beach with scenic backwater mouth",
      district: "Alappuzha",
      images: getBeachImages('Thottappally Beach'),
      help_distance: 5.4
    },
    {
      id: 32,
      name: "Pallana Beach",
      lat: 9.5081,
      lon: 76.3588,
      description: "Serene beach with coconut palms",
      district: "Alappuzha",
      images: getBeachImages('Pallana Beach'),
      help_distance: 6.0
    },
    {
      id: 33,
      name: "Thumpoly Beach",
      lat: 9.4881,
      lon: 76.3688,
      description: "Beautiful beach with church view",
      district: "Alappuzha",
      images: getBeachImages('Thumpoly Beach'),
      help_distance: 4.3
    },

    // Kollam District
    {
      id: 34,
      name: "Kollam Beach",
      lat: 8.8881,
      lon: 76.5788,
      description: "Historic port city beach",
      district: "Kollam",
      images: getBeachImages('Kollam Beach'),
      help_distance: 0.9
    },
    {
      id: 35,
      name: "Thirumullavaram Beach",
      lat: 8.8681,
      lon: 76.5688,
      description: "Popular picnic spot beach",
      district: "Kollam",
      images: getBeachImages('Thirumullavaram Beach'),
      help_distance: 2.7
    },
    {
      id: 36,
      name: "Thanni Beach",
      lat: 8.8481,
      lon: 76.5588,
      description: "Quiet beach with golden sands",
      district: "Kollam",
      images: getBeachImages('Thanni Beach'),
      help_distance: 3.8
    },
    {
      id: 37,
      name: "Azheekal Beach (Kollam)",
      lat: 8.8281,
      lon: 76.5488,
      description: "Beach with Chinese fishing nets",
      district: "Kollam",
      images: [
        "https://upload.wikimedia.org/wikipedia/commons/2/2a/Kannur_Beach.jpg",
        "https://upload.wikimedia.org/wikipedia/commons/6/68/St_Angelo_Fort_Kannur.jpg"
      ],
      help_distance: 5.1
    },
    {
      id: 38,
      name: "Mundakkal Beach",
      lat: 8.8081,
      lon: 76.5388,
      description: "Urban beach with promenade",
      district: "Kollam",
      images: [
        "https://upload.wikimedia.org/wikipedia/commons/3/3c/Varkala_Beach_Cliffs.jpg",
        "https://upload.wikimedia.org/wikipedia/commons/d/d4/Varkala_Beach_Sunset.jpg"
      ],
      help_distance: 1.6
    },
    {
      id: 39,
      name: "Thekkumbhagam Beach",
      lat: 8.7881,
      lon: 76.5288,
      description: "Historic beach with fort ruins",
      district: "Kollam",
      images: [
        "https://upload.wikimedia.org/wikipedia/commons/1/10/Kappil_Beach.jpg",
        "https://upload.wikimedia.org/wikipedia/commons/2/27/Kappil_Backwaters.jpg"
      ],
      help_distance: 4.4
    },
    {
      id: 40,
      name: "Pozhikara Beach",
      lat: 8.7681,
      lon: 76.5188,
      description: "Beach at backwater confluence",
      district: "Kollam",
      images: [
        "https://upload.wikimedia.org/wikipedia/commons/8/81/Kovalam_Beach_2.jpg",
        "https://upload.wikimedia.org/wikipedia/commons/6/6b/Kovalam_Beach_Lighthouse.jpg"
      ],
      help_distance: 5.7
    },

    // Thiruvananthapuram District
    {
      id: 41,
      name: "Kovalam Beach",
      lat: 8.4004,
      lon: 76.9787,
      description: "Famous crescent beach with lighthouse",
      district: "Thiruvananthapuram",
      images: [
        "https://upload.wikimedia.org/wikipedia/commons/8/81/Kovalam_Beach_2.jpg",
        "https://upload.wikimedia.org/wikipedia/commons/6/6b/Kovalam_Beach_Lighthouse.jpg"
      ],
      help_distance: 0.7
    },
    {
      id: 42,
      name: "Varkala Beach",
      lat: 8.7300,
      lon: 76.7100,
      description: "Cliff beach with natural springs",
      district: "Thiruvananthapuram",
      images: [
        "https://upload.wikimedia.org/wikipedia/commons/3/3c/Varkala_Beach_Cliffs.jpg",
        "https://upload.wikimedia.org/wikipedia/commons/d/d4/Varkala_Beach_Sunset.jpg"
      ],
      help_distance: 1.3
    },
    {
      id: 43,
      name: "Shankumugham Beach",
      lat: 8.5132,
      lon: 76.8900,
      description: "Beach near airport with sculpture park",
      district: "Thiruvananthapuram",
      images: [
        "https://upload.wikimedia.org/wikipedia/commons/3/3b/Bekal_Fort_Beach.jpg",
        "https://upload.wikimedia.org/wikipedia/commons/e/e5/Bekal_Beach_Sunset.jpg"
      ],
      help_distance: 2.2
    },
    {
      id: 44,
      name: "Poovar Beach",
      lat: 8.3032,
      lon: 77.0700,
      description: "Estuary beach where backwaters meet sea",
      district: "Thiruvananthapuram",
      images: [
        "https://upload.wikimedia.org/wikipedia/commons/4/4c/Payyambalam_Beach.jpg",
        "https://upload.wikimedia.org/wikipedia/commons/7/7a/Payyambalam_Garden.jpg"
      ],
      help_distance: 5.5
    },
    {
      id: 45,
      name: "Thumba Beach",
      lat: 8.5632,
      lon: 76.8800,
      description: "Beach near ISRO facility",
      district: "Thiruvananthapuram",
      images: [
        "https://upload.wikimedia.org/wikipedia/commons/2/2e/Marari_Beach.jpg",
        "https://upload.wikimedia.org/wikipedia/commons/c/c3/Marari_Fishing_Village.jpg"
      ],
      help_distance: 3.1
    },
    {
      id: 46,
      name: "Kappil Beach (Thiruvananthapuram)",
      lat: 8.7132,
      lon: 76.7500,
      description: "Serene beach near Varkala",
      district: "Thiruvananthapuram",
      images: [
        "https://upload.wikimedia.org/wikipedia/commons/1/10/Kappil_Beach.jpg",
        "https://upload.wikimedia.org/wikipedia/commons/2/27/Kappil_Backwaters.jpg"
      ],
      help_distance: 4.6
    },
    {
      id: 47,
      name: "Perumathura Beach",
      lat: 8.5932,
      lon: 76.8600,
      description: "Quiet beach with fishing activities",
      district: "Thiruvananthapuram",
      images: [
        "https://upload.wikimedia.org/wikipedia/commons/4/4c/Cherai_Beach.jpg",
        "https://upload.wikimedia.org/wikipedia/commons/7/7a/Cherai_Backwaters.jpg"
      ],
      help_distance: 3.5
    }
  ];

  const handleBeachClick = (beach) => {
    setSelectedBeach(beach);
    setShowDashboard(true);
    setPrediction(null); // Reset prediction when a new beach is selected
  };

  const handleCloseDashboard = () => {
    setShowDashboard(false);
    setSelectedBeach(null);
  };

  const fetchSafetyPrediction = async (beach) => {
    setLoadingPrediction(true);
    try {
      const response = await axios.get(`http://localhost:8000/predict-live?lat=${beach.lat}&lon=${beach.lon}`);
      setPrediction(response.data);
    } catch (error) {
      console.error("Error fetching safety prediction:", error);
      alert("Failed to fetch live safety data. Please try again later.");
    } finally {
      setLoadingPrediction(false);
    }
  };

  const handleMapClick = (e) => {
    // Only handle clicks on the map container, not on beach markers
    if (e.target === e.currentTarget) {
      setSelectedBeach(null);
    }
  };

  const getBeachPosition = (lat, lon) => {
    return [lat, lon];
  };

  const center = [10.8505, 76.2711]; // Roughly the center of Kerala

  const fetchBeachRisk = async () => {
    try {
      const res = await axios.get('http://127.0.0.1:8000/api/risk/beaches');
      const items = Array.isArray(res.data) ? res.data : [];
      setBeachRisk(items);
    } catch (e) {
      setBeachRisk([]);
    }
  };

  useEffect(() => {
    if (showRisk) {
      fetchBeachRisk();
    }
  }, [showRisk]);

  const riskColor = (w) => {
    if (w >= 0.7) return 'rgba(220,38,38,0.75)';     // red
    if (w >= 0.4) return 'rgba(234,179,8,0.75)';     // yellow
    return 'rgba(34,197,94,0.75)';                   // green
  };

  return (
    <div className="kerala-map-container">
      <div className="map-header">
        <h2>🗺️ Kerala Beach Map</h2>
        <p>Click on any beach location to view details and safety prediction</p>
        <div style={{ marginTop: 10, display: 'flex', justifyContent: 'center', gap: '20px' }}>
          <label style={{ color: 'white', fontWeight: 700 }}>
            <input type="checkbox" checked={showRisk} onChange={(e) => setShowRisk(e.target.checked)} style={{ marginRight: 8 }} />
            Show Risk Heat Overlay
          </label>
          <label style={{ color: 'white', fontWeight: 700 }}>
            <input type="checkbox" checked={showAllLabels} onChange={(e) => setShowAllLabels(e.target.checked)} style={{ marginRight: 8 }} />
            Show All Beach Names
          </label>
        </div>
      </div>

      <div className="map-wrapper">
        <MapContainer
          center={center}
          zoom={7}
          scrollWheelZoom={true}
          className="kerala-map"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {showRisk && beachRisk.map((pt) => (
            <CircleMarker
              key={`${pt.beachName}-${pt.lat}-${pt.lon}`}
              center={[pt.lat, pt.lon]}
              radius={20 + (pt.risk_score || 0) * 20}
              pathOptions={{ color: riskColor(pt.risk_score || 0), fillColor: riskColor(pt.risk_score || 0), fillOpacity: 0.6 }}
            >
              <Popup>
                <div style={{ minWidth: 160 }}>
                  <div style={{ fontWeight: 800 }}>{pt.beachName}</div>
                  <div>Risk: {(pt.risk_score ?? 0).toFixed(2)}</div>
                  <div>Updated: {pt.updatedAt ? new Date(pt.updatedAt).toLocaleTimeString() : '—'}</div>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {keralaBeaches.map((beach) => (
            <Marker
              key={beach.id}
              position={[beach.lat, beach.lon]}
              eventHandlers={{
                click: () => handleBeachClick(beach),
              }}
            >
              <Tooltip
                key={`${beach.id}-${showAllLabels}`}
                permanent={showAllLabels}
                direction="top"
                offset={[0, -40]}
                className={`beach-tooltip ${showAllLabels ? 'permanent-style' : ''}`}
              >
                <div className="tooltip-inner">
                  <span className="tooltip-name">{beach.name}</span>
                  {showAllLabels ? null : <span className="tooltip-district">📍 {beach.district}</span>}
                </div>
              </Tooltip>
              <Popup className="beach-popup">
                <div className="popup-content">
                  <h3 className="popup-title">{beach.name}</h3>
                  <p className="popup-district">📍 {beach.district}</p>

                  {beach.images && beach.images.length > 0 && (
                    <img
                      src={beach.images[0]}
                      alt={beach.name}
                      className="popup-image"
                    />
                  )}

                  <p className="popup-desc">{beach.description}</p>

                  {prediction && (
                    <div className={`prediction-result ${prediction.status.toLowerCase().includes('safe') ? 'safe' : prediction.status.toLowerCase().includes('moderate') ? 'moderate' : 'dangerous'}`}>
                      <div className="prediction-header">
                        <h4>🤖 AI Prediction Status:</h4>
                        <span className="status-badge">{prediction.status}</span>
                      </div>
                      <div className="prediction-details">
                        <div className="detail-item">
                          <span className="detail-label">🌊 Wave Height:</span>
                          <span className="detail-value">{prediction.wave}m</span>
                        </div>
                        <div className="detail-item">
                          <span className="detail-label">💨 Wind Speed:</span>
                          <span className="detail-value">{prediction.wind_mps} m/s</span>
                        </div>
                        <p className="prediction-source">Source: {prediction.source}</p>
                      </div>
                    </div>
                  )}

                  <div className="popup-actions">
                    <button
                      className="popup-btn website-btn"
                      onClick={() => window.open(`https://www.google.com/maps?q=${beach.lat},${beach.lon}`, '_blank')}
                    >
                      🌐 Visit Website
                    </button>
                    <button
                      className={`popup-btn safety-btn ${loadingPrediction ? 'loading' : ''}`}
                      onClick={() => fetchSafetyPrediction(beach)}
                      disabled={loadingPrediction}
                    >
                      {loadingPrediction ? <div className="spinner-small"></div> : '🛡️ Check Safety'}
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* ACTIVE VOYAGES (FLEET TRACKING) */}
          {activeVoyages && activeVoyages.length > 0 && activeVoyages.map((voyage) => {
            const isMissing = voyage.status === 'Missing';
            const isTracked = trackingBoat && trackingBoat.boat_id === voyage.boat_id;
            const lineColor = isMissing ? '#ef4444' : (isTracked ? '#3b82f6' : '#eab308');

            // Render location history paths
            const pathPositions = (voyage.location_history || []).map(loc => [loc.lat, loc.lon]);

            // Only draw if we have at least one valid lat/lon point
            if (voyage.last_location || pathPositions.length > 0) {
              const currentLoc = voyage.last_location || voyage.location_history[voyage.location_history.length - 1];
              if (!currentLoc) return null;

              let boatIconHtml;
              if (isTracked) {
                boatIconHtml = `<div style="font-size: 32px; text-shadow: 2px 2px 4px rgba(0,0,0,0.5); animation: pulse 2s infinite;">🔵</div>`;
              } else {
                boatIconHtml = `<div style="font-size: 24px; text-shadow: 2px 2px 4px rgba(0,0,0,0.5);">${isMissing ? '🔴' : '🟡'}</div>`;
              }

              const boatIcon = new L.DivIcon({
                html: boatIconHtml,
                className: isTracked ? 'tracked-boat-marker' : 'boat-marker-icon', // Different class for styling
                iconSize: isTracked ? [40, 40] : [30, 30],
                iconAnchor: isTracked ? [20, 20] : [15, 15]
              });

              return (
                <React.Fragment key={`voyage-${voyage.id}`}>
                  {/* Draw the breadcrumb tail */}
                  {pathPositions.length > 1 && (
                    <Polyline
                      positions={pathPositions}
                      pathOptions={{ color: lineColor, weight: 3, dashArray: '5, 5', opacity: 0.7 }}
                    />
                  )}

                  {/* Boat Location Marker */}
                  <Marker
                    position={[currentLoc.lat, currentLoc.lon]}
                    icon={boatIcon}
                  >
                    <Tooltip permanent direction="top" offset={[0, -10]} className={
                      isTracked ? "bg-blue-100 text-blue-700 font-bold p-1 rounded border-2 border-blue-500" :
                        isMissing ? "bg-red-100 text-red-700 font-bold p-1 rounded" :
                          "bg-yellow-100 p-1 rounded font-bold"
                    }>
                      <div style={{ textAlign: 'center' }}>
                        {voyage.boat_id}
                        {isTracked && <div style={{ color: '#3b82f6', animation: 'pulse 1s infinite', fontSize: '0.8rem', fontWeight: 'bold' }}>🔴 LIVE TRACKING</div>}
                        {isMissing && <div style={{ color: '#ef4444', animation: 'pulse 1s infinite', fontSize: '0.8rem' }}>! MISSING !</div>}
                      </div>
                    </Tooltip>
                    <Popup>
                      <div style={{ minWidth: '200px' }}>
                        <h3 style={{ margin: '0 0 10px 0' }}>🚢 {voyage.boat_id}</h3>
                        <p><strong>Fisherman ID:</strong> {voyage.fisherman_id}</p>
                        <p style={{ color: isMissing ? '#ef4444' : (isTracked ? '#3b82f6' : '#eab308'), fontWeight: 'bold' }}>
                          Status: {voyage.status.toUpperCase()}
                          {isTracked && ' 🔴 LIVE'}
                        </p>
                        {isTracked && (
                          <div style={{ background: '#eff6ff', padding: '10px', borderRadius: '8px', border: '1px solid #3b82f6', marginTop: '10px' }}>
                            <div style={{ color: '#1e40af', fontWeight: 'bold', fontSize: '0.8rem', marginBottom: '5px' }}>🔴 REAL-TIME TRACKING ACTIVE</div>
                            <p style={{ fontSize: '0.75rem', margin: 0, color: '#1e40af' }}>Location updates every 30 seconds. Boat is being monitored by authorities.</p>
                          </div>
                        )}
                        {isMissing && (
                          <div style={{ background: '#fef2f2', padding: '10px', borderRadius: '8px', border: '1px solid #fee2e2', marginTop: '10px' }}>
                            <div style={{ color: '#991b1b', fontWeight: 'bold', fontSize: '0.8rem', marginBottom: '5px' }}>🚨 SAR ZONE ACTIVE</div>
                            <p style={{ fontSize: '0.75rem', margin: 0, color: '#b91c1c' }}>Estimated drift area based on last pings. Search priority level: HIGH.</p>
                          </div>
                        )}
                      </div>
                    </Popup>
                  </Marker>

                  {/* Drifting Search Area for Missing Boats */}
                  {isMissing && (
                    <CircleMarker
                      center={[currentLoc.lat, currentLoc.lon]}
                      radius={40} // Symbolic search radius
                      pathOptions={{
                        color: '#ef4444',
                        fillColor: '#ef4444',
                        fillOpacity: 0.15,
                        weight: 2,
                        dashArray: '10, 10'
                      }}
                    >
                      <Tooltip>SAR Priority Search Zone</Tooltip>
                    </CircleMarker>
                  )}
                </React.Fragment>
              );
            }
            return null;
          })}
        </MapContainer>
      </div>

      {/* Beach Details Panel */}
      {selectedBeach && (
        <div className="beach-details">
          <div className="details-header">
            <h3>🏖️ {selectedBeach.name}</h3>
            <button
              className="close-btn"
              onClick={() => setSelectedBeach(null)}
            >
              ✕
            </button>
          </div>
          <div className="details-content">
            <p><strong>District:</strong> {selectedBeach.district}</p>
            <p><strong>Description:</strong> {selectedBeach.description}</p>
            <p><strong>Coordinates:</strong> {selectedBeach.lat.toFixed(4)}°N, {selectedBeach.lon.toFixed(4)}°E</p>

            {/* Image Carousel */}
            <div className="beach-images">
              {selectedBeach.images && selectedBeach.images.map((img, idx) => (
                <img key={idx} src={img} alt={`${selectedBeach.name} view ${idx + 1}`} />
              ))}
            </div>

            <div className="action-buttons">
              <button
                className={`predict-btn ${loadingPrediction ? 'loading' : ''}`}
                onClick={() => fetchSafetyPrediction(selectedBeach)}
                disabled={loadingPrediction}
              >
                {loadingPrediction ? <div className="spinner-small"></div> : '🔮 Get Safety Prediction'}
              </button>
              <button
                className="maps-btn"
                onClick={() => window.open(`https://www.google.com/maps?q=${selectedBeach.lat},${selectedBeach.lon}`, '_blank')}
              >
                🗺️ View on Google Maps
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Map Legend */}
      <div className="map-legend">
        <h4>Map Legend</h4>
        <div className="legend-items">
          <div className="legend-item">
            <span className="marker-icon">🏖️</span>
            <span>Beach Location</span>
          </div>
          <div className="legend-item">
            <span className="selected-indicator">●</span>
            <span>Selected Beach</span>
          </div>
        </div>
      </div>

      {/* Beach Safety Dashboard - Full Screen */}
      {showDashboard && selectedBeach && (
        <BeachSafetyDashboard
          beach={selectedBeach}
          onClose={handleCloseDashboard}
        />
      )}
    </div>
  );
};

export default KeralaBeachMap;
