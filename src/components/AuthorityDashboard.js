import React, { useState, useEffect } from "react";
import axios from "axios";
import KeralaBeachMap from "./KeralaBeachMap";
import coastGuard from "../assets/coast-guard.png";
import "./AuthorityDashboard.css";

const AuthorityDashboard = ({
  broadcastInput,
  setBroadcastInput,
  sendBroadcast,
  fetchLogs,
  logs,
  btn,
}) => {
  const [sosAlerts, setSosAlerts] = useState([]);
  const [pendingGuides, setPendingGuides] = useState([]);
  const [approvedGuides, setApprovedGuides] = useState([]);
  const [guideFilter, setGuideFilter] = useState("pending");
  const [selectedGuide, setSelectedGuide] = useState(null);
  const [activeTab, setActiveTab] = useState("overview"); // 'overview', 'sos', 'guides', 'broadcast', 'logs', 'bookings'
  const [loading, setLoading] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [activityBookings, setActivityBookings] = useState([]);
  const [resortBookings, setResortBookings] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [incidentFilter, setIncidentFilter] = useState("pending"); // pending | verified | all
  const [showResortForm, setShowResortForm] = useState(false);
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [newResort, setNewResort] = useState({
    name: "",
    beach: "",
    location: "",
    pricePerNight: "",
    image: "",
    rating: 4.5,
    availableRooms: 5,
  });
  const [newActivity, setNewActivity] = useState({
    name: "",
    price: "",
    location: "",
    duration: "",
    image: "",
    available: true,
  });
  const [registeredUsers, setRegisteredUsers] = useState([]);

  // ====== NEW FLEET TRACKING ======
  const [activeVoyages, setActiveVoyages] = useState([]);
  const [systemAlerts, setSystemAlerts] = useState([]);
  const [fleetFilter, setFleetFilter] = useState("All");
  const [fleetSearch, setFleetSearch] = useState("");
  const [trackingBoat, setTrackingBoat] = useState(null);
  const [trackingInterval, setTrackingInterval] = useState(null);

  const beachOptions = [
    "Kovalam Beach",
    "Varkala Beach",
    "Cherai Beach",
    "Alleppey Beach",
    "Fort Kochi Beach",
    "Kappad Beach",
    "Bekal Beach",
    "Kannur Beach",
    "Kollam Beach",
    "Poovar Beach",
  ];

  const fetchActivityBookings = async () => {
    try {
      const res = await axios.get(
        "http://127.0.0.1:8000/api/activity-bookings",
      );
      const items = Array.isArray(res.data) ? res.data : [];
      setActivityBookings(items);
    } catch {
      setActivityBookings([]);
    }
  };

  useEffect(() => {
    if (activeTab === "bookings") {
      fetchActivityBookings();
    }
    if (activeTab === "incidents") {
      fetchIncidents();
    }
    if (activeTab === "resort_bookings") {
      fetchResortBookings();
    }
    if (activeTab === "fleet") {
      fetchFleetData();
    }
    if (activeTab === "users") {
      fetchUsers();
    }
  }, [activeTab]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://127.0.0.1:8000/api/admin/users");
      setRegisteredUsers(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error("Error fetching users", e);
      setRegisteredUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const startBoatTracking = (boat) => {
    // Clear any existing tracking
    if (trackingInterval) {
      clearInterval(trackingInterval);
    }

    setTrackingBoat(boat);
    setActiveTab("overview");

    // Start real-time tracking updates every 30 seconds
    const interval = setInterval(async () => {
      try {
        const res = await axios.get(
          `http://127.0.0.1:8000/api/boat-location/${boat.boat_id}`,
        );
        if (res.data?.location) {
          // Update the boat's location in activeVoyages
          setActiveVoyages((prev) =>
            prev.map((v) =>
              v.boat_id === boat.boat_id
                ? {
                    ...v,
                    last_location: res.data.location,
                    last_update: new Date().toISOString(),
                  }
                : v,
            ),
          );
        }
      } catch (e) {
        console.error("Error updating boat location", e);
      }
    }, 30000); // Update every 30 seconds

    setTrackingInterval(interval);
    alert(
      `Now tracking ${boat.boat_id} in real-time. Updates every 30 seconds.`,
    );
  };

  const stopBoatTracking = () => {
    if (trackingInterval) {
      clearInterval(trackingInterval);
      setTrackingInterval(null);
    }
    setTrackingBoat(null);
  };

  const deleteReturnedBoat = async (boatId, boatName) => {
    if (
      window.confirm(
        `Are you sure you want to delete the record for boat ${boatId}? This action cannot be undone.`,
      )
    ) {
      try {
        console.log("Attempting to delete boat:", boatId);

        // Try multiple possible endpoints
        let response;
        try {
          response = await axios.delete(
            `http://127.0.0.1:8000/api/admin/boat-record/${boatId}`,
          );
        } catch (endpointError) {
          console.log("Primary endpoint failed, trying alternative...");
          try {
            response = await axios.delete(
              `http://127.0.0.1:8000/api/admin/voyage/${boatId}`,
            );
          } catch (altError) {
            try {
              response = await axios.delete(
                `http://127.0.0.1:8000/api/admin/trip/${boatId}`,
              );
            } catch (thirdError) {
              // For now, just remove from local state
              setActiveVoyages((prev) =>
                prev.filter(
                  (v) => v.id !== parseInt(boatId) && v.boat_id !== boatId,
                ),
              );
              alert(
                `Boat ${boatId} record removed from display (Note: Backend API may need implementation)`,
              );
              return;
            }
          }
        }

        if (response && (response.status === 200 || response.data?.success)) {
          alert(`Boat ${boatId} record deleted successfully.`);
          fetchFleetData(); // Refresh the fleet data
        } else {
          throw new Error("Delete operation not confirmed");
        }
      } catch (error) {
        console.error("Error deleting boat record:", error);
        if (error.response) {
          console.error("Response status:", error.response.status);
          console.error("Response data:", error.response.data);
        }
        alert(
          `Failed to delete boat record: ${error.message || "Server error. Check console for details."}`,
        );
      }
    }
  };

  // Cleanup tracking on component unmount
  useEffect(() => {
    return () => {
      if (trackingInterval) {
        clearInterval(trackingInterval);
      }
    };
  }, [trackingInterval]);

  const fetchFleetData = async () => {
    try {
      const [tripsRes, alertsRes] = await Promise.all([
        axios.get("http://127.0.0.1:8000/admin/dashboard", { timeout: 5000 }),
        axios.get("http://127.0.0.1:8000/alerts", { timeout: 5000 }),
      ]);
      if (tripsRes.data?.success) {
        setActiveVoyages(tripsRes.data.trips || []);
        console.log("Real fleet data:", tripsRes.data.trips);
      }
      if (alertsRes.data?.success) setSystemAlerts(alertsRes.data.alerts);
    } catch (e) {
      console.error("Error fetching fleet data", e);
      setActiveVoyages([]); // Set empty array instead of mock data
    }
  };

  const fetchIncidents = async () => {
    try {
      const query = incidentFilter === "all" ? "" : `?status=${incidentFilter}`;
      const res = await axios.get(
        `http://127.0.0.1:8000/api/incidents${query}`,
      );
      const items = Array.isArray(res.data) ? res.data : [];
      setIncidents(items);
    } catch {
      setIncidents([]);
    }
  };

  const verifyIncident = async (id) => {
    await axios.put(`http://127.0.0.1:8000/api/incidents/${id}/status`, {
      status: "verified",
      verifiedBy: "authority",
    });
    fetchIncidents();
  };

  const rejectIncident = async (id) => {
    await axios.put(`http://127.0.0.1:8000/api/incidents/${id}/status`, {
      status: "rejected",
    });
    fetchIncidents();
  };

  const broadcastIncident = async (inc) => {
    const msg = `INCIDENT: ${inc.category.replace("_", " ")} reported at ${inc.lat},${inc.lon}${inc.description ? " - " + inc.description : ""}`;
    await axios.post("http://127.0.0.1:8000/send-broadcast", {
      message: msg,
      type: "incident",
    });
    alert("Broadcast sent");
  };

  const fetchResortBookings = async () => {
    try {
      const res = await axios.get("http://127.0.0.1:8000/api/resort-bookings");
      const items = Array.isArray(res.data) ? res.data : [];
      setResortBookings(items);
    } catch {
      setResortBookings([]);
    }
  };

  const updateResortStatus = async (id, status) => {
    await axios.put(`http://127.0.0.1:8000/api/resort-bookings/${id}/status`, {
      status,
    });
    fetchResortBookings();
  };

  const handleAddResort = async () => {
    try {
      if (!newResort.name || !newResort.beach || !newResort.pricePerNight)
        return alert("Fill required fields");
      const res = await axios.post(
        "http://127.0.0.1:8000/api/resorts",
        newResort,
      );
      if (res.data.success) {
        alert("✅ Resort added successfully!");
        setShowResortForm(false);
        setNewResort({
          name: "",
          beach: "",
          location: "",
          pricePerNight: "",
          image: "",
          rating: 4.5,
          availableRooms: 5,
        });
      }
    } catch (e) {
      alert("Error adding resort");
    }
  };

  const handleAddActivity = async () => {
    try {
      if (!newActivity.name || !newActivity.location || !newActivity.price)
        return alert("Fill required fields");
      const res = await axios.post(
        "http://127.0.0.1:8000/api/activities/new",
        newActivity,
      );
      if (res.data.success) {
        alert("✅ Activity added successfully!");
        setShowActivityForm(false);
        setNewActivity({
          name: "",
          price: "",
          location: "",
          duration: "",
          image: "",
          available: true,
        });
        fetchActivityBookings();
      }
    } catch (e) {
      alert("Error adding activity");
    }
  };

  const handleResolveSOS = async (sosId) => {
    if (!window.confirm("Mark this incident as resolved?")) return;
    try {
      const res = await axios.post(
        `http://127.0.0.1:8000/api/update-sos-status/${sosId}`,
        { status: "resolved" },
      );
      if (res.data?.success) {
        alert("✅ Emergency Case Resolved and Closed.");
        fetchDashboardData(); // Refresh alerts
      }
    } catch (e) {
      alert("Error resolving SOS.");
    }
  };

  const handlePhotoUpload = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (type === "resort")
        setNewResort({ ...newResort, image: reader.result });
      else setNewActivity({ ...newActivity, image: reader.result });
    };
    reader.readAsDataURL(file);
  };
  // Fetch comprehensive dashboard data
  const fetchDashboardData = async (isInitial = false) => {
    try {
      if (isInitial) setDashboardLoading(true);

      // Fetch SOS alerts and pending guides in parallel with timeout
      const [sosRes, guidesRes, approvedGuidesRes] = await Promise.all([
        axios
          .get("http://127.0.0.1:8000/get-sos-alerts", { timeout: 5000 })
          .catch((err) => {
            console.error("Error fetching SOS alerts:", err);
            return { data: [] };
          }),
        axios
          .get("http://127.0.0.1:8000/api/tour-guides/pending", {
            timeout: 5000,
          })
          .catch((err) => {
            console.error("Error fetching pending guides:", err);
            return { data: [] };
          }),
        axios
          .get("http://127.0.0.1:8000/api/tour-guides/approved", {
            timeout: 5000,
          })
          .catch((err) => {
            console.error("Error fetching approved guides:", err);
            return { data: [] };
          }),
      ]);

      setSosAlerts(sosRes.data || []);
      setPendingGuides(guidesRes.data || []);
      setApprovedGuides(approvedGuidesRes.data || []);

      // Simulated/Calculated data for authority dashboard
      const now = new Date();
      const hours = now.getHours();

      // Calculate beach status based on conditions
      const beaches = [
        { name: "Kovalam", status: "Safe", lifeguards: 4, tourists: 245 },
        { name: "Varkala", status: "Caution", lifeguards: 3, tourists: 189 },
        { name: "Kollam", status: "Safe", lifeguards: 2, tourists: 120 },
        { name: "Alleppey", status: "Safe", lifeguards: 3, tourists: 156 },
        { name: "Fort Kochi", status: "Safe", lifeguards: 2, tourists: 98 },
        { name: "Cherai", status: "Safe", lifeguards: 2, tourists: 134 },
        { name: "Kappad", status: "Safe", lifeguards: 1, tourists: 67 },
        { name: "Bekal", status: "Danger", lifeguards: 2, tourists: 45 },
        {
          name: "Muzhappilangad",
          status: "Safe",
          lifeguards: 2,
          tourists: 178,
        },
        { name: "Poovar", status: "Safe", lifeguards: 2, tourists: 89 },
      ];

      // Active users (simulated based on time)
      const activeFishermen = Math.floor(Math.random() * 30) + 20;
      const activeTourists = Math.floor(Math.random() * 200) + 150;
      const atSea = Math.floor(activeFishermen * 0.7);

      // Coast guard units
      const coastGuardUnits = [
        { name: "Vizhinjam Base", status: "Available", personnel: 8 },
        { name: "Kochi HQ", status: "Available", personnel: 15 },
        { name: "Kozhikode Unit", status: "Deployed", personnel: 5 },
        { name: "Kasargod Post", status: "Available", personnel: 4 },
      ];

      // Equipment status
      const equipment = [
        { item: "Life Jackets", total: 250, available: 180 },
        { item: "Rescue Boats", total: 12, available: 9 },
        { item: "Jet Skis", total: 8, available: 6 },
        { item: "First Aid Kits", total: 45, available: 42 },
      ];

      // Staff on duty
      const staffOnDuty = [
        { role: "Coast Guard", count: 32, shift: "Day" },
        { role: "Lifeguards", count: 24, shift: "Day" },
        { role: "Medical Team", count: 8, shift: "Day" },
        { role: "Admin Staff", count: 12, shift: "Day" },
      ];

      // Vehicle/Fuel status
      const vehicles = [
        { type: "Rescue Boats", fuel: "85%", status: "Ready" },
        { type: "Jeep Vehicles", fuel: "70%", status: "Ready" },
        { type: "Jet Skis", fuel: "90%", status: "Ready" },
        { type: "Ambulance", fuel: "95%", status: "Ready" },
      ];

      // Quick alert templates
      const quickAlerts = [
        { type: "Cyclone Warning", icon: "🌀", severity: "high" },
        { type: "High Tide Alert", icon: "🌊", severity: "medium" },
        { type: "Shark Sighting", icon: "🦈", severity: "high" },
        { type: "Strong Currents", icon: "💨", severity: "medium" },
        { type: "Jellyfish Warning", icon: "🪼", severity: "low" },
        { type: "Beach Closure", icon: "🚫", severity: "high" },
      ];

      // Fish sales stats (simulated)
      const fishSales = {
        todayListings: 45,
        todayOrders: 32,
        totalRevenue: 45600,
        topFish: [
          { name: "Seerfish", sales: 12 },
          { name: "Prawn", sales: 18 },
          { name: "Mackerel", sales: 15 },
        ],
      };

      // Tourist activity
      const touristActivity = {
        totalToday: activeTourists,
        popularBeaches: beaches
          .sort((a, b) => b.tourists - a.tourists)
          .slice(0, 3),
        peakHours: ["10:00 AM", "11:00 AM", "4:00 PM"],
      };

      // Weather data
      const weatherRadar = {
        temperature: 31,
        condition: "Partly Cloudy",
        humidity: 75,
        windSpeed: 12,
        visibility: "Good",
        stormWarning: false,
        nextUpdate: "5 min",
      };

      // Alert history (past broadcasts)
      const alertHistory = [
        {
          message: "High tide warning for Kovalam",
          time: "2 hours ago",
          recipients: 245,
        },
        {
          message: "Beach safety advisory",
          time: "5 hours ago",
          recipients: 380,
        },
        {
          message: "Weather alert - moderate winds",
          time: "1 day ago",
          recipients: 520,
        },
      ];

      // Notification log
      const notificationLog = [
        { type: "Broadcast", sent: 245, delivered: 242, failed: 3 },
        { type: "SOS Response", sent: 2, delivered: 2, failed: 0 },
        { type: "Weather Alert", sent: 180, delivered: 178, failed: 2 },
      ];

      // Incident reports
      const incidentReports = [
        {
          type: "Rescue",
          location: "Varkala",
          time: "3:30 PM",
          status: "Resolved",
        },
        {
          type: "Missing Person",
          location: "Kovalam",
          time: "11:00 AM",
          status: "Resolved",
        },
        {
          type: "Minor Injury",
          location: "Cherai",
          time: "9:45 AM",
          status: "Resolved",
        },
      ];

      // Danger zones
      const dangerZones = beaches.filter(
        (b) => b.status === "Danger" || b.status === "Caution",
      );

      setDashboardData({
        activeUsers: {
          fishermen: activeFishermen,
          tourists: activeTourists,
          atSea,
        },
        beaches,
        dangerZones,
        coastGuardUnits,
        equipment,
        staffOnDuty,
        vehicles,
        quickAlerts,
        fishSales,
        touristActivity,
        weatherRadar,
        alertHistory,
        notificationLog,
        incidentReports,
        lifeguardsTotal: beaches.reduce((sum, b) => sum + b.lifeguards, 0),
        safeBeaches: beaches.filter((b) => b.status === "Safe").length,
        cautionBeaches: beaches.filter((b) => b.status === "Caution").length,
        dangerBeaches: beaches.filter((b) => b.status === "Danger").length,
        lastUpdated: now.toLocaleTimeString(),
      });
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setDashboardLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData(true); // Set loading to true only on initial load
    const timer = setInterval(() => fetchDashboardData(false), 30000); // Silent background refresh
    return () => clearInterval(timer);
  }, []);

  const handleApproveGuide = async (guideId) => {
    try {
      const response = await axios.post(
        `http://127.0.0.1:8000/api/tour-guides/${guideId}/approve`,
      );
      if (response.data.success) {
        alert("✅ Guide approved successfully!");
        const approvedGuide = pendingGuides.find((g) => g._id === guideId);
        setPendingGuides((prev) => prev.filter((g) => g._id !== guideId));
        if (approvedGuide) {
          setApprovedGuides((prev) => [
            ...prev,
            { ...approvedGuide, status: "approved" },
          ]);
        }
      }
    } catch (error) {
      alert("Failed to approve guide.");
    }
  };

  const handleQuickAlert = (alertType) => {
    const messages = {
      "Cyclone Warning":
        "🌀 CYCLONE WARNING: All fishermen advised to return to shore immediately. Tourists please evacuate beaches.",
      "High Tide Alert":
        "🌊 HIGH TIDE ALERT: High tide expected in 2 hours. Swimming not recommended.",
      "Shark Sighting":
        "🦈 SHARK SIGHTING: Shark spotted near beach. All swimming activities suspended until further notice.",
      "Strong Currents":
        "💨 STRONG CURRENTS: Dangerous currents reported. Only swim in designated safe zones.",
      "Jellyfish Warning":
        "🪼 JELLYFISH WARNING: Jellyfish presence reported. Exercise caution while swimming.",
      "Beach Closure":
        "🚫 BEACH CLOSURE: Beach temporarily closed for safety reasons. Please vacate the area.",
    };
    setBroadcastInput(messages[alertType] || alertType);
    setActiveTab("broadcast");
  };

  const renderContent = () => {
    switch (activeTab) {
      case "overview":
        return (
          <div className="tab-content">
            {dashboardLoading ? (
              <div className="dashboard-loading">
                <div className="loading-spinner"></div>
                <p>Loading command center data...</p>
              </div>
            ) : (
              <>
                {/* Primary Stats Row */}
                <div className="authority-features-grid">
                  {/* 6. Quick Alerts */}
                  <div className="feature-card quick-alerts-card">
                    <div className="feature-header">
                      <span className="feature-icon">⚡</span>
                      <h3>Quick Alerts</h3>
                    </div>
                    <div className="feature-body">
                      <div className="quick-alerts-grid">
                        {dashboardData?.quickAlerts?.map((alert, i) => (
                          <button
                            key={i}
                            className={`quick-alert-btn ${alert.severity}`}
                            onClick={() => handleQuickAlert(alert.type)}
                          >
                            {alert.icon} {alert.type}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Secondary Row - Alert History & Weather Radar */}
                <div className="secondary-row"></div>

                {/* Map Section */}
                <div
                  style={{
                    background: "#1e293b",
                    padding: "30px",
                    borderRadius: "20px",
                    border: "1px solid #334155",
                    marginTop: "20px",
                  }}
                >
                  <h3>📍 Monitor Beach Safety</h3>
                  <div
                    style={{
                      height: "400px",
                      marginTop: "20px",
                      borderRadius: "15px",
                      overflow: "hidden",
                    }}
                  >
                    <KeralaBeachMap />
                  </div>
                </div>
              </>
            )}
          </div>
        );

      case "sos":
        return (
          <div className="tab-content">
            <div className="sos-header">
              <div className="sos-header-content">
                <span className="sos-pulse-icon">🚨</span>
                <div>
                  <h1>Active Emergency Alerts</h1>
                  <p>Immediate response required for coastal safety</p>
                </div>
              </div>
              <div className="sos-stats">
                <div className="sos-stat-box">
                  <span className="stat-label">Critical</span>
                  <span className="stat-value text-danger">
                    {sosAlerts.length}
                  </span>
                </div>
              </div>
            </div>

            {sosAlerts.length > 0 ? (
              <div className="sos-alerts-grid">
                {sosAlerts.map((sos, i) => (
                  <div key={i} className="sos-alert-card critical-alert">
                    <div className="sos-card-header">
                      <div className="sos-badge">
                        <span className="pulse-dot"></span>
                        CRITICAL SOS
                      </div>
                      <span className="sos-time">
                        🕒 {new Date(sos.timestamp).toLocaleTimeString()}
                      </span>
                    </div>

                    <div className="sos-user-info">
                      <div className="sos-avatar">
                        {sos.username.charAt(0).toUpperCase()}
                      </div>
                      <div className="sos-details">
                        <h3>{sos.username.toUpperCase()}</h3>
                        <span className="sos-contact">
                          📞 {sos.contact || "No contact provided"}
                        </span>
                      </div>
                    </div>

                    <div className="sos-location-box">
                      <span className="location-icon">📍</span>
                      <div className="location-details">
                        <span className="location-label">Coordinates</span>
                        <span className="location-value">
                          {sos.location.lat
                            ? sos.location.lat.toFixed(4)
                            : "N/A"}
                          ,{" "}
                          {sos.location.lon
                            ? sos.location.lon.toFixed(4)
                            : "N/A"}
                        </span>
                      </div>
                    </div>

                    <div className="sos-action-bar">
                      <button
                        className="btn-sos-secondary"
                        onClick={() =>
                          window.open(
                            `https://www.google.com/maps?q=${sos.location?.lat},${sos.location?.lon}`,
                          )
                        }
                      >
                        🗺️ View Map
                      </button>

                      <button
                        className="btn-sos-outline"
                        onClick={() => handleResolveSOS(sos._id)}
                        style={{
                          border: "1px solid #e2e8f0",
                          background: "white",
                          padding: "10px",
                          borderRadius: "12px",
                          cursor: "pointer",
                        }}
                      >
                        Finish
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="sos-empty-state">
                <div className="empty-state-icon">
                  <div className="sonar-wave"></div>
                  <div className="sonar-wave delayed"></div>
                  <span>🛡️</span>
                </div>
                <h2>Coastline is Secure</h2>
                <p>
                  All sectors reporting normal status. Monitoring network is
                  active.
                </p>
              </div>
            )}
          </div>
        );

      case "guides":
        const displayGuides =
          guideFilter === "pending" ? pendingGuides : approvedGuides;
        return (
          <div className="tab-content">
            <div
              className="guides-header"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div
                style={{ display: "flex", gap: "20px", alignItems: "center" }}
              >
                <div className="guides-icon">🧑‍✈️</div>
                <div>
                  <h1>Tour Guide Management</h1>
                  <p>Review and manage fisherman guide requests</p>
                </div>
              </div>
              <div
                className="guide-filters"
                style={{ display: "flex", gap: "10px" }}
              >
                <button
                  className={`btn-guide-filter ${guideFilter === "pending" ? "active" : ""}`}
                  onClick={() => setGuideFilter("pending")}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: guideFilter === "pending" ? "#0ea5e9" : "white",
                    color: guideFilter === "pending" ? "white" : "#64748b",
                    cursor: "pointer",
                  }}
                >
                  Pending Requests ({pendingGuides.length})
                </button>
                <button
                  className={`btn-guide-filter ${guideFilter === "approved" ? "active" : ""}`}
                  onClick={() => setGuideFilter("approved")}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background:
                      guideFilter === "approved" ? "#10b981" : "white",
                    color: guideFilter === "approved" ? "white" : "#64748b",
                    cursor: "pointer",
                  }}
                >
                  Approved Guides ({approvedGuides.length})
                </button>
              </div>
            </div>

            {displayGuides.length > 0 ? (
              <div className="guides-grid">
                {displayGuides.map((guide, index) => (
                  <div key={index} className="guide-card">
                    <div className="guide-card-header">
                      <div className="guide-avatar">
                        {guide.username
                          ? guide.username.charAt(0).toUpperCase()
                          : "G"}
                      </div>
                      <div className="guide-info">
                        <h3>{guide.username}</h3>
                        <span className="guide-badge">
                          {guideFilter === "pending"
                            ? "Fisherman Guide Request"
                            : "Approved Guide"}
                        </span>
                      </div>
                    </div>

                    <div className="guide-details">
                      <div className="guide-detail-item">
                        <div className="guide-detail-icon">🚢</div>
                        <div className="guide-detail-text">
                          <span className="guide-detail-label">
                            Vessel Information
                          </span>
                          <span className="guide-detail-value">
                            {guide.boat_details?.name ||
                              "Unspecified Boat Name"}
                          </span>
                        </div>
                      </div>

                      <div
                        className="guide-detail-item"
                        style={{
                          flexDirection: "column",
                          alignItems: "flex-start",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                          }}
                        >
                          <div className="guide-detail-icon">🛡️</div>
                          <div className="guide-detail-text">
                            <span className="guide-detail-label">
                              Safety Equipment
                            </span>
                          </div>
                        </div>
                        <div className="guide-safety-gear">
                          {guide.boat_details?.safety_equipment?.length > 0 ? (
                            guide.boat_details.safety_equipment.map(
                              (gear, i) => (
                                <span key={i} className="gear-pill">
                                  {gear}
                                </span>
                              ),
                            )
                          ) : (
                            <span className="gear-pill">
                              No equipment listed
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="guide-actions">
                      {guideFilter === "pending" && (
                        <button
                          className="btn-guide-approve"
                          onClick={() => handleApproveGuide(guide._id)}
                        >
                          ✅ Approve Guide
                        </button>
                      )}
                      <button
                        className="btn-guide-review"
                        onClick={() => setSelectedGuide(guide)}
                        style={{
                          width: guideFilter === "pending" ? "auto" : "100%",
                        }}
                      >
                        📄 View Profile Info
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="guides-empty-state">
                <div className="guides-empty-icon">🏖️</div>
                <h2>
                  No{" "}
                  {guideFilter === "pending"
                    ? "Pending Requests"
                    : "Approved Guides"}
                </h2>
                <p>
                  {guideFilter === "pending"
                    ? "All tour guide applications have been processed."
                    : "No guides have been approved yet."}
                </p>
              </div>
            )}
          </div>
        );

      case "broadcast":
        return (
          <div className="tab-content">
            <div className="broadcast-header">
              <div className="broadcast-header-content">
                <span className="broadcast-icon">📢</span>
                <div>
                  <h1>Mass Communications</h1>
                  <p>
                    Send emergency broadcasts and safety alerts to all active
                    users
                  </p>
                </div>
              </div>
            </div>

            <div className="broadcast-panel">
              <div className="broadcast-form">
                <div className="form-group">
                  <label className="broadcast-label">
                    Alert Message Content:
                  </label>
                  <textarea
                    className="broadcast-input"
                    value={broadcastInput}
                    onChange={(e) => setBroadcastInput(e.target.value)}
                    placeholder="Type official emergency alert message here..."
                  />
                </div>

                <div className="broadcast-actions">
                  <button
                    className="btn-broadcast-submit"
                    onClick={sendBroadcast}
                  >
                    <span className="icon">📡</span> SEND OFFICIAL BROADCAST
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      case "bookings":
        return (
          <div className="tab-content">
            <div
              className="content-header"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h1>Water Activity Management</h1>
                <p>Manage bookings and add new sea experiences</p>
              </div>
              <button
                className="btn-acknowledge"
                style={{
                  background: "#0ea5e9",
                  fontSize: "0.9rem",
                  padding: "10px 20px",
                }}
                onClick={() => setShowActivityForm(!showActivityForm)}
              >
                {showActivityForm ? "✕ Close Form" : "➕ Add New Activity"}
              </button>
            </div>

            {showActivityForm && (
              <div
                className="booking-card"
                style={{
                  marginBottom: "30px",
                  background: "#f8fafc",
                  border: "2px solid #0ea5e9",
                }}
              >
                <h2 style={{ marginBottom: "20px" }}>Add New Water Activity</h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "15px",
                  }}
                >
                  <div className="form-group">
                    <label>Activity Name*</label>
                    <input
                      type="text"
                      className="broadcast-input"
                      style={{ height: "45px" }}
                      placeholder="e.g. Scuba Diving"
                      value={newActivity.name}
                      onChange={(e) =>
                        setNewActivity({ ...newActivity, name: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Price (₹)*</label>
                    <input
                      type="number"
                      className="broadcast-input"
                      style={{ height: "45px" }}
                      placeholder="1500"
                      value={newActivity.price}
                      onChange={(e) =>
                        setNewActivity({
                          ...newActivity,
                          price: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Location (Beach)*</label>
                    <select
                      className="broadcast-input"
                      style={{ height: "45px" }}
                      value={newActivity.location}
                      onChange={(e) =>
                        setNewActivity({
                          ...newActivity,
                          location: e.target.value,
                        })
                      }
                    >
                      <option value="">Select Beach</option>
                      {beachOptions.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Duration</label>
                    <input
                      type="text"
                      className="broadcast-input"
                      style={{ height: "45px" }}
                      placeholder="45 min"
                      value={newActivity.duration}
                      onChange={(e) =>
                        setNewActivity({
                          ...newActivity,
                          duration: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                    <label>Activity Image</label>
                    <input
                      type="file"
                      accept="image/*"
                      className="broadcast-input"
                      style={{ height: "auto", padding: "10px" }}
                      onChange={(e) => handlePhotoUpload(e, "activity")}
                    />
                  </div>
                </div>
                <button
                  className="btn-broadcast-submit"
                  style={{ marginTop: "20px" }}
                  onClick={handleAddActivity}
                >
                  🚀 PUBLISH ACTIVITY TO TOURISTS
                </button>
              </div>
            )}

            <h2 style={{ margin: "20px 0" }}>Current Bookings</h2>
            {activityBookings.length === 0 ? (
              <p>No bookings found.</p>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: 12,
                }}
              >
                {activityBookings.map((b) => (
                  <div key={b._id} className="booking-card">
                    <div className="booking-header">
                      <h3 className="booking-title">🏄 {b.activityName}</h3>
                      <span className={`status-pill ${b.status}`}>
                        {b.status}
                      </span>
                    </div>
                    <div className="booking-details">
                      <div className="booking-detail">👤 {b.touristName}</div>
                      <div className="booking-detail">📞 {b.phone}</div>
                      <div className="booking-detail">
                        📍 {b.location || "-"}
                      </div>
                      <div className="booking-detail">📅 {b.date}</div>
                      <div className="booking-detail">👥 {b.peopleCount}</div>
                    </div>
                    <div className="booking-actions">
                      <button
                        type="button"
                        className="booking-btn confirm"
                        onClick={async (e) => {
                          e.stopPropagation();
                          await axios.put(
                            `http://127.0.0.1:8000/api/activity-bookings/${b._id}/status`,
                            { status: "confirmed" },
                          );
                          fetchActivityBookings();
                        }}
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        className="booking-btn cancel"
                        onClick={async (e) => {
                          e.stopPropagation();
                          await axios.put(
                            `http://127.0.0.1:8000/api/activity-bookings/${b._id}/status`,
                            { status: "cancelled" },
                          );
                          fetchActivityBookings();
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      case "resort_bookings":
        return (
          <div className="tab-content">
            <div
              className="content-header"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h1>Resort Management</h1>
                <p>Approve bookings and list new coastal stays</p>
              </div>
              <button
                className="btn-acknowledge"
                style={{
                  background: "#8b5cf6",
                  fontSize: "0.9rem",
                  padding: "10px 20px",
                }}
                onClick={() => setShowResortForm(!showResortForm)}
              >
                {showResortForm ? "✕ Close Form" : "➕ Add New Resort"}
              </button>
            </div>

            {showResortForm && (
              <div
                className="booking-card"
                style={{
                  marginBottom: "30px",
                  background: "#f8fafc",
                  border: "2px solid #8b5cf6",
                }}
              >
                <h2 style={{ marginBottom: "20px" }}>Add New Beach Resort</h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "15px",
                  }}
                >
                  <div className="form-group">
                    <label>Resort Name*</label>
                    <input
                      type="text"
                      className="broadcast-input"
                      style={{ height: "45px" }}
                      placeholder="Paradise Cove"
                      value={newResort.name}
                      onChange={(e) =>
                        setNewResort({ ...newResort, name: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Price/Night (₹)*</label>
                    <input
                      type="number"
                      className="broadcast-input"
                      style={{ height: "45px" }}
                      placeholder="4500"
                      value={newResort.pricePerNight}
                      onChange={(e) =>
                        setNewResort({
                          ...newResort,
                          pricePerNight: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Beach Location*</label>
                    <select
                      className="broadcast-input"
                      style={{ height: "45px" }}
                      value={newResort.beach}
                      onChange={(e) =>
                        setNewResort({
                          ...newResort,
                          beach: e.target.value,
                          location: e.target.value.split(" ")[0],
                        })
                      }
                    >
                      <option value="">Select Beach</option>
                      {beachOptions.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Rooms Available</label>
                    <input
                      type="number"
                      className="broadcast-input"
                      style={{ height: "45px" }}
                      value={newResort.availableRooms}
                      onChange={(e) =>
                        setNewResort({
                          ...newResort,
                          availableRooms: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                    <label>Resort Photo</label>
                    <input
                      type="file"
                      accept="image/*"
                      className="broadcast-input"
                      style={{ height: "auto", padding: "10px" }}
                      onChange={(e) => handlePhotoUpload(e, "resort")}
                    />
                  </div>
                </div>
                <button
                  className="btn-broadcast-submit"
                  style={{ marginTop: "20px", background: "#8b5cf6" }}
                  onClick={handleAddResort}
                >
                  🏨 LIST RESORT FOR TOURISTS
                </button>
              </div>
            )}

            <h2 style={{ margin: "20px 0" }}>Booking Requests</h2>
            {resortBookings.length === 0 ? (
              <p>No resort bookings found.</p>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: 12,
                }}
              >
                {resortBookings.map((b) => (
                  <div key={b._id} className="booking-card">
                    <div className="booking-header">
                      <h3 className="booking-title">🏨 {b.resortName}</h3>
                      <span className={`status-pill ${b.status}`}>
                        {b.status}
                      </span>
                    </div>
                    <div className="booking-details">
                      <div className="booking-detail">🏖️ {b.beach}</div>
                      <div className="booking-detail">👤 {b.touristName}</div>
                      <div className="booking-detail">📞 {b.phone}</div>
                      <div className="booking-detail">📅 {b.checkInDate}</div>
                      <div className="booking-detail">🌙 {b.nights} nights</div>
                      <div className="booking-detail">🛏️ {b.rooms} rooms</div>
                      <div className="booking-detail">👥 {b.guests} guests</div>
                    </div>
                    <div className="booking-actions">
                      <button
                        className="booking-btn confirm"
                        onClick={() => updateResortStatus(b._id, "confirmed")}
                      >
                        Confirm
                      </button>
                      <button
                        className="booking-btn cancel"
                        onClick={() => updateResortStatus(b._id, "cancelled")}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      case "incidents":
        return (
          <div className="tab-content">
            <div className="content-header">
              <h1>Incident Moderation</h1>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <select
                  className="command-input"
                  style={{ width: 180, padding: 8 }}
                  value={incidentFilter}
                  onChange={(e) => {
                    setIncidentFilter(e.target.value);
                  }}
                >
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="all">All</option>
                </select>
                <button
                  className="btn-command btn-outline"
                  onClick={fetchIncidents}
                >
                  Refresh
                </button>
              </div>
            </div>
            {incidents.length === 0 ? (
              <p>No incidents found.</p>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: 12,
                }}
              >
                {incidents.map((inc) => (
                  <div key={inc._id} className="booking-card">
                    <div className="booking-header">
                      <h3 className="booking-title">
                        🚨 {inc.category?.replace("_", " ") || "Incident"}
                      </h3>
                      <span className={`status-pill ${inc.status}`}>
                        {inc.status}
                      </span>
                    </div>
                    {inc.photoData && (
                      <img
                        src={inc.photoData}
                        alt="incident"
                        style={{
                          width: "100%",
                          borderRadius: 10,
                          marginBottom: 8,
                          border: "1px solid #e5e7eb",
                        }}
                      />
                    )}
                    <div className="booking-details">
                      <div className="booking-detail">
                        👤 {inc.reporterUsername} ({inc.role})
                      </div>
                      <div className="booking-detail">
                        📍 {inc.lat}, {inc.lon}
                      </div>
                      {inc.description && (
                        <div
                          className="booking-detail"
                          style={{ gridColumn: "1/-1" }}
                        >
                          {inc.description}
                        </div>
                      )}
                    </div>
                    <div className="booking-actions">
                      {inc.status === "pending" && (
                        <>
                          <button
                            className="booking-btn confirm"
                            onClick={() => verifyIncident(inc._id)}
                          >
                            Verify
                          </button>
                          <button
                            className="booking-btn cancel"
                            onClick={() => rejectIncident(inc._id)}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {inc.status === "verified" && (
                        <button
                          className="booking-btn confirm"
                          onClick={() => broadcastIncident(inc)}
                        >
                          Broadcast
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "logs":
        return (
          <div className="tab-content">
            <div className="log-viewer">
              {logs.map((log, i) => (
                <div key={i} className="log-entry">
                  <span className="timestamp">
                    [{new Date(log.timestamp).toLocaleTimeString()}]
                  </span>{" "}
                  {log.status}
                </div>
              ))}
              {logs.length === 0 && <p>Waiting for system logs...</p>}
            </div>
          </div>
        );

      case "fleet":
        return (
          <div className="tab-content anim-fade-in">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <div>
                <h2>🚢 Intelligent Fleet Monitoring</h2>
                {trackingBoat && (
                  <div
                    style={{
                      background: "#fef3c7",
                      border: "1px solid #f59e0b",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      marginTop: "10px",
                      fontSize: "0.9rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span style={{ animation: "pulse 2s infinite" }}>🔴</span>
                    <span>
                      <strong>LIVE TRACKING:</strong> {trackingBoat.boat_id} -
                      Updates every 30s
                    </span>
                    <button
                      onClick={stopBoatTracking}
                      style={{
                        background: "#ef4444",
                        color: "white",
                        border: "none",
                        padding: "4px 8px",
                        borderRadius: "4px",
                        fontSize: "0.8rem",
                        cursor: "pointer",
                        marginLeft: "10px",
                      }}
                    >
                      Stop
                    </button>
                  </div>
                )}
              </div>
              <button
                onClick={fetchFleetData}
                style={{
                  padding: "8px 15px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  border: "none",
                  background: "#3b82f6",
                  color: "white",
                }}
              >
                🔄 Refresh Network
              </button>
            </div>

            {/* SMART ALERTS PANEL */}
            {systemAlerts.filter((a) => a.status === "Active").length > 0 && (
              <div
                style={{
                  background: "#fef2f2",
                  border: "2px solid #ef4444",
                  borderRadius: "15px",
                  padding: "20px",
                  marginBottom: "25px",
                }}
              >
                <h3 style={{ color: "#ef4444", margin: "0 0 15px 0" }}>
                  🚨 ACTIVE SYSTEM ALERTS (
                  {systemAlerts.filter((a) => a.status === "Active").length})
                </h3>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                    gap: "15px",
                  }}
                >
                  {systemAlerts
                    .filter((a) => a.status === "Active")
                    .map((alert) => (
                      <div
                        key={alert.id}
                        style={{
                          background: "white",
                          padding: "15px",
                          borderRadius: "10px",
                          borderLeft: "5px solid #ef4444",
                          boxShadow: "0 4px 6px rgba(0,0,0,0.05)",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            marginBottom: "8px",
                          }}
                        >
                          <strong style={{ color: "#ef4444" }}>
                            {alert.type} Alert
                          </strong>
                          <span
                            style={{ fontSize: "0.85rem", color: "#64748b" }}
                          >
                            {new Date(alert.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <p style={{ margin: "0 0 8px 0", fontSize: "0.95rem" }}>
                          {alert.message}
                        </p>
                        <p style={{ margin: 0, fontSize: "0.85rem" }}>
                          Boat: <strong>{alert.boat_id}</strong> | Owner:{" "}
                          {alert.fisherman_id}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* VISUAL GPS MAP */}
            <div
              style={{
                marginBottom: "25px",
                borderRadius: "15px",
                overflow: "hidden",
                border: "2px solid #e2e8f0",
                background: "white",
                padding: "15px",
              }}
            >
              <h3 style={{ margin: "0 0 15px 0" }}>📍 Live Positioning Grid</h3>
              <div
                style={{
                  height: "400px",
                  borderRadius: "10px",
                  backgroundColor: "#f1f5f9",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <KeralaBeachMap
                  activeVoyages={activeVoyages}
                  trackingBoat={trackingBoat}
                />
              </div>
            </div>

            {/* FILTER & SEARCH */}
            <div style={{ display: "flex", gap: "15px", marginBottom: "20px" }}>
              <input
                type="text"
                value={fleetSearch}
                onChange={(e) => setFleetSearch(e.target.value)}
                placeholder="Search Boat ID or Fisherman Name..."
                style={{
                  padding: "12px 15px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  width: "300px",
                  fontSize: "1rem",
                }}
              />
              <select
                value={fleetFilter}
                onChange={(e) => setFleetFilter(e.target.value)}
                style={{
                  padding: "12px 15px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "1rem",
                  backgroundColor: "white",
                }}
              >
                <option value="All">All Trip Statuses</option>
                <option value="At Sea">At Sea (Tracking)</option>
                <option value="Missing">Missing / Overdue</option>
                <option value="Returned">Returned (Safe)</option>
              </select>
            </div>

            {/* BOAT STATUS TABLE */}
            <div
              style={{
                background: "white",
                borderRadius: "15px",
                overflow: "hidden",
                boxShadow: "0 4px 6px rgba(0,0,0,0.05)",
              }}
            >
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                }}
              >
                <thead
                  style={{
                    background: "#f8fafc",
                    borderBottom: "2px solid #e2e8f0",
                  }}
                >
                  <tr>
                    <th style={{ padding: "15px" }}>Boat ID</th>
                    <th style={{ padding: "15px" }}>Fisherman</th>
                    <th style={{ padding: "15px" }}>Start Time</th>
                    <th style={{ padding: "15px" }}>Expected Return</th>
                    <th style={{ padding: "15px" }}>Last Location</th>
                    <th style={{ padding: "15px" }}>Crew Members</th>
                    <th style={{ padding: "15px" }}>Status</th>
                    <th style={{ padding: "15px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {activeVoyages
                    .filter(
                      (v) =>
                        (fleetFilter === "All" || v.status === fleetFilter) &&
                        (v.boat_id
                          ?.toLowerCase()
                          .includes(fleetSearch.toLowerCase()) ||
                          v.fisherman_id
                            ?.toLowerCase()
                            .includes(fleetSearch.toLowerCase())),
                    )
                    .map((v) => (
                      <tr
                        key={v.id}
                        style={{
                          borderBottom: "1px solid #f1f5f9",
                          background:
                            v.status === "Missing"
                              ? "#fef2f2"
                              : v.status === "Returned"
                                ? "#f0fdf4"
                                : "white",
                        }}
                      >
                        <td style={{ padding: "15px", fontWeight: "bold" }}>
                          {v.boat_id}
                        </td>
                        <td style={{ padding: "15px" }}>{v.fisherman_id}</td>
                        <td style={{ padding: "15px" }}>
                          {new Date(v.start_time).toLocaleTimeString()}
                        </td>
                        <td
                          style={{
                            padding: "15px",
                            color:
                              Date.now() >
                              new Date(v.expected_return_time).getTime()
                                ? "#ef4444"
                                : "inherit",
                            fontWeight: "bold",
                          }}
                        >
                          {new Date(
                            v.expected_return_time,
                          ).toLocaleTimeString()}
                        </td>
                        <td
                          style={{
                            padding: "15px",
                            fontSize: "0.9rem",
                            color: "#64748b",
                          }}
                        >
                          {v.last_location
                            ? `${v.last_location.lat.toFixed(4)}, ${v.last_location.lon.toFixed(4)}`
                            : "Wait for signal..."}
                        </td>
                        <td style={{ padding: "15px" }}>
                          {(() => {
                            const crew = v.crew_members || v.crew || [];

                            if (crew && crew.length > 0) {
                              return (
                                <div
                                  style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "4px",
                                  }}
                                >
                                  <div
                                    style={{
                                      fontWeight: "bold",
                                      color: "#0369a1",
                                    }}
                                  >
                                    👥 {crew.length} Members
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "0.8rem",
                                      color: "#64748b",
                                    }}
                                  >
                                    {crew.slice(0, 2).map((member) => (
                                      <div
                                        key={member.id || Math.random()}
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "4px",
                                        }}
                                      >
                                        <span>
                                          {member.role === "captain"
                                            ? "👨‍✈️"
                                            : member.role === "navigator"
                                              ? "🧭"
                                              : member.role === "helper"
                                                ? "🤝"
                                                : "⚓"}
                                        </span>
                                        <span>{member.name || "Unknown"}</span>
                                        {member.phone && (
                                          <span
                                            style={{
                                              fontSize: "0.7rem",
                                              color: "#0369a1",
                                            }}
                                          >
                                            📞
                                          </span>
                                        )}
                                      </div>
                                    ))}
                                    {crew.length > 2 && (
                                      <div
                                        style={{
                                          color: "#64748b",
                                          fontStyle: "italic",
                                        }}
                                      >
                                        +{crew.length - 2} more...
                                      </div>
                                    )}
                                  </div>
                                  <button
                                    onClick={() => {
                                      const crewList = crew
                                        .map(
                                          (m) =>
                                            `${
                                              m.role === "captain"
                                                ? "👨‍✈️"
                                                : m.role === "navigator"
                                                  ? "🧭"
                                                  : m.role === "helper"
                                                    ? "🤝"
                                                    : "⚓"
                                            } ${m.name || "Unknown"}${m.phone ? " 📞" + m.phone : ""}`,
                                        )
                                        .join("\n");
                                      alert(
                                        `Crew Members for ${v.boat_id}:\n\n${crewList}`,
                                      );
                                    }}
                                    style={{
                                      background: "#f1f5f9",
                                      border: "1px solid #cbd5e1",
                                      padding: "4px 8px",
                                      borderRadius: "4px",
                                      fontSize: "0.75rem",
                                      cursor: "pointer",
                                      marginTop: "5px",
                                    }}
                                    title="View all crew members"
                                  >
                                    👁️ View All
                                  </button>
                                </div>
                              );
                            } else {
                              return (
                                <div
                                  style={{
                                    color: "#94a3b8",
                                    fontSize: "0.85rem",
                                  }}
                                >
                                  No crew data
                                </div>
                              );
                            }
                          })()}
                        </td>
                        <td style={{ padding: "15px" }}>
                          <span
                            style={{
                              background:
                                v.status === "Missing"
                                  ? "#ef4444"
                                  : v.status === "At Sea"
                                    ? "#f59e0b"
                                    : "#22c55e",
                              color: "white",
                              padding: "6px 14px",
                              borderRadius: "20px",
                              fontSize: "0.85rem",
                              fontWeight: "bold",
                            }}
                          >
                            {v.status.toUpperCase()}
                          </span>
                        </td>
                        <td
                          style={{
                            padding: "15px",
                            display: "flex",
                            gap: "10px",
                          }}
                        >
                          {v.status === "Missing" && (
                            <>
                              <button
                                onClick={async () => {
                                  if (
                                    window.confirm(
                                      `Broadcast SAR Alert to all boats near ${v.boat_id}?`,
                                    )
                                  ) {
                                    try {
                                      const res = await axios.post(
                                        "http://127.0.0.1:8000/api/admin/alert-nearby",
                                        {
                                          lat: v.last_location.lat,
                                          lon: v.last_location.lon,
                                          boat_id: v.boat_id,
                                          radius: 15,
                                        },
                                      );
                                      alert(res.data.message);
                                    } catch (e) {
                                      alert("Failed to send alert.");
                                    }
                                  }
                                }}
                                style={{
                                  background: "#ef4444",
                                  color: "white",
                                  border: "none",
                                  padding: "8px 12px",
                                  borderRadius: "8px",
                                  cursor: "pointer",
                                  fontWeight: "bold",
                                  fontSize: "0.8rem",
                                }}
                                title="Alert nearby vessels"
                              >
                                🚨 Alert Nearby
                              </button>

                              <button
                                onClick={async () => {
                                  if (
                                    window.confirm(
                                      `Mark ${v.boat_id} as Found/Safe?`,
                                    )
                                  ) {
                                    try {
                                      await axios.post(
                                        `http://127.0.0.1:8000/api/admin/mark-found/${v.id}`,
                                      );
                                      fetchFleetData();
                                    } catch (e) {
                                      alert("Error updating status.");
                                    }
                                  }
                                }}
                                style={{
                                  background: "#22c55e",
                                  color: "white",
                                  border: "none",
                                  padding: "8px 12px",
                                  borderRadius: "8px",
                                  cursor: "pointer",
                                  fontWeight: "bold",
                                  fontSize: "0.8rem",
                                }}
                              >
                                ✅ Found
                              </button>
                            </>
                          )}
                          {(v.status === "At Sea" ||
                            v.status === "Missing") && (
                            <button
                              onClick={() => {
                                if (trackingBoat?.boat_id === v.boat_id) {
                                  stopBoatTracking();
                                  alert(`Stopped tracking ${v.boat_id}`);
                                } else {
                                  startBoatTracking(v);
                                }
                              }}
                              style={{
                                background:
                                  trackingBoat?.boat_id === v.boat_id
                                    ? "#ef4444"
                                    : "#3b82f6",
                                color: "white",
                                border: "none",
                                padding: "8px 12px",
                                borderRadius: "8px",
                                cursor: "pointer",
                                fontWeight: "bold",
                                fontSize: "0.8rem",
                                animation:
                                  trackingBoat?.boat_id === v.boat_id
                                    ? "pulse 2s infinite"
                                    : "none",
                              }}
                              title={
                                trackingBoat?.boat_id === v.boat_id
                                  ? "Stop tracking"
                                  : "Start real-time tracking"
                              }
                            >
                              {trackingBoat?.boat_id === v.boat_id
                                ? "⏹️ Stop"
                                : "🔍 Trace"}
                            </button>
                          )}
                          {v.status === "Returned" && (
                            <button
                              onClick={() =>
                                deleteReturnedBoat(v.boat_id, v.boat_id)
                              }
                              style={{
                                background: "#ef4444",
                                color: "white",
                                border: "none",
                                padding: "8px 12px",
                                borderRadius: "8px",
                                cursor: "pointer",
                                fontWeight: "bold",
                                fontSize: "0.8rem",
                              }}
                              title="Delete boat record"
                            >
                              🗑️ Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  {activeVoyages.length === 0 && (
                    <tr>
                      <td
                        colSpan="7"
                        style={{
                          padding: "30px",
                          textAlign: "center",
                          color: "#64748b",
                        }}
                      >
                        No active fishing trips in the current system context.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case "users":
        return (
          <div className="tab-content">
            <div className="content-header" style={{ marginBottom: "30px" }}>
              <h1
                style={{
                  margin: 0,
                  fontSize: "2rem",
                  fontWeight: 800,
                  color: "#1e293b",
                }}
              >
                Registered Personnel 👥
              </h1>
              <p style={{ color: "#64748b", marginTop: "5px" }}></p>
            </div>

            <div
              style={{
                background: "white",
                borderRadius: "20px",
                padding: "30px",
                boxShadow: "0 10px 25px rgba(0,0,0,0.05)",
                border: "1px solid #e2e8f0",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "25px",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "1.2rem", color: "#1e293b" }}>
                  Total Members: {registeredUsers.length}
                </h3>
                <button
                  onClick={fetchUsers}
                  style={{
                    background: "#f1f5f9",
                    border: "none",
                    padding: "10px 20px",
                    borderRadius: "10px",
                    color: "#475569",
                    fontWeight: "bold",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  🔄 Refresh List
                </button>
              </div>

              {loading ? (
                <div style={{ textAlign: "center", padding: "50px" }}>
                  <div
                    className="loading-spinner"
                    style={{ margin: "0 auto 20px" }}
                  ></div>
                  <p style={{ color: "#64748b" }}>Fetching personnel data...</p>
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      textAlign: "left",
                      minWidth: "800px",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          background: "#f8fafc",
                          borderBottom: "2px solid #e2e8f0",
                        }}
                      >
                        <th
                          style={{
                            padding: "15px",
                            color: "#64748b",
                            fontSize: "0.85rem",
                            textTransform: "uppercase",
                            letterSpacing: "0.5px",
                          }}
                        >
                          Member Details
                        </th>
                        <th
                          style={{
                            padding: "15px",
                            color: "#64748b",
                            fontSize: "0.85rem",
                            textTransform: "uppercase",
                            letterSpacing: "0.5px",
                          }}
                        >
                          Role
                        </th>
                        <th
                          style={{
                            padding: "15px",
                            color: "#64748b",
                            fontSize: "0.85rem",
                            textTransform: "uppercase",
                            letterSpacing: "0.5px",
                          }}
                        >
                          Contact Info
                        </th>
                        <th
                          style={{
                            padding: "15px",
                            color: "#64748b",
                            fontSize: "0.85rem",
                            textTransform: "uppercase",
                            letterSpacing: "0.5px",
                          }}
                        >
                          Current Location / Address
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {registeredUsers.map((user) => (
                        <tr
                          key={user._id}
                          style={{
                            borderBottom: "1px solid #f1f5f9",
                            transition: "background 0.2s",
                          }}
                        >
                          <td style={{ padding: "20px 15px" }}>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "15px",
                              }}
                            >
                              <div
                                style={{
                                  width: "45px",
                                  height: "45px",
                                  borderRadius: "50%",
                                  background:
                                    user.role === "fisherman"
                                      ? "#e0f2fe"
                                      : "#fef3c7",
                                  color:
                                    user.role === "fisherman"
                                      ? "#0ea5e9"
                                      : "#f59e0b",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontSize: "1.2rem",
                                  fontWeight: "bold",
                                }}
                              >
                                {user.displayName
                                  ? user.displayName.charAt(0).toUpperCase()
                                  : user.username.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div
                                  style={{ fontWeight: 800, color: "#1e293b" }}
                                >
                                  {user.displayName || user.username}
                                </div>
                                <div
                                  style={{
                                    fontSize: "0.8rem",
                                    color: "#94a3b8",
                                  }}
                                >
                                  ID: {user.username}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "20px 15px" }}>
                            <span
                              style={{
                                background:
                                  user.role === "fisherman"
                                    ? "#dcfce7"
                                    : "#ecf6ff",
                                color:
                                  user.role === "fisherman"
                                    ? "#16a34a"
                                    : "#2563eb",
                                padding: "5px 12px",
                                borderRadius: "20px",
                                fontSize: "0.75rem",
                                fontWeight: 800,
                                textTransform: "uppercase",
                              }}
                            >
                              {user.role}
                            </span>
                          </td>
                          <td style={{ padding: "20px 15px" }}>
                            <div
                              style={{
                                fontSize: "0.9rem",
                                color: "#334155",
                                fontWeight: 600,
                              }}
                            >
                              📞{" "}
                              {user.phone ||
                                user.phone_number ||
                                "Not provided"}
                            </div>
                          </td>
                          <td style={{ padding: "20px 15px" }}>
                            <div
                              style={{
                                fontSize: "0.9rem",
                                color: "#1e293b",
                                fontWeight: 600,
                              }}
                            >
                              📍{" "}
                              {user.location ||
                                user.current_location ||
                                user.preferredLocation ||
                                "Unknown"}
                            </div>
                            <div
                              style={{
                                fontSize: "0.75rem",
                                color: "#64748b",
                                marginTop: "3px",
                              }}
                            >
                              🏘️ {user.address || "Address not listed"}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {registeredUsers.length === 0 && (
                        <tr>
                          <td
                            colSpan="4"
                            style={{
                              textAlign: "center",
                              padding: "60px",
                              color: "#94a3b8",
                            }}
                          >
                            <div
                              style={{ fontSize: "3rem", marginBottom: "15px" }}
                            >
                              📭
                            </div>
                            No registered fishermen or tourists found in the
                            system.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );

      default:
        return <div>Accessing system...</div>;
    }
  };

  return (
    <div className="authority-dashboard-container">
      <aside className="authority-sidebar">
        <h2>
          <span>⚓</span> COMMAND CENTER
        </h2>
        <nav className="authority-nav">
          <button
            className={`nav-item ${activeTab === "overview" ? "active" : ""}`}
            onClick={() => setActiveTab("overview")}
          >
            📊 <span>System Overview</span>
          </button>
          <button
            className={`nav-item ${activeTab === "fleet" ? "active" : ""}`}
            onClick={() => setActiveTab("fleet")}
          >
            🚢 <span>Fleet Tracking</span>
            {systemAlerts.filter((a) => a.status === "Active").length > 0 && (
              <span
                className="badge"
                style={{
                  background: "#ef4444",
                  animation: "pulse 1s infinite",
                }}
              >
                !
              </span>
            )}
          </button>
          <button
            className={`nav-item ${activeTab === "sos" ? "active" : ""}`}
            onClick={() => setActiveTab("sos")}
          >
            🚨 <span>SOS Alerts</span>
            {sosAlerts.length > 0 && (
              <span className="badge">{sosAlerts.length}</span>
            )}
          </button>
          <button
            className={`nav-item ${activeTab === "guides" ? "active" : ""}`}
            onClick={() => setActiveTab("guides")}
          >
            🎣 <span>Guide Requests</span>
            {pendingGuides.length > 0 && (
              <span className="badge" style={{ background: "#38bdf8" }}>
                {pendingGuides.length}
              </span>
            )}
          </button>
          <button
            className={`nav-item ${activeTab === "incidents" ? "active" : ""}`}
            onClick={() => setActiveTab("incidents")}
          >
            🚨 <span>Incidents</span>
          </button>
          <button
            className={`nav-item ${activeTab === "bookings" ? "active" : ""}`}
            onClick={() => setActiveTab("bookings")}
          >
            🏄 <span>Activity Bookings</span>
          </button>
          <button
            className={`nav-item ${activeTab === "resort_bookings" ? "active" : ""}`}
            onClick={() => setActiveTab("resort_bookings")}
          >
            🏨 <span>Resort Bookings</span>
          </button>
          <button
            className={`nav-item ${activeTab === "broadcast" ? "active" : ""}`}
            onClick={() => setActiveTab("broadcast")}
          >
            📢 <span>Broadcast</span>
          </button>
          <button
            className={`nav-item ${activeTab === "users" ? "active" : ""}`}
            onClick={() => setActiveTab("users")}
          >
            👥 <span>Registered Users</span>
          </button>
          {/*<button
            className={`nav-item ${activeTab === 'logs' ? 'active' : ''}`}
            onClick={() => setActiveTab('logs')}
          >
            📋 <span>System Logs</span>
          </button>*/}
        </nav>
      </aside>

      <main className="main-content">{renderContent()}</main>

      {/* Guide Details Modal */}
      {selectedGuide && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedGuide(null)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            backdropFilter: "blur(5px)",
          }}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "white",
              width: "90%",
              maxWidth: "600px",
              borderRadius: "20px",
              overflow: "hidden",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)",
            }}
          >
            <div
              style={{
                padding: "20px",
                background: "#0f172a",
                color: "white",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h2 style={{ margin: 0 }}>
                🚢 Guide Profile: {selectedGuide.username}
              </h2>
              <button
                onClick={() => setSelectedGuide(null)}
                style={{
                  background: "none",
                  border: "none",
                  color: "white",
                  fontSize: "1.5rem",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>
            <div
              style={{ padding: "30px", maxHeight: "70vh", overflowY: "auto" }}
            >
              <div className="detail-section" style={{ marginBottom: "25px" }}>
                <h4
                  style={{
                    color: "#0ea5e9",
                    borderBottom: "2px solid #e2e8f0",
                    paddingBottom: "8px",
                    marginBottom: "15px",
                  }}
                >
                  ⚓ Vessel & Service
                </h4>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "15px",
                  }}
                >
                  <div>
                    <label
                      style={{
                        fontSize: "0.75rem",
                        color: "#64748b",
                        fontWeight: "bold",
                      }}
                    >
                      BOAT NAME
                    </label>
                    <div style={{ fontWeight: "bold", fontSize: "1.1rem" }}>
                      {selectedGuide.boat_details?.name}
                    </div>
                  </div>
                  <div>
                    <label
                      style={{
                        fontSize: "0.75rem",
                        color: "#64748b",
                        fontWeight: "bold",
                      }}
                    >
                      BOAT TYPE
                    </label>
                    <div style={{ textTransform: "capitalize" }}>
                      {selectedGuide.boat_details?.type?.replace("_", " ")}
                    </div>
                  </div>
                  <div>
                    <label
                      style={{
                        fontSize: "0.75rem",
                        color: "#64748b",
                        fontWeight: "bold",
                      }}
                    >
                      CAPACITY
                    </label>
                    <div>{selectedGuide.boat_details?.capacity} Persons</div>
                  </div>
                  <div>
                    <label
                      style={{
                        fontSize: "0.75rem",
                        color: "#64748b",
                        fontWeight: "bold",
                      }}
                    >
                      LOCATION
                    </label>
                    <div>
                      {selectedGuide.current_location || "Not Specified"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="detail-section" style={{ marginBottom: "25px" }}>
                <h4
                  style={{
                    color: "#10b981",
                    borderBottom: "2px solid #e2e8f0",
                    paddingBottom: "8px",
                    marginBottom: "15px",
                  }}
                >
                  💰 Pricing (Per Hour)
                </h4>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "10px",
                  }}
                >
                  {selectedGuide.pricing &&
                    Object.entries(selectedGuide.pricing).map(([key, val]) => (
                      <div
                        key={key}
                        style={{
                          background: "#f8fafc",
                          padding: "10px",
                          borderRadius: "10px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "0.8rem",
                            color: "#64748b",
                            textTransform: "capitalize",
                          }}
                        >
                          {key.replace("_", " ")}
                        </span>
                        <div style={{ fontWeight: "900", color: "#10b981" }}>
                          ₹{val}
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              <div className="detail-section" style={{ marginBottom: "25px" }}>
                <h4
                  style={{
                    color: "#f59e0b",
                    borderBottom: "2px solid #e2e8f0",
                    paddingBottom: "8px",
                    marginBottom: "15px",
                  }}
                >
                  🛡️ Safety Equipment
                </h4>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {selectedGuide.boat_details?.safety_equipment?.map(
                    (item, i) => (
                      <span
                        key={i}
                        style={{
                          padding: "4px 12px",
                          background: "#fef3c7",
                          color: "#92400e",
                          borderRadius: "20px",
                          fontSize: "0.85rem",
                          fontWeight: "600",
                        }}
                      >
                        ✓ {item}
                      </span>
                    ),
                  )}
                </div>
              </div>

              <div className="detail-section">
                <h4
                  style={{
                    color: "#6366f1",
                    borderBottom: "2px solid #e2e8f0",
                    paddingBottom: "8px",
                    marginBottom: "15px",
                  }}
                >
                  📞 Contact Details
                </h4>
                <div
                  style={{
                    background: "#f1f5f9",
                    padding: "15px",
                    borderRadius: "12px",
                  }}
                >
                  <div style={{ marginBottom: "5px" }}>
                    <strong>Username:</strong> {selectedGuide.username}
                  </div>
                  <div>
                    <strong>Phone:</strong>{" "}
                    {selectedGuide.phone_number || selectedGuide.phone}
                  </div>
                </div>
              </div>
            </div>
            <div
              style={{
                padding: "20px",
                background: "#f8fafc",
                textAlign: "right",
                borderTop: "1px solid #e2e8f0",
              }}
            >
              <button
                onClick={() => setSelectedGuide(null)}
                style={{
                  padding: "10px 20px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  background: "white",
                  cursor: "pointer",
                  marginRight: "10px",
                }}
              >
                Close
              </button>
              <button
                onClick={() => {
                  handleApproveGuide(selectedGuide._id);
                  setSelectedGuide(null);
                }}
                style={{
                  padding: "10px 25px",
                  borderRadius: "10px",
                  border: "none",
                  background: "#10b981",
                  color: "white",
                  fontWeight: "bold",
                  cursor: "pointer",
                }}
              >
                Approve Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuthorityDashboard;
