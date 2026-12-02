import React, { useState, useEffect } from "react";
import axios from "axios";
import TouristGuideBooking from "./TouristGuideBooking";
import KeralaBeachMap from "./KeralaBeachMap";
import beachHero from "../assets/beach-hero.png";
import freshFish from "../assets/fresh-fish.png";
import tourBoat from "../assets/tour-boat.png";
import coastGuard from "../assets/coast-guard.png";
import PaymentGateway from "./PaymentGateway";
import RefundGateway from "./RefundGateway";
import "./TouristDashboard.css";

const TouristDashboard = ({ data = {}, btn }) => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showTransportId, setShowTransportId] = useState(null);
  const [beachSearch, setBeachSearch] = useState("");
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName:
      localStorage.getItem("displayName") ||
      localStorage.getItem("username") ||
      "",
    phone: localStorage.getItem("phone") || "",
    address: localStorage.getItem("address") || "",
    location: localStorage.getItem("location") || "",
    preferredLocation:
      localStorage.getItem("preferredLocation") || "Kerala Coast",
  });
  const [touristId, setTouristId] = useState(
    localStorage.getItem("username") || "",
  );

  // Haversine formula for distance calculation
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return "N/A";
    const R = 6371; // km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return (R * c).toFixed(1);
  };
  const [fishListings, setFishListings] = useState([]);
  const [fishOrders, setFishOrders] = useState([]);
  const [tourBookings, setTourBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedBeach, setSelectedBeach] = useState("");
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [orderOpenId, setOrderOpenId] = useState(null);
  const [orderQty, setOrderQty] = useState("");
  const [orderPhone, setOrderPhone] = useState("");
  const [orderHotel, setOrderHotel] = useState("");
  const [orderPref, setOrderPref] = useState("");
  const [predictionModal, setPredictionModal] = useState(null); // 'tide', 'forecast', 'sun', 'time'
  const [cancellingId, setCancellingId] = useState(null);
  const [successRefundId, setSuccessRefundId] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  // ── Dummy Payment Gateway state ──
  const [showPayment, setShowPayment] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState({
    amount: 0,
    merchantName: "",
    onSuccess: null,
  });
  const [showRefundGateway, setShowRefundGateway] = useState(false);
  const [refundConfig, setRefundConfig] = useState({
    amount: 0,
    orderId: "",
    onSuccess: null,
  });
  const [activities, setActivities] = useState([]);
  const [activityBookings, setActivityBookings] = useState([]);
  const [activityFormOpenId, setActivityFormOpenId] = useState(null);
  const [activityForm, setActivityForm] = useState({
    touristName: "",
    phone: "",
    activityName: "",
    location: "",
    date: "",
    peopleCount: 1,
    paymentMethod: "upi",
  });
  const [activeSiren, setActiveSiren] = useState(null);
  const [incidentForm, setIncidentForm] = useState({
    category: "strong_currents",
    description: "",
    photoData: "",
    lat: "",
    lon: "",
  });
  const [myIncidents, setMyIncidents] = useState([]);
  const [resorts, setResorts] = useState([]);
  const [resortBookings, setResortBookings] = useState([]);
  const [resortFormOpenId, setResortFormOpenId] = useState(null);
  const [resortForm, setResortForm] = useState({
    touristName: "",
    phone: "",
    checkInDate: "",
    nights: 1,
    rooms: 1,
    guests: 2,
    paymentMethod: "upi",
  });
  const [selectedResortBeach, setSelectedResortBeach] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [showNotiDropdown, setShowNotiDropdown] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  // Phone number validation function
  const validatePhoneNumber = (phone) => {
    const phoneRegex = /^[+]?[0-9]{10}$/;
    return phoneRegex.test(phone.replace(/[\s-]/g, ""));
  };

  // Get today's date in YYYY-MM-DD format for min date validation
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  const [voiceSOSActive, setVoiceSOSActive] = useState(false);
  const [alertShown, setAlertShown] = useState(false); // Track if alert already shown to prevent repeat siren
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdownTime, setCountdownTime] = useState(5);
  const [sosId, setSosId] = useState(null);
  const [currentSOSStatus, setCurrentSOSStatus] = useState(null);
  const [sosMethod, setSosMethod] = useState(null);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [micStatus, setMicStatus] = useState("Off"); // Off, Listening, Mic Error, No Speech
  const countdownIntervalRef = React.useRef(null);
  // Kerala beaches grouped by region
  const beachOptions = [
    { value: "", label: "All Beaches" },
    // Trivandrum Region (South)
    {
      value: "Kovalam Beach",
      label: "🏖️ Kovalam Beach (Trivandrum)",
      region: "Trivandrum",
    },
    {
      value: "Poovar Beach",
      label: "🏖️ Poovar Beach (Trivandrum)",
      region: "Trivandrum",
    },
    {
      value: "Varkala Beach",
      label: "🏖️ Varkala Beach (Trivandrum)",
      region: "Trivandrum",
    },
    // Kollam Region
    { value: "Kollam Beach", label: "🏖️ Kollam Beach", region: "Kollam" },
    {
      value: "Thanal Beach",
      label: "🏖️ Thanal Beach (Kollam)",
      region: "Kollam",
    },
    // Alappuzha Region
    {
      value: "Alleppey Beach",
      label: "🏖️ Alleppey Beach",
      region: "Alappuzha",
    },
    {
      value: "Marari Beach",
      label: "🏖️ Marari Beach (Alappuzha)",
      region: "Alappuzha",
    },
    // Kochi Region
    {
      value: "Fort Kochi Beach",
      label: "🏖️ Fort Kochi Beach",
      region: "Kochi",
    },
    {
      value: "Cherai Beach",
      label: "🏖️ Cherai Beach (Kochi)",
      region: "Kochi",
    },
    // Kozhikode Region
    {
      value: "Kappad Beach",
      label: "🏖️ Kappad Beach (Kozhikode)",
      region: "Kozhikode",
    },
    // Kannur Region
    { value: "Kannur Beach", label: "🏖️ Kannur Beach", region: "Kannur" },
    {
      value: "Muzhappilangad Beach",
      label: "🏖️ Muzhappilangad Beach (Kannur)",
      region: "Kannur",
    },
    // Kasargod Region (North)
    {
      value: "Bekal Beach",
      label: "🏖️ Bekal Beach (Kasargod)",
      region: "Kasargod",
    },
  ];

  const fetchFishListings = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        "http://127.0.0.1:8000/api/fish-listings/available",
      );
      setFishListings(response.data);
    } catch (error) {
      console.error("Error fetching fish listings:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFishOrders = async () => {
    try {
      const name = localStorage.getItem("username") || "";
      const url = name
        ? `http://127.0.0.1:8000/api/fish-preorders?touristName=${encodeURIComponent(name)}`
        : "http://127.0.0.1:8000/api/fish-preorders";
      const res = await axios.get(url);
      setFishOrders(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error("Failed to load orders", e);
      setFishOrders([]);
    }
  };

  const fetchActivities = async () => {
    try {
      const res = await axios.get("http://127.0.0.1:8000/api/activities");
      setActivities(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error("Failed to load activities", e);
      setActivities([]);
    }
  };

  const fetchActivityBookings = async () => {
    try {
      const name = localStorage.getItem("username") || "";
      const url = name
        ? `http://127.0.0.1:8000/api/activity-bookings?touristName=${encodeURIComponent(name)}`
        : "http://127.0.0.1:8000/api/activity-bookings";
      const res = await axios.get(url);
      setActivityBookings(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error("Failed to load bookings", e);
      setActivityBookings([]);
    }
  };

  const fetchTourBookings = async () => {
    try {
      const username = localStorage.getItem("username") || "tourist_user";
      const response = await axios.get(
        `http://127.0.0.1:8000/api/tours/tourist/${username}`,
      );
      setTourBookings(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Error fetching tour bookings:", error);
      setTourBookings([]);
    }
  };

  const openActivityForm = (activity) => {
    setActivityFormOpenId(activity._id);
    setActivityForm({
      touristName: localStorage.getItem("username") || "",
      phone: "",
      activityName: activity.name,
      location: activity.location || "",
      date: "",
      peopleCount: 1,
    });
  };

  const submitActivityBooking = async () => {
    try {
      if (
        !activityForm.touristName ||
        !activityForm.phone ||
        !activityForm.activityName ||
        !activityForm.location ||
        !activityForm.date ||
        !activityForm.peopleCount
      ) {
        alert("Please fill all fields");
        return;
      }
      if (!validatePhoneNumber(activityForm.phone)) {
        alert(
          "Please enter a valid 10-digit phone number (optionally with +)",
        );
        return;
      }
      const res = await axios.post(
        "http://127.0.0.1:8000/api/activity-bookings",
        activityForm,
      );
      if (res.data?.success) {
        if (activityForm.paymentMethod === "upi") {
          // ── Open dummy payment gateway ──
          const pricePerPerson =
            activities.find((a) => a._id === activityFormOpenId)
              ?.pricePerPerson || 499;
          const totalAmt = pricePerPerson * (activityForm.peopleCount || 1);
          setPaymentConfig({
            amount: totalAmt,
            merchantName: activityForm.activityName || "Coastal Activity",
            onSuccess: (payId) => {
              setShowPayment(false);
              setActivityFormOpenId(null);
              fetchActivityBookings();
              alert(`✅ Booking Confirmed! Payment ID: ${payId}`);
            },
          });
          setShowPayment(true);
        } else {
          alert("✅ Booking requested (Cash at Venue)");
          setActivityFormOpenId(null);
          fetchActivityBookings();
        }
      } else {
        alert(res.data?.message || "Failed to create booking");
      }
    } catch (e) {
      alert("Failed to create booking");
    }
  };

  const fetchMyIncidents = async () => {
    try {
      const reporterUsername = localStorage.getItem("username") || "";
      if (!reporterUsername) {
        setMyIncidents([]);
        return;
      }
      const res = await axios.get(
        `http://127.0.0.1:8000/api/incidents?reporterUsername=${encodeURIComponent(reporterUsername)}`,
      );
      setMyIncidents(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      setMyIncidents([]);
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation not supported");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIncidentForm((f) => ({
          ...f,
          lat: pos.coords.latitude.toFixed(6),
          lon: pos.coords.longitude.toFixed(6),
        }));
      },
      () => alert("Unable to get location"),
    );
  };

  const calculateMyDistanceFromBeach = (beach) => {
    if (!navigator.geolocation) {
      alert("Geolocation not supported");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const userLat = pos.coords.latitude;
        const userLon = pos.coords.longitude;
        const dist = calculateDistance(userLat, userLon, beach.lat, beach.lon);

        // Open directions directly as per user request for "way as in image"
        const url = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${userLat},${userLon};${beach.lat},${beach.lon}`;
        window.open(url, "_blank");
      },
      () => alert("Unable to get your current location"),
    );
  };

  const onIncidentPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setIncidentForm((f) => ({ ...f, photoData: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const submitIncident = async () => {
    try {
      const reporterUsername =
        localStorage.getItem("username") || "tourist_user";
      const role = "tourist";
      const payload = {
        reporterUsername,
        role,
        category: incidentForm.category,
        description: incidentForm.description,
        photoData: incidentForm.photoData,
        lat: parseFloat(incidentForm.lat),
        lon: parseFloat(incidentForm.lon),
      };
      if (!payload.category || isNaN(payload.lat) || isNaN(payload.lon)) {
        alert("Category and location are required");
        return;
      }
      const res = await axios.post(
        "http://127.0.0.1:8000/api/incidents",
        payload,
      );
      if (res.data?.success) {
        alert("✅ Incident reported");
        setIncidentForm({
          category: "strong_currents",
          description: "",
          photoData: "",
          lat: "",
          lon: "",
        });
        fetchMyIncidents();
      } else {
        alert(res.data?.message || "Failed to report incident");
      }
    } catch {
      alert("Failed to report incident");
    }
  };

  const fetchResorts = async () => {
    try {
      const res = await axios.get("http://127.0.0.1:8000/api/resorts", {
        params: selectedResortBeach ? { beach: selectedResortBeach } : {},
      });
      setResorts(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      setResorts([]);
    }
  };

  const fetchResortBookings = async () => {
    try {
      const name = localStorage.getItem("username") || "";
      const url = name
        ? `http://127.0.0.1:8000/api/resort-bookings?touristName=${encodeURIComponent(name)}`
        : "http://127.0.0.1:8000/api/resort-bookings";
      const res = await axios.get(url);
      setResortBookings(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      setResortBookings([]);
    }
  };

  const openResortForm = (resort) => {
    setResortFormOpenId(resort._id);
    setResortForm({
      touristName: localStorage.getItem("username") || "",
      phone: "",
      checkInDate: "",
      nights: 1,
      rooms: 1,
      guests: 2,
    });
  };

  const submitResortBooking = async (resort) => {
    try {
      if (
        !resortForm.touristName ||
        !resortForm.phone ||
        !resortForm.checkInDate ||
        !resortForm.nights ||
        !resortForm.rooms ||
        !resortForm.guests
      ) {
        alert("Please fill all fields");
        return;
      }
      if (!validatePhoneNumber(resortForm.phone)) {
        alert(
          "Please enter a valid 10-digit phone number (optionally with +)",
        );
        return;
      }
      const payload = {
        touristName: resortForm.touristName,
        phone: resortForm.phone,
        resortId: resort._id,
        resortName: resort.name,
        beach: resort.beach,
        checkInDate: resortForm.checkInDate,
        nights: Number(resortForm.nights),
        rooms: Number(resortForm.rooms),
        guests: Number(resortForm.guests),
      };
      const res = await axios.post(
        "http://127.0.0.1:8000/api/resort-bookings",
        payload,
      );
      if (res.data?.success) {
        if (resortForm.paymentMethod === "upi") {
          // ── Open dummy payment gateway ──
          const pricePerNight = resort.pricePerNight || 2499;
          const totalAmt =
            pricePerNight * (resortForm.nights || 1) * (resortForm.rooms || 1);
          setPaymentConfig({
            amount: totalAmt,
            merchantName: resort.name || "Coastal Resort",
            onSuccess: (payId) => {
              setShowPayment(false);
              setResortFormOpenId(null);
              fetchResortBookings();
              fetchResorts();
              alert(`✅ Resort Booked! Payment ID: ${payId}`);
            },
          });
          setShowPayment(true);
        } else {
          alert("✅ Resort booking requested (Cash at Check-in)");
          setResortFormOpenId(null);
          fetchResortBookings();
          fetchResorts();
        }
      } else {
        alert(res.data?.message || "Failed to book resort");
      }
    } catch (e) {
      alert("Failed to book resort");
    }
  };

  useEffect(() => {
    let ws;
    try {
      ws = new WebSocket("ws://127.0.0.1:8000/ws/fish-updates");
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg?.type === "listing_update") {
            setFishListings((prev) =>
              prev.map((l) =>
                l._id === msg.listingId
                  ? { ...l, quantity: msg.quantity, status: msg.status }
                  : l,
              ),
            );
          }
        } catch { }
      };
    } catch { }
    return () => {
      try {
        ws && ws.close();
      } catch { }
    };
  }, []);

  const fetchNotifications = async () => {
    try {
      const username = localStorage.getItem("username") || "";
      if (!username) return;
      const res = await axios.get(
        `http://127.0.0.1:8000/api/notifications/${encodeURIComponent(username)}`,
      );
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch (e) { }
  };

  const markNotiRead = async (id) => {
    try {
      await axios.put(`http://127.0.0.1:8000/api/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n)),
      );
    } catch (e) { }
  };

  const handleCancelBooking = async (id, type) => {
    // Determine amount and details for refund UI
    let amount = 0;
    let order = null;
    if (type === "fish") {
      order = fishOrders.find((o) => o._id === id);
      amount = Math.round((order?.quantity || 0) * (order?.pricePerKg || 0));
    } else if (type === "resort") {
      order = resortBookings.find((o) => o._id === id);
      const rDetail = resorts.find((r) => r.name === order?.resortName);
      amount =
        (rDetail?.pricePerNight || 0) *
        (order?.nights || 0) *
        (order?.rooms || 0);
    } else if (type === "activity") {
      order = activityBookings.find((o) => o._id === id);
      const actDetail = activities.find((a) => a.name === order?.activityName);
      amount = (actDetail?.price || 0) * (order?.peopleCount || 1);
    }

    if (
      !window.confirm(
        `Are you sure you want to cancel this ${type}? ${type === "fish" ? "The fish will be returned to the market." : ""}`,
      )
    )
      return;

    // Trigger full-screen Refund Gateway (Demo Mode: trigger for any paid/UPI or value > 0)
    if (
      amount > 0 ||
      order?.paymentMethod === "upi" ||
      order?.paymentStatus === "paid"
    ) {
      setRefundConfig({
        amount,
        orderId: id,
        onSuccess: async (rId) => {
          try {
            let endpoint = "";
            if (type === "fish")
              endpoint = `http://127.0.0.1:8000/api/fish-preorders/${id}/cancel`;
            else if (type === "resort")
              endpoint = `http://127.0.0.1:8000/api/resort-bookings/${id}/cancel`;
            else if (type === "activity")
              endpoint = `http://127.0.0.1:8000/api/activity-bookings/${id}/cancel`;

            const res = await axios.post(endpoint);
            setShowRefundGateway(false);
            if (res.data?.success) {
              if (type === "fish") fetchFishOrders();
              else if (type === "resort") {
                fetchResortBookings();
                fetchResorts();
              } else if (type === "activity") fetchActivityBookings();
              fetchNotifications();
            }
          } catch (e) {
            setShowRefundGateway(false);
            alert("Error updating refund status on server");
          }
        },
      });
      setShowRefundGateway(true);
      return;
    }

    // Fallback for non-paid orders (like COD)
    try {
      setCancellingId(id);
      let endpoint = "";
      if (type === "fish")
        endpoint = `http://127.0.0.1:8000/api/fish-preorders/${id}/cancel`;
      else if (type === "resort")
        endpoint = `http://127.0.0.1:8000/api/resort-bookings/${id}/cancel`;
      else if (type === "activity")
        endpoint = `http://127.0.0.1:8000/api/activity-bookings/${id}/cancel`;

      const res = await axios.post(endpoint);
      if (res.data?.success) {
        alert("✅ Cancelled successfully.");
        setCancellingId(null);
        if (type === "fish") fetchFishOrders();
        else if (type === "resort") {
          fetchResortBookings();
          fetchResorts();
        } else if (type === "activity") fetchActivityBookings();
      } else {
        alert(res.data?.message || "Failed to cancel");
        setCancellingId(null);
      }
    } catch (e) {
      alert("Error cancelling booking");
      setCancellingId(null);
    }
  };

  // Fetch comprehensive dashboard data
  const fetchDashboardData = async () => {
    try {
      setDashboardLoading(true);

      // Fetch fresh catch count
      const fishRes = await axios.get(
        "http://127.0.0.1:8000/api/fish-listings/available",
      );
      const freshCatchCount = fishRes.data?.length || 0;

      // Fetch latest alerts
      const alertRes = await axios.get(
        "http://127.0.0.1:8000/get-latest-alert",
      );
      const latestAlert = alertRes.data;

      // Fetch LIVE weather data from backend (Kovalam coordinates as default)
      let liveWeather = {
        temperature: 31,
        wind_mps: 3.3,
        rain: 0,
        status: "Sunny",
        sunrise: "6:15 AM",
        sunset: "6:32 PM",
        highTide: "2:30 PM",
        lowTide: "8:45 AM",
      };
      try {
        const weatherRes = await axios.get(
          "http://127.0.0.1:8000/predict-live?lat=8.3988&lon=76.9789",
        );
        liveWeather = {
          temperature: weatherRes.data?.temperature || 31,
          wind_mps: weatherRes.data?.wind_mps || 3.3,
          rain: weatherRes.data?.rain || 0,
          status: weatherRes.data?.status || "Sunny",
          isRaining: weatherRes.data?.is_raining || false,
          sunrise: weatherRes.data?.sunrise || "6:15 AM",
          sunset: weatherRes.data?.sunset || "6:32 PM",
          highTide: weatherRes.data?.high_tide || "2:30 PM",
          lowTide: weatherRes.data?.low_tide || "8:45 AM",
        };
      } catch (weatherError) {
        console.log("Weather API not available, using defaults");
      }

      // Calculate current time based info
      const now = new Date();
      const hours = now.getHours();

      // Simulated/Calculated dashboard data
      setDashboardData({
        // Live Weather
        weather: liveWeather,

        // Tide Times (simulated based on time of day)
        tide: {
          high: liveWeather.highTide,
          low: liveWeather.lowTide,
          nextTide:
            hours < 14
              ? `High Tide at ${liveWeather.highTide}`
              : `Low Tide at ${liveWeather.lowTide} (tomorrow)`,
          status: hours >= 6 && hours < 18 ? "Rising" : "Falling",
        },

        // Safety Alerts
        alerts: {
          hasAlert: latestAlert && latestAlert.message,
          message: latestAlert?.message || "No active alerts in your area",
          type: latestAlert?.type || "safe",
          timestamp: latestAlert?.timestamp,
        },

        // Best Time to Visit
        bestTime: {
          current:
            hours >= 6 && hours < 10
              ? "Perfect! Morning hours"
              : hours >= 16 && hours < 18
                ? "Great! Evening time"
                : hours >= 10 && hours < 16
                  ? "Hot - Use sun protection"
                  : "Night - Not recommended",
          recommended: "6:00 AM - 10:00 AM",
          eveningRecommended: "4:00 PM - 6:30 PM",
        },

        // Sunset/Sunrise
        sunTimings: {
          sunrise: liveWeather.sunrise,
          sunset: liveWeather.sunset,
          goldenHourEvening: `5:45 PM - ${liveWeather.sunset}`,
          goldenHourMorning: `${liveWeather.sunrise} - 7:00 AM`,
        },

        // UV Index (simulated based on time)
        uvIndex: {
          value:
            hours >= 10 && hours <= 14 ? 8 : hours >= 8 && hours <= 16 ? 6 : 2,
          level:
            hours >= 10 && hours <= 14
              ? "High"
              : hours >= 8 && hours <= 16
                ? "Moderate"
                : "Low",
          advice:
            hours >= 10 && hours <= 14
              ? "Wear SPF 50+, avoid direct sun"
              : hours >= 8 && hours <= 16
                ? "Wear SPF 30+"
                : "Safe for outdoor activities",
        },

        // Today's Catch
        freshCatch: {
          count: freshCatchCount,
          available: freshCatchCount > 0,
          topItem: fishRes.data?.[0]?.fishName || "Check Fish Market tab",
        },

        // Nearby Beaches
        nearbyBeaches: [
          { name: "Kovalam Beach", distance: "5 km", travelTime: "15 min" },
          { name: "Varkala Beach", distance: "45 km", travelTime: "1.5 hrs" },
          { name: "Poovar Beach", distance: "30 km", travelTime: "45 min" },
        ],

        // Water Temperature
        waterTemp: {
          value: 28,
          unit: "°C",
          comfort: "Comfortable for swimming",
          range: "26-30°C typical",
        },

        // Emergency Contacts
        emergency: {
          coastGuard: "1091",
          ambulance: "108",
          police: "100",
          touristHelpline: "1363",
        },

        // Activities Open
        activities: {
          open: hours >= 7 && hours < 18,
          count: hours >= 7 && hours < 18 ? 6 : 0,
          status: hours >= 7 && hours < 18 ? "Open Now" : "Closed - Opens 7 AM",
          popular: ["Surfing", "Parasailing", "Jet Ski"],
        },

        // Last updated time
        lastUpdated: now.toLocaleTimeString(),
      });

      // 🚨 Automated Danger Check
      if (liveWeather.status.includes("Dangerous") || liveWeather.isRaining) {
        if (!alertShown) {
          playWarningSound();
          setAlertShown(true);
          console.log("🚨 AUTOMATED DANGER SIREN TRIGGERED!");
        }
      } else {
        // Reset alert shown if conditions are safe again
        setAlertShown(false);
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      // Set fallback data
      const now = new Date();
      const hours = now.getHours();
      setDashboardData({
        weather: { temperature: 31, wind_mps: 3.3, rain: 0, status: "Sunny" },
        tide: {
          high: "2:30 PM",
          low: "8:45 AM",
          nextTide: "High Tide at 2:30 PM",
          status: "Rising",
        },
        alerts: { hasAlert: false, message: "No active alerts", type: "safe" },
        bestTime: {
          current: "Check weather conditions",
          recommended: "6:00 AM - 10:00 AM",
          eveningRecommended: "4:00 PM - 6:30 PM",
        },
        sunTimings: {
          sunrise: "6:15 AM",
          sunset: "6:32 PM",
          goldenHourEvening: "5:45 PM",
          goldenHourMorning: "6:15 AM",
        },
        uvIndex: { value: 6, level: "Moderate", advice: "Wear SPF 30+" },
        freshCatch: {
          count: 0,
          available: false,
          topItem: "Check Fish Market tab",
        },
        nearbyBeaches: [
          { name: "Kovalam Beach", distance: "5 km", travelTime: "15 min" },
          { name: "Varkala Beach", distance: "45 km", travelTime: "1.5 hrs" },
          { name: "Poovar Beach", distance: "30 km", travelTime: "45 min" },
        ],
        waterTemp: {
          value: 28,
          unit: "°C",
          comfort: "Comfortable for swimming",
          range: "26-30°C",
        },
        emergency: {
          coastGuard: "1091",
          ambulance: "108",
          police: "100",
          touristHelpline: "1363",
        },
        activities: {
          open: true,
          count: 6,
          status: "Open Now",
          popular: ["Surfing", "Parasailing", "Jet Ski"],
        },
        lastUpdated: now.toLocaleTimeString(),
      });
    } finally {
      setDashboardLoading(false);
    }
  };

  useEffect(() => {
    // Fetch on component mount
    fetchFishListings();
    fetchFishOrders();
    fetchDashboardData();
    fetchNotifications();

    // Auto-refresh dashboard data every 60 seconds (1 minute)
    const refreshInterval = setInterval(() => {
      fetchDashboardData();
      fetchNotifications();
    }, 60000);

    // Cleanup interval on unmount
    return () => clearInterval(refreshInterval);
  }, []);

  useEffect(() => {
    if (activeTab === "market") {
      fetchFishListings();
      fetchFishOrders();
    }
    if (activeTab === "activities") {
      fetchActivities();
      fetchActivityBookings();
    }
    if (activeTab === "guides") {
      fetchTourBookings();
    }
    if (activeTab === "resorts") {
      fetchResorts();
      fetchResortBookings();
    }
    if (activeTab === "incidents") {
      fetchMyIncidents();
    }
  }, [activeTab]);

  const handleTabClick = (tab) => {
    setActiveTab(tab);
  };

  const renderPredictionModal = () => {
    if (!predictionModal) return null;

    const modalData = {
      tide: {
        title: "Tide Prediction",
        icon: "🌊",
        color: "#0ea5e9",
        content: (
          <div className="prediction-details">
            <div className="prediction-stat-full">
              <h4>
                Current Status:{" "}
                <span className="highlight-text">
                  {dashboardData?.tide?.status}
                </span>
              </h4>
              <p>
                The tide is currently{" "}
                {dashboardData?.tide?.status.toLowerCase()}ing according to the
                latest coastal sensors.
              </p>
            </div>
            <div className="prediction-timeline">
              <div className="timeline-item">
                <span className="time">{dashboardData?.tide?.low}</span>
                <span className="desc">
                  Low Tide (Optimal for shore activities)
                </span>
              </div>
              <div className="timeline-item active">
                <span className="time">{dashboardData?.tide?.high}</span>
                <span className="desc">
                  High Tide (Best for motorized boat tours)
                </span>
              </div>
            </div>
            <p className="prediction-tip">
              💡 <strong>Tourist Tip:</strong> Sea conditions are typically
              calmest during the hour before and after high tide.
            </p>
          </div>
        ),
      },
      forecast: {
        title: "Weather Intelligence",
        icon: "🌤️",
        color: "#f59e0b",
        content: (
          <div className="prediction-details">
            <div className="forecast-hero">
              <div className="temp-large">
                {dashboardData?.weather?.temperature}°C
              </div>
              <div className="condition-label">
                {dashboardData?.weather?.status}
              </div>
            </div>
            <div className="prediction-grid-mini">
              <div className="mini-stat">
                <label>Humidity</label>
                <span>{dashboardData?.weather?.humidity || "70"}%</span>
              </div>
              <div className="mini-stat">
                <label>Wind Path</label>
                <span>
                  {Math.round((dashboardData?.weather?.wind_mps || 3.3) * 3.6)}{" "}
                  km/h
                </span>
              </div>
              <div className="mini-stat">
                <label>Visibility</label>
                <span>8.4 km</span>
              </div>
            </div>
            <div className="hourly-detail-list">
              <div className="hourly-row">
                <span>Now</span>
                <span>☀️</span>
                <span>{dashboardData?.weather?.temperature}°</span>
              </div>
              <div className="hourly-row">
                <span>+1h</span>
                <span>⛅</span>
                <span>{dashboardData?.weather?.temperature + 1}°</span>
              </div>
              <div className="hourly-row">
                <span>+2h</span>
                <span>☀️</span>
                <span>{dashboardData?.weather?.temperature + 2}°</span>
              </div>
              <div className="hourly-row">
                <span>+3h</span>
                <span>⛅</span>
                <span>{dashboardData?.weather?.temperature}°</span>
              </div>
            </div>
          </div>
        ),
      },
      sun: {
        title: "Solar Timings",
        icon: "🌅",
        color: "#f97316",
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
              <p className="small-text">
                Best for photography and calm beach walks.
              </p>
            </div>
          </div>
        ),
      },
      time: {
        title: "Best Time Intelligence",
        icon: "🕐",
        color: "#7c3aed",
        content: (
          <div className="prediction-details">
            <div
              className={`current-status-large ${dashboardData?.bestTime?.current?.includes("Perfect") || dashboardData?.bestTime?.current?.includes("Great") ? "safe" : "caution"}`}
            >
              <h3>{dashboardData?.bestTime?.current}</h3>
            </div>
            <div className="time-intelligence-grid">
              <div className="time-intel-card">
                <h4>Morning Best</h4>
                <p>{dashboardData?.bestTime?.recommended}</p>
              </div>
              <div className="time-intel-card">
                <h4>Evening Best</h4>
                <p>{dashboardData?.bestTime?.eveningRecommended}</p>
              </div>
            </div>
            <p className="prediction-tip">
              💡 Avoid mid-day sun (12 PM - 3 PM) as UV levels are extreme in
              Kerala.
            </p>
          </div>
        ),
      },
    };

    const current = modalData[predictionModal];
    if (!current) return null;

    return (
      <div
        className="prediction-modal-overlay"
        onClick={() => setPredictionModal(null)}
      >
        <div
          className="prediction-modal-card"
          onClick={(e) => e.stopPropagation()}
          style={{ borderTop: `8px solid ${current.color}` }}
        >
          <button
            className="modal-close-btn"
            onClick={() => setPredictionModal(null)}
          >
            ✕
          </button>
          <div className="modal-header-section">
            <span className="modal-icon">{current.icon}</span>
            <h2>{current.title}</h2>
          </div>
          <div className="modal-body-content">{current.content}</div>
          <div className="modal-footer-info">
            Coastal Safety Hub Intelligence • {dashboardData?.lastUpdated}
          </div>
        </div>
      </div>
    );
  };

  const playWarningSound = () => {
    try {
      if (activeSiren) {
        activeSiren.stop();
        activeSiren.ctx.close();
      }

      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "square";
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();

      let toggle = true;
      const interval = setInterval(() => {
        osc.frequency.setValueAtTime(toggle ? 1000 : 700, audioCtx.currentTime);
        toggle = !toggle;
      }, 250);

      const stopSiren = () => {
        clearInterval(interval);
        try {
          osc.stop();
          audioCtx.close();
        } catch (e) { }
        setActiveSiren(null);
      };

      setActiveSiren({ stop: stopSiren, ctx: audioCtx });
      setTimeout(stopSiren, 10000); // 10s auto-stop
    } catch (e) { }
  };

  // 🆘 The actual emergency transmission to Coast Guard
  const performActualSOS = (method = "Voice") => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const sosData = {
            username:
              profileForm.displayName ||
              touristId ||
              localStorage.getItem("username") ||
              "Anonymous Tourist",
            role: "tourist",
            location: {
              lat: position.coords.latitude,
              lon: position.coords.longitude,
            },
            timestamp: new Date().toISOString(),
            message: `RESCUE REQUEST - Triggered via ${method} Activation`,
            contact: profileForm.phone || localStorage.getItem('phone') || 'Not provided',
          };

          axios
            .post("http://127.0.0.1:8000/send-sos", sosData)
            .then((response) => {
              if (response.data.success) {
                alert(
                  `🆘 ${method} SOS SENT SUCCESSFULLY!\n\nCoast Guard and nearby emergency services have been alerted.`,
                );
                setSosId(response.data.id);
                setCurrentSOSStatus("pending");
              }
            });
        },
        (error) => {
          axios.post("http://127.0.0.1:8000/send-sos", {
            username: localStorage.getItem("username") || "tourist_user",
            role: "tourist",
            timestamp: new Date().toISOString(),
            message: `RESCUE REQUEST (${method}) - GPS FAILED`,
            contact: profileForm.phone || localStorage.getItem('phone') || 'Not provided',
          });
        },
      );
    }
  };

  const handleSendSOS = (method = "Manual Button") => {
    // If already counting down, don't start again
    if (isCountingDown) return;

    setSosMethod(method);
    setIsCountingDown(true);
    setCountdownTime(5);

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

  // 🎙️ Voice-Activated SOS Listener (Hands-Free)
  useEffect(() => {
    if (!voiceSOSActive) return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Speech recognition not supported");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.lang = "en-IN"; // Better for Indian accents
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log("🎤 Voice SOS Listener Active (Tourist en-IN)...");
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

      const checkText =
        finalTranscript.toUpperCase() ||
        event.results[event.results.length - 1][0].transcript.toUpperCase();
      console.log("🎤 Voice input (Processed):", checkText);
      setVoiceTranscript(checkText);

      const hotwords = [
        "HELP",
        "SOS",
        "EMERGENCY",
        "RESCUE",
        "SAVE ME",
        "ജീവന് രക്ഷിക്കുക",
        "അടിയന്തരം",
        "സഹായിക്കൂ",
      ];
      if (hotwords.some((word) => checkText.includes(word))) {
        console.log("🆘 VOICE ACTIVATED SOS!");
        handleSendSOS("Voice Command");
        setVoiceSOSActive(false);
      }
    };

    recognition.onerror = (e) => {
      console.error("Speech error", e);
      setMicStatus("error: " + e.error);
      if (e.error === "not-allowed") setVoiceSOSActive(false);
    };

    recognition.onend = () => {
      if (voiceSOSActive) {
        setMicStatus("Restarting...");
        try {
          recognition.start();
        } catch (e) { }
      }
    };

    try {
      recognition.start();
    } catch (e) { }

    return () => {
      try {
        recognition.stop();
      } catch (e) { }
    };
  }, [voiceSOSActive]);

  // Removed accidental SOS triggers (mouse shake, keyboard shortcuts)
  useEffect(() => {
    const handleGlobalTrigger = () => {
      handleSendSOS("Global Button");
    };
    window.addEventListener("triggerGlobalSOS", handleGlobalTrigger);
    return () =>
      window.removeEventListener("triggerGlobalSOS", handleGlobalTrigger);
  }, []);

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

  const renderContent = () => {
    switch (activeTab) {
      case "sos":
        return (
          <div className="tab-content anim-fade-in">
            <div className="content-header">
              <h1>Emergency SOS 🆘</h1>
            </div>

            <div
              className="sos-panel"
              style={{
                background: "white",
                borderRadius: "24px",
                padding: "40px",
                textAlign: "center",
                boxShadow: "0 20px 50px rgba(239, 68, 68, 0.1)",
                border: "2px solid #fee2e2",
              }}
            >
              <div
                style={{
                  fontSize: "5rem",
                  marginBottom: "20px",
                  animation: "sos-ring 2s infinite",
                }}
              >
                🚨
              </div>
              <h2
                style={{
                  color: "#991b1b",
                  fontSize: "2rem",
                  marginBottom: "10px",
                }}
              >
                Emergency Assistance
              </h2>
              <p
                style={{
                  color: "#64748b",
                  fontSize: "1.1rem",
                  marginBottom: "40px",
                  maxWidth: "600px",
                  margin: "0 auto 40px",
                }}
              >
                If you are in danger or witness an emergency, use the buttons
                below. Your precise GPS coordinates and profile will be shared
                immediately with rescue teams.
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: "25px",
                  marginBottom: "40px",
                }}
              >
                <button
                  onClick={() => handleSendSOS("Manual Portal Button")}
                  style={{
                    background: "linear-gradient(135deg, #ef4444, #dc2626)",
                    color: "white",
                    border: "none",
                    padding: "35px",
                    borderRadius: "24px",
                    fontSize: "1.3rem",
                    fontWeight: "800",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "15px",
                    boxShadow: "0 15px 35px rgba(220, 38, 38, 0.25)",
                    transition: "all 0.3s",
                  }}
                >
                  <span style={{ fontSize: "2.5rem" }}>🆘</span>
                  SEND EMERGENCY SOS
                </button>

                <div
                  onClick={toggleVoiceMode}
                  style={{
                    background: voiceSOSActive ? "#fef2f2" : "#f8fafc",
                    border: `2px solid ${voiceSOSActive ? "#ef4444" : "#e2e8f0"}`,
                    padding: "35px",
                    borderRadius: "24px",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "15px",
                    transition: "all 0.3s",
                  }}
                >
                  <span style={{ fontSize: "2.5rem" }}>
                    {voiceSOSActive ? "🎙️" : "🎤"}
                  </span>
                  <div
                    style={{
                      fontWeight: "800",
                      fontSize: "1.1rem",
                      color: voiceSOSActive ? "#ef4444" : "#1e293b",
                    }}
                  >
                    {voiceSOSActive
                      ? `VOICE SOS: ${micStatus}`
                      : "ENABLE VOICE SOS"}
                  </div>
                  {voiceSOSActive ? (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "5px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "0.9rem",
                          color: "#ef4444",
                          animation: "pulse 1.5s infinite",
                          fontWeight: "bold",
                        }}
                      >
                        {voiceTranscript
                          ? `Hearing: "${voiceTranscript}"`
                          : "Please speak clearly now..."}
                      </span>
                      {micStatus.startsWith("error") && (
                        <span style={{ fontSize: "0.7rem", color: "#dc2626" }}>
                          Check Mic Permissions
                        </span>
                      )}
                    </div>
                  ) : (
                    <span style={{ fontSize: "0.85rem", color: "#64748b" }}>
                      Say "HELP" or "SOS" for hands-free alert
                    </span>
                  )}
                </div>
              </div>

              <div
                style={{ borderTop: "1px solid #f1f5f9", paddingTop: "40px" }}
              >
                <h3
                  style={{
                    marginBottom: "20px",
                    fontSize: "1.1rem",
                    color: "#1e293b",
                  }}
                >
                  Direct Emergency Helplines
                </h3>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                    gap: "15px",
                  }}
                >
                  {[
                    {
                      label: "Coast Guard",
                      num: "1091",
                      icon: "🚢",
                      color: "#0ea5e9",
                    },
                    {
                      label: "Ambulance",
                      num: "108",
                      icon: "🚑",
                      color: "#10b981",
                    },
                    {
                      label: "Marine Police",
                      num: "100",
                      icon: "👮",
                      color: "#3b82f6",
                    },
                    {
                      label: "Tourist Help",
                      num: "1363",
                      icon: "📞",
                      color: "#f59e0b",
                    },
                  ].map((contact) => (
                    <a
                      key={contact.num}
                      href={`tel:${contact.num}`}
                      style={{
                        textDecoration: "none",
                        background: "#f8fafc",
                        padding: "20px",
                        borderRadius: "16px",
                        border: "1px solid #f1f5f9",
                        transition: "all 0.2s",
                      }}
                    >
                      <div style={{ fontSize: "1.5rem", marginBottom: "8px" }}>
                        {contact.icon}
                      </div>
                      <div
                        style={{
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          color: "#64748b",
                          textTransform: "uppercase",
                        }}
                      >
                        {contact.label}
                      </div>
                      <div
                        style={{
                          fontSize: "1.3rem",
                          fontWeight: 900,
                          color: contact.color,
                        }}
                      >
                        {contact.num}
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <style jsx>{`
              @keyframes sos-ring {
                0% {
                  transform: scale(1);
                  filter: drop-shadow(0 0 0 rgba(220, 38, 38, 0));
                }
                50% {
                  transform: scale(1.1);
                  filter: drop-shadow(0 0 25px rgba(220, 38, 38, 0.5));
                }
                100% {
                  transform: scale(1);
                  filter: drop-shadow(0 0 0 rgba(220, 38, 38, 0));
                }
              }
            `}</style>
          </div>
        );
      case "dashboard":
        return (
          <div className="tab-content">
            {renderPredictionModal()}
            <div className="hero-section">
              <img src={beachHero} alt="Kerala Beach" className="hero-image" />
              <div className="hero-overlay">
                <h1>Welcome to Kerala 🌴</h1>
              </div>
            </div>

            {/* Dashboard Feature Cards - 10 Features */}
            {dashboardLoading ? (
              <div className="dashboard-loading">
                <div className="loading-spinner"></div>
                <p>Loading beach information...</p>
              </div>
            ) : (
              <div className="dashboard-features-grid">
                {/* 1. Tide Times */}
                <div
                  className="feature-card tide-card clickable-prediction"
                  onClick={() => setPredictionModal("tide")}
                >
                  <div className="feature-header">
                    <span className="feature-icon">🌊</span>
                    <h3>Tide Times</h3>
                    <span className="click-hint">View Info</span>
                  </div>
                  <div className="feature-body">
                    <div className="tide-info">
                      <div className="tide-row">
                        <span className="tide-label">High Tide</span>
                        <span className="tide-value high">
                          {dashboardData?.tide?.high}
                        </span>
                      </div>
                      <div className="tide-row">
                        <span className="tide-label">Low Tide</span>
                        <span className="tide-value low">
                          {dashboardData?.tide?.low}
                        </span>
                      </div>
                    </div>
                    <div className="tide-status">
                      <span
                        className={`status-badge ${dashboardData?.tide?.status?.toLowerCase()}`}
                      >
                        {dashboardData?.tide?.status}
                      </span>
                      <span className="next-tide">
                        {dashboardData?.tide?.nextTide}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Weather Data */}
                <div
                  className="feature-card weather-card clickable-prediction"
                  onClick={() => setPredictionModal("forecast")}
                >
                  <div className="feature-header">
                    <span className="feature-icon">🌤️</span>
                    <h3>Weather Data</h3>
                    <span className="click-hint">View Predict</span>
                    {dashboardData?.lastUpdated && (
                      <span className="live-badge">● LIVE</span>
                    )}
                  </div>
                  <div className="feature-body">
                    <div className="weather-main">
                      <span className="weather-temp">
                        {dashboardData?.weather?.temperature || 31}°C
                      </span>
                      <span
                        className={`weather-condition ${dashboardData?.weather?.isRaining ? "rainy" : ""}`}
                      >
                        {dashboardData?.weather?.isRaining
                          ? "🌧️ Rainy"
                          : "☀️ Sunny"}
                      </span>
                    </div>
                    <div className="weather-details">
                      <div className="weather-row">
                        <span className="weather-icon">💨</span>
                        <span className="weather-label">Wind</span>
                        <span className="weather-value">
                          {Math.round(
                            (dashboardData?.weather?.wind_mps || 3.3) * 3.6,
                          )}{" "}
                          km/h
                        </span>
                      </div>
                      <div className="weather-row">
                        <span className="weather-icon">🌧️</span>
                        <span className="weather-label">Rain</span>
                        <span className="weather-value">
                          {dashboardData?.weather?.rain || 0} mm
                        </span>
                      </div>
                    </div>
                    <p className="weather-updated">
                      Updated: {dashboardData?.lastUpdated || "Just now"}
                    </p>
                  </div>
                </div>

                {/* 3. Best Time to Visit */}
                <div
                  className="feature-card time-card clickable-prediction"
                  onClick={() => setPredictionModal("time")}
                >
                  <div className="feature-header">
                    <span className="feature-icon">🕐</span>
                    <h3>Best Time to Visit</h3>
                    <span className="click-hint">View Intel</span>
                  </div>
                  <div className="feature-body">
                    <div className="current-status">
                      <span
                        className={`status-dot ${dashboardData?.bestTime?.current?.includes("Perfect") || dashboardData?.bestTime?.current?.includes("Great") ? "green" : "orange"}`}
                      ></span>
                      <span className="status-text">
                        {dashboardData?.bestTime?.current}
                      </span>
                    </div>
                    <div className="time-slots">
                      <div className="time-slot">
                        <span className="slot-icon">🌅</span>
                        <span className="slot-time">
                          {dashboardData?.bestTime?.recommended}
                        </span>
                        <span className="slot-label">Morning</span>
                      </div>
                      <div className="time-slot">
                        <span className="slot-icon">🌇</span>
                        <span className="slot-time">
                          {dashboardData?.bestTime?.eveningRecommended}
                        </span>
                        <span className="slot-label">Evening</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Sunrise & Sunset */}
                <div
                  className="feature-card sun-card clickable-prediction"
                  onClick={() => setPredictionModal("sun")}
                >
                  <div className="feature-header">
                    <span className="feature-icon">🌅</span>
                    <h3>Sunrise & Sunset</h3>
                    <span className="click-hint">View Timings</span>
                  </div>
                  <div className="feature-body">
                    <div className="sun-times">
                      <div className="sun-item sunrise">
                        <span className="sun-icon">🌅</span>
                        <div className="sun-info">
                          <span className="sun-time">
                            {dashboardData?.sunTimings?.sunrise}
                          </span>
                          <span className="sun-label">Sunrise</span>
                        </div>
                      </div>
                      <div className="sun-item sunset">
                        <span className="sun-icon">🌇</span>
                        <div className="sun-info">
                          <span className="sun-time">
                            {dashboardData?.sunTimings?.sunset}
                          </span>
                          <span className="sun-label">Sunset</span>
                        </div>
                      </div>
                    </div>
                    <div className="golden-hour">
                      <span className="golden-icon">✨</span>
                      <span>
                        Golden Hour:{" "}
                        {dashboardData?.sunTimings?.goldenHourEvening}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 9. Emergency Contacts */}
                <div className="feature-card emergency-card">
                  <div className="feature-header">
                    <span className="feature-icon">📞</span>
                    <h3>Emergency Contacts</h3>
                  </div>
                  <div className="feature-body">
                    <div className="emergency-grid">
                      <a
                        href={`tel:${dashboardData?.emergency?.coastGuard}`}
                        className="emergency-item coast-guard"
                      >
                        <span className="emergency-icon">🚢</span>
                        <div className="emergency-info">
                          <span className="emergency-number">
                            {dashboardData?.emergency?.coastGuard}
                          </span>
                          <span className="emergency-label">Coast Guard</span>
                        </div>
                      </a>
                      <a
                        href={`tel:${dashboardData?.emergency?.ambulance}`}
                        className="emergency-item ambulance"
                      >
                        <span className="emergency-icon">🚑</span>
                        <div className="emergency-info">
                          <span className="emergency-number">
                            {dashboardData?.emergency?.ambulance}
                          </span>
                          <span className="emergency-label">Ambulance</span>
                        </div>
                      </a>
                      <a
                        href={`tel:${dashboardData?.emergency?.police}`}
                        className="emergency-item police"
                      >
                        <span className="emergency-icon">👮</span>
                        <div className="emergency-info">
                          <span className="emergency-number">
                            {dashboardData?.emergency?.police}
                          </span>
                          <span className="emergency-label">Police</span>
                        </div>
                      </a>
                      <a
                        href={`tel:${dashboardData?.emergency?.touristHelpline}`}
                        className="emergency-item helpline"
                      >
                        <span className="emergency-icon">🆘</span>
                        <div className="emergency-info">
                          <span className="emergency-number">
                            {dashboardData?.emergency?.touristHelpline}
                          </span>
                          <span className="emergency-label">Tourist Help</span>
                        </div>
                      </a>
                    </div>
                  </div>
                </div>

                {/* 10. Activities Open */}
                <div
                  className={`feature-card activities-card ${dashboardData?.activities?.open ? "open" : "closed"} clickable-prediction`}
                  onClick={() => setActiveTab("activities")}
                  style={{ cursor: "pointer" }}
                >
                  <div className="feature-header">
                    <span className="feature-icon">🏄</span>
                    <h3>Activities Open</h3>
                    <span className="click-hint">View All</span>
                  </div>
                  <div className="feature-body">
                    <div className="activities-status">
                      <span
                        className={`status-badge ${dashboardData?.activities?.open ? "open" : "closed"}`}
                      >
                        {dashboardData?.activities?.status}
                      </span>
                      {dashboardData?.activities?.open && (
                        <span className="activities-count">
                          {dashboardData?.activities?.count} activities
                          available
                        </span>
                      )}
                    </div>
                    {dashboardData?.activities?.open && (
                      <div className="popular-activities">
                        {dashboardData?.activities?.popular?.map(
                          (activity, idx) => (
                            <span key={idx} className="activity-tag">
                              {activity}
                            </span>
                          ),
                        )}
                      </div>
                    )}
                    <p className="activities-action">
                      Click to view all activities →
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div
              style={{
                background: "#fff",
                padding: "30px",
                borderRadius: "20px",
                boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
                marginTop: "20px",
              }}
            >
              <h3>Quick Actions</h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "15px",
                  marginTop: "20px",
                }}
              >
                <button
                  onClick={() => setActiveTab("map")}
                  className="action-btn btn-primary"
                  style={{ background: "#38bdf8" }}
                >
                  Explore Beaches 🏖️
                </button>
                <button
                  onClick={() => setActiveTab("market")}
                  className="action-btn btn-primary"
                  style={{ background: "#0ea5e9" }}
                >
                  Buy Fresh Fish 🐟
                </button>
                <button
                  onClick={() => setActiveTab("guides")}
                  className="action-btn btn-primary"
                  style={{ background: "#0284c7" }}
                >
                  Book a Guide 🚤
                </button>
              </div>
            </div>
          </div>
        );

      case "beaches": {
        const TRANSPORT_HUBS = [
          {
            name: "Trivandrum Airport (TRV)",
            lat: 8.4821,
            lon: 76.9202,
            type: "airport",
          },
          {
            name: "Cochin Airport (COK)",
            lat: 10.1518,
            lon: 76.393,
            type: "airport",
          },
          {
            name: "Calicut Airport (CCJ)",
            lat: 11.1397,
            lon: 75.9511,
            type: "airport",
          },
          {
            name: "Kannur Airport (CNN)",
            lat: 11.9174,
            lon: 75.5484,
            type: "airport",
          },
          {
            name: "Mangalore Airport (IXE)",
            lat: 12.9613,
            lon: 74.8901,
            type: "airport",
          },
          {
            name: "Trivandrum Central (TVC)",
            lat: 8.4866,
            lon: 76.9498,
            type: "railway",
          },
          {
            name: "Ernakulam Junction (ERS)",
            lat: 9.9658,
            lon: 76.2897,
            type: "railway",
          },
          {
            name: "Kozhikode Railway Station (CLT)",
            lat: 11.2483,
            lon: 75.7839,
            type: "railway",
          },
          {
            name: "Kannur Railway (CAN)",
            lat: 11.8715,
            lon: 75.367,
            type: "railway",
          },
          {
            name: "Varkala Railway Stn",
            lat: 8.7351,
            lon: 76.7135,
            type: "railway",
          },
          {
            name: "Kollam Junction (QLN)",
            lat: 8.8872,
            lon: 76.5956,
            type: "railway",
          },
          {
            name: "Alleppey Railway (ALLP)",
            lat: 9.4893,
            lon: 76.3243,
            type: "railway",
          },
          {
            name: "Thrissur Railway (TCR)",
            lat: 10.5113,
            lon: 76.2133,
            type: "railway",
          },
          {
            name: "Tirur Railway (TIR)",
            lat: 10.9158,
            lon: 75.9228,
            type: "railway",
          },
          {
            name: "Kasaragod Railway",
            lat: 12.5028,
            lon: 74.993,
            type: "railway",
          },
        ];

        const getHubsByDistrict = (district) => {
          if (district === "Thiruvananthapuram")
            return [
              {
                name: "Trivandrum Airport",
                suggestion: "Prepaid Taxi",
                time: "45 min",
              },
              {
                name: "Trivandrum Central",
                suggestion: "Taxi / Rickshaw",
                time: "30 min",
              },
            ];
          if (district === "Kollam")
            return [
              {
                name: "Kollam Junction",
                suggestion: "Local Taxi / Bus",
                time: "20 min",
              },
              {
                name: "Trivandrum Airport",
                suggestion: "Long distance Taxi",
                time: "1.5 hrs",
              },
            ];
          if (district === "Alappuzha")
            return [
              {
                name: "Alleppey Railway",
                suggestion: "Rickshaw / Boat",
                time: "15 min",
              },
              {
                name: "Cochin Airport",
                suggestion: "Prepaid Taxi",
                time: "2 hrs",
              },
            ];
          if (district === "Ernakulam" || district === "Kochi")
            return [
              {
                name: "Cochin Airport",
                suggestion: "Taxi (Prepaid)",
                time: "50 min",
              },
              {
                name: "Ernakulam Junction",
                suggestion: "Taxi / Ferry",
                time: "40 min",
              },
            ];
          if (district === "Thrissur")
            return [
              {
                name: "Thrissur Railway",
                suggestion: "Local Bus / Taxi",
                time: "35 min",
              },
              { name: "Cochin Airport", suggestion: "Taxi", time: "1 hr" },
            ];
          if (district === "Malappuram")
            return [
              {
                name: "Tirur Railway",
                suggestion: "Local Transport",
                time: "30 min",
              },
              { name: "Calicut Airport", suggestion: "Taxi", time: "1 hr" },
            ];
          if (district === "Kozhikode")
            return [
              { name: "Calicut Airport", suggestion: "Taxi", time: "1 hr" },
              {
                name: "Kozhikode Railway",
                suggestion: "Rickshaw / Bus",
                time: "20 min",
              },
            ];
          if (district === "Kannur")
            return [
              { name: "Kannur Airport", suggestion: "Taxi", time: "45 min" },
              {
                name: "Kannur Railway",
                suggestion: "Rickshaw",
                time: "15 min",
              },
            ];
          if (district === "Kasaragod")
            return [
              {
                name: "Mangalore Airport",
                suggestion: "International Taxi",
                time: "1.5 hrs",
              },
              {
                name: "Kasaragod Railway",
                suggestion: "Local Bus / Taxi",
                time: "20 min",
              },
            ];
          return [
            {
              name: "Nearest Railway Stn",
              suggestion: "Local Transport",
              time: "30-60 min",
            },
          ];
        };

        const allBeaches = [
          {
            id: 1,
            name: "Bekal Beach",
            lat: 12.4204,
            lon: 75.0231,
            highlight: "Pristine beach near historic Bekal Fort",
            district: "Kasaragod",
            icon: "🏰",
            popular: true,
          },
          {
            id: 2,
            name: "Chembirika Beach",
            lat: 12.3987,
            lon: 75.0586,
            highlight: "Serene beach with golden sands",
            district: "Kasaragod",
            icon: "🏖️",
          },
          {
            id: 3,
            name: "Kanhangad Hosdurg Beach",
            lat: 12.3187,
            lon: 75.0886,
            highlight: "Beautiful beach near Hosdurg Fort",
            district: "Kasaragod",
            icon: "🏖️",
          },
          {
            id: 4,
            name: "Valiyaparamba Beach",
            lat: 12.2587,
            lon: 75.1186,
            highlight: "Scenic backwater island beach",
            district: "Kasaragod",
            icon: "🌴",
          },
          {
            id: 5,
            name: "Kappil Beach",
            lat: 12.2187,
            lon: 75.1486,
            highlight: "Quiet beach with coconut groves",
            district: "Kasaragod",
            icon: "🏖️",
          },
          {
            id: 6,
            name: "Pallikere Beach",
            lat: 12.1787,
            lon: 75.1786,
            highlight: "Clean beach near Bekal",
            district: "Kasaragod",
            icon: "🏖️",
          },
          {
            id: 7,
            name: "Kannur Beach",
            lat: 11.8745,
            lon: 75.3704,
            highlight: "Pristine beach with fort view",
            district: "Kannur",
            icon: "🎣",
          },
          {
            id: 8,
            name: "Payyambalam Beach",
            lat: 11.868,
            lon: 75.3566,
            highlight: "Beautiful beach with garden",
            district: "Kannur",
            icon: "🌅",
            popular: true,
          },
          {
            id: 9,
            name: "Meenkunnu Beach",
            lat: 11.838,
            lon: 75.3466,
            highlight: "Golden sand beach with clear waters",
            district: "Kannur",
            icon: "🏖️",
          },
          {
            id: 10,
            name: "Muzhappilangad Beach",
            lat: 11.9079,
            lon: 75.4265,
            highlight: "Longest drive-in beach in Kerala",
            district: "Kannur",
            icon: "🚗",
            popular: true,
          },
          {
            id: 11,
            name: "Kozhikode Beach",
            lat: 11.2561,
            lon: 75.7694,
            highlight: "Historic beach with old piers",
            district: "Kozhikode",
            icon: "⚓",
            popular: true,
          },
          {
            id: 12,
            name: "Kadalundi Beach",
            lat: 11.1288,
            lon: 75.7604,
            highlight: "Bird sanctuary beach with estuary",
            district: "Kozhikode",
            icon: "🐦",
          },
          {
            id: 13,
            name: "Kappad Beach",
            lat: 11.385,
            lon: 75.7175,
            highlight: "Historic landing site of Vasco da Gama",
            district: "Kozhikode",
            icon: "📜",
            popular: true,
          },
          {
            id: 14,
            name: "Kappkadavu Beach",
            lat: 11.1888,
            lon: 75.7504,
            highlight: "Scenic beach with fishing activities",
            district: "Kozhikode",
            icon: "🏖️",
          },
          {
            id: 15,
            name: "Payyoli Beach",
            lat: 11.5333,
            lon: 75.6667,
            highlight: "Famous for turtle nesting",
            district: "Kozhikode",
            icon: "🐢",
          },
          {
            id: 16,
            name: "Padinjarekkara Beach",
            lat: 10.8288,
            lon: 75.9204,
            highlight: "Beach at the confluence of Bharathapuzha",
            district: "Malappuram",
            icon: "🌊",
          },
          {
            id: 17,
            name: "Ponnani Beach",
            lat: 10.7788,
            lon: 75.9104,
            highlight: "Historic port town beach",
            district: "Malappuram",
            icon: "⚓",
          },
          {
            id: 18,
            name: "Tanur Beach",
            lat: 10.9388,
            lon: 75.9304,
            highlight: "Ancient trading port beach",
            district: "Malappuram",
            icon: "🚢",
          },
          {
            id: 19,
            name: "Chavakkad Beach",
            lat: 10.5288,
            lon: 76.0404,
            highlight: "Beach with estuary and backwaters",
            district: "Thrissur",
            icon: "🏖️",
          },
          {
            id: 20,
            name: "Munakkal Beach",
            lat: 10.4788,
            lon: 76.0304,
            highlight: "Long sandy beach in Azhikode",
            district: "Thrissur",
            icon: "🏖️",
          },
          {
            id: 21,
            name: "Snehatheeram Beach",
            lat: 10.4288,
            lon: 76.0204,
            highlight: "Beautiful beach with park facilities",
            district: "Thrissur",
            icon: "👨‍👩‍👧‍👦",
          },
          {
            id: 22,
            name: "Cherai Beach",
            lat: 10.1423,
            lon: 76.1783,
            highlight: "Beach with backwaters and coconut groves",
            district: "Ernakulam",
            icon: "🏊",
            popular: true,
          },
          {
            id: 23,
            name: "Vypin Beach",
            lat: 10.1207,
            lon: 76.1945,
            highlight: "Scenic beach on Vypin island",
            district: "Ernakulam",
            icon: "🚤",
          },
          {
            id: 24,
            name: "Puthuvype Beach",
            lat: 10.0907,
            lon: 76.1845,
            highlight: "Beach with lighthouse view",
            district: "Ernakulam",
            icon: "🗼",
          },
          {
            id: 25,
            name: "Kuzhuppilly Beach",
            lat: 10.0607,
            lon: 76.1745,
            highlight: "Quiet beach with fishing village",
            district: "Ernakulam",
            icon: "🎣",
          },
          {
            id: 26,
            name: "Chellanam Beach",
            lat: 10.0307,
            lon: 76.1645,
            highlight: "Traditional fishing beach",
            district: "Ernakulam",
            icon: "🛶",
          },
          {
            id: 27,
            name: "Alappuzha Beach",
            lat: 9.4981,
            lon: 76.3288,
            highlight: "Historic beach with icon pier",
            district: "Alappuzha",
            icon: "🌉",
            popular: true,
          },
          {
            id: 28,
            name: "Marari Beach",
            lat: 9.601,
            lon: 76.2988,
            highlight: "Quiet fishing village beach",
            district: "Alappuzha",
            icon: "🧘",
            popular: true,
          },
          {
            id: 29,
            name: "Azheekal Beach",
            lat: 9.5481,
            lon: 76.3288,
            highlight: "Beach at the mouth of backwaters",
            district: "Alappuzha",
            icon: "🌊",
          },
          {
            id: 30,
            name: "Arthunkal Beach",
            lat: 9.5681,
            lon: 76.3188,
            highlight: "Famous pilgrimage beach",
            district: "Alappuzha",
            icon: "⛪",
          },
          {
            id: 31,
            name: "Thottappally Beach",
            lat: 9.5281,
            lon: 76.3488,
            highlight: "Beach with scenic backwater mouth",
            district: "Alappuzha",
            icon: "🚣",
          },
          {
            id: 32,
            name: "Pallana Beach",
            lat: 9.5081,
            lon: 76.3588,
            highlight: "Serene beach with coconut palms",
            district: "Alappuzha",
            icon: "🌴",
          },
          {
            id: 33,
            name: "Thumpoly Beach",
            lat: 9.4881,
            lon: 76.3688,
            highlight: "Beautiful beach with church view",
            district: "Alappuzha",
            icon: "🏖️",
          },
          {
            id: 34,
            name: "Kollam Beach",
            lat: 8.8881,
            lon: 76.5788,
            highlight: "Historic port city beach",
            district: "Kollam",
            icon: "⚓",
            popular: true,
          },
          {
            id: 35,
            name: "Thirumullavaram Beach",
            lat: 8.8681,
            lon: 76.5688,
            highlight: "Popular picnic spot beach",
            district: "Kollam",
            icon: "🧺",
          },
          {
            id: 36,
            name: "Thanni Beach",
            lat: 8.8481,
            lon: 76.5588,
            highlight: "Quiet beach with golden sands",
            district: "Kollam",
            icon: "🏖️",
          },
          {
            id: 37,
            name: "Azheekal Beach (Kollam)",
            lat: 8.8281,
            lon: 76.5488,
            highlight: "Beach with Chinese fishing nets",
            district: "Kollam",
            icon: "🎣",
          },
          {
            id: 38,
            name: "Mundakkal Beach",
            lat: 8.8081,
            lon: 76.5388,
            highlight: "Urban beach with promenade",
            district: "Kollam",
            icon: "🌇",
          },
          {
            id: 39,
            name: "Thekkumbhagam Beach",
            lat: 8.7881,
            lon: 76.5288,
            highlight: "Historic beach with fort ruins",
            district: "Kollam",
            icon: "🏹",
          },
          {
            id: 40,
            name: "Pozhikara Beach",
            lat: 8.7681,
            lon: 76.5188,
            highlight: "Beach at backwater confluence",
            district: "Kollam",
            icon: "🛶",
          },
          {
            id: 41,
            name: "Kovalam Beach",
            lat: 8.4004,
            lon: 76.9787,
            highlight: "Famous crescent beach with lighthouse",
            district: "Thiruvananthapuram",
            icon: "🗼",
            popular: true,
          },
          {
            id: 42,
            name: "Varkala Beach",
            lat: 8.73,
            lon: 76.71,
            highlight: "Cliff beach with natural springs",
            district: "Thiruvananthapuram",
            icon: "🌅",
            popular: true,
          },
          {
            id: 43,
            name: "Shankumugham Beach",
            lat: 8.5132,
            lon: 76.89,
            highlight: "Beach near airport with sculptures",
            district: "Thiruvananthapuram",
            icon: "🌇",
          },
          {
            id: 44,
            name: "Poovar Beach",
            lat: 8.3032,
            lon: 77.07,
            highlight: "Estuary beach where backwaters meet sea",
            district: "Thiruvananthapuram",
            icon: "🏝️",
            popular: true,
          },
          {
            id: 45,
            name: "Thumba Beach",
            lat: 8.5632,
            lon: 76.88,
            highlight: "Beach near ISRO facility",
            district: "Thiruvananthapuram",
            icon: "🚀",
          },
          {
            id: 46,
            name: "Kappil Beach (TVM)",
            lat: 8.7132,
            lon: 76.75,
            highlight: "Serene beach near Varkala",
            district: "Thiruvananthapuram",
            icon: "🌴",
          },
          {
            id: 47,
            name: "Perumathura Beach",
            lat: 8.5932,
            lon: 76.86,
            highlight: "Quiet beach with fishing activities",
            district: "Thiruvananthapuram",
            icon: "🎣",
          },
        ];

        return (
          <div
            className="tab-content"
            style={{ animation: "fadeIn 0.5s ease" }}
          >
            <div
              className="content-header"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h1>Kerala Beach Explorer 🏖️</h1>
              </div>
              <div
                className="search-box-container"
                style={{ position: "relative", width: "300px" }}
              >
                <input
                  type="text"
                  placeholder="🔍 Search beaches or districts..."
                  value={beachSearch}
                  onChange={(e) => setBeachSearch(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px 15px",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    background: "white",
                    fontSize: "0.9rem",
                    outline: "none",
                    transition: "border-color 0.2s",
                  }}
                />
              </div>
            </div>

            {/* Quick Stats */}
            <div className="beach-stats-bar">
              <div className="stat-item">
                <span className="stat-num">
                  {
                    allBeaches.filter(
                      (b) =>
                        b.name
                          .toLowerCase()
                          .includes(beachSearch.toLowerCase()) ||
                        b.district
                          .toLowerCase()
                          .includes(beachSearch.toLowerCase()),
                    ).length
                  }
                </span>
                <span className="stat-label">Results</span>
              </div>
              <div className="stat-item">
                <span className="stat-num">9</span>
                <span className="stat-label">Districts</span>
              </div>
              <div className="stat-item">
                <span className="stat-num">~580</span>
                <span className="stat-label">km Coastline</span>
              </div>
            </div>

            {/* District Wise Listing */}
            <div className="district-explorer" style={{ marginTop: "30px" }}>
              {[
                "Thiruvananthapuram",
                "Kollam",
                "Alappuzha",
                "Ernakulam",
                "Thrissur",
                "Malappuram",
                "Kozhikode",
                "Kannur",
                "Kasaragod",
              ].map((dist) => {
                const distBeaches = allBeaches.filter(
                  (b) =>
                    b.district === dist &&
                    (b.name.toLowerCase().includes(beachSearch.toLowerCase()) ||
                      b.district
                        .toLowerCase()
                        .includes(beachSearch.toLowerCase())),
                );
                if (distBeaches.length === 0) return null;

                return (
                  <div key={dist} style={{ marginBottom: "40px" }}>
                    <h3
                      style={{
                        borderBottom: "2px solid #e2e8f0",
                        paddingBottom: "10px",
                        marginBottom: "20px",
                        color: "#0f172a",
                        fontWeight: 800,
                      }}
                    >
                      📍 {dist} District
                    </h3>
                    <div className="beaches-grid">
                      {distBeaches.map((beach) => (
                        <div
                          key={beach.id}
                          className={`beach-card premium ${beach.popular ? "popular" : ""}`}
                        >
                          {beach.popular && (
                            <div className="beach-card-tag">⭐ Top Choice</div>
                          )}
                          <div className="beach-card-icon-main">
                            {beach.icon}
                          </div>
                          <div className="beach-card-content">
                            <div className="beach-card-header-v2">
                              <h4>{beach.name}</h4>
                            </div>
                            <p className="beach-description">
                              {beach.highlight}
                            </p>

                            {beach.howToReach && (
                              <div
                                className="beach-reach-info"
                                style={{
                                  fontSize: "0.8rem",
                                  color: "#0369a1",
                                  background: "#f0f9ff",
                                  padding: "8px",
                                  borderRadius: "6px",
                                  marginBottom: "10px",
                                }}
                              >
                                🚗 <b>How to Reach:</b> {beach.howToReach}
                              </div>
                            )}

                            {/* Transport Explorer */}
                            <div className="transport-explorer">
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  marginBottom: "10px",
                                }}
                              >
                                <h5
                                  style={{
                                    margin: 0,
                                    fontSize: "0.85rem",
                                    color: "#64748b",
                                  }}
                                >
                                  🚉 Travel Planner
                                </h5>
                                <button
                                  onClick={() =>
                                    setShowTransportId(
                                      showTransportId === beach.id
                                        ? null
                                        : beach.id,
                                    )
                                  }
                                  className={`explore-toggle-btn ${showTransportId === beach.id ? "active" : ""}`}
                                  style={{
                                    background:
                                      showTransportId === beach.id
                                        ? "#64748b"
                                        : "#38bdf8",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "6px",
                                    padding: "4px 10px",
                                    fontSize: "0.75rem",
                                    cursor: "pointer",
                                  }}
                                >
                                  {showTransportId === beach.id
                                    ? "Hide"
                                    : "Explore Routes"}
                                </button>
                              </div>

                              {showTransportId === beach.id && (
                                <div
                                  className="transport-details-grid"
                                  style={{
                                    animation: "fadeIn 0.3s ease",
                                    padding: "15px",
                                    background: "white",
                                    borderRadius: "12px",
                                    border: "1px solid #e2e8f0",
                                    marginTop: "10px",
                                  }}
                                >
                                  <h4
                                    style={{
                                      margin: "0 0 15px 0",
                                      fontSize: "1rem",
                                      color: "#1e293b",
                                      fontWeight: "800",
                                    }}
                                  >
                                    🗺️ Get there
                                  </h4>

                                  {getHubsByDistrict(beach.district).map(
                                    (hub, idx) => {
                                      const hubSearchTerm = hub.name
                                        .toLowerCase()
                                        .split(" ")[0];
                                      const hubCoords = TRANSPORT_HUBS.find(
                                        (h) =>
                                          h.name
                                            .toLowerCase()
                                            .includes(hubSearchTerm),
                                      );
                                      const distFromHub = hubCoords
                                        ? calculateDistance(
                                          beach.lat,
                                          beach.lon,
                                          hubCoords.lat,
                                          hubCoords.lon,
                                        )
                                        : "N/A";

                                      return (
                                        <div
                                          key={idx}
                                          style={{
                                            padding: "12px",
                                            background: "#f8fafc",
                                            marginBottom: "12px",
                                            borderRadius: "10px",
                                            border: "1px solid #f1f5f9",
                                          }}
                                        >
                                          <div
                                            style={{
                                              display: "flex",
                                              justifyContent: "space-between",
                                              alignItems: "flex-start",
                                            }}
                                          >
                                            <div
                                              style={{
                                                display: "flex",
                                                gap: "10px",
                                              }}
                                            >
                                              <div
                                                style={{ fontSize: "1.5rem" }}
                                              >
                                                {hubCoords?.type === "airport"
                                                  ? "✈️"
                                                  : "🚂"}
                                              </div>
                                              <div>
                                                <div
                                                  style={{
                                                    fontWeight: "700",
                                                    color: "#1e293b",
                                                    fontSize: "0.85rem",
                                                  }}
                                                >
                                                  {hub.name}
                                                </div>
                                                <div
                                                  style={{
                                                    color: "#64748b",
                                                    fontSize: "0.75rem",
                                                    marginTop: "2px",
                                                  }}
                                                >
                                                  {distFromHub} km •{" "}
                                                  {hub.suggestion}
                                                </div>
                                              </div>
                                            </div>
                                            <div style={{ textAlign: "right" }}>
                                              <div
                                                style={{
                                                  fontWeight: "800",
                                                  color: "#0ea5e9",
                                                  fontSize: "0.9rem",
                                                }}
                                              >
                                                {hub.time}
                                              </div>
                                              <div
                                                style={{
                                                  color: "#94a3b8",
                                                  fontSize: "0.7rem",
                                                }}
                                              >
                                                est. travel
                                              </div>
                                            </div>
                                          </div>

                                          <div
                                            style={{
                                              display: "flex",
                                              gap: "8px",
                                              marginTop: "12px",
                                            }}
                                          >
                                            <button
                                              onClick={() =>
                                                window.open(
                                                  `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${hubCoords.lat},${hubCoords.lon};${beach.lat},${beach.lon}`,
                                                  "_blank",
                                                )
                                              }
                                              style={{
                                                flex: 1,
                                                padding: "8px",
                                                borderRadius: "8px",
                                                border: "none",
                                                background: "#0ea5e9",
                                                color: "white",
                                                fontSize: "0.75rem",
                                                fontWeight: "bold",
                                                cursor: "pointer",
                                              }}
                                            >
                                              🚗 Directions
                                            </button>
                                            <button
                                              onClick={() =>
                                                window.open(
                                                  `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${hubCoords.lat},${hubCoords.lon};${beach.lat},${beach.lon}`,
                                                  "_blank",
                                                )
                                              }
                                              style={{
                                                flex: 1,
                                                padding: "8px",
                                                borderRadius: "8px",
                                                border: "1px solid #e2e8f0",
                                                background: "white",
                                                color: "#64748b",
                                                fontSize: "0.75rem",
                                                fontWeight: "bold",
                                                cursor: "pointer",
                                              }}
                                            >
                                              🚶 Walk
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    },
                                  )}

                                  <div
                                    style={{
                                      borderTop: "1px solid #f1f5f9",
                                      paddingTop: "15px",
                                      marginTop: "5px",
                                    }}
                                  >
                                    <button
                                      onClick={() =>
                                        calculateMyDistanceFromBeach(beach)
                                      }
                                      style={{
                                        width: "100%",
                                        padding: "12px",
                                        borderRadius: "10px",
                                        border: "none",
                                        color: "white",
                                        background: "#0ea5e9",
                                        cursor: "pointer",
                                        fontSize: "0.85rem",
                                        fontWeight: "bold",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: "8px",
                                        boxShadow:
                                          "0 4px 6px -1px rgba(14, 165, 233, 0.2)",
                                      }}
                                    >
                                      🚗 Get Directions from My Location
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }
      case "map": {
        return (
          <div
            className="tab-content"
            style={{ height: "calc(100vh - 120px)" }}
          >
            <div className="content-header">
              <h1>Interactive Beach Map</h1>
            </div>
            <div
              style={{
                height: "100%",
                borderRadius: "20px",
                overflow: "hidden",
                border: "1px solid #e2e8f0",
              }}
            >
              <KeralaBeachMap />
            </div>
          </div>
        );
      }
      case "market": {
        const handlePreorder = async (listing) => {
          // First prompt for quantity
          const qty = window.prompt(
            `How many kg of ${listing.fishName} would you like? (Available: ${listing.quantity}kg)`,
            "1",
          );
          if (!qty || isNaN(qty) || qty <= 0 || qty > listing.quantity) {
            return alert("Invalid quantity");
          }

          // Get tourist contact and delivery details
          const phone = window.prompt(
            "Enter your phone number (for fisherman to contact you):",
            "",
          );
          if (!phone) {
            return alert("Phone number is required for delivery coordination");
          }

          const hotelName = window.prompt(
            "Enter your hotel name or location:",
            "",
          );
          if (!hotelName) {
            return alert("Hotel/location is required for delivery");
          }

          const deliveryPreference = window.prompt(
            `Delivery preference:\n- Enter preferred time (e.g., 'Tomorrow 10 AM', 'Evening 6 PM')\n- Or type 'PICKUP' for beach pickup`,
            "Tomorrow 10 AM",
          );

          try {
            const username = localStorage.getItem("username") || "tourist_user";
            const preorderData = {
              listingId: listing._id,
              quantity: parseFloat(qty),
              touristName: username,
              touristPhone: phone,
              touristHotel: hotelName,
              deliveryPreference: deliveryPreference || "Flexible",
              status: "pending",
              preorderDate: new Date().toISOString(),
            };

            const response = await axios.post(
              "http://127.0.0.1:8000/api/fish-preorders",
              preorderData,
            );
            if (response.data.success) {
              alert(
                `✅ Preorder placed successfully!\n\n📦 ${qty}kg of ${listing.fishName}\n📞 Fisherman will contact you at: ${phone}\n🏨 Delivery to: ${hotelName}\n⏰ Preference: ${deliveryPreference}`,
              );
            }
          } catch (error) {
            alert("Failed to place preorder. Please try again.");
          }
        };

        // Fish Guide Data - Malayalam + English names
        const fishGuide = [
          {
            english: "Sardine",
            malayalam: "നെയ്മീൻ",
            transliteration: "Neymeen",
            emoji: "🐟",
          },
          {
            english: "Tuna",
            malayalam: "കേര",
            transliteration: "Kera",
            emoji: "🐟",
          },
          {
            english: "Mackerel",
            malayalam: "അയല",
            transliteration: "Ayala",
            emoji: "🐟",
          },
          {
            english: "Seerfish",
            malayalam: "നെയ്മീൻ",
            transliteration: "Neymeen",
            emoji: "🐟",
          },
          {
            english: "Pearl Spot",
            malayalam: "കരിമീൻ",
            transliteration: "Karimeen",
            emoji: "🐟",
          },
          {
            english: "Red Snapper",
            malayalam: "ചെമ്മീൻ",
            transliteration: "Chemmeen",
            emoji: "🦈",
          },
          {
            english: "Prawn",
            malayalam: "ചെമ്മീൻ",
            transliteration: "Chemmeen",
            emoji: "🦐",
          },
          {
            english: "Crab",
            malayalam: "ഞണ്ട്",
            transliteration: "Njandu",
            emoji: "🦀",
          },
          {
            english: "Squid",
            malayalam: "കൂന്തൽ",
            transliteration: "Koonthal",
            emoji: "🦑",
          },
          {
            english: "Anchovy",
            malayalam: "നെത്തോലി",
            transliteration: "Netholi",
            emoji: "🐟",
          },
          {
            english: "Pomfret",
            malayalam: "ആവോലി",
            transliteration: "Aavoli",
            emoji: "🐟",
          },
          {
            english: "King Fish",
            malayalam: "മുട്ടി",
            transliteration: "Mutti",
            emoji: "🐟",
          },
        ];

        // Predefined fish list with images (same as FishermanDashboard)
        const FISH_LIST = [
          {
            id: "seerfish",
            name: "Seerfish (Neymeen)",
            emoji: "🐟",
            image:
              "https://availeverything.com/public/uploads/all/8a0alhLxwbHxTFirFTtnFkircWmoRQbvRV8vNgdh.web",
          },
          {
            id: "sardine",
            name: "Sardine (Mathi)",
            emoji: "🐟",
            image:
              "https://www.anipixels.com/photos/9c21264f-51ab-460a-8341-b4d577ecf5fa-f.jpg",
          },
          {
            id: "mackerel",
            name: "Mackerel (Ayala)",
            emoji: "🐠",
            image:
              "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTFmWZFLB-ZPYAc5EHTJse9o9_KgeqJmukcgw&s",
          },
          {
            id: "prawn",
            name: "Prawn (Chemmeen)",
            emoji: "🦐",
            image:
              "https://upload.wikimedia.org/wikipedia/commons/1/17/Chemmeen_Prawns.JPG",
          },
          {
            id: "tuna",
            name: "Tuna (Choora)",
            emoji: "🐟",
            image:
              "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhFxp1oEdhJtEGlLy1vfPWz48pTuOBQc_0wbsAQXRU-Bv5M8fs343OdEix5-V_GTNVVONXIeDJVrbT-XmKmzGQHnRKS5t2LV1Kyhu7lez63vdfhWVXkiXsin0p2unkiulSODPJaDAtTmwU/s540/0_IMG_20210613_112346.jpg",
          },
          {
            id: "pomfret",
            name: "Pomfret (Avoli)",
            emoji: "🐟",
            image:
              "https://static.freshtohome.com/cdn-cgi/image/width=600/https://static.freshtohome.com/media/catalog/product/b/l/black_pomfret_whole_2.jpg",
          },
          {
            id: "crab",
            name: "Crab (Nandu)",
            emoji: "🦀",
            image:
              "https://5.imimg.com/data5/ANDROID/Default/2025/1/482409168/EQ/VN/NK/87312285/product-jpeg-250x250.jpg",
          },
          {
            id: "squid",
            name: "Squid (Koonthal)",
            emoji: "🦑",
            image:
              "https://www.onlyfreshstore.com/storage/uploads/products/1663853560jrIbrFsb2Osl20847npF.png",
          },
          {
            id: "lobster",
            name: "Lobster",
            emoji: "🦞",
            image:
              "https://5.imimg.com/data5/SELLER/Default/2023/6/317409744/UO/OE/WH/191214086/184d2d0c9bcf2a396bc4b901db52-900-900-500x500.webp",
          },
          {
            id: "shark",
            name: "Shark (Sravu)",
            emoji: "🦈",
            image:
              "https://image.cdn.shpy.in/359659/GeneratedImageOctober152025-12_10AM-1760472687893.png?format=webp",
          },
          {
            id: "karimeen",
            name: "Karimeen (Pearlspot)",
            emoji: "🐟",
            image:
              "https://5.imimg.com/data5/ANDROID/Default/2023/9/347223159/GL/RZ/ZF/35312624/product-jpeg-500x500.jpg",
          },
          {
            id: "sole",
            name: "Sole Fish (Manthal)",
            emoji: "🐟",
            image:
              "https://m.media-amazon.com/images/I/51zDm8JPJBL._AC_UF894,1000_QL80_.jpg",
          },
        ];

        // Get fish info by name (helper function)
        const getFishInfo = (fishName) => {
          const fish = FISH_LIST.find(
            (f) =>
              fishName?.toLowerCase().includes(f.id) ||
              f.id.includes(fishName?.toLowerCase() || ""),
          );
          return (
            fish || {
              id: "default",
              name: fishName || "Fish",
              emoji: "🐟",
              image: null,
            }
          );
        };

        // Filter fish listings by selected beach
        const filteredListings = selectedBeach
          ? fishListings.filter(
            (listing) => listing.beachName === selectedBeach,
          )
          : fishListings;

        return (
          <div className="tab-content">
            <div className="content-header">
              <h1>Fresh Catch Marketplace 🐟</h1>
            </div>

            {/* Beach Filter Section */}
            <div className="beach-filter-section">
              <div className="beach-filter-header">
                <h3>📍 Select Your Beach Location</h3>
                <p>
                  Choose a beach near you to see available fish from local
                  fishermen
                </p>
              </div>
              <div className="beach-filter-controls">
                <select
                  className="beach-select"
                  value={selectedBeach}
                  onChange={(e) => setSelectedBeach(e.target.value)}
                >
                  {beachOptions.map((beach) => (
                    <option key={beach.value} value={beach.value}>
                      {beach.label}
                    </option>
                  ))}
                </select>
                {selectedBeach && (
                  <button
                    className="clear-filter-btn"
                    onClick={() => setSelectedBeach("")}
                  >
                    ✕ Clear Filter
                  </button>
                )}
              </div>
              {!selectedBeach && (
                <p className="filter-hint">
                  ⚠️ Please select a beach to find fish available near you.
                </p>
              )}
              {selectedBeach && filteredListings.length === 0 && (
                <p className="no-listings-warning">
                  😔 No fish available at {selectedBeach} right now. Try
                  selecting a nearby beach or check back later.
                </p>
              )}
            </div>

            {/* Fish Guide Section */}
            <div className="fish-guide-section">
              <div className="fish-guide-header">
                <h2>🐟 Fish Guide - Learn Local Names</h2>
                <p>
                  Know your fish in Malayalam! Use these names when shopping at
                  local markets.
                </p>
              </div>
              <div className="fish-guide-grid">
                {fishGuide.map((fish, index) => (
                  <div key={index} className="fish-guide-card">
                    <span className="fish-emoji">{fish.emoji}</span>
                    <div className="fish-names">
                      <h4>{fish.english}</h4>
                      <p className="malayalam-name">{fish.malayalam}</p>
                      <p className="transliteration">
                        ({fish.transliteration})
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Market Listings */}
            <h3
              style={{
                marginTop: "30px",
                marginBottom: "15px",
                color: "#2c3e50",
              }}
            >
              📋 Available Now {selectedBeach && `at ${selectedBeach}`} (
              {filteredListings.length})
            </h3>
            {loading ? (
              <p>Loading fresh listings...</p>
            ) : (
              <div className="market-grid">
                {filteredListings.length > 0 ? (
                  filteredListings.map((listing, index) => {
                    const fishInfo = getFishInfo(listing.fishName);
                    const outOfStock =
                      Number(listing.quantity || 0) <= 0 ||
                      listing.status === "sold_out";
                    const lowStock =
                      !outOfStock && Number(listing.quantity || 0) < 2;
                    const onOpenOrder = () => {
                      setOrderOpenId(
                        orderOpenId === listing._id ? null : listing._id,
                      );
                      if (orderOpenId !== listing._id) {
                        setOrderQty("");
                        setOrderPhone("");
                        setOrderHotel("");
                        setOrderPref("");
                        setPaymentMethod("cod");
                      }
                    };
                    const doSubmitOrder = async () => {
                      const availableQty = Number(listing.quantity || 0);
                      const qty = parseFloat(orderQty);
                      if (availableQty <= 0 || outOfStock) {
                        alert("Out of Stock");
                        fetchFishListings();
                        return;
                      }
                      if (
                        !qty ||
                        isNaN(qty) ||
                        qty <= 0 ||
                        qty > availableQty
                      ) {
                        alert("Enter valid quantity within available limit");
                        return;
                      }
                      if (!orderPhone || !orderHotel) {
                        alert("Phone and location are required");
                        return;
                      }
                      if (!validatePhoneNumber(orderPhone)) {
                        alert(
                          "Please enter a valid 10-digit phone number (optionally with +)",
                        );
                        return;
                      }
                      try {
                        const username =
                          localStorage.getItem("username") || "tourist_user";
                        const preorderData = {
                          listingId: listing._id,
                          fishName: listing.fishName, // Add fish name
                          pricePerKg: listing.pricePerKg, // Add price
                          quantity: qty,
                          touristName: username,
                          touristPhone: orderPhone,
                          touristHotel: orderHotel,
                          deliveryPreference: orderPref || "Flexible",
                          status: "pending",
                          preorderDate: new Date().toISOString(),
                        };
                        const response = await axios.post(
                          "http://127.0.0.1:8000/api/fish-preorders",
                          preorderData,
                        );
                        if (!response.data?.success) {
                          alert(
                            response.data?.message ||
                            "Failed to place preorder",
                          );
                          fetchFishListings();
                          return;
                        }
                        const updated = response.data?.updatedListing;
                        if (updated) {
                          setFishListings((prev) =>
                            prev.map((l) =>
                              l._id === updated._id
                                ? {
                                  ...l,
                                  quantity: updated.quantity,
                                  status: updated.status,
                                }
                                : l,
                            ),
                          );
                        } else {
                          fetchFishListings();
                        }

                        if (paymentMethod === "cod") {
                          alert("✅ Order placed! Pay cash on delivery.");
                          setOrderOpenId(null);
                          fetchFishOrders();
                        } else {
                          // ── Launch premium Payment Gateway ──
                          const totalAmt = Math.round(
                            qty * parseFloat(listing.pricePerKg || 0),
                          );
                          setPaymentConfig({
                            amount: totalAmt || 499,
                            merchantName: `${listing.fishName} (${qty}kg) from ${listing.fishermanName}`,
                            onSuccess: (payId) => {
                              setShowPayment(false);
                              setOrderOpenId(null);
                              fetchFishListings();
                              fetchFishOrders();
                              alert(
                                `✅ Order Confirmed & Paid!\nPayment ID: ${payId}\nDelivery to: ${orderHotel}`,
                              );
                            },
                          });
                          setShowPayment(true);
                          setOrderOpenId(null);
                        }
                      } catch {
                        alert("Failed to place preorder");
                      }
                    };
                    return (
                      <div key={index} className="market-card">
                        <div className="card-image-container">
                          {fishInfo.image ? (
                            <img
                              src={fishInfo.image}
                              alt={listing.fishName}
                              className="card-image-market"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.style.display = "none";
                                e.target.nextSibling.style.display = "flex";
                              }}
                            />
                          ) : null}
                          <div
                            className="fish-fallback-overlay"
                            style={{
                              display: fishInfo.image ? "none" : "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              justifyContent: "center",
                              height: "200px",
                              background:
                                "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                              borderRadius: "15px 15px 0 0",
                              fontSize: "4rem",
                            }}
                          >
                            <span>{fishInfo.emoji}</span>
                            <span
                              style={{
                                fontSize: "1rem",
                                color: "white",
                                marginTop: "10px",
                              }}
                            >
                              {fishInfo.name}
                            </span>
                          </div>
                          <div className="beach-badge">
                            🏖️ {listing.beachName || "Unknown Beach"}
                          </div>
                        </div>
                        <div className="card-content">
                          <div className="card-title">
                            {fishInfo.name}
                            <span className="card-price">
                              ₹{listing.pricePerKg}/kg
                            </span>
                          </div>
                          <div className="card-details">
                            <span className="detail-item">
                              👤 {listing.fishermanName}
                            </span>
                            <span className="detail-item">
                              ⚖️ {Number(listing.quantity || 0)}kg avail
                            </span>
                          </div>
                          {outOfStock && (
                            <div
                              style={{
                                color: "#dc2626",
                                fontWeight: 600,
                                marginTop: 8,
                              }}
                            >
                              Out of Stock
                            </div>
                          )}
                          {!outOfStock && lowStock && (
                            <div
                              style={{
                                color: "#b45309",
                                fontWeight: 600,
                                marginTop: 8,
                              }}
                            >
                              Only few kg left – order soon!
                            </div>
                          )}
                          <div
                            style={{ display: "flex", gap: 10, marginTop: 10 }}
                          >
                            <button
                              disabled={outOfStock}
                              onClick={onOpenOrder}
                              className="action-btn btn-primary"
                            >
                              {orderOpenId === listing._id
                                ? "Close"
                                : "Order Now"}
                            </button>
                          </div>
                          {orderOpenId === listing._id && !outOfStock && (
                            <div className="order-panel-container">
                              <div className="order-panel-header">
                                <h4>Place Your Order</h4>
                                <span className="stock-hint">
                                  Avail: {listing.quantity}kg
                                </span>
                              </div>

                              <div className="order-panel-grid">
                                <div className="input-group">
                                  <label>
                                    <span className="label-icon">⚖️</span>{" "}
                                    Quantity (kg)
                                  </label>
                                  <input
                                    type="number"
                                    step="0.1"
                                    min="0.1"
                                    max={Number(listing.quantity || 0)}
                                    value={orderQty}
                                    onChange={(e) =>
                                      setOrderQty(e.target.value)
                                    }
                                    placeholder="How many kg?"
                                  />
                                </div>

                                <div className="input-group">
                                  <label>
                                    <span className="label-icon">📞</span> Phone
                                    Number
                                  </label>
                                  <input
                                    type="tel"
                                    value={orderPhone}
                                    onChange={(e) =>
                                      setOrderPhone(e.target.value)
                                    }
                                    placeholder="+91 XXXXX XXXXX"
                                    style={{
                                      borderColor:
                                        orderPhone &&
                                          !validatePhoneNumber(orderPhone)
                                          ? "#ef4444"
                                          : "",
                                    }}
                                  />
                                </div>

                                <div className="input-group">
                                  <label>
                                    <span className="label-icon">🏨</span> Hotel
                                    / Delivery Point
                                  </label>
                                  <input
                                    type="text"
                                    value={orderHotel}
                                    onChange={(e) =>
                                      setOrderHotel(e.target.value)
                                    }
                                    placeholder="Where to deliver?"
                                  />
                                </div>

                                <div className="input-group">
                                  <label>
                                    <span className="label-icon">🕒</span>{" "}
                                    Preference
                                  </label>
                                  <input
                                    type="text"
                                    value={orderPref}
                                    onChange={(e) =>
                                      setOrderPref(e.target.value)
                                    }
                                    placeholder="e.g. Tomorrow 10AM"
                                  />
                                </div>

                                <div className="input-group full-width">
                                  <label>
                                    <span className="label-icon">💳</span>{" "}
                                    Payment Method
                                  </label>
                                  <select
                                    value={paymentMethod}
                                    onChange={(e) =>
                                      setPaymentMethod(e.target.value)
                                    }
                                  >
                                    <option value="cod">
                                      💵 Cash on Delivery (Pay to Fisherman)
                                    </option>
                                    <option value="upi">
                                      💳 Fast UPI Payment (GPay/PhonePe)
                                    </option>
                                  </select>
                                </div>
                              </div>

                              <div className="order-summary-box">
                                <div className="summary-row">
                                  <span>Price per kg</span>
                                  <span>₹{listing.pricePerKg}</span>
                                </div>
                                <div className="summary-row total">
                                  <span>Total Amount</span>
                                  <span>
                                    ₹
                                    {Math.round(
                                      (parseFloat(orderQty) || 0) *
                                      (parseFloat(listing.pricePerKg) || 0),
                                    )}
                                  </span>
                                </div>
                              </div>

                              <button
                                onClick={doSubmitOrder}
                                className={`confirm-order-btn ${paymentMethod === "upi" ? "upi-gradient" : ""}`}
                              >
                                {paymentMethod === "upi"
                                  ? "💳 Pay & Confirm Order"
                                  : "✅ Place Order (Pay on Delivery)"}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p
                    style={{
                      gridColumn: "1/-1",
                      textAlign: "center",
                      padding: "40px",
                      background: "white",
                      borderRadius: "20px",
                    }}
                  >
                    No fresh fish available at the moment.
                  </p>
                )}
              </div>
            )}
            {/* Your Fish Orders Display */}
            <div className="bookings-section">
              <h2>🛒 Your Fish Orders</h2>
              {fishOrders.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "40px",
                    background: "#f8fafc",
                    borderRadius: "20px",
                  }}
                >
                  <p style={{ color: "#64748b" }}>
                    No orders yet. Catch the freshest fish today!
                  </p>
                </div>
              ) : (
                <div className="bookings-grid">
                  {fishOrders.map((o) => (
                    <div
                      key={o._id}
                      className="booking-card"
                      style={{ position: "relative" }}
                    >
                      <div className="booking-card-header">
                        <h3>{o.fishName || "Fresh Fish"}</h3>
                        <span
                          className={`booking-status status-label-${o.status?.toLowerCase() || "pending"}`}
                        >
                          {o.status || "Ordered"}
                        </span>
                      </div>

                      <div className="booking-card-body">
                        <div className="booking-info-item">
                          <span className="booking-info-label">Quantity</span>
                          <span className="booking-info-value">
                            {o.quantity} kg
                          </span>
                        </div>
                        <div className="booking-info-item">
                          <span className="booking-info-label">Fisherman</span>
                          <span className="booking-info-value">
                            👤 {o.fishermanName || "Local Fisherman"}
                          </span>
                        </div>
                        <div className="booking-info-item">
                          <span className="booking-info-label">Beach</span>
                          <span className="booking-info-value">
                            🏖️ {o.beachName || "Kerala Coast"}
                          </span>
                        </div>
                        <div className="booking-info-item">
                          <span className="booking-info-label">
                            Delivery To
                          </span>
                          <span className="booking-info-value">
                            🏨 {o.touristHotel}
                          </span>
                        </div>
                        <div className="booking-info-item">
                          <span className="booking-info-label">Preference</span>
                          <span className="booking-info-value">
                            🕒 {o.deliveryPreference}
                          </span>
                        </div>
                        {/* Order Progress Tracker */}
                        <div
                          className="order-tracking-stepper"
                          style={{
                            marginTop: "20px",
                            padding: "15px 0",
                            borderTop: "1px solid #f1f5f9",
                          }}
                        >
                          <p
                            style={{
                              margin: "0 0 10px 0",
                              fontSize: "0.8rem",
                              fontWeight: "bold",
                              color: "#64748b",
                            }}
                          >
                            TRACKING STATUS:
                          </p>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              position: "relative",
                            }}
                          >
                            <div
                              style={{
                                position: "absolute",
                                top: "10px",
                                left: "10%",
                                right: "10%",
                                height: "2px",
                                background: "#e2e8f0",
                                zIndex: 0,
                              }}
                            >
                              <div
                                style={{
                                  width:
                                    o.status === "completed"
                                      ? "100%"
                                      : o.status === "accepted"
                                        ? "50%"
                                        : "0%",
                                  height: "100%",
                                  background: "#3b82f6",
                                  transition: "width 0.5s ease",
                                }}
                              ></div>
                            </div>
                            {["Ordered", "Preparing", "Delivered"].map(
                              (label, idx) => {
                                const isActive =
                                  idx === 0 ||
                                  (idx === 1 &&
                                    (o.status === "accepted" ||
                                      o.status === "completed")) ||
                                  (idx === 2 && o.status === "completed");
                                return (
                                  <div
                                    key={label}
                                    style={{
                                      zIndex: 1,
                                      textAlign: "center",
                                      width: "33%",
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: "20px",
                                        height: "20px",
                                        borderRadius: "50%",
                                        background: isActive
                                          ? "#3b82f6"
                                          : "#e2e8f0",
                                        margin: "0 auto 5px",
                                        border: "3px solid white",
                                        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                                      }}
                                    ></div>
                                    <span
                                      style={{
                                        fontSize: "0.65rem",
                                        fontWeight: isActive ? "700" : "400",
                                        color: isActive ? "#1e293b" : "#94a3b8",
                                      }}
                                    >
                                      {label}
                                    </span>
                                  </div>
                                );
                              },
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="booking-card-footer">
                        <span className="booking-id">
                          ID: {o._id.slice(-6).toUpperCase()}
                        </span>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "15px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "flex-start",
                            }}
                          >
                            <span className="booking-price">
                              ₹
                              {Math.round(o.quantity * (o.pricePerKg || 0)) ||
                                "---"}
                            </span>
                            {o.paymentStatus === "refunded" && (
                              <span
                                className="refund-badge"
                                style={{
                                  fontSize: "0.65rem",
                                  color: "#16a34a",
                                  fontWeight: "bold",
                                  background: "#dcfce7",
                                  padding: "2px 8px",
                                  borderRadius: "4px",
                                  marginTop: "4px",
                                }}
                              >
                                RefID: {o.refundId}
                              </span>
                            )}
                          </div>
                          {o.status !== "cancelled" && (
                            <button
                              className="cancel-booking-btn"
                              onClick={() => handleCancelBooking(o._id, "fish")}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }
      case "activities": {
        // Water activities data for each beach
        const beachActivities = [
          {
            beach: "Kovalam Beach",
            region: "Trivandrum",
            activities: [
              {
                name: "Surfing",
                icon: "🏄",
                price: "₹500-1500",
                timing: "6AM-6PM",
                rating: "⭐4.5",
              },
              {
                name: "Parasailing",
                icon: "🪂",
                price: "₹800-1200",
                timing: "7AM-5PM",
                rating: "⭐4.8",
              },
              {
                name: "Jet Ski",
                icon: "🚤",
                price: "₹600-1000",
                timing: "8AM-6PM",
                rating: "⭐4.6",
              },
              {
                name: "Kayaking",
                icon: "🛶",
                price: "₹300-500",
                timing: "6AM-6PM",
                rating: "⭐4.4",
              },
              {
                name: "Snorkeling",
                icon: "🤿",
                price: "₹400-800",
                timing: "7AM-5PM",
                rating: "⭐4.3",
              },
              {
                name: "Swimming",
                icon: "🏊",
                price: "Free",
                timing: "5AM-7PM",
                rating: "⭐4.7",
              },
            ],
          },
          {
            beach: "Varkala Beach",
            region: "Trivandrum",
            activities: [
              {
                name: "Surfing",
                icon: "🏄",
                price: "₹500-1500",
                timing: "6AM-6PM",
                rating: "⭐4.7",
              },
              {
                name: "Paragliding",
                icon: "🪂",
                price: "₹1500-2500",
                timing: "7AM-5PM",
                rating: "⭐4.9",
              },
              {
                name: "Yoga on Beach",
                icon: "🧘",
                price: "₹200-500",
                timing: "6AM-8AM",
                rating: "⭐4.8",
              },
              {
                name: "Ayurveda Massage",
                icon: "💆",
                price: "₹1000-3000",
                timing: "9AM-7PM",
                rating: "⭐4.9",
              },
              {
                name: "Swimming",
                icon: "🏊",
                price: "Free",
                timing: "5AM-7PM",
                rating: "⭐4.5",
              },
            ],
          },
          {
            beach: "Poovar Beach",
            region: "Trivandrum",
            activities: [
              {
                name: "Backwater Cruise",
                icon: "🚢",
                price: "₹500-1500",
                timing: "7AM-6PM",
                rating: "⭐4.8",
              },
              {
                name: "Kayaking",
                icon: "🛶",
                price: "₹300-600",
                timing: "6AM-6PM",
                rating: "⭐4.6",
              },
              {
                name: "Fishing",
                icon: "🎣",
                price: "₹200-500",
                timing: "5AM-10AM",
                rating: "⭐4.4",
              },
              {
                name: "Boat Ride",
                icon: "⛵",
                price: "₹300-800",
                timing: "7AM-6PM",
                rating: "⭐4.7",
              },
            ],
          },
          {
            beach: "Marari Beach",
            region: "Alappuzha",
            activities: [
              {
                name: "Ayurveda Treatment",
                icon: "💆",
                price: "₹1500-5000",
                timing: "8AM-8PM",
                rating: "⭐5.0",
              },
              {
                name: "Village Tour",
                icon: "🏠",
                price: "₹300-600",
                timing: "8AM-5PM",
                rating: "⭐4.6",
              },
              {
                name: "Kerala Cooking Class",
                icon: "🍳",
                price: "₹500-1000",
                timing: "10AM-2PM",
                rating: "⭐4.8",
              },
              {
                name: "Swimming",
                icon: "🏊",
                price: "Free",
                timing: "5AM-7PM",
                rating: "⭐4.5",
              },
            ],
          },
          {
            beach: "Alleppey Beach",
            region: "Alappuzha",
            activities: [
              {
                name: "Houseboat Stay",
                icon: "🛥️",
                price: "₹8000-25000",
                timing: "Overnight",
                rating: "⭐4.9",
              },
              {
                name: "Shikara Ride",
                icon: "🚣",
                price: "₹500-1500",
                timing: "6AM-6PM",
                rating: "⭐4.7",
              },
              {
                name: "Canoeing",
                icon: "🛶",
                price: "₹200-500",
                timing: "6AM-6PM",
                rating: "⭐4.5",
              },
              {
                name: "Coir Making",
                icon: "🧵",
                price: "₹100-200",
                timing: "9AM-5PM",
                rating: "⭐4.3",
              },
            ],
          },
          {
            beach: "Fort Kochi Beach",
            region: "Kochi",
            activities: [
              {
                name: "Dolphin Watching",
                icon: "🐬",
                price: "₹300-600",
                timing: "6AM-9AM",
                rating: "⭐4.6",
              },
              {
                name: "Chinese Fishing Net",
                icon: "🎣",
                price: "₹50-100",
                timing: "6AM-6PM",
                rating: "⭐4.4",
              },
              {
                name: "Heritage Walk",
                icon: "🚶",
                price: "₹200-500",
                timing: "6AM-6PM",
                rating: "⭐4.7",
              },
              {
                name: "Kathakali Show",
                icon: "🎭",
                price: "₹200-500",
                timing: "6PM-8PM",
                rating: "⭐4.8",
              },
            ],
          },
          {
            beach: "Cherai Beach",
            region: "Kochi",
            activities: [
              {
                name: "Swimming",
                icon: "🏊",
                price: "Free",
                timing: "5AM-7PM",
                rating: "⭐4.6",
              },
              {
                name: "Jet Ski",
                icon: "🚤",
                price: "₹500-800",
                timing: "8AM-6PM",
                rating: "⭐4.5",
              },
              {
                name: "Speed Boat",
                icon: "🚤",
                price: "₹400-800",
                timing: "7AM-6PM",
                rating: "⭐4.4",
              },
              {
                name: "Beach Volleyball",
                icon: "🏐",
                price: "Free",
                timing: "4PM-7PM",
                rating: "⭐4.3",
              },
            ],
          },
          {
            beach: "Kappad Beach",
            region: "Kozhikode",
            activities: [
              {
                name: "Surfing",
                icon: "🏄",
                price: "₹400-1000",
                timing: "6AM-6PM",
                rating: "⭐4.5",
              },
              {
                name: "Boat Ride",
                icon: "⛵",
                price: "₹200-500",
                timing: "7AM-6PM",
                rating: "⭐4.4",
              },
              {
                name: "Historical Tour",
                icon: "🏛️",
                price: "₹100-300",
                timing: "9AM-5PM",
                rating: "⭐4.6",
              },
              {
                name: "Swimming",
                icon: "🏊",
                price: "Free",
                timing: "5AM-7PM",
                rating: "⭐4.5",
              },
            ],
          },
          {
            beach: "Muzhappilangad Beach",
            region: "Kannur",
            activities: [
              {
                name: "Drive-in Beach",
                icon: "🚗",
                price: "₹50",
                timing: "6AM-6PM",
                rating: "⭐4.9",
              },
              {
                name: "Parasailing",
                icon: "🪂",
                price: "₹600-1000",
                timing: "7AM-5PM",
                rating: "⭐4.6",
              },
              {
                name: "Surfing",
                icon: "🏄",
                price: "₹400-800",
                timing: "6AM-6PM",
                rating: "⭐4.7",
              },
              {
                name: "Beach Camping",
                icon: "⛺",
                price: "₹500-1500",
                timing: "Overnight",
                rating: "⭐4.5",
              },
            ],
          },
          {
            beach: "Bekal Beach",
            region: "Kasargod",
            activities: [
              {
                name: "Fort Visit",
                icon: "🏰",
                price: "₹25-50",
                timing: "8AM-6PM",
                rating: "⭐4.8",
              },
              {
                name: "Boat Ride",
                icon: "⛵",
                price: "₹200-400",
                timing: "7AM-6PM",
                rating: "⭐4.5",
              },
              {
                name: "Yoga & Meditation",
                icon: "🧘",
                price: "₹200-500",
                timing: "6AM-8AM",
                rating: "⭐4.7",
              },
              {
                name: "Swimming",
                icon: "🏊",
                price: "Free",
                timing: "5AM-7PM",
                rating: "⭐4.4",
              },
            ],
          },
          {
            beach: "Kollam Beach",
            region: "Kollam",
            activities: [
              {
                name: "Backwater Cruise",
                icon: "🚢",
                price: "₹400-1000",
                timing: "7AM-6PM",
                rating: "⭐4.6",
              },
              {
                name: "Fishing",
                icon: "🎣",
                price: "₹150-400",
                timing: "5AM-10AM",
                rating: "⭐4.4",
              },
              {
                name: "Lighthouse Visit",
                icon: "🗼",
                price: "₹20-50",
                timing: "9AM-5PM",
                rating: "⭐4.5",
              },
              {
                name: "Beach Walk",
                icon: "🚶",
                price: "Free",
                timing: "5AM-7PM",
                rating: "⭐4.7",
              },
            ],
          },
          {
            beach: "Kannur Beach",
            region: "Kannur",
            activities: [
              {
                name: "Theyyam Performance",
                icon: "🎭",
                price: "₹100-500",
                timing: "Seasonal",
                rating: "⭐4.9",
              },
              {
                name: "Surfing",
                icon: "🏄",
                price: "₹400-800",
                timing: "6AM-6PM",
                rating: "⭐4.6",
              },
              {
                name: "Handloom Tour",
                icon: "🧵",
                price: "₹50-200",
                timing: "9AM-5PM",
                rating: "⭐4.4",
              },
              {
                name: "Beach Yoga",
                icon: "🧘",
                price: "₹100-300",
                timing: "6AM-8AM",
                rating: "⭐4.5",
              },
            ],
          },
        ];

        return (
          <div className="tab-content">
            <div className="content-header">
              <h1>Water Activities & Experiences 🏄</h1>
              <p>Discover exciting activities at Kerala's beautiful beaches</p>
            </div>

            {/* Simple Booking Cards */}
            <div className="market-grid" style={{ marginBottom: 20 }}>
              {activities.map((act) => (
                <div key={act._id} className="market-card">
                  <div className="card-image-container">
                    {act.image ? (
                      <img
                        src={act.image}
                        alt={act.name}
                        className="card-image-market"
                      />
                    ) : (
                      <div
                        className="fish-fallback-overlay"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          height: "200px",
                          background:
                            "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
                          borderRadius: "15px 15px 0 0",
                          fontSize: "3rem",
                          color: "white",
                        }}
                      >
                        🏄
                      </div>
                    )}
                    <div className="beach-badge">
                      🏖️ {act.location || "Kerala"}
                    </div>
                  </div>
                  <div className="card-content">
                    <div className="card-title">
                      {act.name}
                      <span className="card-price">₹{act.price}</span>
                    </div>
                    <div className="card-details">
                      <span className="detail-item">
                        ⏱️ {act.duration || "15 min"}
                      </span>
                      <span className="detail-item">
                        {act.available ? "Available" : "Unavailable"}
                      </span>
                    </div>
                    <button
                      className="action-btn btn-primary"
                      disabled={!act.available}
                      onClick={() => openActivityForm(act)}
                    >
                      Book Now
                    </button>
                    {activityFormOpenId === act._id && (
                      <div className="order-panel-container">
                        <div className="order-panel-header">
                          <h4>Confirm Activity Booking</h4>
                        </div>

                        <div className="order-panel-grid">
                          <div className="input-group">
                            <label>
                              <span className="label-icon">👤</span> Tourist
                              Name
                            </label>
                            <input
                              type="text"
                              value={activityForm.touristName}
                              onChange={(e) =>
                                setActivityForm({
                                  ...activityForm,
                                  touristName: e.target.value,
                                })
                              }
                              placeholder="Your Name"
                            />
                          </div>

                          <div className="input-group">
                            <label>
                              <span className="label-icon">📞</span> Phone
                              Number
                            </label>
                            <input
                              type="tel"
                              value={activityForm.phone}
                              onChange={(e) =>
                                setActivityForm({
                                  ...activityForm,
                                  phone: e.target.value,
                                })
                              }
                              placeholder="+91 XXXXX XXXXX"
                              style={{
                                borderColor:
                                  activityForm.phone &&
                                    !validatePhoneNumber(activityForm.phone)
                                    ? "#ef4444"
                                    : "",
                              }}
                            />
                          </div>

                          <div className="input-group">
                            <label>
                              <span className="label-icon">🏄</span> Activity
                            </label>
                            <input
                              type="text"
                              value={activityForm.activityName}
                              readOnly
                              style={{
                                background: "#f1f5f9",
                                cursor: "not-allowed",
                              }}
                            />
                          </div>

                          <div className="input-group">
                            <label>
                              <span className="label-icon">📍</span> Preferred
                              Location
                            </label>
                            <input
                              type="text"
                              value={activityForm.location}
                              onChange={(e) =>
                                setActivityForm({
                                  ...activityForm,
                                  location: e.target.value,
                                })
                              }
                              placeholder="e.g. Near Lighthouse"
                            />
                          </div>

                          <div className="input-group">
                            <label>
                              <span className="label-icon">📅</span> Select Date
                            </label>
                            <input
                              type="date"
                              value={activityForm.date}
                              onChange={(e) =>
                                setActivityForm({
                                  ...activityForm,
                                  date: e.target.value,
                                })
                              }
                              min={getTodayDate()}
                            />
                          </div>

                          <div className="input-group">
                            <label>
                              <span className="label-icon">👥</span> Number of
                              People
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={activityForm.peopleCount}
                              onChange={(e) =>
                                setActivityForm({
                                  ...activityForm,
                                  peopleCount: Number(e.target.value),
                                })
                              }
                            />
                          </div>

                          <div className="input-group full-width">
                            <label>
                              <span className="label-icon">💳</span> Payment
                              Method
                            </label>
                            <div className="payment-method-toggle">
                              <button
                                className={`toggle-btn ${activityForm.paymentMethod === "upi" ? "active" : ""}`}
                                onClick={() =>
                                  setActivityForm({
                                    ...activityForm,
                                    paymentMethod: "upi",
                                  })
                                }
                              >
                                💳 Online (UPI)
                              </button>
                              <button
                                className={`toggle-btn ${activityForm.paymentMethod === "cod" ? "active" : ""}`}
                                onClick={() =>
                                  setActivityForm({
                                    ...activityForm,
                                    paymentMethod: "cod",
                                  })
                                }
                              >
                                💵 Pay at Venue
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="order-summary-box">
                          <div className="summary-row">
                            <span>Price per person</span>
                            <span>₹{act.price}</span>
                          </div>
                          <div className="summary-row total">
                            <span>Total Amount</span>
                            <span>₹{act.price * activityForm.peopleCount}</span>
                          </div>
                        </div>

                        <button
                          onClick={submitActivityBooking}
                          className={`confirm-order-btn ${activityForm.paymentMethod === "upi" ? "upi-gradient" : ""}`}
                        >
                          {activityForm.paymentMethod === "upi"
                            ? "💳 Pay & Confirm Booking"
                            : "✅ Confirm Booking"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {/* Existing Activities Display */}
            <div className="bookings-section">
              <h2>🎟️ Your Activity Bookings</h2>
              {activityBookings.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "40px",
                    background: "#f8fafc",
                    borderRadius: "20px",
                  }}
                >
                  <p style={{ color: "#64748b" }}>
                    No bookings yet. Start your adventure today!
                  </p>
                </div>
              ) : (
                <div className="bookings-grid">
                  {activityBookings.map((b) => (
                    <div
                      key={b._id}
                      className="booking-card activity"
                      style={{ position: "relative" }}
                    >
                      <div className="booking-card-header">
                        <h3>{b.activityName}</h3>
                        <span
                          className={`booking-status status-label-${b.status?.toLowerCase() || "pending"}`}
                        >
                          {b.status || "Pending"}
                        </span>
                      </div>

                      <div className="booking-card-body">
                        <div className="booking-info-item">
                          <span className="booking-info-label">Guest</span>
                          <span className="booking-info-value">
                            {b.touristName}
                          </span>
                        </div>
                        <div className="booking-info-item">
                          <span className="booking-info-label">Contact</span>
                          <span className="booking-info-value">{b.phone}</span>
                        </div>
                        <div className="booking-info-item">
                          <span className="booking-info-label">Date</span>
                          <span className="booking-info-value">
                            📅 {b.date}
                          </span>
                        </div>
                        <div className="booking-info-item">
                          <span className="booking-info-label">People</span>
                          <span className="booking-info-value">
                            👥 {b.peopleCount} Pax
                          </span>
                        </div>
                        {/* Activity Progress Tracker */}
                        <div
                          className="order-tracking-stepper"
                          style={{
                            marginTop: "20px",
                            padding: "15px 0",
                            borderTop: "1px solid #f1f5f9",
                          }}
                        >
                          <p
                            style={{
                              margin: "0 0 10px 0",
                              fontSize: "0.8rem",
                              fontWeight: "bold",
                              color: "#64748b",
                            }}
                          >
                            ACTIVITY STATUS:
                          </p>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              position: "relative",
                            }}
                          >
                            <div
                              style={{
                                position: "absolute",
                                top: "10px",
                                left: "10%",
                                right: "10%",
                                height: "2px",
                                background: "#e2e8f0",
                                zIndex: 0,
                              }}
                            >
                              <div
                                style={{
                                  width:
                                    b.status === "completed"
                                      ? "100%"
                                      : b.status === "confirmed"
                                        ? "50%"
                                        : "0%",
                                  height: "100%",
                                  background: "#10b981",
                                  transition: "width 0.5s ease",
                                }}
                              ></div>
                            </div>
                            {["Booked", "Approved", "Finished"].map(
                              (label, idx) => {
                                const isActive =
                                  idx === 0 ||
                                  (idx === 1 &&
                                    (b.status === "confirmed" ||
                                      b.status === "completed")) ||
                                  (idx === 2 && b.status === "completed");
                                return (
                                  <div
                                    key={label}
                                    style={{
                                      zIndex: 1,
                                      textAlign: "center",
                                      width: "33%",
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: "20px",
                                        height: "20px",
                                        borderRadius: "50%",
                                        background: isActive
                                          ? "#10b981"
                                          : "#e2e8f0",
                                        margin: "0 auto 5px",
                                        border: "3px solid white",
                                        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                                      }}
                                    ></div>
                                    <span
                                      style={{
                                        fontSize: "0.65rem",
                                        fontWeight: isActive ? "700" : "400",
                                        color: isActive ? "#1e293b" : "#94a3b8",
                                      }}
                                    >
                                      {label}
                                    </span>
                                  </div>
                                );
                              },
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="booking-card-footer">
                        <span className="booking-id">
                          ID: {b._id.slice(-6).toUpperCase()}
                        </span>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "15px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "flex-start",
                            }}
                          >
                            <span className="booking-price">
                              ₹
                              {activities.find((a) => a.name === b.activityName)
                                ?.price * b.peopleCount || "---"}
                            </span>
                            {b.paymentStatus === "refunded" && (
                              <span
                                className="refund-badge"
                                style={{
                                  fontSize: "0.65rem",
                                  color: "#16a34a",
                                  fontWeight: "bold",
                                  background: "#dcfce7",
                                  padding: "2px 8px",
                                  borderRadius: "4px",
                                  marginTop: "4px",
                                }}
                              >
                                RefID: {b.refundId}
                              </span>
                            )}
                          </div>
                          {b.status !== "cancelled" && (
                            <button
                              className="cancel-booking-btn"
                              onClick={() =>
                                handleCancelBooking(b._id, "activity")
                              }
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="activities-container">
              {beachActivities.map((beach, index) => (
                <div key={index} className="beach-activities-card">
                  <div className="beach-header">
                    <h3>🏖️ {beach.beach}</h3>
                    <span className="region-tag">{beach.region}</span>
                  </div>
                  <div className="activities-grid">
                    {beach.activities.map((activity, idx) => (
                      <div key={idx} className="activity-item">
                        <span className="activity-icon">{activity.icon}</span>
                        <div className="activity-info">
                          <h4>{activity.name}</h4>
                          <div className="activity-details">
                            <span className="price">{activity.price}</span>
                            <span className="timing">🕐 {activity.timing}</span>
                            <span className="rating">{activity.rating}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      }
      case "incidents": {
        const incidentCategories = [
          { id: "strong_currents", label: "Strong Currents", icon: "🌊" },
          { id: "jellyfish", label: "Jellyfish", icon: "🪼" },
          { id: "storm", label: "Storm/Weather", icon: "⛈️" },
          { id: "pollution", label: "Pollution", icon: "🛢️" },
          { id: "waste", label: "Beach Waste", icon: "🗑️" },
          { id: "other", label: "Other Hazard", icon: "🚨" },
        ];

        return (
          <div className="tab-content">
            <div className="content-header">
              <h1>Coastal Watch 🚨</h1>
              <p>
                Help keep our beaches safe by reporting hazards and incidents in
                real-time.
              </p>
            </div>

            <div className="incidents-container">
              {/* Report Form Card */}
              <div className="report-form-card">
                <h3>
                  <span>🚩</span> Submit New Report
                </h3>

                <div className="input-group" style={{ marginBottom: 20 }}>
                  <label>Select Category</label>
                  <div className="category-grid">
                    {incidentCategories.map((cat) => (
                      <div
                        key={cat.id}
                        className={`category-pill ${incidentForm.category === cat.id ? "active" : ""}`}
                        onClick={() =>
                          setIncidentForm({ ...incidentForm, category: cat.id })
                        }
                      >
                        <span className="category-icon-small">{cat.icon}</span>
                        <span>{cat.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="input-group">
                  <label>Evidence / Photo</label>
                  <div
                    className="photo-upload-zone"
                    onClick={() =>
                      document.getElementById("incidentPhotoInput").click()
                    }
                  >
                    <input
                      id="incidentPhotoInput"
                      type="file"
                      accept="image/*"
                      onChange={onIncidentPhoto}
                      style={{ display: "none" }}
                    />
                    {incidentForm.photoData ? (
                      <div className="photo-preview-box">
                        <img
                          src={incidentForm.photoData}
                          alt="Incident Preview"
                        />
                      </div>
                    ) : (
                      <>
                        <span className="upload-icon">📸</span>
                        <p
                          style={{
                            margin: 0,
                            fontSize: "0.9rem",
                            color: "#64748b",
                          }}
                        >
                          Click to upload incident photo
                        </p>
                      </>
                    )}
                  </div>
                </div>

                <div className="input-group">
                  <label>Description (What's happening?)</label>
                  <textarea
                    placeholder="Provide more details to help authorities..."
                    value={incidentForm.description}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        description: e.target.value,
                      })
                    }
                    rows={3}
                    style={{ resize: "none" }}
                  />
                </div>

                <div
                  className="order-panel-grid"
                  style={{ marginTop: 15, gridTemplateColumns: "1fr 1fr" }}
                >
                  <div className="input-group">
                    <label>Latitude</label>
                    <input
                      type="text"
                      value={incidentForm.lat}
                      readOnly
                      style={{ background: "#f8fafc" }}
                    />
                  </div>
                  <div className="input-group">
                    <label>Longitude</label>
                    <input
                      type="text"
                      value={incidentForm.lon}
                      readOnly
                      style={{ background: "#f8fafc" }}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                  <button
                    className="action-btn btn-secondary"
                    style={{ flex: 1 }}
                    onClick={useMyLocation}
                  >
                    📍 Get Current GPS
                  </button>
                  <button
                    className="btn-report-now"
                    style={{ flex: 1.5 }}
                    onClick={submitIncident}
                  >
                    🚀 Submit Report
                  </button>
                </div>
              </div>

              {/* My Reports List */}
              <div className="incident-list-card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 20,
                  }}
                >
                  <h3
                    style={{ margin: 0, fontSize: "1.2rem", fontWeight: 800 }}
                  >
                    My Recent Reports
                  </h3>
                  <button
                    className="action-btn btn-secondary"
                    style={{ padding: "8px 16px" }}
                    onClick={fetchMyIncidents}
                  >
                    🔄 Refresh
                  </button>
                </div>

                {myIncidents.length === 0 ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "60px 20px",
                      background: "#f8fafc",
                      borderRadius: "20px",
                      border: "1.5px dashed #e2e8f0",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "3rem",
                        display: "block",
                        marginBottom: "15px",
                      }}
                    >
                      📋
                    </span>
                    <p style={{ margin: 0, color: "#64748b" }}>
                      You haven't reported any incidents yet.
                    </p>
                  </div>
                ) : (
                  <div className="reports-list">
                    {myIncidents.map((inc) => (
                      <div key={inc._id} className="incident-card-item">
                        <div className="incident-header">
                          <span className="incident-category-badge">
                            {incidentCategories.find(
                              (c) => c.id === inc.category,
                            )?.icon || "🚨"}{" "}
                            {inc.category?.replace("_", " ")}
                          </span>
                          <span
                            className={`status-badge status-${inc.status?.toLowerCase() || "reported"}`}
                          >
                            {inc.status || "Reported"}
                          </span>
                        </div>

                        <div className="incident-body">
                          {inc.photoData ? (
                            <img
                              src={inc.photoData}
                              alt="incident"
                              className="incident-thumb"
                            />
                          ) : (
                            <div
                              className="incident-thumb"
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "2rem",
                              }}
                            >
                              📍
                            </div>
                          )}
                          <div className="incident-meta">
                            <div className="incident-location-line">
                              <span>📍</span> {parseFloat(inc.lat).toFixed(4)},{" "}
                              {parseFloat(inc.lon).toFixed(4)}
                            </div>
                            <div
                              className="incident-description"
                              style={{
                                fontStyle: inc.description
                                  ? "normal"
                                  : "italic",
                                color: inc.description ? "#334155" : "#94a3b8",
                              }}
                            >
                              {inc.description || "No description provided."}
                            </div>
                            <div
                              style={{
                                fontSize: "0.7rem",
                                color: "#94a3b8",
                                marginTop: "auto",
                              }}
                            >
                              Report ID: {inc._id.slice(-8).toUpperCase()}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }
      case "profile": {
        return (
          <div
            className="tab-content"
            style={{ animation: "fadeIn 0.5s ease" }}
          >
            <div
              className="profile-card"
              style={{
                background: "white",
                borderRadius: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.05)",
                overflow: "hidden",
                maxWidth: "800px",
                margin: "20px auto",
                border: "1px solid #e2e8f0",
              }}
            >
              <div
                className="profile-header-v2"
                style={{
                  background:
                    "linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)",
                  padding: "50px 30px",
                  textAlign: "center",
                  color: "white",
                }}
              >
                <div
                  className="profile-avatar-v2"
                  style={{
                    width: "120px",
                    height: "120px",
                    background: "white",
                    borderRadius: "50%",
                    margin: "0 auto 20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "4rem",
                    boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
                    border: "5px solid rgba(255,255,255,0.2)",
                  }}
                >
                  🏝️
                </div>
                {isEditingProfile ? (
                  <input
                    style={{
                      fontSize: "1.8rem",
                      width: "80%",
                      textAlign: "center",
                      margin: "15px auto",
                      padding: "10px",
                      borderRadius: "12px",
                      border: "none",
                      background: "rgba(255,255,255,0.2)",
                      color: "white",
                      fontWeight: 800,
                      outline: "none",
                    }}
                    value={profileForm.displayName}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        displayName: e.target.value,
                      })
                    }
                  />
                ) : (
                  <h2
                    style={{
                      margin: "10px 0 5px",
                      fontSize: "2.2rem",
                      fontWeight: 800,
                    }}
                  >
                    {localStorage.getItem("displayName") ||
                      localStorage.getItem("username") ||
                      "Guest Tourist"}
                  </h2>
                )}
                <div
                  style={{
                    display: "inline-block",
                    background: "rgba(255,255,255,0.2)",
                    padding: "6px 18px",
                    borderRadius: "20px",
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "1px",
                  }}
                >
                  Premium Voyager
                </div>
              </div>

              <div className="profile-details-v2" style={{ padding: "40px" }}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                    gap: "30px",
                  }}
                >
                  <div className="profile-info-item">
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.8rem",
                        color: "#64748b",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        marginBottom: "8px",
                      }}
                    >
                      Full Name
                    </label>
                    {isEditingProfile ? (
                      <input
                        style={{
                          fontSize: "1.2rem",
                          color: "#1e293b",
                          fontWeight: 700,
                          background: "white",
                          padding: "15px 20px",
                          borderRadius: "14px",
                          border: "2px solid #0ea5e9",
                          width: "100%",
                          outline: "none",
                        }}
                        value={profileForm.displayName}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            displayName: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <div
                        style={{
                          fontSize: "1.2rem",
                          color: "#1e293b",
                          fontWeight: 700,
                          background: "#f8fafc",
                          padding: "15px 20px",
                          borderRadius: "14px",
                          border: "1px solid #f1f5f9",
                        }}
                      >
                        {localStorage.getItem("displayName") ||
                          localStorage.getItem("username") ||
                          "Not set"}
                      </div>
                    )}
                  </div>
                  <div className="profile-info-item">
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.8rem",
                        color: "#64748b",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        marginBottom: "8px",
                      }}
                    >
                      Contact Phone
                    </label>
                    {isEditingProfile ? (
                      <input
                        style={{
                          fontSize: "1.2rem",
                          color: "#1e293b",
                          fontWeight: 700,
                          background: "white",
                          padding: "15px 20px",
                          borderRadius: "14px",
                          border: "2px solid #0ea5e9",
                          width: "100%",
                          outline: "none",
                        }}
                        value={profileForm.phone}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            phone: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <div
                        style={{
                          fontSize: "1.2rem",
                          color: "#1e293b",
                          fontWeight: 700,
                          background: "#f8fafc",
                          padding: "15px 20px",
                          borderRadius: "14px",
                          border: "1px solid #f1f5f9",
                        }}
                      >
                        {localStorage.getItem("phone") || "Not set"}
                      </div>
                    )}
                  </div>
                  <div className="profile-info-item">
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.8rem",
                        color: "#64748b",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        marginBottom: "8px",
                      }}
                    >
                      Address
                    </label>
                    {isEditingProfile ? (
                      <input
                        style={{
                          fontSize: "1.2rem",
                          color: "#1e293b",
                          fontWeight: 700,
                          background: "white",
                          padding: "15px 20px",
                          borderRadius: "14px",
                          border: "2px solid #0ea5e9",
                          width: "100%",
                          outline: "none",
                        }}
                        value={profileForm.address}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            address: e.target.value,
                          })
                        }
                        placeholder="Enter your address"
                      />
                    ) : (
                      <div
                        style={{
                          fontSize: "1.2rem",
                          color: "#1e293b",
                          fontWeight: 700,
                          background: "#f8fafc",
                          padding: "15px 20px",
                          borderRadius: "14px",
                          border: "1px solid #f1f5f9",
                        }}
                      >
                        {localStorage.getItem("address") || "Not set"}
                      </div>
                    )}
                  </div>
                  <div className="profile-info-item">
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.8rem",
                        color: "#64748b",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        marginBottom: "8px",
                      }}
                    >
                      City / Location
                    </label>
                    {isEditingProfile ? (
                      <input
                        style={{
                          fontSize: "1.2rem",
                          color: "#1e293b",
                          fontWeight: 700,
                          background: "white",
                          padding: "15px 20px",
                          borderRadius: "14px",
                          border: "2px solid #0ea5e9",
                          width: "100%",
                          outline: "none",
                        }}
                        value={profileForm.location}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            location: e.target.value,
                          })
                        }
                        placeholder="Enter your location"
                      />
                    ) : (
                      <div
                        style={{
                          fontSize: "1.2rem",
                          color: "#1e293b",
                          fontWeight: 700,
                          background: "#f8fafc",
                          padding: "15px 20px",
                          borderRadius: "14px",
                          border: "1px solid #f1f5f9",
                        }}
                      >
                        {localStorage.getItem("location") || "Not set"}
                      </div>
                    )}
                  </div>
                  <div className="profile-info-item">
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.8rem",
                        color: "#64748b",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        marginBottom: "8px",
                      }}
                    >
                      Preferred Destination
                    </label>
                    {isEditingProfile ? (
                      <input
                        style={{
                          fontSize: "1.2rem",
                          color: "#1e293b",
                          fontWeight: 700,
                          background: "white",
                          padding: "15px 20px",
                          borderRadius: "14px",
                          border: "2px solid #0ea5e9",
                          width: "100%",
                          outline: "none",
                        }}
                        value={profileForm.preferredLocation}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            preferredLocation: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <div
                        style={{
                          fontSize: "1.2rem",
                          color: "#1e293b",
                          fontWeight: 700,
                          background: "#f8fafc",
                          padding: "15px 20px",
                          borderRadius: "14px",
                          border: "1px solid #f1f5f9",
                        }}
                      >
                        {localStorage.getItem("preferredLocation") ||
                          "Kerala Coast"}
                      </div>
                    )}
                  </div>
                  <div className="profile-info-item">
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.8rem",
                        color: "#64748b",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        marginBottom: "8px",
                      }}
                    >
                      Security Status
                    </label>
                    <div
                      style={{
                        fontSize: "1.2rem",
                        color: "#16a34a",
                        fontWeight: 700,
                        background: "#f0fdf4",
                        padding: "15px 20px",
                        borderRadius: "14px",
                        border: "1px solid #dcfce7",
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                      }}
                    >
                      🛡️ Protected Account
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: "50px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "20px",
                  }}
                >
                  <div style={{ display: "flex", gap: "15px" }}>
                    {isEditingProfile ? (
                      <>
                        <button
                          onClick={async () => {
                            try {
                              const username = localStorage.getItem("username");
                              if (username) {
                                await axios.put(
                                  `http://127.0.0.1:8000/api/users/profile/${username}`,
                                  profileForm,
                                );
                              }
                              localStorage.setItem(
                                "displayName",
                                profileForm.displayName,
                              );
                              localStorage.setItem("phone", profileForm.phone);
                              localStorage.setItem(
                                "address",
                                profileForm.address,
                              );
                              localStorage.setItem(
                                "location",
                                profileForm.location,
                              );
                              localStorage.setItem(
                                "preferredLocation",
                                profileForm.preferredLocation,
                              );
                              setIsEditingProfile(false);
                              alert("Profile details updated successfully!");
                              window.location.reload();
                            } catch (e) {
                              alert("Error updating profile on server.");
                            }
                          }}
                          style={{
                            background: "#10b981",
                            color: "white",
                            border: "none",
                            padding: "15px 35px",
                            borderRadius: "14px",
                            fontWeight: 800,
                            cursor: "pointer",
                            transition: "all 0.3s",
                            boxShadow: "0 10px 20px rgba(16, 185, 129, 0.2)",
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                          }}
                        >
                          💾 Save Changes
                        </button>
                        <button
                          onClick={() => {
                            setProfileForm({
                              displayName:
                                localStorage.getItem("displayName") ||
                                localStorage.getItem("username") ||
                                "",
                              phone: localStorage.getItem("phone") || "",
                              address: localStorage.getItem("address") || "",
                              location: localStorage.getItem("location") || "",
                              preferredLocation:
                                localStorage.getItem("preferredLocation") ||
                                "Kerala Coast",
                            });
                            setIsEditingProfile(false);
                          }}
                          style={{
                            background: "#94a3b8",
                            color: "white",
                            border: "none",
                            padding: "15px 35px",
                            borderRadius: "14px",
                            fontWeight: 800,
                            cursor: "pointer",
                            transition: "all 0.3s",
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                          }}
                        >
                          ✖ Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => setIsEditingProfile(true)}
                          style={{
                            background: "#0ea5e9",
                            color: "white",
                            border: "none",
                            padding: "15px 35px",
                            borderRadius: "14px",
                            fontWeight: 800,
                            cursor: "pointer",
                            transition:
                              "all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
                            boxShadow: "0 10px 20px rgba(14, 165, 233, 0.2)",
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                          }}
                        >
                          ✏️ Edit Profile
                        </button>
                        <button
                          onClick={() => {
                            if (
                              window.confirm(
                                "Do you want to clear your local session?",
                              )
                            ) {
                              localStorage.clear();
                              window.location.href = "/";
                            }
                          }}
                          style={{
                            background: "#ef4444",
                            color: "white",
                            border: "none",
                            padding: "15px 35px",
                            borderRadius: "14px",
                            fontWeight: 800,
                            cursor: "pointer",
                            transition:
                              "all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
                            boxShadow: "0 10px 20px rgba(239, 68, 68, 0.2)",
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                          }}
                        >
                          🚪 Sign Out
                        </button>
                      </>
                    )}
                  </div>
                  <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>
                    Member since: {new Date().toLocaleDateString()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      }
      case "guides": {
        return (
          <div className="tab-content">
            <div className="hero-section small">
              <img src={tourBoat} alt="Tour Boat" className="hero-image" />
              <div className="hero-overlay">
                <h1>Trusted Tour Guides 🚤</h1>
                <p>Experience the sea with local experts</p>
              </div>
            </div>
            <TouristGuideBooking data={data} btn={btn} />
            <div className="bookings-section" style={{ marginTop: "40px" }}>
              <h2>🚤 Your Booked Tours</h2>
              {tourBookings.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "40px",
                    background: "#f8fafc",
                    borderRadius: "20px",
                  }}
                >
                  <p style={{ color: "#64748b" }}>
                    No tours booked yet. Explore the sea with local experts!
                  </p>
                </div>
              ) : (
                <div className="bookings-grid">
                  {tourBookings.map((b) => (
                    <div
                      key={b._id}
                      className="booking-card tour"
                      style={{
                        position: "relative",
                        borderLeft: "5px solid #0ea5e9",
                      }}
                    >
                      <div className="booking-card-header">
                        <h3>{b.tour_type?.replace("_", " ").toUpperCase()}</h3>
                        <span
                          className={`booking-status status-label-${b.status?.toLowerCase() || "pending"}`}
                        >
                          {b.status || "Reserved"}
                        </span>
                      </div>
                      <div className="booking-card-body">
                        <div className="booking-info-item">
                          <span className="booking-info-label">Guide</span>
                          <span className="booking-info-value">
                            👤 {b.guide_name || b.guide_id}
                          </span>
                        </div>
                        <div className="booking-info-item">
                          <span className="booking-info-label">
                            Date & Time
                          </span>
                          <span className="booking-info-value">
                            📅 {b.date} • ⏰ {b.time_slot}
                          </span>
                        </div>
                        <div className="booking-info-item">
                          <span className="booking-info-label">
                            Participants
                          </span>
                          <span className="booking-info-value">
                            👥 {b.participants} persons
                          </span>
                        </div>

                        {/* Tour Progress Tracker */}
                        <div
                          className="order-tracking-stepper"
                          style={{
                            marginTop: "20px",
                            padding: "15px 0",
                            borderTop: "1px solid #f1f5f9",
                          }}
                        >
                          <p
                            style={{
                              margin: "0 0 10px 0",
                              fontSize: "0.8rem",
                              fontWeight: "bold",
                              color: "#64748b",
                            }}
                          >
                            SESSION STATUS:
                          </p>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              position: "relative",
                            }}
                          >
                            <div
                              style={{
                                position: "absolute",
                                top: "10px",
                                left: "10%",
                                right: "10%",
                                height: "2px",
                                background: "#e2e8f0",
                                zIndex: 0,
                              }}
                            >
                              <div
                                style={{
                                  width:
                                    b.status === "completed"
                                      ? "100%"
                                      : b.status === "confirmed"
                                        ? "50%"
                                        : "0%",
                                  height: "100%",
                                  background: "#0ea5e9",
                                  transition: "width 0.5s ease",
                                }}
                              ></div>
                            </div>
                            {["Reserved", "Confirmed", "Completed"].map(
                              (label, idx) => {
                                const isActive =
                                  idx === 0 ||
                                  (idx === 1 &&
                                    (b.status === "confirmed" ||
                                      b.status === "completed")) ||
                                  (idx === 2 && b.status === "completed");
                                return (
                                  <div
                                    key={label}
                                    style={{
                                      zIndex: 1,
                                      textAlign: "center",
                                      width: "33%",
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: "20px",
                                        height: "20px",
                                        borderRadius: "50%",
                                        background: isActive
                                          ? "#0ea5e9"
                                          : "#e2e8f0",
                                        margin: "0 auto 5px",
                                        border: "3px solid white",
                                        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                                      }}
                                    ></div>
                                    <span
                                      style={{
                                        fontSize: "0.65rem",
                                        fontWeight: isActive ? "700" : "400",
                                        color: isActive ? "#1e293b" : "#94a3b8",
                                      }}
                                    >
                                      {label}
                                    </span>
                                  </div>
                                );
                              },
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="booking-card-footer">
                        <span className="booking-id">
                          ID: {b._id.slice(-6).toUpperCase()}
                        </span>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "15px",
                          }}
                        >
                          <span className="booking-price">₹{b.total_cost}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }
      case "resorts": {
        return (
          <div className="tab-content">
            <div className="content-header">
              <h1>Beach Resorts</h1>
              <p>Find and book resorts near your beach location</p>
            </div>
            <div className="beach-filter-section">
              <div className="beach-filter-header">
                <h3>📍 Select Beach</h3>
              </div>
              <div className="beach-filter-controls">
                <select
                  className="beach-select"
                  value={selectedResortBeach}
                  onChange={(e) => setSelectedResortBeach(e.target.value)}
                >
                  {beachOptions.map((beach) => (
                    <option key={beach.value} value={beach.value}>
                      {beach.label}
                    </option>
                  ))}
                </select>
                <button
                  className="action-btn btn-secondary"
                  onClick={fetchResorts}
                >
                  Search
                </button>
              </div>
            </div>
            <div className="market-grid">
              {resorts
                .filter((r) => (r.availableRooms || 0) > 0)
                .map((resort) => (
                  <div key={resort._id} className="market-card">
                    <div className="card-image-container">
                      {resort.image ? (
                        <img
                          src={resort.image}
                          alt={resort.name}
                          className="card-image-market"
                        />
                      ) : (
                        <div
                          className="fish-fallback-overlay"
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            height: "200px",
                            background:
                              "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
                            borderRadius: "15px 15px 0 0",
                            fontSize: "3rem",
                            color: "white",
                          }}
                        >
                          🏨
                        </div>
                      )}
                      <div className="beach-badge">
                        🏖️ {resort.beach || resort.location}
                      </div>
                    </div>
                    <div className="card-content">
                      <div className="card-title">
                        {resort.name}
                        <span className="card-price">
                          ₹{resort.pricePerNight}/night
                        </span>
                      </div>
                      <div className="card-details">
                        <span className="detail-item">
                          ⭐ {resort.rating || 4.5}
                        </span>
                        <span className="detail-item">
                          🛏️ {resort.availableRooms || 1} rooms
                        </span>
                      </div>
                      <button
                        className="action-btn btn-primary"
                        onClick={() => openResortForm(resort)}
                      >
                        Book Now
                      </button>
                      {resortFormOpenId === resort._id && (
                        <div className="order-panel-container">
                          <div className="order-panel-header">
                            <h4>Resort Reservation</h4>
                            <span className="stock-hint">
                              {resort.availableRooms || 0} rooms left
                            </span>
                          </div>

                          <div className="order-panel-grid">
                            <div className="input-group">
                              <label>
                                <span className="label-icon">👤</span> Tourist
                                Name
                              </label>
                              <input
                                type="text"
                                value={resortForm.touristName}
                                onChange={(e) =>
                                  setResortForm({
                                    ...resortForm,
                                    touristName: e.target.value,
                                  })
                                }
                                placeholder="Full Name"
                              />
                            </div>

                            <div className="input-group">
                              <label>
                                <span className="label-icon">📞</span> Phone
                                Number
                              </label>
                              <input
                                type="tel"
                                value={resortForm.phone}
                                onChange={(e) =>
                                  setResortForm({
                                    ...resortForm,
                                    phone: e.target.value,
                                  })
                                }
                                placeholder="+91 XXXXX XXXXX"
                                style={{
                                  borderColor:
                                    resortForm.phone &&
                                      !validatePhoneNumber(resortForm.phone)
                                      ? "#ef4444"
                                      : "",
                                }}
                              />
                            </div>

                            <div className="input-group">
                              <label>
                                <span className="label-icon">📅</span> Check-in
                                Date
                              </label>
                              <input
                                type="date"
                                value={resortForm.checkInDate}
                                onChange={(e) =>
                                  setResortForm({
                                    ...resortForm,
                                    checkInDate: e.target.value,
                                  })
                                }
                                min={getTodayDate()}
                              />
                            </div>

                            <div className="input-group">
                              <label>
                                <span className="label-icon">🌙</span> Number of
                                Nights
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={resortForm.nights}
                                onChange={(e) =>
                                  setResortForm({
                                    ...resortForm,
                                    nights: Number(e.target.value),
                                  })
                                }
                              />
                            </div>

                            <div className="input-group">
                              <label>
                                <span className="label-icon">🛏️</span> Rooms
                                Needed
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={resortForm.rooms}
                                onChange={(e) =>
                                  setResortForm({
                                    ...resortForm,
                                    rooms: Number(e.target.value),
                                  })
                                }
                              />
                            </div>

                            <div className="input-group">
                              <label>
                                <span className="label-icon">👥</span> Total
                                Guests
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={resortForm.guests}
                                onChange={(e) =>
                                  setResortForm({
                                    ...resortForm,
                                    guests: Number(e.target.value),
                                  })
                                }
                              />
                            </div>

                            <div className="input-group full-width">
                              <label>
                                <span className="label-icon">💳</span> Payment
                                Choice
                              </label>
                              <div className="payment-method-toggle">
                                <button
                                  className={`toggle-btn ${resortForm.paymentMethod === "upi" ? "active" : ""}`}
                                  onClick={() =>
                                    setResortForm({
                                      ...resortForm,
                                      paymentMethod: "upi",
                                    })
                                  }
                                >
                                  💳 Online (UPI)
                                </button>
                                <button
                                  className={`toggle-btn ${resortForm.paymentMethod === "cod" ? "active" : ""}`}
                                  onClick={() =>
                                    setResortForm({
                                      ...resortForm,
                                      paymentMethod: "cod",
                                    })
                                  }
                                >
                                  🏨 Pay at Hotel
                                </button>
                              </div>
                            </div>
                          </div>

                          {resortForm.rooms > (resort.availableRooms || 0) && (
                            <div className="availability-warning">
                              <span className="warning-icon">⚠️</span>
                              <span>
                                Only {resort.availableRooms} rooms available at{" "}
                                {resort.name}.
                              </span>
                            </div>
                          )}

                          <div className="order-summary-box">
                            <div className="summary-row">
                              <span>Rate per night</span>
                              <span>₹{resort.pricePerNight}</span>
                            </div>
                            <div className="summary-row total">
                              <span>Total Stay Amount</span>
                              <span>
                                ₹
                                {resort.pricePerNight *
                                  resortForm.nights *
                                  resortForm.rooms}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={() => submitResortBooking(resort)}
                            className={`confirm-order-btn ${resortForm.paymentMethod === "upi" ? "upi-gradient" : ""}`}
                            disabled={
                              resortForm.rooms > (resort.availableRooms || 0)
                            }
                            style={{
                              opacity:
                                resortForm.rooms > (resort.availableRooms || 0)
                                  ? 0.6
                                  : 1,
                            }}
                          >
                            {resortForm.rooms > (resort.availableRooms || 0)
                              ? "Not Enough Rooms"
                              : resortForm.paymentMethod === "upi"
                                ? "💳 Pay & Secure Room"
                                : "✅ Request Reservation"}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
            <div className="bookings-section">
              <h2>🏨 Your Resort Bookings</h2>
              {resortBookings.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "40px",
                    background: "#f8fafc",
                    borderRadius: "20px",
                  }}
                >
                  <p style={{ color: "#64748b" }}>
                    No resort bookings yet. Book your stays today!
                  </p>
                </div>
              ) : (
                <div className="bookings-grid">
                  {resortBookings.map((b) => (
                    <div
                      key={b._id}
                      className="booking-card resort"
                      style={{ position: "relative" }}
                    >
                      <div className="booking-card-header">
                        <h3>{b.resortName}</h3>
                        <span
                          className={`booking-status status-label-${b.status?.toLowerCase() || "pending"}`}
                        >
                          {b.status || "Pending"}
                        </span>
                      </div>

                      <div className="booking-card-body">
                        <div className="booking-info-item">
                          <span className="booking-info-label">Location</span>
                          <span className="booking-info-value">
                            🏖️ {b.beach}
                          </span>
                        </div>
                        <div className="booking-info-item">
                          <span className="booking-info-label">Guest</span>
                          <span className="booking-info-value">
                            {b.touristName}
                          </span>
                        </div>
                        <div className="booking-info-item">
                          <span className="booking-info-label">Check-In</span>
                          <span className="booking-info-value">
                            📅 {b.checkInDate}
                          </span>
                        </div>
                        <div className="booking-info-item">
                          <span className="booking-info-label">
                            Stay Details
                          </span>
                          <span className="booking-info-value">
                            🌙 {b.nights} Nights • 🛏️ {b.rooms} Rooms
                          </span>
                        </div>
                        {/* Resort Stay Progress Tracker */}
                        <div
                          className="order-tracking-stepper"
                          style={{
                            marginTop: "20px",
                            padding: "15px 0",
                            borderTop: "1px solid #f1f5f9",
                          }}
                        >
                          <p
                            style={{
                              margin: "0 0 10px 0",
                              fontSize: "0.8rem",
                              fontWeight: "bold",
                              color: "#64748b",
                            }}
                          >
                            BOOKING STATUS:
                          </p>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              position: "relative",
                            }}
                          >
                            <div
                              style={{
                                position: "absolute",
                                top: "10px",
                                left: "10%",
                                right: "10%",
                                height: "2px",
                                background: "#e2e8f0",
                                zIndex: 0,
                              }}
                            >
                              <div
                                style={{
                                  width:
                                    b.status === "completed"
                                      ? "100%"
                                      : b.status === "confirmed" ||
                                        b.status === "paid"
                                        ? "50%"
                                        : "0%",
                                  height: "100%",
                                  background: "#8b5cf6",
                                  transition: "width 0.5s ease",
                                }}
                              ></div>
                            </div>
                            {["Requested", "Confirmed", "Stay Finished"].map(
                              (label, idx) => {
                                const isActive =
                                  idx === 0 ||
                                  (idx === 1 &&
                                    (b.status === "confirmed" ||
                                      b.status === "paid" ||
                                      b.status === "completed")) ||
                                  (idx === 2 && b.status === "completed");
                                return (
                                  <div
                                    key={label}
                                    style={{
                                      zIndex: 1,
                                      textAlign: "center",
                                      width: "33%",
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: "20px",
                                        height: "20px",
                                        borderRadius: "50%",
                                        background: isActive
                                          ? "#8b5cf6"
                                          : "#e2e8f0",
                                        margin: "0 auto 5px",
                                        border: "3px solid white",
                                        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                                      }}
                                    ></div>
                                    <span
                                      style={{
                                        fontSize: "0.65rem",
                                        fontWeight: isActive ? "700" : "400",
                                        color: isActive ? "#1e293b" : "#94a3b8",
                                      }}
                                    >
                                      {label}
                                    </span>
                                  </div>
                                );
                              },
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="booking-card-footer">
                        <span className="booking-id">
                          ID: {b._id.slice(-6).toUpperCase()}
                        </span>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "15px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "flex-start",
                            }}
                          >
                            <span className="booking-price">
                              ₹
                              {resorts.find((r) => r.name === b.resortName)
                                ?.pricePerNight *
                                b.nights *
                                b.rooms || "---"}
                            </span>
                            {b.paymentStatus === "refunded" && (
                              <span
                                className="refund-badge"
                                style={{
                                  fontSize: "0.65rem",
                                  color: "#16a34a",
                                  fontWeight: "bold",
                                  background: "#dcfce7",
                                  padding: "2px 8px",
                                  borderRadius: "4px",
                                  marginTop: "4px",
                                }}
                              >
                                RefID: {b.refundId}
                              </span>
                            )}
                          </div>
                          {b.status !== "cancelled" && (
                            <button
                              className="cancel-booking-btn"
                              onClick={() =>
                                handleCancelBooking(b._id, "resort")
                              }
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }
      default:
        return <div>Select a tab</div>;
    }
  };

  return (
    <div className="tourist-dashboard-container">
      <aside className="tourist-sidebar">
        <h2>
          <span>⚓</span> Tourist Hub
        </h2>
        <nav className="tourist-nav">
          <button
            className={`nav-item ${activeTab === "dashboard" ? "active" : ""}`}
            onClick={() => handleTabClick("dashboard")}
          >
            📊 <span>Dashboard</span>
          </button>
          <button
            className={`nav-item ${activeTab === "beaches" ? "active" : ""}`}
            onClick={() => handleTabClick("beaches")}
          >
            🏖️ <span>Beach Guide</span>
          </button>
          <button
            className={`nav-item ${activeTab === "map" ? "active" : ""}`}
            onClick={() => handleTabClick("map")}
          >
            🗺️ <span>Beach Map</span>
          </button>
          <button
            className={`nav-item ${activeTab === "market" ? "active" : ""}`}
            onClick={() => handleTabClick("market")}
          >
            🐟 <span>Fish Market</span>
          </button>
          <button
            className={`nav-item ${activeTab === "resorts" ? "active" : ""}`}
            onClick={() => handleTabClick("resorts")}
          >
            🏨 <span>Resorts</span>
          </button>
          <button
            className={`nav-item ${activeTab === "incidents" ? "active" : ""}`}
            onClick={() => handleTabClick("incidents")}
          >
            🚨 <span>Incidents</span>
          </button>
          <button
            className={`nav-item ${activeTab === "activities" ? "active" : ""}`}
            onClick={() => handleTabClick("activities")}
          >
            🏄 <span>Water Activities</span>
          </button>
          <button
            className={`nav-item ${activeTab === "guides" ? "active" : ""}`}
            onClick={() => handleTabClick("guides")}
          >
            🚤 <span>Tour Guides</span>
          </button>

          <button
            className={`nav-item ${activeTab === "sos" ? "active" : ""} emergency-nav-item`}
            onClick={() => handleTabClick("sos")}
            style={{
              background:
                activeTab === "sos" ? "#fee2e2" : "rgba(239, 68, 68, 0.1)",
              color: "#ef4444",
              margin: "10px 15px",
              padding: "12px",
              borderRadius: "12px",
              border: "1px solid rgba(239, 68, 68, 0.2)",
              fontWeight: "800",
            }}
          >
            🆘 <span>Emergency SOS</span>
          </button>

          <button
            className={`nav-item ${activeTab === "profile" ? "active" : ""}`}
            onClick={() => handleTabClick("profile")}
          >
            👤 <span>My Profile</span>
          </button>
        </nav>
      </aside>

      <main className="main-content">
        {activeSiren && (
          <div
            className="siren-overlay"
            style={{
              position: "fixed",
              top: "20px",
              left: "50%",
              transform: "translateX(-50%)",
              background: "#ef4444",
              color: "white",
              padding: "15px 30px",
              borderRadius: "50px",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              gap: "20px",
              boxShadow: "0 10px 25px rgba(239, 68, 68, 0.4)",
              animation: "pulse 1s infinite",
            }}
          >
            <span style={{ fontWeight: "bold" }}>📢 SIREN ACTIVE!</span>
            <button
              onClick={() => activeSiren.stop()}
              style={{
                background: "white",
                color: "#ef4444",
                border: "none",
                padding: "8px 20px",
                borderRadius: "25px",
                cursor: "pointer",
                fontWeight: "bold",
                fontSize: "0.8rem",
              }}
            >
              STOP SIREN
            </button>
          </div>
        )}
        {isCountingDown && (
          <div
            className="sos-countdown-overlay"
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(239, 68, 68, 0.95)",
              zIndex: 10000,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              textAlign: "center",
              backdropFilter: "blur(10px)",
            }}
          >
            <div
              className="sos-countdown-ring"
              style={{
                width: "150px",
                height: "150px",
                borderRadius: "50%",
                border: "8px solid white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "4rem",
                fontWeight: "900",
                marginBottom: "30px",
                animation: "sos-pulse 1s infinite",
              }}
            >
              {countdownTime}
            </div>
            <h1 style={{ fontSize: "2.5rem", marginBottom: "10px" }}>
              EMERGENCY ALERT INITIALIZED
            </h1>
            <p
              style={{
                fontSize: "1.2rem",
                marginBottom: "40px",
                maxWidth: "500px",
              }}
            >
              Sending rescue request via <strong>{sosMethod}</strong> in{" "}
              {countdownTime} seconds...
            </p>
            <button
              onClick={cancelSOS}
              style={{
                background: "white",
                color: "#ef4444",
                border: "none",
                padding: "15px 40px",
                borderRadius: "50px",
                fontSize: "1.2rem",
                fontWeight: "bold",
                cursor: "pointer",
                boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
                transition: "0.3s",
              }}
            >
              🛑 CANCEL SOS
            </button>
            <style jsx>{`
              @keyframes sos-pulse {
                0% {
                  transform: scale(1);
                  opacity: 1;
                }
                50% {
                  transform: scale(1.1);
                  opacity: 0.8;
                }
                100% {
                  transform: scale(1);
                  opacity: 1;
                }
              }
            `}</style>
          </div>
        )}
        <header
          className="tourist-top-header"
          style={{
            display: "flex",
            justifyContent: "flex-end",
            padding: "15px 30px",
            background: "white",
            borderBottom: "1px solid #e2e8f0",
            position: "sticky",
            top: 0,
            zIndex: 100,
          }}
        >
          <div
            className="notification-container"
            style={{ position: "relative" }}
          >
            <button
              className="notification-trigger"
              style={{
                background: "#f1f5f9",
                border: "none",
                width: "45px",
                height: "45px",
                borderRadius: "12px",
                fontSize: "1.4rem",
                cursor: "pointer",
                position: "relative",
                transition: "all 0.2s",
              }}
              onClick={() => setShowNotiDropdown(!showNotiDropdown)}
            >
              🔔
              {unreadCount > 0 && (
                <span
                  className="noti-badge"
                  style={{
                    position: "absolute",
                    top: "-5px",
                    right: "-5px",
                    background: "#ef4444",
                    color: "white",
                    fontSize: "0.7rem",
                    fontWeight: "bold",
                    padding: "2px 6px",
                    borderRadius: "10px",
                    border: "2px solid white",
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotiDropdown && (
              <div
                className="notification-dropdown"
                style={{
                  position: "absolute",
                  top: "55px",
                  right: 0,
                  width: "320px",
                  background: "white",
                  borderRadius: "16px",
                  boxShadow:
                    "0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)",
                  border: "1px solid #e2e8f0",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "15px",
                    borderBottom: "1px solid #f1f5f9",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <h4 style={{ margin: 0 }}>Notifications</h4>
                  <button
                    style={{
                      background: "none",
                      border: "none",
                      color: "#0ea5e9",
                      fontSize: "0.8rem",
                      cursor: "pointer",
                    }}
                    onClick={() =>
                      setNotifications((prev) =>
                        prev.map((n) => ({ ...n, read: true })),
                      )
                    }
                  >
                    Mark all read
                  </button>
                </div>
                <div style={{ maxHeight: "400px", overflowY: "auto" }}>
                  {notifications.length === 0 ? (
                    <div
                      style={{
                        padding: "30px",
                        textAlign: "center",
                        color: "#64748b",
                      }}
                    >
                      <p>No notifications yet</p>
                    </div>
                  ) : (
                    notifications.map((noti) => (
                      <div
                        key={noti._id}
                        style={{
                          padding: "15px",
                          borderBottom: "1px solid #f8fafc",
                          background: noti.read ? "transparent" : "#f0f9ff",
                          cursor: "pointer",
                          transition: "background 0.2s",
                        }}
                        onClick={() => markNotiRead(noti._id)}
                      >
                        <div
                          style={{
                            fontWeight: "600",
                            fontSize: "0.9rem",
                            marginBottom: "4px",
                            color: "#1e293b",
                          }}
                        >
                          {noti.type === "resort" ? "🏨 " : "🏄 "}
                          {noti.title}
                        </div>
                        <div
                          style={{
                            fontSize: "0.8rem",
                            color: "#475569",
                            lineHeight: "1.4",
                          }}
                        >
                          {noti.message}
                        </div>
                        <div
                          style={{
                            fontSize: "0.7rem",
                            color: "#94a3b8",
                            marginTop: "8px",
                          }}
                        >
                          {new Date(noti.timestamp).toLocaleString()}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>
        {renderContent()}
      </main>

      {/* ── Dummy Payment Gateway Modal ── */}
      {showPayment && (
        <PaymentGateway
          amount={paymentConfig.amount}
          merchantName={paymentConfig.merchantName}
          merchantUPI="coastalsafety@upi"
          onSuccess={paymentConfig.onSuccess}
          onClose={() => setShowPayment(false)}
        />
      )}

      {/* ── Visual Refund Gateway Modal ── */}
      {showRefundGateway && (
        <RefundGateway
          amount={refundConfig.amount}
          orderId={refundConfig.orderId}
          onSuccess={refundConfig.onSuccess}
          onClose={() => setShowRefundGateway(false)}
        />
      )}
    </div>
  );
};

export default TouristDashboard;
