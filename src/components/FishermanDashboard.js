import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import FishermanGuideRegistration from './FishermanGuideRegistration';
import KeralaBeachMap from './KeralaBeachMap';
import beachHero from '../assets/beach-hero.png';
import freshFish from '../assets/fresh-fish.png';
import tourBoat from '../assets/tour-boat.png';
import coastGuard from '../assets/coast-guard.png';
import FishermanChatbot from './FishermanChatbot';
import './FishermanDashboard.css';

// Predefined fish list with images
const FISH_LIST = [
  { id: 'seerfish', name: 'Seerfish (Neymeen)', emoji: '🐟', image: 'https://availeverything.com/public/uploads/all/8a0alhLxwbHxTFirFTtnFkircWmoRQbvRV8vNgdh.web' },
  { id: 'sardine', name: 'Sardine (Mathi)', emoji: '🐟', image: 'https://www.anipixels.com/photos/9c21264f-51ab-460a-8341-b4d577ecf5fa-f.jpg' },
  { id: 'mackerel', name: 'Mackerel (Ayala)', emoji: '🐠', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTFmWZFLB-ZPYAc5EHTJse9o9_KgeqJmukcgw&s' },
  { id: 'prawn', name: 'Prawn (Chemmeen)', emoji: '🦐', image: 'https://upload.wikimedia.org/wikipedia/commons/1/17/Chemmeen_Prawns.JPG' },
  { id: 'tuna', name: 'Tuna (Choora)', emoji: '🐟', image: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhFxp1oEdhJtEGlLy1vfPWz48pTuOBQc_0wbsAQXRU-Bv5M8fs343OdEix5-V_GTNVVONXIeDJVrbT-XmKmzGQHnRKS5t2LV1Kyhu7lez63vdfhWVXkiXsin0p2unkiulSODPJaDAtTmwU/s540/0_IMG_20210613_112346.jpg' },
  { id: 'pomfret', name: 'Pomfret (Avoli)', emoji: '🐟', image: 'https://static.freshtohome.com/cdn-cgi/image/width=600/https://static.freshtohome.com/media/catalog/product/b/l/black_pomfret_whole_2.jpg' },
  { id: 'crab', name: 'Crab (Nandu)', emoji: '🦀', image: 'https://5.imimg.com/data5/ANDROID/Default/2025/1/482409168/EQ/VN/NK/87312285/product-jpeg-250x250.jpg' },
  { id: 'squid', name: 'Squid (Koonthal)', emoji: '🦑', image: 'https://www.onlyfreshstore.com/storage/uploads/products/1663853560jrIbrFsb2Osl20847npF.png' },
  { id: 'lobster', name: 'Lobster', emoji: '🦞', image: 'https://5.imimg.com/data5/SELLER/Default/2023/6/317409744/UO/OE/WH/191214086/184d2d0c9bcf2a396bc4b901db52-900-900-500x500.webp' },
  { id: 'shark', name: 'Shark (Sravu)', emoji: '🦈', image: 'https://image.cdn.shpy.in/359659/GeneratedImageOctober152025-12_10AM-1760472687893.png?format=webp' },
  { id: 'karimeen', name: 'Karimeen (Pearlspot)', emoji: '🐟', image: 'https://5.imimg.com/data5/ANDROID/Default/2023/9/347223159/GL/RZ/ZF/35312624/product-jpeg-500x500.jpg' },
  { id: 'sole', name: 'Sole Fish (Manthal)', emoji: '🐟', image: 'https://m.media-amazon.com/images/I/51zDm8JPJBL._AC_UF894,1000_QL80_.jpg' },
];

// Enhanced location database with colleges, cities, and beaches
const KERALA_LOCATIONS = [
  // Beaches
  { name: 'Kovalam Beach', lat: 8.3988, lon: 76.9789, maxDistance: 0.15, type: 'beach' },
  { name: 'Varkala Beach', lat: 8.7379, lon: 76.7158, maxDistance: 0.15, type: 'beach' },
  { name: 'Fort Kochi Beach', lat: 9.9654, lon: 76.2421, maxDistance: 0.15, type: 'beach' },
  { name: 'Cherai Beach', lat: 10.1416, lon: 76.1783, maxDistance: 0.15, type: 'beach' },
  { name: 'Marari Beach', lat: 9.6713, lon: 76.3107, maxDistance: 0.15, type: 'beach' },
  { name: 'Alleppey Beach', lat: 9.4989, lon: 76.3388, maxDistance: 0.15, type: 'beach' },
  { name: 'Kappad Beach', lat: 11.1684, lon: 75.8216, maxDistance: 0.15, type: 'beach' },
  { name: 'Bekal Beach', lat: 12.3917, lon: 75.0288, maxDistance: 0.15, type: 'beach' },
  { name: 'Kannur Beach', lat: 11.9139, lon: 75.3739, maxDistance: 0.15, type: 'beach' },
  { name: 'Kollam Beach', lat: 8.9139, lon: 76.5869, maxDistance: 0.15, type: 'beach' },

  // Cities & Areas in Kochi
  { name: 'Ernakulam', lat: 9.9816, lon: 76.2999, maxDistance: 0.2, type: 'city' },
  { name: 'Kakkanad', lat: 10.0158, lon: 76.3425, maxDistance: 0.2, type: 'city' },
  { name: 'Edappally', lat: 10.0229, lon: 76.3059, maxDistance: 0.2, type: 'city' },
  { name: 'Kaloor', lat: 9.9892, lon: 76.2956, maxDistance: 0.2, type: 'city' },
  // Colleges
  { name: 'FISAT - Federal Institute of Science and Technology', lat: 10.2319, lon: 76.4089, maxDistance: 0.3, type: 'college' },
];


// Get fish info by name
const getFishInfo = (fishName) => {
  const fish = FISH_LIST.find(f =>
    fishName?.toLowerCase().includes(f.id) ||
    f.id.includes(fishName?.toLowerCase() || '')
  );
  return fish || { id: 'default', name: fishName || 'Fish', emoji: '🐟', image: null };
};

// Get fish display name for cards
const getFishDisplayName = (fishName) => {
  const fish = getFishInfo(fishName);
  return fish.name;
};

// Get fish-specific gradient and emoji for visual display
const getFishStyle = (fishName) => {
  const styles = {
    'sardine': { gradient: 'linear-gradient(135deg, #6366f1, #4f46e5)', emoji: '🐟' },
    'mathi': { gradient: 'linear-gradient(135deg, #6366f1, #4f46e5)', emoji: '🐟' },
    'seerfish': { gradient: 'linear-gradient(135deg, #0ea5e9, #0284c7)', emoji: '🐟' },
    'neymeen': { gradient: 'linear-gradient(135deg, #0ea5e9, #0284c7)', emoji: '🐟' },
    'prawn': { gradient: 'linear-gradient(135deg, #f97316, #ea580c)', emoji: '🦐' },
    'shrimp': { gradient: 'linear-gradient(135deg, #f97316, #ea580c)', emoji: '🦐' },
    'mackerel': { gradient: 'linear-gradient(135deg, #22c55e, #16a34a)', emoji: '🐠' },
    'ayala': { gradient: 'linear-gradient(135deg, #22c55e, #16a34a)', emoji: '🐠' },
    'tuna': { gradient: 'linear-gradient(135deg, #1e40af, #1e3a8a)', emoji: '🐟' },
    'choora': { gradient: 'linear-gradient(135deg, #1e40af, #1e3a8a)', emoji: '🐟' },
    'pomfret': { gradient: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', emoji: '🐟' },
    'avoli': { gradient: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', emoji: '🐟' },
    'crab': { gradient: 'linear-gradient(135deg, #dc2626, #b91c1c)', emoji: '🦀' },
    'nandu': { gradient: 'linear-gradient(135deg, #dc2626, #b91c1c)', emoji: '🦀' },
    'squid': { gradient: 'linear-gradient(135deg, #ec4899, #db2777)', emoji: '🦑' },
    'koonthal': { gradient: 'linear-gradient(135deg, #ec4899, #db2777)', emoji: '🦑' },
    'lobster': { gradient: 'linear-gradient(135deg, #ef4444, #dc2626)', emoji: '🦞' },
    'shark': { gradient: 'linear-gradient(135deg, #64748b, #475569)', emoji: '🦈' },
  };
  const normalizedName = (fishName || '').toLowerCase().trim();
  for (const [key, value] of Object.entries(styles)) {
    if (normalizedName.includes(key)) return value;
  }
  return { gradient: 'linear-gradient(135deg, #0ea5e9, #0284c7)', emoji: '🐟' };
};

const getFishDisplay = (fishName) => {
  const fishTypes = {
    'prawn': { emoji: '🦐', gradient: 'linear-gradient(135deg, #f97316, #ea580c)' },
    'crab': { emoji: '🦀', gradient: 'linear-gradient(135deg, #dc2626, #b91c1c)' },
    'squid': { emoji: '🦑', gradient: 'linear-gradient(135deg, #ec4899, #db2777)' },
    'lobster': { emoji: '🦞', gradient: 'linear-gradient(135deg, #ef4444, #dc2626)' },
    'shark': { emoji: '🦈', gradient: 'linear-gradient(135deg, #64748b, #475569)' },
    'mackerel': { emoji: '🐠', gradient: 'linear-gradient(135deg, #22c55e, #16a34a)' }
  };
  const normalizedName = (fishName || '').toLowerCase().trim();
  for (const [key, value] of Object.entries(fishTypes)) {
    if (normalizedName.includes(key)) return value;
  }
  return { emoji: '🐟', gradient: 'linear-gradient(135deg, #0ea5e9, #0284c7)' };
};

// Google-Style Weather Widget Component
const WeatherDashboardWidget = ({ data, locationName }) => {
  const [activeWeatherTab, setActiveWeatherTab] = useState('temperature'); // 'temperature', 'precipitation', 'wind'

  const weather = data?.weatherForecast;
  const currentTemp = weather?.current || 29;
  const condition = weather?.condition || 'Sunny';
  const humidity = weather?.humidity || 79;
  const wind = weather?.wind || 8;
  const precipitation = weather?.rain || 0;

  const hourlyData = weather?.hourly || [];

  // Weekly data (Mocked based on screenshot)
  const weeklyData = [
    { day: 'Fri', icon: '⛈️', high: 32, low: 28 },
    { day: 'Sat', icon: '⛈️', high: 32, low: 28 },
    { day: 'Sun', icon: '⛈️', high: 32, low: 28 },
    { day: 'Mon', icon: '⛅', high: 32, low: 27 },
    { day: 'Tue', icon: '⛅', high: 32, low: 27 },
    { day: 'Wed', icon: '⛈️', high: 32, low: 27 },
    { day: 'Thu', icon: '⛈️', high: 32, low: 27 },
    { day: 'Fri', icon: '⛈️', high: 32, low: 27 },
  ];

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dayStr = now.toLocaleDateString([], { weekday: 'long' });

  return (
    <div className="google-weather-widget anim-fade-in">
      <div className="weather-header">
        <div className="location-info">
          <span className="pin">📍</span>
          {locationName || 'Cherai Beach, Vypin, Kerala'}
        </div>
        <div className="main-display">
          <div className="current-temp-large">
            <span className="temp-icon">{condition === 'Rainy' || condition === 'Thundershower' ? '⛈️' : '☀️'}</span>
            <div className="temp-val">
              {currentTemp}<span className="unit">°C | °F</span>
            </div>
          </div>
          <div className="weather-details-side">
            <p>Precipitation: {precipitation}%</p>
            <p>Humidity: {humidity}%</p>
            <p>Wind: {wind} km/h</p>
          </div>
          <div className="weather-summary">
            <h3>Weather</h3>
            <p>{dayStr}, {timeStr}</p>
            <p>{condition}</p>
          </div>
        </div>
      </div>

      <div className="weather-tabs">
        <button className={activeWeatherTab === 'temperature' ? 'active' : ''} onClick={() => setActiveWeatherTab('temperature')}>Temperature</button>
        <button className={activeWeatherTab === 'precipitation' ? 'active' : ''} onClick={() => setActiveWeatherTab('precipitation')}>Precipitation</button>
        <button className={activeWeatherTab === 'wind' ? 'active' : ''} onClick={() => setActiveWeatherTab('wind')}>Wind</button>
      </div>

      <div className="weather-chart-area">
        <div className="hourly-timeline">
          {hourlyData.map((h, i) => (
            <div key={i} className="timeline-item">
              <span className="val">{activeWeatherTab === 'temperature' ? `${h.temp}°` : activeWeatherTab === 'wind' ? `${h.wind || data.weatherForecast.wind} km/h` : `${h.rain || 0}%`}</span>
              <span className="icon">{h.icon}</span>
              <span className="time">{h.time}</span>
            </div>
          ))}
          {(!hourlyData || hourlyData.length === 0) && (
            <p style={{ textAlign: 'center', width: '100%', color: '#70757a' }}>Forecast data loading...</p>
          )}
        </div>
      </div>

      <div className="weekly-forecast">
        {weeklyData.map((d, i) => (
          <div key={i} className="day-card">
            <span className="day-name">{d.day}</span>
            <span className="day-icon">{d.icon}</span>
            <div className="day-temps">
              <span className="high">{d.high}°</span>
              <span className="low">{d.low}°</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};


const FishermanDashboard = ({ data = {}, btn }) => {
  const { t, i18n } = useTranslation();
  const [isGuide, setIsGuide] = useState(false);
  const [guideStatus, setGuideStatus] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard', 'map', 'sos', 'guide', 'sales', 'orders', 'incidents'
  const [incidentForm, setIncidentForm] = React.useState({
    category: 'strong_currents',
    description: '',
    photoData: '',
    lat: '',
    lon: ''
  });
  const [myIncidents, setMyIncidents] = React.useState([]);
  const [userLocation, setUserLocation] = useState(() => {
    const savedLat = localStorage.getItem('lastKnownLat');
    const savedLon = localStorage.getItem('lastKnownLon');
    if (savedLat && savedLon) {
      return { lat: parseFloat(savedLat), lon: parseFloat(savedLon) };
    }
    // Check if preferred beach can provide coordinates
    const preferredBeach = localStorage.getItem('preferredBeach');
    if (preferredBeach) {
      const match = KERALA_LOCATIONS.find(l => l.name.toLowerCase().includes(preferredBeach.toLowerCase()));
      if (match) return { lat: match.lat, lon: match.lon };
    }
    return null;
  });
  const [fishListings, setFishListings] = useState([]);
  const [fishOrders, setFishOrders] = useState([]);
  const [tourBookings, setTourBookings] = useState([]);
  const [guideId, setGuideId] = useState(null);
  const [guideDetails, setGuideDetails] = useState(null);
  const [isEditingGuide, setIsEditingGuide] = useState(false);
  const [editGuideForm, setEditGuideForm] = useState({});
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [demoActive, setDemoActive] = useState(false);
  const [activeSiren, setActiveSiren] = useState(null);

  const [effectiveLocation, setEffectiveLocation] = useState(() => {
    const savedLat = localStorage.getItem('lastKnownLat');
    const savedLon = localStorage.getItem('lastKnownLon');
    const savedName = localStorage.getItem('lastKnownLocationName');
    if (savedLat && savedLon) {
      return { lat: parseFloat(savedLat), lon: parseFloat(savedLon), name: savedName || 'Last Location', isOffshore: false };
    }
    return { lat: 10.1416, lon: 76.1783, name: 'Cherai Beach', isOffshore: false };
  });
  const [locationError, setLocationError] = useState(null);
  const [locationName, setLocationName] = useState(() => {
    const preferred = localStorage.getItem('preferredBeach');
    if (preferred) return preferred + " Area";
    return localStorage.getItem('lastKnownLocationName') || 'Cherai Beach Area';
  });


  const [isTracking, setIsTracking] = useState(false); // Live tracking status
  const trackingIdRef = React.useRef(null); // Use ref for reliable cleanup
  const [alertShown, setAlertShown] = useState(false); // Track if danger alert was shown
  const [dangerAlert, setDangerAlert] = useState(null); // Store current danger alert
  const [voiceSOSActive, setVoiceSOSActive] = useState(false);
  const [newFishListing, setNewFishListing] = useState({
    fishName: '',
    quantity: '',
    pricePerKg: '',
    catchTime: '',
    freshnessStatus: 'fresh',
    beachName: ''
  });
  const [predictionModal, setPredictionModal] = useState(null); // 'tide', 'forecast', 'sun', 'moon', 'market', 'season', 'gps'
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdownTime, setCountdownTime] = useState(5);
  const [sosMethod, setSosMethod] = useState(null);
  const [sosId, setSosId] = useState(null);
  const [currentSOSStatus, setCurrentSOSStatus] = useState(null);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [micStatus, setMicStatus] = useState("Off"); // Off, Listening, Mic Error, No Speech
  const countdownIntervalRef = React.useRef(null);

  // ====== FISHERMAN SAFETY MONITORING SYSTEM ======
  const [voyageStatus, setVoyageStatus] = useState("Returned");
  const [boatId, setBoatId] = useState("");
  const [fishermanId, setFishermanId] = useState(localStorage.getItem('username') || "");
  const [expectedHours, setExpectedHours] = useState(8);
  const [activeTrip, setActiveTrip] = useState(null);
  const locationIntervalRef = React.useRef(null);
  const [localPathHistory, setLocalPathHistory] = useState([]); // [lat, lon] pairs for fisherman's own map trail
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName: localStorage.getItem('displayName') || localStorage.getItem('username') || '',
    phone: localStorage.getItem('phone') || '',
    preferredBeach: localStorage.getItem('preferredBeach') || '',
    address: localStorage.getItem('address') || '',
    location: localStorage.getItem('location') || ''
  });
  const [crewMembers, setCrewMembers] = useState([]);
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMember, setNewMember] = useState({
    name: '',
    phone: '',
    role: 'crew'
  });

  // FETCH ACTIVE TRIP ON MOUNT (To persist across logout/refresh)
  useEffect(() => {
    const fetchActiveTrip = async () => {
      if (!fishermanId) return;
      try {
        const res = await axios.get(`http://127.0.0.1:8000/active-trip/${fishermanId}`);
        if (res.data?.success && res.data.trip) {
          const trip = res.data.trip;
          setBoatId(trip.boat_id);
          setVoyageStatus(trip.status);
          setActiveTrip({
            start_time: trip.start_time,
            expected_return_time: trip.expected_return_time
          });
          setCrewMembers(trip.crew_members || []);

          // Rebuild path history from the server if available
          if (trip.location_history && trip.location_history.length > 0) {
            const history = trip.location_history.map(pt => [pt.lat, pt.lon]);
            setLocalPathHistory(history);
          }
          console.log("🎣 Active session recovered from server.");
        }
      } catch (e) { console.error("Could not recover session"); }
    };
    fetchActiveTrip();
  }, [fishermanId]);

  // Auto-append to path trail whenever GPS location changes and tracking is ON
  useEffect(() => {
    if (isTracking && userLocation?.lat && userLocation?.lon) {
      setLocalPathHistory(prev => {
        // Avoid duplicate points
        if (prev.length > 0) {
          const last = prev[prev.length - 1];
          if (last[0] === userLocation.lat && last[1] === userLocation.lon) return prev;
        }
        return [...prev, [userLocation.lat, userLocation.lon]];
      });
    }
  }, [userLocation, isTracking]);

  useEffect(() => {
    // If At Sea or Missing, start hitting location-update every 2 minutes
    if (voyageStatus === "At Sea" || voyageStatus === "Missing") {
      locationIntervalRef.current = setInterval(() => {
        sendLocationUpdate();
      }, 120000); // 2 minutes

      // Also check local time vs expected to show local reminder
      const reminderInterval = setInterval(() => {
        if (activeTrip && activeTrip.expected_return_time) {
          const expected = new Date(activeTrip.expected_return_time).getTime();
          if (Date.now() > expected) {
            alert("Urgent Reminder: Please confirm your safe return. Your expected return time has been exceeded!");
          }
        }
      }, 60000); // Check every minute

      return () => {
        clearInterval(locationIntervalRef.current);
        clearInterval(reminderInterval);
      };
    }
  }, [voyageStatus, activeTrip]);

  const sendLocationUpdate = () => {
    if (!navigator.geolocation || !boatId) return;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        await axios.post('http://127.0.0.1:8000/location-update', {
          boat_id: boatId,
          lat: pos.coords.latitude,
          lon: pos.coords.longitude
        });
        // Append to local trail so fisherman can see their own path on the map
        setLocalPathHistory(prev => [...prev, [pos.coords.latitude, pos.coords.longitude]]);
        console.log("📍 Background location ping sent.");
      } catch (e) { console.warn("Location update failed"); }
    });
  };

  const handleStartTrip = async () => {
    if (!boatId.trim() || !fishermanId.trim()) {
      alert("Please provide Boat ID and Fisherman Name/ID");
      return;
    }

    if (crewMembers.length === 0) {
      const proceedWithoutCrew = window.confirm(
        "No crew members added. Do you want to start the trip without crew?\n\n" +
        "Click 'OK' to proceed without crew, or 'Cancel' to add crew members first."
      );
      if (!proceedWithoutCrew) {
        setShowAddMember(true);
        return;
      }
    }

    try {
      const tripData = {
        boat_id: boatId,
        fisherman_id: fishermanId,
        expected_return_time: expectedHours,
        crew_members: crewMembers // Add crew members to the payload
      };

      console.log("Starting trip with crew:", tripData);

      const res = await axios.post(`http://127.0.0.1:8000/start-trip`, tripData);
      if (res.data?.success) {
        setVoyageStatus("At Sea");
        setActiveTrip({
          start_time: new Date().toISOString(),
          expected_return_time: res.data.expected_return
        });
        alert("Trip Started Safely with " + crewMembers.length + " crew members");
        sendLocationUpdate();
      }
    } catch (e) {
      console.error("Error starting trip:", e);
      if (e.response?.status === 400 && e.response?.data?.message) {
        alert("Error starting trip: " + e.response.data.message);
      } else {
        alert("Error starting trip. Check server connection.");
      }
    }
  };

  const handleEndTrip = async () => {
    try {
      const res = await axios.post(`http://127.0.0.1:8000/end-trip`, {
        boat_id: boatId,
        fisherman_id: fishermanId
      });
      if (res.data?.success) {
        setVoyageStatus("Returned");
        setActiveTrip(null);
        setLocalPathHistory([]); // Clear the path trail when trip ends
        alert("Trip Ended. Safe Return Logged.");
      } else {
        alert("Could not end trip.");
      }
    } catch (e) {
      alert("Error ending trip.");
    }
  };

  const handleEmergencySOS = async () => {
    if (!boatId.trim() || !fishermanId.trim()) { alert("Cannot send SOS: Boat ID and Name required."); return; }
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const res = await axios.post(`http://127.0.0.1:8000/emergency`, {
          boat_id: boatId,
          fisherman_id: fishermanId,
          lat: pos.coords.latitude,
          lon: pos.coords.longitude
        });
        if (res.data?.success) {
          alert("EMERGENCY SIGNAL BROADCASTED. Help is on the way.");
        }
      } catch (e) {
        alert("Error broadcasting SOS. Retrying... Please keep phone on.");
      }
    }, (err) => { alert("GPS Required for SOS"); }, { enableHighAccuracy: true });
  };

  const handleAddMember = () => {
    if (!newMember.name.trim()) {
      alert("Please enter member name");
      return;
    }
    const member = {
      id: Date.now(),
      name: newMember.name.trim(),
      phone: newMember.phone.trim(),
      role: newMember.role,
      addedAt: new Date().toISOString()
    };
    setCrewMembers([...crewMembers, member]);
    setNewMember({ name: '', phone: '', role: 'crew' });
    setShowAddMember(false);
    alert(`${member.name} added to crew successfully!`);
  };

  const handleRemoveMember = (memberId) => {
    const member = crewMembers.find(m => m.id === memberId);
    if (member && window.confirm(`Remove ${member.name} from the crew?`)) {
      setCrewMembers(crewMembers.filter(m => m.id !== memberId));
      alert(`${member.name} removed from crew`);
    }
  };
  // ================================================

  const sendSeaConditionSMS = async () => {
    try {
      let phone = localStorage.getItem('phone') || '';
      if (!phone) {
        phone = window.prompt('Enter your phone number for SMS:', '');
        if (!phone) return;
        localStorage.setItem('phone', phone);
      }
      const normalizePhone = (p) => {
        const s = String(p).trim().replace(/\s|-/g, '');
        if (s.startsWith('+')) return s;
        if (/^\d{10}$/.test(s)) return '+91' + s;
        if (/^0\d{10}$/.test(s)) return '+91' + s.slice(1);
        if (/^91\d{10}$/.test(s)) return '+' + s;
        return s;
      };
      const toPhone = normalizePhone(phone);
      const lat = userLocation?.lat;
      const lon = userLocation?.lon;
      const res = await axios.post('http://127.0.0.1:8000/api/sms/sea-condition', { phone: toPhone, lat, lon });
      if (res.data?.success) {
        alert('SMS sent');
      } else {
        alert(res.data?.message || 'Failed to send SMS');
      }
    } catch {
      alert('Failed to send SMS');
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      // Clear any existing tracking
      if (trackingIdRef.current) {
        navigator.geolocation.clearWatch(trackingIdRef.current);
        trackingIdRef.current = null;
      }

      // Start watching position 
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const coords = {
            lat: position.coords.latitude,
            lon: position.coords.longitude
          };
          setUserLocation(coords);
          setLocationError(null);

          // Save last known location
          localStorage.setItem('lastKnownLat', coords.lat);
          localStorage.setItem('lastKnownLon', coords.lon);

          // Get location name from coordinates
          getLocationName(coords.lat, coords.lon);

          console.log('📍 Location updated:', coords);
        },
        (error) => {
          console.error('❌ GPS Error:', error);
          let errorMessage = 'Unable to get your location';

          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location permission denied. Please enable location access.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information unavailable.';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out.';
              break;
            default:
              errorMessage = 'Unknown location error.';
          }

          setLocationError(errorMessage);

          // Try to use saved location or preferred beach as fallback instead of hardcoded Kochi
          const savedLat = localStorage.getItem('lastKnownLat');
          const savedLon = localStorage.getItem('lastKnownLon');
          if (savedLat && savedLon) {
            setUserLocation({ lat: parseFloat(savedLat), lon: parseFloat(savedLon) });
            console.warn('⚠️ Using last known location as fallback');
          } else {
            const preferredBeach = localStorage.getItem('preferredBeach');
            const match = preferredBeach ? KERALA_LOCATIONS.find(l => l.name.toLowerCase().includes(preferredBeach.toLowerCase())) : null;
            if (match) {
              setUserLocation({ lat: match.lat, lon: match.lon });
              setLocationName(match.name);
              console.warn(`⚠️ Using preferred beach (${match.name}) as fallback`);
            } else {
              setLocationName('Cherai Area (Default)');
              setUserLocation({ lat: 10.1416, lon: 76.1783 });
              console.warn('⚠️ Using hardcoded fallback location: Cherai');
            }
          }
        },
        {
          enableHighAccuracy: true,      // Use GPS if available
          timeout: 10000,                // Wait up to 10 seconds
          maximumAge: 0,                 // Don't use cached positions
          distanceFilter: 10             // Update every 10 meters moved
        }

      );

      // Store tracking ID for cleanup
      trackingIdRef.current = watchId;
      setIsTracking(true);

    } else {
      console.error('❌ Geolocation not supported');
      setLocationError('Geolocation is not supported by your browser');
      const savedLat = localStorage.getItem('lastKnownLat');
      const savedLon = localStorage.getItem('lastKnownLon');
      if (savedLat && savedLon) {
        setUserLocation({ lat: parseFloat(savedLat), lon: parseFloat(savedLon) });
      } else {
        setLocationName('Cherai Area (Default)');
        setUserLocation({ lat: 10.1416, lon: 76.1783 });
      }
    }

  };

  const useMyLocationForIncident = () => {
    if (!navigator.geolocation) {
      alert('Geolocation not supported');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setIncidentForm(f => ({ ...f, lat: pos.coords.latitude.toFixed(6), lon: pos.coords.longitude.toFixed(6) })),
      () => alert('Unable to get location')
    );
  };

  const onIncidentPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setIncidentForm(f => ({ ...f, photoData: reader.result }));
    reader.readAsDataURL(file);
  };

  const submitIncident = async () => {
    try {
      const reporterUsername = localStorage.getItem('username') || 'fisherman_user';
      const payload = {
        reporterUsername,
        role: 'fisherman',
        category: incidentForm.category,
        description: incidentForm.description,
        photoData: incidentForm.photoData,
        lat: parseFloat(incidentForm.lat),
        lon: parseFloat(incidentForm.lon)
      };
      if (!payload.category || isNaN(payload.lat) || isNaN(payload.lon)) {
        alert('Category and location are required');
        return;
      }
      const res = await axios.post('http://127.0.0.1:8000/api/incidents', payload);
      if (res.data?.success) {
        alert('✅ Incident reported');
        setIncidentForm({ category: 'strong_currents', description: '', photoData: '', lat: '', lon: '' });
        fetchMyIncidents();
      } else {
        alert(res.data?.message || 'Failed to report incident');
      }
    } catch {
      alert('Failed to report incident');
    }
  };

  const fetchMyIncidents = async () => {
    try {
      const reporterUsername = localStorage.getItem('username') || 'fisherman_user';
      const res = await axios.get(`http://127.0.0.1:8000/api/incidents?reporterUsername=${encodeURIComponent(reporterUsername)}`);
      setMyIncidents(Array.isArray(res.data) ? res.data : []);
    } catch {
      setMyIncidents([]);
    }
  };

  // Get location name from coordinates 
  const getLocationName = (lat, lon) => {
    // Find the NEAREST location
    let nearestLocation = null;
    let minDistance = Infinity;

    for (const loc of KERALA_LOCATIONS) {
      const distance = Math.sqrt(
        Math.pow(lat - loc.lat, 2) + Math.pow(lon - loc.lon, 2)
      );

      if (distance < minDistance) {
        minDistance = distance;
        nearestLocation = loc;
      }
    }

    console.log('🔍 Location search:', {
      input: `${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E`,
      nearest: nearestLocation?.name,
      distance: minDistance.toFixed(4),
      threshold: nearestLocation?.maxDistance
    });

    // If we found a nearby location and it's reasonably close
    if (nearestLocation && minDistance <= nearestLocation.maxDistance) {
      // PRIORITY: If user has a preferred beach, use that as the display name
      const preferred = localStorage.getItem('preferredBeach');
      const displayName = preferred ? `${preferred} Area` : `${nearestLocation.name} Area`;

      setLocationName(displayName);
      localStorage.setItem('lastKnownLocationName', displayName);
      console.log(`✅ Location resolved: ${displayName}`);
      return;
    }



    // If too far from all known locations, show approximate location
    // If too far from all known locations, show approximate location
    if (nearestLocation) {
      const preferred = localStorage.getItem('preferredBeach');
      const displayName = preferred ? `${preferred} Area` : `Near ${nearestLocation.name}`;

      const fullDisplayName = minDistance <= (nearestLocation.maxDistance * 2)
        ? displayName
        : `${displayName} (${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E)`;

      setLocationName(fullDisplayName);

      // --- LOGIC FOR HARDWARE-FREE SAFETY OVERRIDE ---
      // If user is inland (not a beach or too far from beach), 
      // the safety map should focus on the shore
      const isActuallyAtSea = nearestLocation.type === 'beach' && minDistance < 0.1;

      if (isActuallyAtSea) {
        setEffectiveLocation({ lat, lon, name: 'Current GPS Zone', isOffshore: true });
      } else {
        // Find nearest beach in the LOCATIONS array for the map focus
        // This ensures the "Safe Fishing Zone" scan is realistic
        setEffectiveLocation({
          lat: nearestLocation.lat,
          lon: nearestLocation.lon,
          name: nearestLocation.name,
          isOffshore: false
        });
      }
    } else {
      // Fallback
      setLocationName(`Kerala Coast (${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E)`);
      setEffectiveLocation({ lat: 10.1416, lon: 76.1783, name: 'Cherai Beach', isOffshore: false });
    }

  };



  // Fetch comprehensive fisherman dashboard data (Optimized for Speed)
  const fetchDashboardData = async (isSilent = false, forcedLat = null, forcedLon = null) => {
    if (demoActive && isSilent) return; // Don't overwrite demo state with background updates
    try {
      if (!isSilent) setDashboardLoading(true);

      const username = localStorage.getItem('username') || 'fisherman_user';
      const fetchLat = forcedLat || userLocation?.lat || 10.1416;
      const fetchLon = forcedLon || userLocation?.lon || 76.1783;


      //  Parallelize ALL API calls - Reduced loading time by 75%
      const [weatherRes, ordersRes, listingsRes, alertRes] = await Promise.all([
        axios.get(`http://127.0.0.1:8000/predict-live?lat=${fetchLat}&lon=${fetchLon}`).catch(() => ({ data: {} })),
        axios.get(`http://127.0.0.1:8000/api/fish-preorders/fisherman/${username}`).catch(() => ({ data: [] })),
        axios.get(`http://127.0.0.1:8000/api/fish-listings/user/${username}`).catch(() => ({ data: [] })),
        axios.get('http://127.0.0.1:8000/get-latest-alert').catch(() => ({ data: null }))
      ]);

      // 1. Process Results
      const liveData = {
        temperature: weatherRes.data?.temperature || 31,
        wind_mps: weatherRes.data?.wind_mps || 3.3,
        wind_kmh: weatherRes.data?.wind_kmh || 12,
        rain: weatherRes.data?.rain || 0,
        wave: weatherRes.data?.wave || 0.4,
        tide: weatherRes.data?.tide_level || 0.0,
        risk_level: weatherRes.data?.risk_level || 0,
        status: weatherRes.data?.status || 'SAFE',
        waveDirection: 'NE',
        source: weatherRes.data?.source || 'API',
        sunrise: weatherRes.data?.sunrise || '6:15 AM',
        sunset: weatherRes.data?.sunset || '6:32 PM',
        highTide: weatherRes.data?.high_tide || '2:30 PM',
        lowTide: weatherRes.data?.low_tide || '8:45 AM',
        humidity: weatherRes.data?.humidity || 70
      };

      const orders = Array.isArray(ordersRes.data) ? ordersRes.data : [];
      const pendingCount = orders.filter(o => o.status === 'pending').length;
      const totalEarnings = orders
        .filter(o => o.status === 'completed')
        .reduce((sum, o) => sum + (o.quantity * ((o.pricePerKg || 0))), 0);

      const activeListingsCount = Array.isArray(listingsRes.data) ? listingsRes.data.length : 0;

      // 2. Local calculations
      const now = new Date();
      const hours = now.getHours();
      const dayOfMonth = now.getDate();
      const currentMonth = now.getMonth();

      const moonPhases = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
      const moonPhaseIndex = Math.floor((dayOfMonth % 29.5) / 3.7) % 8;
      const moonPhaseNames = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];

      const fishSeasons = [
        { fish: 'Seerfish (Neymeen)', inSeason: currentMonth >= 9 || currentMonth <= 2, peak: 'Oct-Feb' },
        { fish: 'Prawn (Chemmeen)', inSeason: currentMonth >= 7 && currentMonth <= 11, peak: 'Aug-Nov' },
        { fish: 'Mackerel (Ayala)', inSeason: currentMonth >= 5 && currentMonth <= 9, peak: 'Jun-Sep' },
        { fish: 'Sardine (Mathi)', inSeason: currentMonth >= 6 && currentMonth <= 10, peak: 'Jul-Oct' },
      ];

      const marketPrices = [
        { fish: 'Seerfish', price: 450, change: '+5%' },
        { fish: 'Prawn', price: 380, change: '+2%' },
        { fish: 'Mackerel', price: 180, change: '-3%' },
        { fish: 'Sardine', price: 120, change: '0%' },
      ];

      const getBestFishingTime = () => {
        if (hours >= 4 && hours < 7) return { time: 'NOW! 4AM-7AM', status: 'Perfect' };
        if (hours >= 17 && hours < 20) return { time: 'NOW! 5PM-8PM', status: 'Great' };
        if (hours < 4) return { time: '4:00 AM - 7:00 AM', status: 'Wait' };
        if (hours < 17) return { time: '5:00 PM - 8:00 PM', status: 'Wait' };
        return { time: 'Tomorrow 4AM-7AM', status: 'Tomorrow' };
      };

      const getSafetyReason = () => {
        const wave = liveData.wave || 0;
        const windKmh = liveData.wind_kmh || 0;
        const rain = liveData.rain || 0;
        const reasons = [];
        if (wave > 2.5) reasons.push(`${wave.toFixed(1)}m High Waves`);
        else if (wave > 1.8) reasons.push(`${wave.toFixed(1)}m Waves`);
        if (windKmh > 30) reasons.push(`${windKmh.toFixed(0)}km/h Storm Winds`);
        else if (windKmh > 20) reasons.push(`${windKmh.toFixed(0)}km/h Winds`);
        if (rain > 10) reasons.push('Heavy Rain');
        return reasons.length > 0 ? reasons.join(' + ') : 'Normal Conditions';
      };

      const getSafetyStatus = () => {
        const rl = Number(liveData.risk_level);
        if (rl === 2) return { status: 'NO-GO', color: 'red', message: 'HIGH RISK - Do Not Go to Sea', reason: getSafetyReason() };
        if (rl === 1) return { status: 'CAUTION', color: 'yellow', message: 'MEDIUM RISK - Exercise Caution', reason: getSafetyReason() };
        return { status: 'GO', color: 'green', message: 'SAFE - Good for Fishing', reason: 'Optimal Conditions' };
      };

      // 3. Update State
      setDashboardData({
        tide: {
          level: liveData.tide || 0.0,
          high: liveData.highTide,
          low: liveData.lowTide,
          nextTide: hours < 14 ? `High Tide at ${liveData.highTide}` : `Low Tide at ${liveData.lowTide} (tomorrow)`,
          status: (liveData.tide || 0) > 1.0 ? 'High' : 'Low'
        },
        bestFishingTime: getBestFishingTime(),
        emergency: { coastGuard: '1091', ambulance: '108', police: '100', fisheries: '1800-425-5500' },
        gps: {
          lat: fetchLat,
          lon: fetchLon,
          accuracy: locationError ? '📍 ' + locationError : '📍 GPS Active',
          hasRealLocation: userLocation !== null && !locationError,
          locationSource: locationError ? 'Fallback (Default)' : 'Live GPS'
        },
        sunTimings: {
          sunrise: liveData.sunrise,
          sunset: liveData.sunset,
          goldenHourMorning: `${liveData.sunrise} - 7:00 AM`,
          goldenHourEvening: `5:45 PM - ${liveData.sunset}`
        },
        fishSeasons,
        moonPhase: {
          icon: moonPhases[moonPhaseIndex],
          name: moonPhaseNames[moonPhaseIndex],
          tip: moonPhaseIndex === 4 ? 'Full Moon: Best fishing tonight!' :
            moonPhaseIndex === 0 ? 'New Moon: Good for night fishing' : 'Normal conditions'
        },
        weatherForecast: {
          current: liveData.temperature,
          condition: liveData.rain > 0 ? 'Rainy' : 'Sunny',
          wind: Math.round(liveData.wind_mps * 3.6),
          waveHeight: liveData.wave || 0.4,
          humidity: liveData.humidity,
          hourly: liveData.hourly_forecast && liveData.hourly_forecast.length > 0
            ? liveData.hourly_forecast
            : [
              { time: 'Now', temp: liveData.temperature, icon: liveData.rain > 0 ? '🌧️' : '☀️' },
              { time: '+1h', temp: liveData.temperature + 0.5, icon: '⛅' },
              { time: '+2h', temp: liveData.temperature + 1, icon: '☀️' },
              { time: '+3h', temp: liveData.temperature + 0.5, icon: '⛅' },
              { time: '+4h', temp: liveData.temperature, icon: '🌅' },
            ]
        },
        marketPrices,
        safety: getSafetyStatus(),
        waveDirection: {
          direction: liveData.waveDirection || 'NE',
          angle: '45°',
          speed: liveData.wave,
          period: '8 seconds'
        },
        earnings: {
          today: totalEarnings,
          pendingOrders: pendingCount,
          activeListings: activeListingsCount
        },
        lastUpdated: now.toLocaleTimeString()
      });

      // Check alerts
      checkAndTriggerAlerts(liveData, locationName);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setDashboardLoading(false);
    }
  };

  // 🆘 The actual emergency transmission to Coast Guard
  const performActualSOS = (method = "Voice") => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const sosData = {
            username: profileForm.displayName || fishermanId || localStorage.getItem('username') || 'Anonymous Fisherman',
            role: 'fisherman',
            location: {
              lat: position.coords.latitude,
              lon: position.coords.longitude,
              accuracy: position.coords.accuracy
            },
            timestamp: new Date().toISOString(),
            message: `RESCUE REQUEST - Triggered via ${method} Activation`,
            contact: localStorage.getItem('phone') || 'Not provided'
          };

          axios.post('http://127.0.0.1:8000/send-sos', sosData)
            .then(response => {
              if (response.data.success) {
                alert(`🆘 ${method} SOS SENT SUCCESSFULLY!\n\nCoast Guard and nearby vessels have been alerted.`);
                setSosId(response.data.id);
                setCurrentSOSStatus('pending');
              }
            });
        },
        (error) => {
          const fallbackData = {
            username: profileForm.displayName || fishermanId || localStorage.getItem('username') || 'Anonymous Fisherman',
            role: 'fisherman',
            timestamp: new Date().toISOString(),
            message: `RESCUE REQUEST (${method}) - GPS FAILED`,
            contact: localStorage.getItem('phone') || 'Not provided'
          };
          axios.post('http://127.0.0.1:8000/send-sos', fallbackData);
        }
      );
    }
  };

  const handleSendSOS = (method = "Manual Button") => {
    // If already counting down, don't start again
    if (isCountingDown) return;

    setSosMethod(method);
    setIsCountingDown(true);
    setCountdownTime(5);

    // Audio cue for SOS initiation
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.1);
    } catch (e) { }

    // Start countdown timer
    countdownIntervalRef.current = setInterval(() => {
      setCountdownTime((prev) => {
        if (prev <= 1) {
          clearInterval(countdownIntervalRef.current);
          performActualSOS(method);
          setIsCountingDown(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const cancelSOS = () => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }
    setIsCountingDown(false);
    setSosMethod(null);
    alert("❌ SOS Alert Cancelled.");
  };

  const toggleVoiceMode = () => {
    const newState = !voiceSOSActive;
    setVoiceSOSActive(newState);
    if (!newState) {
      setVoiceTranscript("");
      setMicStatus("Off");
    }
    if (newState) {
      setMicStatus("Initializing...");
    }
  };

  // 🎙️ Voice-Activated SOS Listener (Hands-Free)
  useEffect(() => {
    if (!voiceSOSActive) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Speech recognition not supported");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.lang = 'en-IN'; // Better for Indian accents
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log("🎤 Voice SOS Listener Active (en-IN)...");
      setMicStatus("Listening...");
    };

    recognition.onresult = (event) => {
      let finalTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          setVoiceTranscript(event.results[i][0].transcript);
        }
      }

      const checkText = finalTranscript.toUpperCase() || event.results[event.results.length - 1][0].transcript.toUpperCase();
      console.log("🎤 Voice input (Processed):", checkText);
      setVoiceTranscript(checkText);

      const hotwords = ["HELP", "SOS", "EMERGENCY", "RESCUE", "SAVE ME", "ജീവന് രക്ഷിക്കുക", "അടിയന്തരം", "സഹായിക്കൂ"];
      if (hotwords.some(word => checkText.includes(word))) {
        console.log("🆘 VOICE ACTIVATED SOS!");
        handleSendSOS("Voice Command");
        setVoiceSOSActive(false);
      }
    };

    recognition.onerror = (e) => {
      console.error("Speech error", e);
      setMicStatus("error: " + e.error);
      if (e.error === 'not-allowed') setVoiceSOSActive(false);
    };

    recognition.onend = () => {
      if (voiceSOSActive) {
        setMicStatus("Restarting...");
        try { recognition.start(); } catch (e) { }
      }
    };

    try {
      recognition.start();
    } catch (e) { }

    return () => {
      try { recognition.stop(); } catch (e) { }
    };
  }, [voiceSOSActive]);

  const checkGuideStatus = async () => {
    try {
      const username = localStorage.getItem('username') || 'fisherman_user';
      const response = await axios.get(`http://127.0.0.1:8000/api/tour-guides/user/${username}`);
      setGuideStatus(response.data.status);
      // Show portal if they are at least registered (even if pending)
      setIsGuide(!!response.data.status);

      if (response.data.guide) {
        setGuideId(response.data.guide._id);
        const guide = response.data.guide;
        // Normalize fields from nested structure (if coming from registration) to flat structure (for dashboard)
        const normalizedGuide = {
          ...guide,
          boat_name: guide.boat_name || guide.boat_details?.name || '',
          description: guide.description || guide.boat_details?.description || '',
          price_per_hour: guide.price_per_hour || guide.pricing?.fishing_experience || guide.pricing?.boat_ride || '',
          phone: guide.phone || guide.phone_number || '',
          service_type: guide.service_type || (guide.tour_types?.[0] || 'Fishing Exp')
        };
        setGuideDetails(normalizedGuide);
        setEditGuideForm(normalizedGuide);
        fetchTourBookings(response.data.guide._id);
      }
    } catch (error) {
      setGuideStatus(null);
    }
  };

  const handleUpdateGuideProfile = async () => {
    try {
      if (!guideId) return;
      const res = await axios.put(`http://127.0.0.1:8000/api/tour-guides/${guideId}`, editGuideForm);
      if (res.data.success) {
        alert('✅ Profile updated successfully!');
        setIsEditingGuide(false);
        checkGuideStatus(); // Refresh data
      }
    } catch (error) {
      alert('Failed to update profile. Please try again.');
    }
  };

  const fetchTourBookings = async (gId) => {
    try {
      const id = gId || guideId;
      if (!id) return;
      const response = await axios.get(`http://127.0.0.1:8000/api/tours/guide/${id}`);
      setTourBookings(response.data);
    } catch (error) {
      console.error('Error fetching tour bookings:', error);
    }
  };

  const handleUpdateBookingStatus = async (bookingId, newStatus) => {
    try {
      await axios.put(`http://127.0.0.1:8000/api/tours/booking/${bookingId}/status`, { status: newStatus });
      fetchTourBookings();
      alert(`Booking ${newStatus} successfully!`);
    } catch (error) {
      console.error('Error updating booking status:', error);
      alert('Failed to update booking status.');
    }
  };


  React.useEffect(() => {
    // Priority: Preferred Beach > Last Known > Cherai
    const preferredBeach = localStorage.getItem('preferredBeach');
    const savedName = localStorage.getItem('lastKnownLocationName');

    if (preferredBeach) {
      const match = KERALA_LOCATIONS.find(l => l.name.toLowerCase().includes(preferredBeach.toLowerCase()));
      if (match) {
        setLocationName(match.name + " Area");
        setEffectiveLocation({ lat: match.lat, lon: match.lon, name: match.name, isOffshore: false });
        setUserLocation({ lat: match.lat, lon: match.lon });
      } else {
        // Even if not in database, show the name from profile
        setLocationName(preferredBeach + " Area");
      }
    }


    checkGuideStatus();
    getCurrentLocation();
    fetchFishOrders();

    // If we have a preferred beach, fetch data for it immediately
    if (preferredBeach) {
      const match = KERALA_LOCATIONS.find(l => l.name.toLowerCase().includes(preferredBeach.toLowerCase()));
      if (match) {
        fetchDashboardData(true, match.lat, match.lon);
      } else {
        fetchDashboardData(true);
      }
    } else {
      fetchDashboardData(true);
    }


    // Auto-refresh dashboard data every 5 seconds SILENTLY (no spinner)
    const refreshInterval = setInterval(() => {
      fetchDashboardData(true);
    }, 5000);

    // Cleanup: Stop location tracking when component unmounts
    return () => {
      clearInterval(refreshInterval);
      if (trackingIdRef.current && navigator.geolocation) {
        navigator.geolocation.clearWatch(trackingIdRef.current);
      }
    };
  }, []); // Empty dependency array - only run on mount/unmount

  const fetchNotifications = async () => {
    try {
      const username = localStorage.getItem('username') || 'fisherman_user';
      const response = await axios.get(`http://127.0.0.1:8000/api/notifications/${encodeURIComponent(username)}`);
      if (Array.isArray(response.data)) {
        setNotifications(response.data.map(n => ({
          ...n,
          id: n._id,
          time: new Date(n.timestamp).toLocaleTimeString()
        })));
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const markNotificationRead = async (id) => {
    try {
      await axios.put(`http://127.0.0.1:8000/api/notifications/${id}/read`);
      setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (error) {
      console.error('Error marking notification read:', error);
    }
  };

  const markAllRead = async () => {
    try {
      // Assuming we want to mark all as read in the backend too, 
      // but there's no bulk endpoint shown in main.py, so we'll do them in parallel or just update UI
      await Promise.all(notifications.filter(n => !n.read).map(n => axios.put(`http://127.0.0.1:8000/api/notifications/${n.id}/read`)));
      setNotifications(notifications.map(n => ({ ...n, read: true })));
    } catch (error) {
      console.error('Error marking all read:', error);
    }
  };

  const clearAllNotifications = async () => {
    try {
      const username = localStorage.getItem('username') || 'fisherman_user';
      await axios.delete(`http://127.0.0.1:8000/api/notifications/${encodeURIComponent(username)}`);
      setNotifications([]);
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  };

  React.useEffect(() => {
    fetchNotifications();
    let ws;
    let reconnectTimeout;

    const connectWS = () => {
      try {
        const username = localStorage.getItem('username') || 'fisherman_user';
        console.log(`🔌 Initializing Fisherman WebSocket for: ${username}`);
        ws = new WebSocket(`ws://127.0.0.1:8000/ws/fisherman/${encodeURIComponent(username)}`);

        ws.onopen = () => {
          console.log('✅ Fisherman WebSocket Connected');
        };

        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            console.log('📩 WebSocket Message Received:', msg);

            if (['new_order', 'payment_update', 'listing_update', 'order_cancelled', 'tour_booked', 'tour_cancelled'].includes(msg?.type)) {
              fetchFishOrders();
              fetchFishListings();
              checkGuideStatus();

              let notifText = '';
              if (msg.type === 'new_order') notifText = `New fish order received! (Qty: ${msg.quantity}kg)`;
              else if (msg.type === 'order_cancelled') notifText = `Fish order ${msg.preorderId} was cancelled.`;
              else if (msg.type === 'tour_booked') notifText = `New Tour Booking from ${msg.tourist_name}!`;
              else if (msg.type === 'tour_cancelled') notifText = 'A tour guide booking was cancelled.';
              else if (msg.type === 'payment_update') notifText = `Payment status updated for order ${msg.preorderId}`;

              if (notifText) {
                console.log('🔔 Triggering notification:', notifText);
                setNotifications(prev => [{
                  id: Date.now(),
                  text: notifText,
                  time: new Date().toLocaleTimeString(),
                  read: false,
                  type: msg.type
                }, ...prev]);

                if (!showNotifications) {
                  const bell = document.querySelector('.notifications-wrapper button');
                  if (bell) {
                    bell.style.transform = 'scale(1.2)';
                    setTimeout(() => { bell.style.transform = 'scale(1)'; }, 300);
                  }
                }
              }
            }
          } catch (err) {
            console.error('❌ Error processing WebSocket message:', err);
          }
        };

        ws.onerror = (err) => {
          console.error('❌ Fisherman WebSocket Error:', err);
        };

        ws.onclose = () => {
          console.warn('⚠️ Fisherman WebSocket Closed. Retrying in 5s...');
          reconnectTimeout = setTimeout(connectWS, 5000);
        };

      } catch (err) {
        console.error('❌ Failed to establish WebSocket connection:', err);
        reconnectTimeout = setTimeout(connectWS, 5000);
      }
    };

    connectWS();

    return () => {
      if (ws) ws.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, []);

  // Removed accidental SOS triggers (mouse shake, keyboard shortcuts)
  useEffect(() => {
    const handleGlobalTrigger = () => {
      handleSendSOS("Global Button");
    };
    window.addEventListener('triggerGlobalSOS', handleGlobalTrigger);
    return () => window.removeEventListener('triggerGlobalSOS', handleGlobalTrigger);
  }, []);

  const checkAndTriggerAlerts = (data, location) => {
    const safetyStatus = getSafetyStatusFromData(data);

    // If DANGER detected and alert not already shown
    if (safetyStatus.status === 'NO-GO' && !alertShown) {
      const alertMessage = {
        type: 'DANGER',
        title: '🚨 DANGER - DO NOT GO TO SEA!',
        message: `Extremely dangerous sea conditions detected at ${location}!`,
        details: `
          ⚠️ Wave Height: ${(data.wave * 100).toFixed(0)}cm (${data.wave.toFixed(1)}m)
          ⚠️ Wind Speed: ${((data.wind_mps * 3.6)).toFixed(0)} km/h
          ⚠️ Status: ${safetyStatus.message}
          
          Please stay on shore for your safety!
        `.trim(),
        timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
        location: location,
        coordinates: userLocation,
        waveHeight: data.wave.toFixed(1),
        windSpeed: (data.wind_mps * 3.6).toFixed(0)
      };

      setDangerAlert(alertMessage);
      setAlertShown(true);

      // Trigger all alert methods INCLUDING SMS
      triggerAllAlerts(alertMessage, 'DANGER');

      console.error('🚨 DANGER ALERT TRIGGERED:', alertMessage);
    }

    // If SAFE conditions and we previously showed danger, reset
    if (safetyStatus.status === 'GO' && alertShown) {
      setAlertShown(false);
      setDangerAlert(null);

      // Send "All Clear" SMS
      const safeMessage = {
        type: 'SAFE',
        title: '✅ ALL CLEAR - Safe for Fishing',
        message: `Sea conditions have improved at ${location}. Safe to resume fishing activities!`,
        details: `
          ✅ Wave Height: ${(data.wave * 100).toFixed(0)}cm (${data.wave.toFixed(1)}m) - Normal
          ✅ Wind Speed: ${((data.wind_mps * 3.6)).toFixed(0)} km/h - Moderate
          ✅ Status: ${safetyStatus.message}
          
          Good luck with fishing!
        `.trim(),
        timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
        location: location,
        coordinates: userLocation,
        waveHeight: data.wave.toFixed(1),
        windSpeed: (data.wind_mps * 3.6).toFixed(0)
      };

      // Send SMS notification for safe conditions too
      triggerAllAlerts(safeMessage, 'SAFE');

      console.log('✅ Conditions safe again - All Clear sent');
    }
  };

  // Helper function to get safety status from data
  const getSafetyStatusFromData = (data) => {
    if (data.risk_level === 2) return { status: 'NO-GO', color: 'red', message: 'HIGH RISK' };
    if (data.risk_level === 1) return { status: 'CAUTION', color: 'yellow', message: 'MEDIUM RISK' };
    return { status: 'GO', color: 'green', message: 'SAFE' };
  };
  const triggerAllAlerts = (alertData, alertType = 'DANGER') => {
    console.log(`📢 Triggering ${alertType} alerts...`);

    // 1. Browser Notification (if permission granted) - only for danger
    if (alertType === 'DANGER') {
      sendBrowserNotification(alertData);
    }

    // 2. Play Warning Sound - only for danger
    if (alertType === 'DANGER') {
      playWarningSound();
    }

    // 3. Send SMS Alert - for BOTH danger and safe
    sendSMSAlert(alertData, alertType);

    // 4. Visual Popup (handled by dangerAlert state)
    // Already showing via setDangerAlert()
  };

  // TEST FUNCTION - Show danger alert for demo purposes
  const showTestDangerAlert = () => {
    const testAlert = {
      type: 'DANGER',
      title: '🚨 DANGER - DO NOT GO TO SEA!',
      message: `DEMO MODE: Simulating dangerous sea conditions at ${locationName}!`,
      details: `
        ⚠️ Wave Height: 350cm (3.5m)
        ⚠️ Wind Speed: 45 km/h
        ⚠️ Status: Dangerous conditions
        
        This is a TEST alert for demonstration purposes.
        In real scenario, fishermen must stay on shore!
      `.trim(),
      timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      location: locationName,
      coordinates: userLocation,
      waveHeight: '3.5',
      windSpeed: '45'
    };

    setDangerAlert(testAlert);
    setAlertShown(true);
    triggerAllAlerts(testAlert);
    setDemoActive(true);

    // Update dashboard state for demo consistency
    setDashboardData(prev => ({
      ...prev,
      safety: {
        status: 'NO-GO',
        color: 'red',
        message: 'HIGH RISK - Do Not Go to Sea',
        reason: '3.5m High Waves + 45km/h Winds (Simulated)'
      }
    }));
    console.log('🧪 TEST DANGER ALERT TRIGGERED FOR DEMO');

    // Auto-reset to live data after 30 seconds
    setTimeout(() => {
      setDemoActive(false);
      fetchDashboardData(true);
    }, 30000);
  };

  // TEST FUNCTION - Show safe status for demo purposes
  const showTestSafeStatus = () => {
    const safeMessage = {
      type: 'SAFE',
      title: '✅ SAFE TO GO - Good Fishing Conditions!',
      message: `DEMO MODE: Sea conditions are favorable at ${locationName}!`,
      details: `
        ✅ Wave Height: 80cm (0.8m) - Normal
        ✅ Wind Speed: 12 km/h - Moderate
        ✅ Status: Safe for fishing activities
        
        Perfect conditions for traditional fishing!
      `.trim(),
      timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      location: locationName,
      coordinates: userLocation,
      waveHeight: '0.8',
      windSpeed: '12'
    };

    setDangerAlert(safeMessage);
    setAlertShown(false); // Don't block, just show info
    setDemoActive(true);

    // Update dashboard state for demo consistency
    setDashboardData(prev => ({
      ...prev,
      safety: {
        status: 'GO',
        color: 'green',
        message: 'SAFE - Good for Fishing',
        reason: 'Optimal Conditions (Simulated)'
      }
    }));
    console.log('✅ TEST SAFE STATUS SHOWN FOR DEMO');

    // Auto-reset to live data after 30 seconds
    setTimeout(() => {
      setDemoActive(false);
      fetchDashboardData(true);
    }, 30000);
  };

  // Send browser notification
  const sendBrowserNotification = (alertData) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(alertData.title, {
        body: alertData.message,
        icon: '/warning-icon.png',
        badge: '/notification-badge.png',
        vibrate: [200, 100, 200],
        requireInteraction: true,
        tag: 'danger-alert'
      });
    } else if ('Notification' in window && Notification.permission !== 'denied') {
      // Request permission
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          sendBrowserNotification(alertData);
        }
      });
    }
  };

  // Play warning sound - Simplified to a single beep
  const playWarningSound = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);

      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + 0.5);

      // Auto-cleanup context after sound finishes
      setTimeout(() => {
        try { audioCtx.close(); } catch (e) { }
      }, 600);

      // Clear active siren state if any was set
      setActiveSiren(null);
    } catch (e) { }
  };

  // Send SMS Alert via backend
  const sendSMSAlert = async (alertData, alertType = 'DANGER') => {
    try {
      // Use consistent 'phone' key
      let phone = localStorage.getItem('phone') || localStorage.getItem('fishermanPhone') || '';

      if (!phone && alertType === 'DANGER') {
        console.warn('⚠️ No phone number found for SMS alert');
        return;
      }

      const normalizePhone = (p) => {
        const s = String(p).trim().replace(/\s|-/g, '');
        if (s.startsWith('+')) return s;
        if (/^\d{10}$/.test(s)) return '+91' + s;
        return s;
      };

      const phoneNumber = normalizePhone(phone) || '+91XXXXXXXXXX';

      // Different message format for safe vs danger
      const smsMessage = alertType === 'DANGER'
        ? `🚨 DANGER ALERT!
${alertData.title}

Location: ${alertData.location}
${alertData.details}

DO NOT GO TO SEA! Stay on shore.`
        : `✅ ALL CLEAR
${alertData.title}

Location: ${alertData.location}
${alertData.details}

Safe to resume fishing. Good luck!`;

      const response = await axios.post('http://127.0.0.1:8000/send-sms-alert', {
        phone: phoneNumber,
        message: smsMessage,
        location: alertData.location,
        priority: alertType === 'DANGER' ? 'URGENT' : 'INFO'
      });

      console.log(`📩 ${alertType} SMS Alert sent:`, response.data);
    } catch (error) {
      console.error('Failed to send SMS alert:', error);
      // Fallback: Show SMS sending simulation
      console.log(`📩 Simulating ${alertType} SMS alert:`, alertData);
    }
  };

  const handleTabClick = (tab) => {
    setActiveTab(tab);
    if (tab === 'sales') {
      fetchFishListings();
    }
    if (tab === 'orders') {
      fetchFishOrders();
    }
    if (tab === 'incidents') {
      fetchMyIncidents();
    }

  };

  const fetchFishListings = async () => {
    try {
      const username = localStorage.getItem('username') || 'fisherman_user';
      const response = await axios.get(`http://127.0.0.1:8000/api/fish-listings/user/${username}`);
      setFishListings(response.data);
    } catch (error) {
      console.error('Error fetching fish listings:', error);
    }
  };



  const handleAddFishListing = async () => {
    if (!newFishListing.fishName || !newFishListing.quantity || !newFishListing.pricePerKg || !newFishListing.beachName) {
      alert('Please fill in all required fields including beach selection');
      return;
    }

    try {
      const username = localStorage.getItem('username') || 'fisherman_user';
      const listingData = {
        ...newFishListing,
        catchTime: newFishListing.catchTime || new Date().toISOString(),
        fishermanName: username,
        listingDate: new Date().toISOString(),
        status: 'available'
      };

      const response = await axios.post('http://127.0.0.1:8000/api/fish-listings', listingData);
      if (response.data.success) {
        alert('✅ Fish listing added successfully!');
        setNewFishListing({
          fishName: '',
          quantity: '',
          pricePerKg: '',
          catchTime: '',
          freshnessStatus: 'fresh',
          beachName: ''
        });
        fetchFishListings();
      }
    } catch (error) {
      console.error('Error adding fish listing:', error);
      alert('Failed to add fish listing.');
    }
  };

  const handleRemoveListing = async (listingId) => {
    try {
      const response = await axios.delete(`http://127.0.0.1:8000/api/fish-listings/${listingId}`);
      if (response.data.success) {
        alert('✅ Fish listing removed successfully!');
        fetchFishListings();
      }
    } catch (error) {
      console.error('Error removing listing:', error);
      alert('Failed to remove listing.');
    }
  };

  const fetchFishOrders = async () => {
    try {
      const username = localStorage.getItem('username') || 'fisherman_user';
      const response = await axios.get(`http://127.0.0.1:8000/api/fish-preorders/fisherman/${username}`);
      // Ensure the response is always an array
      const orders = Array.isArray(response.data) ? response.data : [];
      setFishOrders(orders);

      // Auto-migration if data is missing but exists for default user
      if (orders.length === 0 && username !== 'fisherman_user') {
        const debugRes = await axios.get('http://127.0.0.1:8000/api/debug/preorders');
        if (debugRes.data.preorders_count > 0) {
          console.log("No orders for current user, but data exists in DB. Suggesting migration.");
        }
      }
    } catch (error) {
      console.error('Error fetching fish orders:', error);
      setFishOrders([]); // Set to empty array on error
    }
  };

  const handleMigrateData = async (source = 'fisherman1') => {
    try {
      const username = localStorage.getItem('username');
      if (!username || username === 'fisherman_user') return;

      const res = await axios.post(`http://127.0.0.1:8000/api/fish-preorders/migrate/${username}`, {
        source: source
      });

      if (res.data.success) {
        alert(`✅ Successfully reclaimed your data! Migrated ${res.data.listings_migrated} listings and ${res.data.preorders_migrated} preorders.`);
        fetchFishOrders();
        fetchFishListings();
        fetchDashboardData();
      } else {
        // Try with fisherman_user if fisherman1 fails to find any
        const res2 = await axios.post(`http://127.0.0.1:8000/api/fish-preorders/migrate/${username}`, {
          source: 'fisherman_user'
        });
        if (res2.data.success && (res2.data.listings_migrated > 0 || res2.data.preorders_migrated > 0)) {
          alert(`✅ Successfully reclaimed your data! Migrated ${res2.data.listings_migrated} listings and ${res2.data.preorders_migrated} preorders.`);
          fetchFishOrders();
          fetchFishListings();
          fetchDashboardData();
        } else {
          alert("No data found to migrate. Make sure your previous listings were under 'fisherman1' or 'fisherman_user'.");
        }
      }
    } catch (error) {
      console.error('Migration error:', error);
      alert('Failed to migrate data.');
    }
  };

  const debugOrders = async () => {
    try {
      const response = await axios.get('http://127.0.0.1:8000/api/debug/preorders');
      console.log('Debug data:', response.data);
      alert(`Debug info logged to console. Preorders: ${response.data.preorders_count}, Listings: ${response.data.listings_count}`);
    } catch (error) {
      console.error('Debug error:', error);
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await axios.put(`http://127.0.0.1:8000/api/fish-preorders/${orderId}/status`, {
        status: newStatus
      });
      if (response.data.success) {
        alert(`✅ Order ${newStatus} successfully!`);
        fetchFishOrders();
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      alert('Failed to update order status.');
    }
  };

  const renderPredictionModal = () => {
    if (!predictionModal) return null;

    const modalData = {
      'tide': {
        title: 'Tide Prediction',
        icon: '🌊',
        color: '#0ea5e9',
        content: (
          <div className="prediction-details">
            <div className="prediction-stat-full">
              <h4>Current Status: <span className="highlight-text">{dashboardData?.tide?.status}</span></h4>
              <p>The tide is currently {dashboardData?.tide?.status.toLowerCase()}ing according to the latest coastal sensors.</p>
            </div>
            <div className="prediction-timeline">
              <div className="timeline-item">
                <span className="time">{dashboardData?.tide?.low}</span>
                <span className="desc">Low Tide (Optimal for shore fishing)</span>
              </div>
              <div className="timeline-item active">
                <span className="time">{dashboardData?.tide?.high}</span>
                <span className="desc">High Tide (Best for motorized vessels)</span>
              </div>
            </div>
            <p className="prediction-tip">💡 <strong>Fisherman's Tip:</strong> Fish are most active during the hour before and after high tide.</p>
          </div>
        )
      },
      'forecast': {
        title: 'Weather Intelligence',
        icon: '🌤️',
        color: '#f59e0b',
        content: (
          <div className="prediction-details">
            <div className="forecast-hero">
              <div className="temp-large">{dashboardData?.weatherForecast?.current}°C</div>
              <div className="condition-label">{dashboardData?.weatherForecast?.condition}</div>
            </div>
            <div className="prediction-grid-mini">
              <div className="mini-stat">
                <label>Humidity</label>
                <span>{dashboardData?.weatherForecast?.humidity || '70'}%</span>
              </div>
              <div className="mini-stat">
                <label>Wind Path</label>
                <span>{dashboardData?.weatherForecast?.wind} km/h</span>
              </div>
              <div className="mini-stat">
                <label>Tide Height</label>
                <span>{dashboardData?.tide?.level}m</span>
              </div>
            </div>
            <div className="hourly-detail-list">
              {dashboardData?.weatherForecast?.hourly?.map((h, i) => (
                <div key={i} className="hourly-row">
                  <span>{h.time}</span>
                  <span>{h.icon}</span>
                  <span>{h.temp}°</span>
                </div>
              ))}
            </div>
          </div>
        )
      },
      'sun': {
        title: 'Solar Timings',
        icon: '🌅',
        color: '#f97316',
        content: (
          <div className="prediction-details">
            <div className="sun-viz">
              <div className="sun-card-box">
                <span className="icon">🌅</span>
                <div className="val">{dashboardData?.sunTimings?.sunrise}</div>
                <label>Sunrise</label>
              </div>
              <div className="sun-card-box">
                <span className="icon">🌇</span>
                <div className="val">{dashboardData?.sunTimings?.sunset}</div>
                <label>Sunset</label>
              </div>
            </div>
            <div className="golden-hour-alert">
              <h4>✨ Golden Hour Prediction</h4>
              <p>{dashboardData?.sunTimings?.goldenHourEvening}</p>
              <p className="small-text">Estimated time for best visibility and calmest surface waters.</p>
            </div>
          </div>
        )
      },
      'moon': {
        title: 'Lunar Prediction',
        icon: '🌙',
        color: '#6366f1',
        content: (
          <div className="prediction-details">
            <div className="moon-phase-hero">
              <div className="moon-icon-large">{dashboardData?.moonPhase?.icon}</div>
              <h3>{dashboardData?.moonPhase?.name}</h3>
            </div>
            <div className="moon-impact">
              <h4>Impact on Fishing:</h4>
              <p>{dashboardData?.moonPhase?.tip}</p>
              <p>Lunar gravity is currently affecting surface activity by approximately 15% increase in bait fish movement.</p>
            </div>
          </div>
        )
      },
      'season': {
        title: 'Seasonal Catch Insight',
        icon: '🐠',
        color: '#10b981',
        content: (
          <div className="prediction-details">
            <h4>In-Season Targets:</h4>
            <div className="season-grid-detailed">
              {dashboardData?.fishSeasons?.map((f, i) => (
                <div key={i} className={`season-detail-card ${f.inSeason ? 'active' : ''}`}>
                  <div className="name">{f.fish}</div>
                  <div className="peak">Peak: {f.peak}</div>
                  <div className="status">{f.inSeason ? '✅ AVAILABLE' : '⏳ SOON'}</div>
                </div>
              ))}
            </div>
          </div>
        )
      },
      'market': {
        title: 'Live Market Intelligence',
        icon: '📊',
        color: '#8b5cf6',
        content: (
          <div className="prediction-details">
            <p>Average wholesale prices at Ernakulam/Kochi harbor for the last 24 hours.</p>
            <div className="market-price-list">
              {dashboardData?.marketPrices?.map((m, i) => (
                <div key={i} className="market-price-row">
                  <span className="name">{m.fish}</span>
                  <span className="price">₹{m.price}/kg</span>
                  <span className={`trend ${m.change.includes('+') ? 'up' : 'down'}`}>{m.change}</span>
                </div>
              ))}
            </div>
            <button className="full-market-btn" onClick={() => { setActiveTab('sales'); setPredictionModal(null); }}>
              Go to Marketplace to list your catch
            </button>
          </div>
        )
      }
    };

    const current = modalData[predictionModal];
    if (!current) return null;

    return (
      <div className="prediction-modal-overlay" onClick={() => setPredictionModal(null)}>
        <div className="prediction-modal-card" onClick={e => e.stopPropagation()} style={{ borderTop: `8px solid ${current.color}` }}>
          <button className="modal-close-btn" onClick={() => setPredictionModal(null)}>✕</button>
          <div className="modal-header-section">
            <span className="modal-icon">{current.icon}</span>
            <h2>{current.title}</h2>
          </div>
          <div className="modal-body-content">
            {current.content}
          </div>
          <div className="modal-footer-info">
            Generated via Coastal AI Sensor Network • {dashboardData?.lastUpdated}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fisherman-dashboard-container">
      {/* NOTIFICATIONS COMPONENT */}
      <div style={{ position: 'absolute', top: '20px', right: '120px', zIndex: 1000 }} className="notifications-wrapper">
        <button
          onClick={() => setShowNotifications(!showNotifications)}
          style={{ background: 'white', border: 'none', borderRadius: '50%', width: '45px', height: '45px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', position: 'relative', fontSize: '1.2rem', transition: 'all 0.2s' }}
        >
          🔔
          {notifications.filter(n => !n.read).length > 0 && (
            <span style={{ position: 'absolute', top: '0px', right: '0px', background: '#ef4444', color: 'white', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 'bold', border: '2px solid white' }}>
              {notifications.filter(n => !n.read).length}
            </span>
          )}
        </button>

        {showNotifications && (
          <div style={{ position: 'absolute', top: '60px', right: '0', background: 'white', borderRadius: '16px', boxShadow: '0 10px 40px rgba(0,0,0,0.15)', width: '320px', maxHeight: '450px', display: 'flex', flexDirection: 'column', overflow: 'hidden', zIndex: 1001, border: '1px solid #f1f5f9' }}>
            <div style={{ padding: '15px 20px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: '0', color: '#0f172a', fontSize: '1rem', fontWeight: 'bold' }}>Notifications</h4>
              {notifications.length > 0 && (
                <span style={{ fontSize: '0.8rem', color: '#3b82f6', cursor: 'pointer', fontWeight: '600' }} onClick={markAllRead}>
                  Mark all as read
                </span>
              )}
            </div>

            <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {notifications.length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>
                  <div style={{ fontSize: '1.5rem', marginBottom: '10px' }}>📬</div>
                  <span>No notifications yet</span>
                </div>
              ) : (
                notifications.map(n => (
                  <div key={n.id} style={{ padding: '12px 15px', marginBottom: '8px', borderRadius: '12px', background: n.read ? 'white' : '#eff6ff', cursor: 'pointer', border: '1px solid', borderColor: n.read ? '#f1f5f9' : '#bfdbfe', transition: '0.2s' }} onClick={() => {
                    setNotifications(notifications.map(notif => notif.id === n.id ? { ...notif, read: true } : notif));
                  }}>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                      <span style={{ fontSize: '1.2rem', marginTop: '2px' }}>
                        {n.text.includes('order') ? '🐟' : '⚓'}
                      </span>
                      <div>
                        <div style={{ fontWeight: '600', fontSize: '0.9rem', color: n.read ? '#475569' : '#1e3a8a' }}>{n.text}</div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '4px', fontWeight: '500' }}>{n.time}</div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {notifications.length > 0 && (
              <div style={{ padding: '10px', borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <button
                  onClick={() => setNotifications([])}
                  style={{ width: '100%', padding: '10px', background: 'transparent', color: '#ef4444', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', transition: '0.2s' }}
                  onMouseOver={(e) => e.currentTarget.style.background = '#fee2e2'}
                  onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  Clear All
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="language-toggle-wrapper">
        <span className="lang-icon">🌐</span>
        <div
          className={`toggle-switch ${i18n.language === 'ml' ? 'ml' : 'en'}`}
          onClick={() => i18n.changeLanguage(i18n.language === 'ml' ? 'en' : 'ml')}
        >
          <div className="toggle-slider"></div>
          <div className={`toggle-option ${i18n.language === 'en' ? 'active' : ''}`}>EN</div>
          <div className={`toggle-option ${i18n.language === 'ml' ? 'active' : ''}`}>ML</div>
        </div>
      </div>
      {/* DANGER/SAFE ALERT MODAL */}
      {dangerAlert && (
        <div className="danger-alert-overlay" onClick={() => setDangerAlert(null)}>
          <div className="danger-alert-modal" onClick={(e) => e.stopPropagation()}>
            <div className={`danger-alert-header ${dangerAlert.type === 'SAFE' ? 'safe-mode' : 'danger-mode'}`}>
              <span className={`danger-icon pulse-icon ${dangerAlert.type === 'SAFE' ? '' : 'pulse-danger'}`}>
                {dangerAlert.type === 'SAFE' ? '✅' : '🚨'}
              </span>
              <h2>{dangerAlert.title}</h2>
            </div>

            <div className="danger-alert-content">
              <p className="danger-message">{dangerAlert.message}</p>

              <div className="danger-details-card">
                <div className="detail-row">
                  <strong>📍 Location:</strong>
                  <span>{dangerAlert.location}</span>
                </div>
                <div className="detail-row">
                  <strong>⏰ Time:</strong>
                  <span>{dangerAlert.timestamp}</span>
                </div>
                <div className="danger-stats">
                  <div className={`stat-box ${dangerAlert.type === 'SAFE' ? 'success' : 'warning'}`}>
                    <div className="stat-label">Wave Height</div>
                    <div className="stat-value">{dangerAlert.waveHeight}m</div>
                  </div>
                  <div className={`stat-box ${dangerAlert.type === 'SAFE' ? 'success' : 'warning'}`}>
                    <div className="stat-label">Wind Speed</div>
                    <div className="stat-value">{dangerAlert.windSpeed} km/h</div>
                  </div>
                </div>
                <p className={`danger-warning-text ${dangerAlert.type === 'SAFE' ? 'safe-message' : ''}`}>
                  {dangerAlert.type === 'SAFE'
                    ? '✅ Perfect conditions for fishing activities!'
                    : '⚠️ These conditions are EXTREMELY DANGEROUS for fishing activities!'}
                </p>
              </div>

              <div className="alert-actions">
                {dangerAlert.type === 'DANGER' ? (
                  <button
                    className="btn-acknowledge"
                    onClick={() => {
                      setDangerAlert(null);
                      console.log('✅ Alert acknowledged by user');
                    }}
                  >
                    ✓ I Understand - Will Stay on Shore
                  </button>
                ) : (
                  <button
                    className="btn-acknowledge safe"
                    onClick={() => setDangerAlert(null)}
                  >
                    ✓ Great! Let's Go Fishing
                  </button>
                )}
                <button
                  className="btn-dismiss"
                  onClick={() => setDangerAlert(null)}
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NEW: PREDICTION MODAL */}
      {renderPredictionModal()}
      {/* Sidebar Navigation */}
      <aside className="fisherman-sidebar">
        <div className="sidebar-header">
          <h3>🎣 {t('dashboard.title')}</h3>
        </div>

        <button
          className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => handleTabClick('dashboard')}
        >
          📊 {t('dashboard.dashboard')}
        </button>

        <button
          className={`nav-item ${activeTab === 'voyage' ? 'active' : ''}`}
          onClick={() => handleTabClick('voyage')}
        >
          🚢 {t('dashboard.voyage')}
        </button>

        <button
          className={`nav-item ${activeTab === 'map' ? 'active' : ''}`}
          onClick={() => handleTabClick('map')}
        >
          🗺️ {t('dashboard.map')}
        </button>



        <button
          className={`nav-item ${activeTab === 'sales' ? 'active' : ''}`}
          onClick={() => handleTabClick('sales')}
        >
          🐟 {t('dashboard.sales')}
        </button>

        <button
          className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => handleTabClick('orders')}
        >
          📦 {t('dashboard.orders')} {fishOrders.filter(o => o.status === 'pending').length > 0 &&
            <span className="order-badge">{fishOrders.filter(o => o.status === 'pending').length}</span>}
        </button>

        <button
          className={`nav-item ${activeTab === 'guide' ? 'active' : ''}`}
          onClick={() => handleTabClick('guide')}
        >
          🎖️ {t('dashboard.guide')}
        </button>

        <button
          className={`nav-item ${activeTab === 'incidents' ? 'active' : ''}`}
          onClick={() => handleTabClick('incidents')}
        >
          🚨 {t('dashboard.incidents')}
        </button>

        <button
          className={`nav-item ${activeTab === 'sos' ? 'active' : ''} emergency-nav-item`}
          onClick={() => handleTabClick('sos')}
          style={{
            background: activeTab === 'sos' ? '#fee2e2' : 'rgba(239, 68, 68, 0.1)',
            color: '#dc2626',
            marginTop: '10px',
            border: '1px solid rgba(220, 38, 38, 0.2)'
          }}
        >
          🆘 {t('dashboard.sos')}
        </button>

        <button
          className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => handleTabClick('profile')}
        >
          👤 {t('dashboard.profile')}
        </button>
      </aside>

      {/* Main Content Area */}
      <main className="main-content-area">
        {isCountingDown && (
          <div className="sos-countdown-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(220, 38, 38, 0.95)', zIndex: 10000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white', textAlign: 'center', backdropFilter: 'blur(10px)' }}>
            <div className="sos-countdown-ring" style={{ width: '150px', height: '150px', borderRadius: '50%', border: '8px solid white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '4rem', fontWeight: '900', marginBottom: '30px', animation: 'pulse 1s infinite' }}>{countdownTime}</div>
            <h1 style={{ fontSize: '2.5rem', marginBottom: '10px' }}>EMERGENCY ALERT INITIALIZED</h1>
            <p style={{ fontSize: '1.2rem', marginBottom: '40px', maxWidth: '500px' }}>Sending rescue request via <strong>{sosMethod}</strong> in {countdownTime} seconds...</p>
            <button
              onClick={cancelSOS}
              style={{ background: 'white', color: '#dc2626', border: 'none', padding: '15px 40px', borderRadius: '50px', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 10px 30px rgba(0,0,0,0.3)', transition: '0.3s' }}
            >
              🛑 CANCEL SOS
            </button>
          </div>
        )}

        {/* SOS Tab */}
        {activeTab === 'sos' && (
          <div className="tab-content anim-fade-in">
            <div className="content-header">
              <h2>Emergency Rescue Portal 🆘</h2>

            </div>

            <div className="sos-main-card" style={{ background: 'white', borderRadius: '24px', padding: '40px', border: '2px solid #fee2e2', boxShadow: '0 20px 50px rgba(220, 38, 38, 0.1)', textAlign: 'center' }}>
              <div className="sos-icon-large" style={{ fontSize: '5rem', marginBottom: '20px', animation: 'sos-ring 2s infinite' }}>🚨</div>
              <h1 style={{ color: '#991b1b', marginBottom: '10px' }}>Do you need immediate help?</h1>
              <p style={{ color: '#64748b', fontSize: '1.1rem', marginBottom: '30px' }}>Sending an SOS will transmit your precise GPS location, profile details, and boat ID to the nearest Coast Guard unit and the Authority Command Center.</p>

              <div className="sos-action-buttons" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '40px' }}>
                <button
                  className="big-sos-btn"
                  onClick={() => handleSendSOS("Manual Portal Button")}
                  style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', color: 'white', border: 'none', padding: '30px', borderRadius: '20px', fontSize: '1.2rem', fontWeight: '800', cursor: 'pointer', transition: '0.3s', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', boxShadow: '0 10px 25px rgba(220, 38, 38, 0.2)' }}
                >
                  <span style={{ fontSize: '2rem' }}>🆘</span>
                  TRIGGER SOS NOW
                </button>
                <div
                  className="voice-sos-toggle"
                  onClick={toggleVoiceMode}
                  style={{
                    background: voiceSOSActive ? '#fef2f2' : '#f8fafc',
                    border: `2px solid ${voiceSOSActive ? '#ef4444' : '#e2e8f0'}`,
                    padding: '30px',
                    borderRadius: '20px',
                    cursor: 'pointer',
                    transition: '0.3s',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '10px'
                  }}
                >
                  <span style={{ fontSize: '2rem' }}>{voiceSOSActive ? '🎙️' : '🎤'}</span>
                  <div style={{ fontWeight: '800', fontSize: '1.1rem', color: voiceSOSActive ? '#ef4444' : '#1e293b' }}>
                    {voiceSOSActive ? `VOICE SOS: ${micStatus}` : 'ENABLE VOICE SOS'}
                  </div>
                  {voiceSOSActive && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                      <span style={{ fontSize: '0.9rem', color: '#ef4444', animation: 'pulse 1.5s infinite', fontWeight: 'bold' }}>
                        {voiceTranscript ? `Hearing: "${voiceTranscript}"` : 'Please speak clearly now...'}
                      </span>
                      {micStatus.startsWith('error') && (
                        <span style={{ fontSize: '0.7rem', color: '#dc2626' }}>Check Mic Permissions</span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="emergency-contacts-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', borderTop: '1px solid #f1f5f9', paddingTop: '30px' }}>
                <a href="tel:1091" style={{ textDecoration: 'none', background: '#f8fafc', padding: '15px', borderRadius: '12px', color: '#1e293b', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontWeight: 'bold' }}>🚢 Coast Guard</div>
                  <div style={{ color: '#0ea5e9', fontSize: '1.2rem' }}>1091</div>
                </a>
                <a href="tel:108" style={{ textDecoration: 'none', background: '#f8fafc', padding: '15px', borderRadius: '12px', color: '#1e293b', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontWeight: 'bold' }}>🚑 Ambulance</div>
                  <div style={{ color: '#10b981', fontSize: '1.2rem' }}>108</div>
                </a>
                <a href="tel:100" style={{ textDecoration: 'none', background: '#f8fafc', padding: '15px', borderRadius: '12px', color: '#1e293b', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontWeight: 'bold' }}>🚔 Marine Police</div>
                  <div style={{ color: '#3b82f6', fontSize: '1.2rem' }}>100</div>
                </a>
                <a href="tel:18004255500" style={{ textDecoration: 'none', background: '#f8fafc', padding: '15px', borderRadius: '12px', color: '#1e293b', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontWeight: 'bold' }}>🎣 Fisheries Dept</div>
                  <div style={{ color: '#f59e0b', fontSize: '1.1rem' }}>1800-425-5500</div>
                </a>
              </div>
            </div>

            <style jsx>{`
              @keyframes sos-ring {
                0% { transform: scale(1); filter: drop-shadow(0 0 0 rgba(220, 38, 38, 0)); }
                50% { transform: scale(1.1); filter: drop-shadow(0 0 20px rgba(220, 38, 38, 0.4)); }
                100% { transform: scale(1); filter: drop-shadow(0 0 0 rgba(220, 38, 38, 0)); }
              }
              .big-sos-btn:hover { transform: scale(1.02); filter: brightness(1.1); }
              .voice-sos-toggle:hover { border-color: #ef4444; background: #fef2f2; }
            `}</style>
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="tab-content anim-fade-in">
            <div className="hero-section">
              <img src={beachHero} alt="Kerala Coast" className="hero-image" />
              <div className="hero-overlay">

                <p>Monitor sea conditions and coastal activity</p>
              </div>
            </div>

            {dashboardLoading ? (
              <div className="dashboard-loading">
                <div className="loading-spinner"></div>
                <p>Loading fishing data...</p>
              </div>
            ) : (
              <>
                {/* Google-Style Weather Widget */}
                <WeatherDashboardWidget
                  data={dashboardData}
                  locationName={locationName}
                />

                {/* 🌊 DAILY SEA CONDITION CARD - NEW FEATURE */}

                <div className="sea-condition-hero-card">
                  <div className="sea-condition-header">
                    <div className="sea-condition-title">
                      <span className="sea-icon">🌊</span>
                      <div>
                        <h3>Today's Sea Condition</h3>
                        <p className="sea-date">
                          {new Date().toLocaleDateString('en-IN', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </p>
                        {/* Location Name Display - PROOF OF GPS */}
                        <p className="sea-location-name" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <span className="location-pin-icon">📍</span>
                            <strong>{locationName || 'Detecting location...'}</strong>
                          </div>
                          {voiceSOSActive && (
                            <span style={{ fontSize: '0.75rem', color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', padding: '4px 10px', borderRadius: '20px', fontWeight: 'bold', border: '1px solid currentColor', animation: 'pulse 2s infinite' }}>
                              🎤 Voice SOS Listening
                            </span>
                          )}
                        </p>


                        {/* Dynamic Action Buttons - Connected to Sea Status */}
                        <p className="sea-location" style={{ marginTop: '10px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          {dashboardData?.safety?.status === 'NO-GO' ? (
                            <button
                              onClick={showTestDangerAlert}
                              style={{
                                background: 'linear-gradient(135deg, #ef4444, #b91c1c)',
                                color: 'white',
                                border: 'none',
                                padding: '10px 20px',
                                borderRadius: '12px',
                                cursor: 'pointer',
                                fontSize: '0.9rem',
                                fontWeight: '800',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                boxShadow: '0 4px 15px rgba(220, 38, 38, 0.3)',
                                animation: 'pulse 2s infinite'
                              }}
                            >
                              ⚠️ BROADCAST DANGER ALERT
                            </button>
                          ) : (
                            <>
                              <button
                                onClick={sendSeaConditionSMS}
                                style={{
                                  background: 'linear-gradient(135deg, #1d4ed8, #1e40af)',
                                  color: 'white',
                                  border: 'none',
                                  padding: '8px 16px',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  fontSize: '0.85rem',
                                  fontWeight: '700',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px'
                                }}
                              >
                                ✉️ Send Sea Condition SMS
                              </button>
                              {/* Keep test buttons for demo purposes but make them secondary */}
                              <button
                                onClick={showTestDangerAlert}
                                style={{ background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.75rem' }}
                              >
                                Test Danger
                              </button>
                              <button
                                onClick={showTestSafeStatus}
                                style={{ background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.75rem' }}
                              >
                                Test Safe
                              </button>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="sea-status-badge-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                      <div className={`sea-status-badge ${dashboardData?.safety?.color}`}>
                        {dashboardData?.safety?.status === 'GO' ? '✅ SAFE TO GO' :
                          dashboardData?.safety?.status === 'CAUTION' ? '⚠️ CAUTION' : '🚫 DO NOT GO'}
                      </div>
                      {dashboardData?.safety?.reason && (
                        <div className="safety-reason-tag" style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.8)', background: 'rgba(0,0,0,0.2)', padding: '4px 10px', borderRadius: '15px', fontWeight: '600' }}>
                          Reason: {dashboardData?.safety?.reason}
                        </div>
                      )}
                    </div>
                  </div>







                </div>


                <div className="bento-grid">

                  {/* BENTO BOX 1: Safety & Location */}
                  <div className="bento-box bento-safety">
                    <div className="bento-header">
                      <h3>🛡️ Safety & Command</h3>
                      <p>Critical alerts, emergency contacts, and live location</p>
                    </div>
                    <div className="bento-content">
                      {/* 12. Safety Status */}
                      <div className={`feature-card safety-card safety-${dashboardData?.safety?.color}`}>
                        <div className="feature-header">
                          <span className="feature-icon">🚨</span>
                          <h3>Safety Status</h3>
                        </div>
                        <div className="feature-body">
                          <div className="safety-display">
                            <span className={`safety-status ${dashboardData?.safety?.color}`}>
                              {dashboardData?.safety?.status}
                            </span>
                            <span className="safety-message">{dashboardData?.safety?.message}</span>
                          </div>
                          <div className="safety-conditions">
                            <span>Wave: {dashboardData?.weatherForecast?.waveHeight || 0.4}m</span>
                            <span>Wind: {dashboardData?.weatherForecast?.wind || 12} km/h</span>
                          </div>
                        </div>
                      </div>

                      {/* 4. GPS Location */}
                      <div className="feature-card gps-card">
                        <div className="feature-header">
                          <span className="feature-icon">📍</span>
                          <h3>GPS Location</h3>
                          {dashboardData?.lastUpdated && (
                            <span className="live-badge">● LIVE</span>
                          )}
                        </div>
                        <div className="feature-body">
                          <div className="gps-display">
                            <div className="gps-coord">
                              <span className="gps-label">Latitude</span>
                              <span className="gps-value">{dashboardData?.gps?.lat?.toFixed(4)}°N</span>
                            </div>
                            <div className="gps-coord">
                              <span className="gps-label">Longitude</span>
                              <span className="gps-value">{dashboardData?.gps?.lon?.toFixed(4)}°E</span>
                            </div>
                          </div>
                          <p className="gps-accuracy">{dashboardData?.gps?.accuracy}</p>
                        </div>
                      </div>

                      {/* 3. Emergency Contacts */}
                      <div className="feature-card emergency-card">
                        <div className="feature-header">
                          <span className="feature-icon">📞</span>
                          <h3>Emergency Contacts</h3>
                        </div>
                        <div className="feature-body">
                          <div className="emergency-grid">
                            <a href={`tel:${dashboardData?.emergency?.coastGuard}`} className="emergency-item">
                              <span className="emergency-icon">🚢</span>
                              <div className="emergency-info">
                                <span className="emergency-number">{dashboardData?.emergency?.coastGuard}</span>
                                <span className="emergency-label">Coast Guard</span>
                              </div>
                            </a>
                            <a href={`tel:${dashboardData?.emergency?.ambulance}`} className="emergency-item">
                              <span className="emergency-icon">🚑</span>
                              <div className="emergency-info">
                                <span className="emergency-number">{dashboardData?.emergency?.ambulance}</span>
                                <span className="emergency-label">Ambulance</span>
                              </div>
                            </a>
                            <a href={`tel:${dashboardData?.emergency?.fisheries}`} className="emergency-item">
                              <span className="emergency-icon">🎣</span>
                              <div className="emergency-info">
                                <span className="emergency-number">Fisheries</span>
                                <span className="emergency-label">Helpline</span>
                              </div>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* BENTO BOX 2: Environment & Weather */}
                  <div className="bento-box bento-environment">
                    <div className="bento-header">
                      <h3>🌊 Environment Data</h3>
                      <p>Click cards to view detailed predictions</p>
                    </div>
                    <div className="bento-content">
                      {/* 10. Weather Forecast */}
                      <div className="feature-card forecast-card clickable-prediction" onClick={() => setPredictionModal('forecast')}>
                        <div className="feature-header">
                          <span className="feature-icon">🌤️</span>
                          <h3>5-Hour Forecast</h3>
                          <span className="click-hint">View Predict</span>
                        </div>
                        <div className="feature-body">
                          <div className="forecast-current">
                            <span className="forecast-temp">{dashboardData?.weatherForecast?.current}°C</span>
                            <span className="forecast-condition">{dashboardData?.weatherForecast?.condition}</span>
                          </div>
                        </div>
                      </div>

                      {/* 1. Tide Times */}
                      <div className="feature-card tide-card clickable-prediction" onClick={() => setPredictionModal('tide')}>
                        <div className="feature-header">
                          <span className="feature-icon">🌊</span>
                          <h3>Tide Times</h3>
                          <span className="click-hint">View Predict</span>
                        </div>
                        <div className="feature-body">
                          <div className="tide-info">
                            <div className="tide-row">
                              <span className="tide-label">High Tide</span>
                              <span className="tide-value high">{dashboardData?.tide?.high}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 7. Sunrise/Sunset */}
                      <div className="feature-card sun-card clickable-prediction" onClick={() => setPredictionModal('sun')}>
                        <div className="feature-header">
                          <span className="feature-icon">🌅</span>
                          <h3>Sunrise & Sunset</h3>
                          <span className="click-hint">View Predict</span>
                        </div>
                        <div className="feature-body">
                          <div className="sun-times">
                            <div className="sun-item sunrise">
                              <span className="val">{dashboardData?.sunTimings?.sunrise}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 9. Moon Phase */}
                      <div className="feature-card moon-card clickable-prediction" onClick={() => setPredictionModal('moon')}>
                        <div className="feature-header">
                          <span className="feature-icon">🌙</span>
                          <h3>Moon Phase</h3>
                          <span className="click-hint">View Predict</span>
                        </div>
                        <div className="feature-body">
                          <div className="moon-display">
                            <span className="moon-icon">{dashboardData?.moonPhase?.icon}</span>
                            <span className="moon-name">{dashboardData?.moonPhase?.name}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* BENTO BOX 3: Fishing Intelligence */}
                  <div className="bento-box bento-fishing">
                    <div className="bento-header">
                      <h3>🎣 Fishing Intelligence</h3>
                      <p>Click cards to view catch predictions</p>
                    </div>
                    <div className="bento-content">
                      {/* 2. Best Fishing Time */}
                      <div className={`feature-card fishing-time-card clickable-prediction ${dashboardData?.bestFishingTime?.status?.toLowerCase()}`} onClick={() => setPredictionModal('season')}>
                        <div className="feature-header">
                          <span className="feature-icon">🎣</span>
                          <h3>Best Fishing Time</h3>
                          <span className="click-hint">View Predict</span>
                        </div>
                        <div className="feature-body">
                          <div className="fishing-time-display">
                            <span className="fishing-time-value">{dashboardData?.bestFishingTime?.time}</span>
                          </div>
                        </div>
                      </div>

                      {/* 8. Fish Season */}
                      <div className="feature-card season-card clickable-prediction" onClick={() => setPredictionModal('season')}>
                        <div className="feature-header">
                          <span className="feature-icon">🐠</span>
                          <h3>Fish Season</h3>
                          <span className="click-hint">View Predict</span>
                        </div>
                        <div className="feature-body">
                          <p className="season-note">🎯 {dashboardData?.fishSeasons?.filter(f => f.inSeason).length} targets in season</p>
                        </div>
                      </div>

                      {/* 11. Market Prices */}
                      <div className="feature-card market-card clickable-prediction" onClick={() => setPredictionModal('market')}>
                        <div className="feature-header">
                          <span className="feature-icon">📊</span>
                          <h3>Market Prices</h3>
                          <span className="click-hint">View Market</span>
                        </div>
                        <div className="feature-body">
                          <div className="market-list-mini">
                            <p>Click to view live prices for {dashboardData?.marketPrices?.length} fish types at Kochi harbor.</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </>
            )}

            {/* Quick Stats Row */}
            <div className="quick-stats-row">





            </div>
          </div>
        )}
        {activeTab === 'incidents' && (
          <div className="tab-content anim-fade-in">
            <div className="content-header">
              <h2>Report Incident</h2>
              <p>Report hazards you see at sea with photo and GPS</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Category</label>
                    <select className="input-field" value={incidentForm.category} onChange={(e) => setIncidentForm({ ...incidentForm, category: e.target.value })}>
                      <option value="strong_currents">Strong Currents</option>
                      <option value="jellyfish">Jellyfish</option>
                      <option value="damaged_boat">Damaged Boat</option>
                      <option value="pollution">Pollution</option>
                      <option value="storm">Storm</option>
                      <option value="waste">Waste</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Photo</label>
                    <input className="input-field" type="file" accept="image/*" onChange={onIncidentPhoto} />
                  </div>
                  <div style={{ gridColumn: '1/-1' }}>
                    <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Description (optional)</label>
                    <textarea className="input-field" value={incidentForm.description} onChange={(e) => setIncidentForm({ ...incidentForm, description: e.target.value })} rows={3} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Latitude</label>
                    <input className="input-field" type="text" value={incidentForm.lat} onChange={(e) => setIncidentForm({ ...incidentForm, lat: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Longitude</label>
                    <input className="input-field" type="text" value={incidentForm.lon} onChange={(e) => setIncidentForm({ ...incidentForm, lon: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                  <button className="action-btn btn-secondary" onClick={useMyLocationForIncident}>Use My Location</button>
                  <button className="action-btn btn-primary" onClick={submitIncident}>Submit Report</button>
                </div>
                {incidentForm.photoData && (
                  <div style={{ marginTop: 10 }}>
                    <img src={incidentForm.photoData} alt="preview" style={{ maxWidth: '100%', borderRadius: 8, border: '1px solid #e5e7eb' }} />
                  </div>
                )}
              </div>
              <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3>My Reports</h3>
                  <button className="action-btn btn-secondary" onClick={fetchMyIncidents}>Refresh</button>
                </div>
                {myIncidents.length === 0 ? (
                  <p>No reports yet.</p>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
                    {myIncidents.map((inc) => (
                      <div key={inc._id} style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: 10, background: '#f8fafc' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <strong>{(inc.category || '').replace('_', ' ')}</strong>
                          <span style={{ fontSize: 12, fontWeight: 800 }}>{inc.status}</span>
                        </div>
                        {inc.photoData && <img src={inc.photoData} alt="incident" style={{ width: '100%', borderRadius: 8, marginBottom: 6 }} />}
                        <div style={{ fontSize: 12, color: '#334155' }}>📍 {inc.lat}, {inc.lon}</div>
                        {inc.description && <div style={{ fontSize: 12, color: '#475569' }}>{inc.description}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Map Tab */}
        {activeTab === 'map' && (
          <div className="tab-content anim-fade-in">
            <div className="content-header">
              <h2>Interactive Coastal Map</h2>
            </div>
            <div className="map-container-box" style={{ height: '700px' }}>
              <KeralaBeachMap />
            </div>
          </div>
        )}



        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="tab-content anim-fade-in profile-container">
            <div className="profile-card">
              <div className="profile-header">
                <div className="profile-avatar-large">👨‍🌾</div>
                {isEditingProfile ? (
                  <input
                    className="info-input profile-name-edit"
                    style={{ fontSize: '1.8rem', width: 'auto', textAlign: 'center', margin: '15px auto' }}
                    value={profileForm.displayName}
                    onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                  />
                ) : (
                  <h2>{localStorage.getItem('displayName') || localStorage.getItem('username') || 'Fisherman'}</h2>
                )}
                <div className="profile-badge">Traditional Fisherman</div>
              </div>
              <div className="profile-details">
                <div className="info-grid">
                  <div className="info-item">
                    <label>{t('profile.fullName', 'Full Name')}</label>
                    {isEditingProfile ? (
                      <input
                        className="info-input"
                        value={profileForm.displayName}
                        onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                        placeholder="Enter your full name"
                      />
                    ) : (
                      <p>{localStorage.getItem('displayName') || localStorage.getItem('username') || 'Not set'}</p>
                    )}
                  </div>
                  <div className="info-item">
                    <label>{t('profile.phone', 'Phone Number')}</label>
                    {isEditingProfile ? (
                      <input
                        className="info-input"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                        placeholder="Enter your phone number"
                      />
                    ) : (
                      <p>{localStorage.getItem('phone') || 'Not set'}</p>
                    )}
                  </div>
                  <div className="info-item">
                    <label>{t('profile.address', 'Address')}</label>
                    {isEditingProfile ? (
                      <input
                        className="info-input"
                        value={profileForm.address}
                        onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                        placeholder="Enter your address"
                      />
                    ) : (
                      <p>{localStorage.getItem('address') || 'Not set'}</p>
                    )}
                  </div>
                  <div className="info-item">
                    <label>{t('profile.location', 'Location')}</label>
                    {isEditingProfile ? (
                      <input
                        className="info-input"
                        value={profileForm.location}
                        onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                        placeholder="Enter your location"
                      />
                    ) : (
                      <p>{localStorage.getItem('location') || locationName || 'Not set'}</p>
                    )}
                  </div>
                  <div className="info-item">
                    <label>{t('profile.preferredBeach', 'Preferred Beach')}</label>
                    {isEditingProfile ? (
                      <input
                        className="info-input"
                        value={profileForm.preferredBeach}
                        onChange={(e) => setProfileForm({ ...profileForm, preferredBeach: e.target.value })}
                        placeholder="Enter preferred beach"
                      />
                    ) : (
                      <p>{localStorage.getItem('preferredBeach') || 'Not set'}</p>
                    )}
                  </div>
                  <div className="info-item">
                    <label>Account Status</label>
                    <p>✅ Active & Verified</p>
                  </div>
                </div>



                <div className="profile-actions">
                  {isEditingProfile ? (
                    <>
                      <button className="btn-save-profile" onClick={async () => {
                        if (profileForm.phone) {
                          const cleanPhone = profileForm.phone.replace(/[\s-]/g, "");
                          const phoneRegex = /^[+]?[0-9]{10}$/;
                          if (!phoneRegex.test(cleanPhone)) {
                            alert("Please enter a valid 10-digit phone number!");
                            return;
                          }
                        }
                        try {
                          const username = localStorage.getItem('username');
                          if (username) {
                            await axios.put(`http://127.0.0.1:8000/api/users/profile/${username}`, profileForm);
                          }
                          localStorage.setItem('displayName', profileForm.displayName);
                          localStorage.setItem('phone', profileForm.phone);
                          localStorage.setItem('preferredBeach', profileForm.preferredBeach);
                          localStorage.setItem('address', profileForm.address);
                          localStorage.setItem('location', profileForm.location);
                          setIsEditingProfile(false);
                          alert("Profile updated successfully!");
                        } catch (e) {
                          alert("Error updating profile on server.");
                        }
                      }}>
                        💾 Save Changes
                      </button>
                      <button className="btn-cancel-profile" onClick={() => {
                        setProfileForm({
                          displayName: localStorage.getItem('displayName') || localStorage.getItem('username') || '',
                          phone: localStorage.getItem('phone') || '',
                          preferredBeach: localStorage.getItem('preferredBeach') || '',
                          address: localStorage.getItem('address') || '',
                          location: localStorage.getItem('location') || ''
                        });
                        setIsEditingProfile(false);
                      }}>
                        ✖ Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="btn-edit-profile" onClick={() => setIsEditingProfile(true)}>
                        ✏️ Edit Profile
                      </button>
                      <button className="btn-logout" onClick={() => {
                        if (window.confirm("Are you sure you want to logout? Tracking will be stopped.")) {
                          localStorage.clear();
                          window.location.href = '/';
                        }
                      }}>
                        🚪 Logout from Portal
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}






        {/* Sales Tab */}
        {activeTab === 'sales' && (
          <div className="tab-content anim-fade-in">
            <div className="content-header">
              <h2>Fisherman's Marketplace</h2>
            </div>

            <div className="sales-container">
              <div className="add-listing-form">
                <h4>Add New Catch</h4>
                <div className="form-grid">
                  <select
                    className="form-input"
                    value={newFishListing.fishName}
                    onChange={(e) => setNewFishListing({ ...newFishListing, fishName: e.target.value })}
                    required
                  >
                    <option value="">Select Fish Type *</option>
                    {FISH_LIST.map(fish => (
                      <option key={fish.id} value={fish.id}>
                        {fish.emoji} {fish.name}
                      </option>
                    ))}
                  </select>
                  <input
                    className="form-input"
                    type="number"
                    placeholder="Quantity (kg) *"
                    value={newFishListing.quantity}
                    onChange={(e) => setNewFishListing({ ...newFishListing, quantity: e.target.value })}
                  />
                  <input
                    className="form-input"
                    type="number"
                    placeholder="Price per kg (₹) *"
                    value={newFishListing.pricePerKg}
                    onChange={(e) => setNewFishListing({ ...newFishListing, pricePerKg: e.target.value })}
                  />

                  <select
                    className="form-input"
                    value={newFishListing.freshnessStatus}
                    onChange={(e) => setNewFishListing({ ...newFishListing, freshnessStatus: e.target.value })}
                  >
                    <option value="fresh">🟢 Fresh</option>
                    <option value="very-fresh">🟢 Very Fresh</option>
                    <option value="frozen">🔵 Frozen</option>
                  </select>
                  <select
                    className="form-input"
                    value={newFishListing.beachName}
                    onChange={(e) => setNewFishListing({ ...newFishListing, beachName: e.target.value })}
                  >
                    <option value="">🏖️ Select Beach *</option>
                    <option value="Kovalam Beach">Kovalam Beach</option>
                    <option value="Varkala Beach">Varkala Beach</option>
                    <option value="Kerala Beach">Kerala Beach</option>
                    <option value="Marari Beach">Marari Beach</option>
                    <option value="Fort Kochi Beach">Fort Kochi Beach</option>
                    <option value="Cherai Beach">Cherai Beach</option>
                    <option value="Kappad Beach">Kappad Beach</option>
                    <option value="Bekal Beach">Bekal Beach</option>
                    <option value="Kannur Beach">Kannur Beach</option>
                    <option value="Muzhappilangad Beach">Muzhappilangad Beach</option>
                    <option value="Alleppey Beach">Alleppey Beach</option>
                    <option value="Kollam Beach">Kollam Beach</option>
                    <option value="Poovar Beach">Poovar Beach</option>
                    <option value="Thanal Beach">Thanal Beach</option>
                  </select>
                </div>
                <button className="submit-btn" onClick={handleAddFishListing}>Publish Listing</button>
              </div>

              <div className="listings-grid">
                {fishListings.map((listing, index) => (
                  <div key={index} className="fish-card">
                    <div className="fish-img-container">
                      {getFishInfo(listing.fishName).image ? (
                        <img src={getFishInfo(listing.fishName).image} alt={listing.fishName} className="fish-list-img" onError={(e) => { e.target.onerror = null; e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }} />
                      ) : null}
                      <div className="fish-fallback" style={{ display: getFishInfo(listing.fishName).image ? 'none' : 'flex' }}>
                        <span className="fish-emoji-display">{getFishInfo(listing.fishName).emoji}</span>
                        <span className="fish-name-overlay">{getFishInfo(listing.fishName).name}</span>
                      </div>
                    </div>
                    <button className="remove-btn" onClick={() => handleRemoveListing(listing._id)}>✕</button>
                    <h4>{listing.fishName}</h4>
                    <div className="fish-info">
                      <p className="beach-tag">🏖️ {listing.beachName || 'Not specified'}</p>
                      <p><b>QTY:</b> {listing.quantity} kg</p>
                      <p><b>Price:</b> ₹{listing.pricePerKg}/kg</p>
                      <p><b>Freshness:</b> {listing.freshnessStatus}</p>
                      {/*} <p><b>Catch:</b> {new Date(listing.catchTime).toLocaleString()}</p>*/}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="tab-content anim-fade-in">
            <div className="content-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2>Incoming Orders 📦</h2>
                <p>Manage orders from tourists</p>
                <p style={{ fontSize: '0.8rem', color: '#7f8c8d', marginTop: '5px' }}>
                  Logged in as: <b>{localStorage.getItem('username') || 'fisherman_user'}</b>
                </p>
              </div>
              <div>
                <button className="refresh-btn" onClick={fetchFishOrders} style={{ marginRight: '10px' }}>🔄 Refresh</button>
                <button className="refresh-btn" onClick={debugOrders} style={{ background: '#95a5a6' }}>🐛 Debug</button>
              </div>
            </div>

            <div className="orders-container">
              {fishOrders.length === 0 ? (
                <div className="no-orders-message">
                  <p>No orders yet. Your fish listings will appear here when tourists place orders.</p>
                  <p style={{ fontSize: '0.8rem', color: '#95a5a6', marginTop: '10px' }}>
                    Make sure you have fish listings and tourists are ordering from them.
                  </p>

                  {/* Data Recovery Button */}
                  {localStorage.getItem('username') !== 'fisherman_user' && (
                    <div style={{ marginTop: '30px', padding: '20px', background: '#f8f9fa', borderRadius: '12px', border: '1px dashed #ced4da' }}>
                      <p style={{ color: '#2c3e50', fontWeight: 'bold' }}>Can't see your previous orders?</p>
                      <p style={{ fontSize: '0.8rem', color: '#7f8c8d' }}>If you previously used 'fisherman1' or were logged out, you can reclaim your data.</p>
                      <button
                        className="btn-acknowledge safe"
                        onClick={() => handleMigrateData('fisherman1')}
                        style={{ marginTop: '15px', width: 'auto', padding: '10px 20px' }}
                      >
                        🛠️ Reclaim My Data (fisherman1)
                      </button>
                      <button
                        className="btn-acknowledge safe"
                        onClick={() => handleMigrateData('fisherman_user')}
                        style={{ marginTop: '15px', marginLeft: '10px', width: 'auto', padding: '10px 20px', background: '#95a5a6' }}
                      >
                        🛠️ Reclaim My Data (fisherman_user)
                      </button>
                    </div>
                  )}

                  <button className="submit-btn" onClick={fetchFishOrders} style={{ marginTop: '20px' }}>Check for Orders</button>
                </div>
              ) : (
                <div className="orders-grid">
                  {fishOrders.map((order, index) => (
                    <div key={index} className={`order-card ${order.status}`}>
                      <div className="order-header">
                        <h4>{order.fishName || 'Unknown Fish'}</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '5px' }}>
                          <span className={`status-badge ${order.status}`}>{order.status}</span>
                          {order.status === 'cancelled' && (
                            <span className="refund-text-indicator" style={{ fontSize: '0.7rem', color: '#16a34a', fontWeight: 'bold' }}>
                              💰 Money Returned
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="order-details">
                        <p><b>Customer:</b> {order.touristName}</p>
                        {order.touristPhone && (
                          <p><b>📞 Phone:</b>
                            <a href={`tel:${order.touristPhone}`} style={{ color: '#3498db', textDecoration: 'none' }}>
                              {order.touristPhone}
                            </a>
                          </p>
                        )}
                        {order.touristHotel && (
                          <p><b>🏨 Location:</b> {order.touristHotel}</p>
                        )}
                        {order.deliveryPreference && (
                          <p><b>⏰ Delivery:</b> {order.deliveryPreference}</p>
                        )}
                        <p><b>Quantity:</b> {order.quantity} kg</p>
                        <p><b>Price:</b> ₹{order.pricePerKg}/kg</p>
                        <p><b>Total:</b> ₹{order.quantity * order.pricePerKg}</p>
                        <p><b>Ordered:</b> {new Date(order.preorderDate).toLocaleString()}</p>
                      </div>
                      {order.status === 'pending' && (
                        <div className="order-actions">
                          <button
                            className="accept-btn"
                            onClick={() => handleUpdateOrderStatus(order._id, 'accepted')}
                          >
                            ✅ Accept & Contact
                          </button>
                          <button
                            className="reject-btn"
                            onClick={() => handleUpdateOrderStatus(order._id, 'rejected')}
                          >
                            ❌ Reject
                          </button>
                        </div>
                      )}
                      {order.status === 'accepted' && (
                        <div className="order-actions">
                          <button
                            className="complete-btn"
                            onClick={() => handleUpdateOrderStatus(order._id, 'completed')}
                          >
                            ✓ Mark Delivered
                          </button>
                        </div>
                      )}
                      {/* Quick Contact Buttons */}
                      {(order.status === 'accepted' || order.status === 'pending') && order.touristPhone && (
                        <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #ecf0f1' }}>
                          <p style={{ fontSize: '0.85rem', color: '#7f8c8d', marginBottom: '10px' }}>Quick Actions:</p>
                          <div style={{ display: 'flex', gap: '10px' }}>
                            <a
                              href={`tel:${order.touristPhone}`}
                              style={{ flex: 1, textAlign: 'center', padding: '8px', background: '#2ecc71', color: 'white', borderRadius: '8px', textDecoration: 'none', fontSize: '0.9rem' }}
                            >
                              📞 Call Customer
                            </a>
                            {order.touristHotel && (
                              <a
                                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.touristHotel)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ flex: 1, textAlign: 'center', padding: '8px', background: '#3498db', color: 'white', borderRadius: '8px', textDecoration: 'none', fontSize: '0.9rem' }}
                              >
                                🗺️ Get Directions
                              </a>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================= */}
        {/* NEW VOYAGE TRACKING DASHBOARD */}
        {/* ========================================= */}
        {activeTab === 'voyage' && (
          <div className="tab-content anim-fade-in">
            <div className="content-header">
              <h2>🚢 Voyage Monitoring System</h2>

            </div>

            <div className={`voyage-module ${!activeTrip ? 'idle' : 'active-trip'}`} style={{
              background: !activeTrip ? '#f8fafc' : '#ecfdf5',
              border: `2px solid ${!activeTrip ? '#cbd5e1' : '#10b981'}`,
              padding: '25px', borderRadius: '15px'
            }}>

              {/* CURRENT STATUS */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '25px' }}>
                <div style={{ fontSize: '3rem' }}>
                  {voyageStatus === 'Returned' ? '🟢' : voyageStatus === 'At Sea' ? '🟡' : '🔴'}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.4rem' }}>
                    Status: <span style={{ color: voyageStatus === 'Missing' ? '#ef4444' : voyageStatus === 'At Sea' ? '#eab308' : '#10b981' }}>{voyageStatus.toUpperCase()}</span>
                  </h3>
                  {activeTrip && <p style={{ margin: '5px 0 0', fontWeight: 'bold' }}>📍 Trip Timer Running... Live GPS Active</p>}
                </div>
              </div>

              {/* INPUT FORM (if not active) */}
              {!activeTrip && (
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 1fr) minmax(200px, 1fr)', gap: '15px', marginBottom: '25px' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>Boat ID</label>
                    <input type="text" value={boatId} onChange={e => setBoatId(e.target.value)} placeholder="e.g. KL-12-34" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ccc' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>Fisherman Name/ID</label>
                    <input type="text" value={fishermanId} onChange={e => setFishermanId(e.target.value)} placeholder="Name or ID" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ccc' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>Expected Return Time</label>
                    <select value={expectedHours} onChange={e => setExpectedHours(Number(e.target.value))} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ccc' }}>
                      <option value={2}>2 Hours (Near Shore)</option>
                      <option value={4}>4 Hours (Medium Trip)</option>
                      <option value={8}>8 Hours (Standard)</option>
                      <option value={12}>12 Hours (Extended)</option>
                      <option value={24}>24 Hours (Deep Sea)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* ACTIVE TRIP DETAILS */}
              {activeTrip && (
                <div style={{ background: 'white', padding: '15px', borderRadius: '10px', marginBottom: '25px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '15px' }}>
                  <div>
                    <p style={{ margin: 0, color: '#64748b' }}>Start Time</p>
                    <p style={{ margin: 0, fontWeight: 'bold', fontSize: '1.1rem' }}>{new Date(activeTrip.start_time).toLocaleTimeString()}</p>
                  </div>
                  <div>
                    <p style={{ margin: 0, color: '#64748b' }}>Expected Return</p>
                    <p style={{ margin: 0, fontWeight: 'bold', fontSize: '1.1rem', color: (Date.now() > new Date(activeTrip.expected_return_time).getTime()) ? '#ef4444' : 'inherit' }}>
                      {new Date(activeTrip.expected_return_time).toLocaleTimeString()}
                    </p>
                  </div>
                  <div>
                    <p style={{ margin: 0, color: '#64748b' }}>Fishing Boat ID</p>
                    <p style={{ margin: 0, fontWeight: 'bold', fontSize: '1.1rem' }}>{boatId}</p>
                  </div>
                </div>
              )}

              {/* CREW MEMBERS SECTION */}
              <div style={{ background: 'white', padding: '20px', borderRadius: '10px', marginBottom: '25px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    👥 Crew Members ({crewMembers.length})
                  </h3>
                  <button
                    onClick={() => setShowAddMember(!showAddMember)}
                    style={{
                      background: '#3b82f6',
                      color: 'white',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      fontSize: '0.9rem',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    ➕ Add Member
                  </button>
                </div>

                {/* Add Member Form */}
                {showAddMember && (
                  <div style={{ background: '#f8fafc', padding: '15px', borderRadius: '8px', marginBottom: '15px', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '10px', alignItems: 'end' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 'bold', marginBottom: '5px', color: '#64748b' }}>Name</label>
                        <input
                          type="text"
                          value={newMember.name}
                          onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                          placeholder="Enter member name"
                          style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ccc', fontSize: '0.9rem' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 'bold', marginBottom: '5px', color: '#64748b' }}>Phone (Optional)</label>
                        <input
                          type="text"
                          value={newMember.phone}
                          onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })}
                          placeholder="Phone number"
                          style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ccc', fontSize: '0.9rem' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 'bold', marginBottom: '5px', color: '#64748b' }}>Role</label>
                        <select
                          value={newMember.role}
                          onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                          style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ccc', fontSize: '0.9rem' }}
                        >
                          <option value="crew">Crew Member</option>
                          <option value="captain">Captain</option>
                          <option value="helper">Helper</option>
                          <option value="navigator">Navigator</option>
                        </select>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                      <button
                        onClick={() => {
                          if (newMember.phone) {
                            const cleanPhone = newMember.phone.replace(/[\s-]/g, "");
                            const phoneRegex = /^[+]?[0-9]{10}$/;
                            if (!phoneRegex.test(cleanPhone)) {
                              alert("Please enter a valid 10-digit phone number!");
                              return;
                            }
                          }
                          handleAddMember();
                        }}
                        style={{
                          background: '#10b981',
                          color: 'white',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: '6px',
                          fontSize: '0.9rem',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}
                      >
                        ✅ Add to Crew
                      </button>
                      <button
                        onClick={() => {
                          setShowAddMember(false);
                          setNewMember({ name: '', phone: '', role: 'crew' });
                        }}
                        style={{
                          background: '#64748b',
                          color: 'white',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: '6px',
                          fontSize: '0.9rem',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Crew Members List */}
                {crewMembers.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                    <div style={{ fontSize: '2rem', marginBottom: '10px' }}>👥</div>
                    <p>No crew members added yet</p>
                    <p style={{ fontSize: '0.85rem' }}>Click "Add Member" to add crew members to this voyage</p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: '10px' }}>
                    {crewMembers.map((member) => (
                      <div key={member.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{ fontSize: '1.5rem' }}>
                            {member.role === 'captain' ? '👨‍✈️' : member.role === 'navigator' ? '🧭' : member.role === 'helper' ? '🤝' : '⚓'}
                          </div>
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '1rem' }}>{member.name}</div>
                            <div style={{ fontSize: '0.85rem', color: '#64748b', textTransform: 'capitalize' }}>{member.role}</div>
                            {member.phone && (
                              <div style={{ fontSize: '0.8rem', color: '#0369a1' }}>📞 {member.phone}</div>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveMember(member.id)}
                          style={{
                            background: '#ef4444',
                            color: 'white',
                            border: 'none',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontSize: '0.8rem',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ACTION BUTTONS */}
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 1fr)', gap: '15px' }}>
                {!activeTrip ? (
                  <button
                    onClick={handleStartTrip}
                    style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '18px', borderRadius: '50px', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 15px rgba(59,130,246,0.3)', width: '100%' }}
                  >
                    ▶️ START TRIP (At Sea check-in)
                  </button>
                ) : (
                  <button
                    onClick={handleEndTrip}
                    style={{ background: '#10b981', color: 'white', border: 'none', padding: '18px', borderRadius: '50px', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 15px rgba(16,185,129,0.3)', width: '100%' }}
                  >
                    ✅ LOG SAFE RETURN (End Trip)
                  </button>
                )}
              </div>
            </div>

            {/* FLOATING EMERGENCY SOS */}
            <div style={{ marginTop: '20px', background: '#fef2f2', border: '2px solid #fecaca', padding: '20px', borderRadius: '15px', textAlign: 'center' }}>
              <h3 style={{ color: '#ef4444', margin: '0 0 10px 0' }}>EMERGENCY / COAST GUARD ALERT</h3>
              <button
                onClick={handleEmergencySOS}
                style={{ background: '#ef4444', color: 'white', border: 'none', padding: '20px', borderRadius: '15px', fontSize: '1.5rem', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 20px rgba(239,68,68,0.4)', width: '100%', animation: 'pulse 2s infinite' }}
              >
                🆘 SEND SOS SIGNAL
              </button>
              <p style={{ marginTop: '10px', fontSize: '0.9rem', color: '#64748b' }}>Broadcasts your Boat ID and Live GPS to authorities immediately.</p>
            </div>
          </div>
        )}

        {/* Guide Tab */}
        {activeTab === 'guide' && (
          <div className="tab-content anim-fade-in">
            <div className="content-header">
              <h2>⚓ Tour Guide Portal</h2>

            </div>
            {isGuide ? (
              <div className="guide-portal-content">
                <div className="guide-status-card" style={{
                  background: 'linear-gradient(135deg, #0ea5e9, #0284c7)',
                  color: 'white',
                  padding: '25px',
                  borderRadius: '16px',
                  marginBottom: '25px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <h3 style={{ margin: 0, fontSize: '1.5rem' }}>
                      {guideStatus === 'approved' ? '✅ Approved Guide' :
                        guideStatus === 'pending' ? '⏳ Pending Approval' :
                          guideStatus === 'rejected' ? '❌ Registration Rejected' : '⚓ Guide Portal'}
                    </h3>
                    {guideStatus === 'rejected' && guideDetails?.rejection_reason && (
                      <p style={{ margin: '5px 0', color: '#fee2e2', fontSize: '0.85rem' }}>
                        Reason: {guideDetails.rejection_reason}
                      </p>
                    )}
                    <p style={{ margin: '5px 0 0 0', opacity: 0.9 }}>
                      {guideDetails?.boat_name || 'Coastal Explorer'} • ₹{guideDetails?.price_per_hour || '0'}/hr
                    </p>
                    <button
                      className="edit-profile-btn"
                      onClick={() => setIsEditingGuide(!isEditingGuide)}
                      style={{
                        background: 'rgba(255,255,255,0.2)',
                        border: '1px solid rgba(255,255,255,0.4)',
                        color: 'white',
                        padding: '8px 15px',
                        borderRadius: '8px',
                        marginTop: '15px',
                        cursor: 'pointer',
                        fontWeight: '600',
                        fontSize: '0.85rem',
                        transition: '0.3s'
                      }}
                    >
                      {isEditingGuide ? '✕ Cancel Edit' : '✏️ Edit Profile Info'}
                    </button>
                  </div>
                  <div style={{ textAlign: 'right', position: 'relative', zIndex: 1 }}>
                    <div style={{ fontSize: '2.5rem' }}>🚤</div>
                    <button
                      onClick={() => fetchTourBookings()}
                      style={{ background: 'white', color: '#0284c7', border: 'none', padding: '5px 12px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer', marginTop: '10px' }}
                    >
                      🔄 Refresh
                    </button>
                  </div>
                </div>

                {!isEditingGuide && (
                  <div className="guide-details-card" style={{
                    background: 'white',
                    padding: '25px',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    marginBottom: '25px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
                  }}>
                    <h3 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                      📋 My Guide Profile
                    </h3>
                    <div className="guide-details-grid" style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '20px'
                    }}>
                      <div className="detail-item">
                        <label style={{ display: 'block', fontSize: '0.8rem', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '5px' }}>
                          Boat & Service
                        </label>
                        <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>🛳️ {guideDetails?.boat_name}</div>
                        <div style={{ color: '#0369a1', fontWeight: '600' }}>✨ {guideDetails?.service_type}</div>
                      </div>
                      <div className="detail-item">
                        <label style={{ display: 'block', fontSize: '0.8rem', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '5px' }}>
                          Pricing
                        </label>
                        <div style={{ fontSize: '1.2rem', fontWeight: '900', color: '#10b981' }}>
                          ₹{guideDetails?.price_per_hour}<span style={{ fontSize: '0.8rem', opacity: 0.7 }}>/hour</span>
                        </div>
                      </div>
                      <div className="detail-item">
                        <label style={{ display: 'block', fontSize: '0.8rem', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '5px' }}>
                          Contact Info
                        </label>
                        <div style={{ fontWeight: '600' }}>📞 {guideDetails?.phone}</div>
                        <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Verified Fisherman ✔️</div>
                      </div>
                      <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                        <label style={{ display: 'block', fontSize: '0.8rem', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '5px' }}>
                          About My Service
                        </label>
                        <p style={{ margin: 0, color: '#334155', lineHeight: '1.5', background: '#f8fafc', padding: '15px', borderRadius: '12px' }}>
                          {guideDetails?.description || 'No description provided yet. Click "Edit Profile" to tell tourists about your expertise!'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {isEditingGuide ? (
                  <div className="edit-guide-form-card" style={{
                    background: 'white',
                    padding: '25px',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    marginBottom: '25px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
                  }}>
                    <h3 style={{ marginBottom: '20px', color: '#1e293b' }}>✏️ Update Guide Details</h3>
                    <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                      <div className="input-field">
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#64748b', marginBottom: '5px' }}>Boat Name</label>
                        <input
                          type="text"
                          value={editGuideForm.boat_name}
                          onChange={(e) => setEditGuideForm({ ...editGuideForm, boat_name: e.target.value })}
                          style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                      <div className="input-field">
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#64748b', marginBottom: '5px' }}>Hourly Price (₹)</label>
                        <input
                          type="number"
                          value={editGuideForm.price_per_hour}
                          onChange={(e) => setEditGuideForm({ ...editGuideForm, price_per_hour: e.target.value })}
                          style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                      <div className="input-field" style={{ gridColumn: 'span 2' }}>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#64748b', marginBottom: '5px' }}>Description</label>
                        <textarea
                          value={editGuideForm.description}
                          onChange={(e) => setEditGuideForm({ ...editGuideForm, description: e.target.value })}
                          style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', height: '80px' }}
                        />
                      </div>
                      <div className="input-field">
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#64748b', marginBottom: '5px' }}>Tour Type</label>
                        <select
                          value={editGuideForm.service_type}
                          onChange={(e) => setEditGuideForm({ ...editGuideForm, service_type: e.target.value })}
                          style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                        >
                          <option value="Fishing Exp">Fishing Experience</option>
                          <option value="Boat Rides">Boat Rides</option>
                          <option value="Sunset Tour">Sunset Tour</option>
                          <option value="Backwater Cruise">Backwater Cruise</option>
                        </select>
                      </div>
                      <div className="input-field">
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#64748b', marginBottom: '5px' }}>Contact Phone</label>
                        <input
                          type="tel"
                          value={editGuideForm.phone}
                          onChange={(e) => setEditGuideForm({ ...editGuideForm, phone: e.target.value })}
                          style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                    </div>
                    <button
                      onClick={handleUpdateGuideProfile}
                      style={{
                        width: '100%',
                        background: '#0ea5e9',
                        color: 'white',
                        border: 'none',
                        padding: '12px',
                        borderRadius: '10px',
                        marginTop: '20px',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      💾 Save Changes
                    </button>
                  </div>
                ) : null}

                <div className="bookings-section">
                  <h3 style={{ marginBottom: '15px', color: '#1e293b' }}>👤 Recent Tour Bookings</h3>
                  {tourBookings.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '50px', background: '#f8fafc', borderRadius: '15px', border: '1.5px dashed #e2e8f0' }}>
                      <p style={{ color: '#64748b' }}>No tour bookings found yet.</p>
                    </div>
                  ) : (
                    <div className="tour-bookings-grid" style={{ display: 'grid', gap: '15px' }}>
                      {tourBookings.map((booking) => (
                        <div key={booking._id} className="tour-booking-card" style={{
                          background: 'white',
                          padding: '20px',
                          borderRadius: '12px',
                          border: '1px solid #e2e8f0',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}>
                          <div className="booking-main-info">
                            <h4 style={{ margin: '0 0 5px 0', fontSize: '1.1rem', color: '#0f172a' }}>
                              {booking.tourist_id}
                            </h4>
                            <div style={{ display: 'flex', gap: '15px', fontSize: '0.9rem', color: '#64748b' }}>
                              <span>✨ {booking.tour_type?.replace('_', ' ').toUpperCase()}</span>
                              <span>📅 {booking.date}</span>
                              <span>⏰ {booking.time_slot}</span>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#10b981', marginBottom: '5px' }}>
                              ₹{booking.total_cost}
                            </div>
                            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                              👥 {booking.participants} persons
                            </div>
                            <div style={{ marginTop: '10px' }}>
                              <span style={{ fontSize: '0.85rem', fontWeight: 'bold', textTransform: 'uppercase', color: booking.status === 'confirmed' ? '#10b981' : booking.status === 'cancelled' ? '#ef4444' : '#f59e0b', marginRight: '10px' }}>
                                {booking.status || 'pending'}
                              </span>
                              {(booking.status === 'pending' || !booking.status) && (
                                <>
                                  <button onClick={() => handleUpdateBookingStatus(booking._id, 'confirmed')} style={{ background: '#10b981', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '5px', fontSize: '0.8rem', cursor: 'pointer', marginRight: '5px' }}>Confirm</button>
                                  <button onClick={() => handleUpdateBookingStatus(booking._id, 'cancelled')} style={{ background: '#ef4444', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '5px', fontSize: '0.8rem', cursor: 'pointer' }}>Cancel</button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <FishermanGuideRegistration
                onRegistrationSuccess={checkGuideStatus}
                btn={{ className: 'submit-btn' }}
              />
            )}
          </div>
        )}
      </main>

      {/* Floating Chatbot Assistant */}
      <FishermanChatbot />
    </div>
  );
};

export default FishermanDashboard;
