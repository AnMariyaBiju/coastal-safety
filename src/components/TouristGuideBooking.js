import React, { useState } from "react";
import axios from "axios";

const TouristGuideBooking = ({ data = {}, btn }) => {
  const [guides, setGuides] = useState([]);
  const [showGuides, setShowGuides] = useState(false);
  const [selectedGuide, setSelectedGuide] = useState(null);
  const [bookingStep, setBookingStep] = useState("search"); // search, details, booking, payment

  const handleFindGuides = async () => {
    try {
      const response = await axios.get(
        "http://127.0.0.1:8000/api/tour-guides/available",
      );
      setGuides(response.data);
      setShowGuides(true);
    } catch (error) {
      console.error("Error fetching guides:", error);
      alert("Failed to fetch tour guides. Please try again.");
    }
  };

  const handleSelectGuide = (guide) => {
    setSelectedGuide(guide);
    setBookingStep("details");
  };

  const handleBookTour = async (tourType, timeSlot) => {
    try {
      const bookingData = {
        tourist_id: localStorage.getItem("username") || "tourist_user",
        guide_id: selectedGuide._id,
        guide_name: selectedGuide.username,
        tour_type: tourType,
        date: new Date().toISOString().split("T")[0],
        time_slot: timeSlot,
        duration: getTourDuration(tourType),
        participants: 2,
        total_cost: selectedGuide.pricing[tourType],
        //safety_status: weatherStatus.includes('Safe') ? 'safe' : 'caution'
      };

      const response = await axios.post(
        "http://127.0.0.1:8000/api/tours/book",
        bookingData,
      );

      if (response.data.success) {
        setBookingStep("payment");
        alert("🚤 Tour slot reserved! Please complete payment.");
      }
    } catch (error) {
      console.error("Error booking tour:", error);
      alert("Failed to book tour. Please try again.");
    }
  };

  const handlePayment = () => {
    // Simulate payment processing
    setTimeout(() => {
      alert("💳 Payment successful! Booking confirmed.");
      setBookingStep("search");
      setSelectedGuide(null);
    }, 2000);
  };

  const getTourDuration = (tourType) => {
    const durations = {
      boat_ride: "2 hours",
      fishing_experience: "4 hours",
      sunset_ride: "3 hours",
      coastal_tour: "5 hours",
    };
    return durations[tourType] || "2 hours";
  };

  const getTourIcon = (tourType) => {
    const icons = {
      boat_ride: "🚤",
      fishing_experience: "🎣",
      sunset_ride: "🌅",
      coastal_tour: "🏖️",
    };
    return icons[tourType] || "🚤";
  };

  const getSafetyColor = (status) => {
    if (!status) return "#6c757d"; // grey for unknown
    if (status.includes("Safe")) return "#28a745";
    if (status.includes("Moderate")) return "#ffc107";
    return "#dc3545";
  };

  const getRatingStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(i <= rating ? "⭐" : "☆");
    }
    return stars.join(" ");
  };

  if (bookingStep === "details" && selectedGuide) {
    return (
      <div
        style={{
          padding: "20px",
          background: "#f8f9fa",
          borderRadius: "15px",
          border: "2px solid #4facfe",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "20px",
          }}
        >
          <h3 style={{ color: "#0056b3", margin: "0" }}>
            🎣 {selectedGuide.username}
          </h3>
          <button
            onClick={() => setBookingStep("search")}
            style={{
              background: "none",
              border: "none",
              color: "#dc3545",
              cursor: "pointer",
            }}
          >
            ← Back to Guides
          </button>
        </div>

        {/* Guide Details */}
        <div
          style={{
            background: "white",
            padding: "15px",
            borderRadius: "10px",
            marginBottom: "15px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "15px",
              marginBottom: "15px",
            }}
          >
            <div>
              <p style={{ margin: "5px 0" }}>
                <strong>⭐ Rating:</strong>{" "}
                {getRatingStars(selectedGuide.rating || 4.5)}
              </p>
              <p style={{ margin: "5px 0" }}>
                <strong>📊 Reviews:</strong> {selectedGuide.review_count || 25}
              </p>
              <p style={{ margin: "5px 0" }}>
                <strong>⏰ Experience:</strong>{" "}
                {selectedGuide.experience_years || 10} years
              </p>
            </div>
            <div>
              <p style={{ margin: "5px 0" }}>
                <strong>🚢 Boat:</strong>{" "}
                {selectedGuide.boat_details?.name || "Traditional Boat"}
              </p>
              <p style={{ margin: "5px 0" }}>
                <strong>👥 Capacity:</strong>{" "}
                {selectedGuide.boat_details?.capacity || 6} persons
              </p>
              <p style={{ margin: "5px 0" }}>
                <strong>🛡️ Safety:</strong>{" "}
                {selectedGuide.boat_details?.safety_equipment?.length || 5}{" "}
                items
              </p>
            </div>
          </div>

          <p style={{ margin: "10px 0" }}>
            <strong>📝 Description:</strong>{" "}
            {selectedGuide.boat_details?.description ||
              "Experienced fisherman offering safe and enjoyable coastal tours."}
          </p>
        </div>

        {/* Weather Safety Status */}
        <div
          style={{
            padding: "10px",
            borderRadius: "8px",
            marginBottom: "15px",
            // background: `${getSafetyColor(weatherStatus)}20`,
            //border: `2px solid ${getSafetyColor(weatherStatus)}`
          }}
        >
          {/*<p style={{ margin: '0', fontWeight: 'bold', color: getSafetyColor(weatherStatus) }}>
            🌊 Weather Safety Status: {weatherStatus}
          </p>*/}
        </div>

        {/* Tour Options */}
        <div style={{ marginBottom: "15px" }}>
          <h4 style={{ color: "#0056b3", marginBottom: "10px" }}>
            🎯 Available Tour Types
          </h4>
          {selectedGuide.tour_types?.map((tourType) => (
            <div
              key={tourType}
              style={{
                background: "white",
                padding: "15px",
                borderRadius: "8px",
                marginBottom: "10px",
                border: "1px solid #e0e0e0",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <h5 style={{ margin: "0 0 5px 0" }}>
                    {getTourIcon(tourType)}{" "}
                    {tourType.replace("_", " ").toUpperCase()}
                  </h5>
                  <p style={{ margin: "0", fontSize: "14px", color: "#666" }}>
                    Duration: {getTourDuration(tourType)}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <p
                    style={{
                      margin: "0",
                      fontSize: "18px",
                      fontWeight: "bold",
                      color: "#28a745",
                    }}
                  >
                    ₹{selectedGuide.pricing?.[tourType] || 2000}
                  </p>
                  <button
                    onClick={() => handleBookTour(tourType, "flexible")}
                    style={{
                      ...btn,
                      background: "#4facfe",
                      fontSize: "12px",
                      padding: "8px 15px",
                    }}
                  >
                    Book Now
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (bookingStep === "payment") {
    return (
      <div
        style={{
          padding: "20px",
          background: "#f8f9fa",
          borderRadius: "15px",
          border: "2px solid #28a745",
          textAlign: "center",
        }}
      >
        <h3 style={{ color: "#28a745", marginBottom: "20px" }}>💳 Payment</h3>
        <div
          style={{
            background: "white",
            padding: "20px",
            borderRadius: "10px",
            marginBottom: "20px",
          }}
        >
          <p style={{ fontSize: "18px", margin: "10px 0" }}>
            <strong>Guide:</strong> {selectedGuide.username}
          </p>
          <p style={{ fontSize: "18px", margin: "10px 0" }}>
            <strong>Tour:</strong> Boat Ride
          </p>
          <p style={{ fontSize: "24px", margin: "10px 0", color: "#28a745" }}>
            <strong>Total: ₹2000</strong>
          </p>
        </div>
        <button
          onClick={handlePayment}
          style={{
            ...btn,
            background: "#28a745",
            fontSize: "16px",
            padding: "15px 30px",
          }}
        >
          💳 Pay Now
        </button>
        <p style={{ marginTop: "10px", fontSize: "12px", color: "#666" }}>
          Secure payment processing...
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        marginTop: "20px",
        padding: "15px",
        background: "#f0f8ff",
        border: "1px solid #4facfe",
        borderRadius: "10px",
      }}
    >
      <h4 style={{ margin: "0 0 5px 0", color: "#0056b3" }}>
        🎣 Local Tour Guides
      </h4>
      <p style={{ fontSize: "13px", margin: "0 0 10px 0" }}>
        Experienced fishermen for safe coastal tours
      </p>
      <button
        onClick={handleFindGuides}
        style={{ ...btn, background: "#4facfe", marginTop: "5px" }}
      >
        🚤 Find Tour Guides
      </button>

      {showGuides && (
        <div style={{ marginTop: "15px" }}>
          <h5 style={{ margin: "0 0 10px 0", color: "#0056b3" }}>
            Available Guides:
          </h5>
          {guides.length > 0 ? (
            guides.map((guide, index) => (
              <div
                key={index}
                style={{
                  background: "white",
                  padding: "15px",
                  marginBottom: "10px",
                  borderRadius: "8px",
                  border: "1px solid #e0e0e0",
                  cursor: "pointer",
                  transition: "all 0.3s ease",
                }}
                onClick={() => handleSelectGuide(guide)}
                onMouseEnter={(e) =>
                  (e.target.style.transform = "translateY(-2px)")
                }
                onMouseLeave={(e) =>
                  (e.target.style.transform = "translateY(0)")
                }
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <p
                      style={{
                        margin: "0 0 5px 0",
                        fontWeight: "bold",
                        fontSize: "16px",
                      }}
                    >
                      👤 {guide.username}
                    </p>
                    <p
                      style={{
                        margin: "0 0 5px 0",
                        fontSize: "14px",
                        color: "#666",
                      }}
                    >
                      {getRatingStars(guide.rating || 4.5)} (
                      {guide.review_count || 25} reviews)
                    </p>
                    <div
                      style={{
                        display: "flex",
                        gap: "15px",
                        fontSize: "12px",
                        color: "#666",
                      }}
                    >
                      <span>⭐ {guide.experience_years || 10} years</span>
                      <span>
                        🚢 {guide.boat_details?.capacity || 6} persons
                      </span>
                      <span>
                        💰 From ₹
                        {Math.min(...Object.values(guide.pricing || {}))}
                      </span>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div
                      style={{
                        padding: "5px 10px",
                        background: "#28a74520",
                        color: "#28a745",
                        borderRadius: "15px",
                        fontSize: "12px",
                        marginBottom: "5px",
                      }}
                    >
                      ✅ Verified
                    </div>
                    <p
                      style={{
                        margin: "0",
                        fontSize: "12px",
                        color: "#4facfe",
                      }}
                    >
                      View Details →
                    </p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p style={{ margin: "10px 0", fontSize: "13px", color: "#666" }}>
              No guides available at the moment.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default TouristGuideBooking;
