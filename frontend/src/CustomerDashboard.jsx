
import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  BriefcaseBusiness,
  PlusCircle,
  ClipboardList,
  Clock3,
  History,
  UserCircle,
  LogOut,
  MapPin,
  LocateFixed,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Wrench,
  Droplets,
  Zap,
  Paintbrush,
  Trees,
  House,
  UserRound,
  Star,
  Send,
  X,
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents,
} from "react-leaflet";

import L from "leaflet";

import "leaflet/dist/leaflet.css";
import "./CustomerDashboard.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const locationMarker = new L.Icon({
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function LocationMapClick({ onLocationSelect }) {
  useMapEvents({
    click(event) {
      onLocationSelect(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

export default function CustomerDashboard({ user, onLogout }) {
  const [activePage, setActivePage] = useState("overview");

  const [requests, setRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [loading, setLoading] = useState(false);
  const [creatingRequest, setCreatingRequest] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [aiPrediction, setAiPrediction] = useState(null);

  const [matchingRequestId, setMatchingRequestId] = useState(null);
  const [matchingResults, setMatchingResults] = useState({});

  // Review states
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const [form, setForm] = useState({
    description: "",
    language: "English",
    address: "",
    city: "",
    latitude: 31.2240,
    longitude: 75.7690,
    preferred_radius_km: 10,
  });

  const token = localStorage.getItem("sevasetu_token");

  const fullName = user?.full_name || user?.name || "Customer";

  const email = user?.email || "Not available";

  const statusOf = (request) =>
    String(request.status || "").toUpperCase();

  const bookingStatusOf = (booking) =>
    String(booking.booking_status || "").toUpperCase();

  const activeBookings = requests.filter((request) =>
    ["ACCEPTED", "IN_PROGRESS"].includes(statusOf(request))
  );

  const historyRequests = requests.filter((request) =>
    ["COMPLETED", "CANCELLED"].includes(statusOf(request))
  );

  const pendingRequests = requests.filter((request) =>
    ["PENDING", "MATCHING"].includes(statusOf(request))
  );

  const completedRequests = requests.filter(
    (request) => statusOf(request) === "COMPLETED"
  );

  const completedBookings = bookings.filter(
    (booking) => bookingStatusOf(booking) === "COMPLETED"
  );

  const reviewedBookingIds = new Set(
    reviews.map((review) => Number(review.booking_id))
  );

  const navigation = [
    {
      id: "overview",
      label: "Dashboard Overview",
      icon: LayoutDashboard,
    },
    {
      id: "services",
      label: "Browse Services",
      icon: BriefcaseBusiness,
    },
    {
      id: "new",
      label: "New Service Request",
      icon: PlusCircle,
    },
    {
      id: "requests",
      label: "My Requests",
      icon: ClipboardList,
    },
    {
      id: "active",
      label: "Active Bookings",
      icon: Clock3,
    },
    {
      id: "history",
      label: "Service History",
      icon: History,
    },
    {
      id: "profile",
      label: "My Profile",
      icon: UserCircle,
    },
  ];

  const pageTitles = {
    overview: "Dashboard Overview",
    services: "Browse Services",
    new: "Create Service Request",
    requests: "My Requests",
    active: "Active Bookings",
    history: "Service History",
    profile: "My Profile",
  };

  async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(
        data.detail?.message ||
          data.detail ||
          data.message ||
          "Something went wrong."
      );

      error.status = response.status;
      error.data = data;

      throw error;
    }

    return data;
  }

  async function loadRequests() {
    try {
      const data = await apiRequest("/requests/");

      const requestList = Array.isArray(data)
        ? data
        : data.requests || data.data || [];

      setRequests(requestList);
    } catch (err) {
      console.error("Unable to load requests:", err);
      setError(err.message || "Unable to load your requests.");
    }
  }

  async function loadBookingsAndReviews() {
    try {
      const [bookingResult, reviewResult] = await Promise.allSettled([
        apiRequest("/bookings/customer/my-bookings"),
        apiRequest("/reviews/customer/my-reviews"),
      ]);

      if (bookingResult.status === "fulfilled") {
        const data = bookingResult.value;

        setBookings(
          Array.isArray(data)
            ? data
            : data.bookings || data.data || []
        );
      } else {
        console.error(
          "Unable to load bookings:",
          bookingResult.reason
        );
      }

      if (reviewResult.status === "fulfilled") {
        const data = reviewResult.value;

        setReviews(
          Array.isArray(data)
            ? data
            : data.reviews || data.data || []
        );
      } else {
        console.error(
          "Unable to load reviews:",
          reviewResult.reason
        );
      }
    } catch (err) {
      console.error("Unable to load booking information:", err);
    }
  }

  async function refreshDashboard() {
    setLoading(true);

    await Promise.all([
      loadRequests(),
      loadBookingsAndReviews(),
    ]);

    setLoading(false);
  }

  useEffect(() => {
    refreshDashboard();
  }, []);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleMapLocationSelect(latitude, longitude) {
    setForm((previous) => ({
      ...previous,
      latitude,
      longitude,
    }));
  }

  function useCurrentLocation() {
    setError("");

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((previous) => ({
          ...previous,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }));

        setSuccess("Your current location has been selected.");
      },
      () => {
        setError(
          "Unable to access your location. Please allow location permission."
        );
      }
    );
  }

  function resetForm() {
    setForm({
      description: "",
      language: "English",
      address: "",
      city: "",
      latitude: 31.2240,
      longitude: 75.7690,
      preferred_radius_km: 10,
    });

    setAiPrediction(null);
  }

  async function createWithAIConfirmation(confirmPrediction) {
    return apiRequest("/requests/", {
      method: "POST",
      body: JSON.stringify({
        ...form,
        preferred_radius_km: Number(form.preferred_radius_km),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        confirm_ai_prediction: confirmPrediction,
      }),
    });
  }

  async function handleCreateRequest(event) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setAiPrediction(null);

    if (!form.description.trim()) {
      setError("Please describe the service you need.");
      return;
    }

    if (!form.address.trim() || !form.city.trim()) {
      setError("Please enter your complete address and city.");
      return;
    }

    setCreatingRequest(true);

    try {
      try {
        await createWithAIConfirmation(false);
      } catch (err) {
        const predictedService = err.data?.detail?.predicted_service;

        if (err.status === 409 && predictedService) {
          setAiPrediction(predictedService);
          setCreatingRequest(false);
          return;
        }

        throw err;
      }

      setSuccess("Your service request has been created successfully!");

      resetForm();

      await loadRequests();

      setActivePage("requests");
    } catch (err) {
      setError(err.message || "Unable to create your request.");
    } finally {
      setCreatingRequest(false);
    }
  }

  async function confirmAIPrediction() {
    setCreatingRequest(true);
    setError("");

    try {
      await createWithAIConfirmation(true);

      setSuccess("Your AI-confirmed service request has been created!");

      resetForm();

      await loadRequests();

      setActivePage("requests");
    } catch (err) {
      setError(err.message || "Unable to confirm the AI prediction.");
    } finally {
      setCreatingRequest(false);
    }
  }

  async function cancelRequest(requestId) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this service request?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await apiRequest(`/requests/${requestId}/cancel`, {
        method: "PATCH",
      });

      setSuccess("Service request cancelled successfully.");

      await loadRequests();
    } catch (err) {
      setError(err.message || "Unable to cancel this request.");
    }
  }

  async function findProfessionals(requestId) {
    setError("");
    setMatchingRequestId(requestId);

    try {
      const data = await apiRequest(
        `/matching/request/${requestId}`
      );

      const professionals =
        data.recommendations ||
        data.matches ||
        data.workers ||
        data.results ||
        data.data ||
        [];

      setMatchingResults((previous) => ({
        ...previous,
        [requestId]: professionals,
      }));
    } catch (err) {
      setError(err.message || "Unable to find professionals.");
    } finally {
      setMatchingRequestId(null);
    }
  }

  async function selectProfessional(requestId, workerId) {
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/offers/request/${requestId}/select/${workerId}`,
        {
          method: "POST",
        }
      );

      setSuccess("Professional selected successfully!");

      setMatchingResults((previous) => ({
        ...previous,
        [requestId]: [],
      }));

      await loadRequests();
      await loadBookingsAndReviews();
    } catch (err) {
      setError(err.message || "Unable to select this professional.");
    }
  }

  function openNewRequest(description = "") {
    setForm((previous) => ({
      ...previous,
      description,
    }));

    setAiPrediction(null);
    setError("");
    setSuccess("");

    setActivePage("new");
  }

  function getStatusClass(status) {
    return String(status || "pending")
      .toLowerCase()
      .replaceAll("_", "-");
  }

  // ==========================================
  // REVIEW FUNCTIONS
  // ==========================================

  function openReviewModal(booking) {
    setSelectedBooking(booking);
    setReviewRating(5);
    setReviewComment("");
    setError("");
    setSuccess("");
  }

  function closeReviewModal() {
    if (submittingReview) return;

    setSelectedBooking(null);
    setReviewRating(5);
    setReviewComment("");
  }

  async function submitReview(event) {
    event.preventDefault();

    if (!selectedBooking) return;

    const bookingId = selectedBooking.booking_id;

    if (reviewedBookingIds.has(Number(bookingId))) {
      setError("You have already reviewed this booking.");
      return;
    }

    if (reviewRating < 1 || reviewRating > 5) {
      setError("Please select a rating between 1 and 5.");
      return;
    }

    setSubmittingReview(true);
    setError("");

    try {
      const result = await apiRequest(
        `/reviews/booking/${bookingId}`,
        {
          method: "POST",
          body: JSON.stringify({
            rating: reviewRating,
            comment: reviewComment.trim() || null,
          }),
        }
      );

      setSuccess(
        result.message || "Your review has been submitted successfully!"
      );

      setSelectedBooking(null);
      setReviewRating(5);
      setReviewComment("");

      await loadBookingsAndReviews();
    } catch (err) {
      setError(err.message || "Unable to submit your review.");
    } finally {
      setSubmittingReview(false);
    }
  }

  function renderReviewModal() {
    if (!selectedBooking) return null;

    return (
      <div
        className="review-modal-overlay"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeReviewModal();
          }
        }}
      >
        <div className="review-modal">
          <div className="review-modal-header">
            <div>
              <span className="review-modal-label">
                SHARE YOUR EXPERIENCE
              </span>

              <h2>Rate Your Service</h2>

              <p>
                Your feedback helps other customers find trusted
                professionals.
              </p>
            </div>

            <button
              type="button"
              className="review-close-button"
              onClick={closeReviewModal}
              disabled={submittingReview}
            >
              <X size={21} />
            </button>
          </div>

          <div className="review-booking-summary">
            <strong>
              {selectedBooking.service_description ||
                "Completed Service"}
            </strong>

            <span>
              Booking ID: #{selectedBooking.booking_id}
            </span>

            <span>
              {selectedBooking.service_address || "Address not available"}
            </span>
          </div>

          <form onSubmit={submitReview}>
            <div className="review-rating-section">
              <label>Your Rating</label>

              <div className="review-star-selector">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={
                      star <= reviewRating
                        ? "review-star active"
                        : "review-star"
                    }
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} out of 5`}
                  >
                    <Star
                      size={31}
                      fill={
                        star <= reviewRating
                          ? "currentColor"
                          : "none"
                      }
                    />
                  </button>
                ))}
              </div>

              <span className="review-rating-text">
                {reviewRating === 5
                  ? "Excellent"
                  : reviewRating === 4
                  ? "Very Good"
                  : reviewRating === 3
                  ? "Good"
                  : reviewRating === 2
                  ? "Fair"
                  : "Poor"}
              </span>
            </div>

            <div className="form-group review-comment-group">
              <label>Write Your Feedback</label>

              <textarea
                value={reviewComment}
                onChange={(event) =>
                  setReviewComment(event.target.value)
                }
                placeholder="Tell us about your experience with this professional..."
                rows="4"
                maxLength={2000}
              />

              <small>
                {reviewComment.length}/2000 characters
              </small>
            </div>

            <div className="review-modal-actions">
              <button
                type="button"
                className="customer-secondary-button"
                onClick={closeReviewModal}
                disabled={submittingReview}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="customer-primary-button"
                disabled={submittingReview}
              >
                {submittingReview ? (
                  "Submitting..."
                ) : (
                  <>
                    Submit Review
                    <Send size={16} />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  function renderCompletedBookings() {
    return (
      <div className="completed-bookings-section">
        <div className="customer-section-heading">
          <div>
            <h2>Completed Bookings</h2>

            <p>
              Rate your completed services and view your previous
              feedback.
            </p>
          </div>
        </div>

        {completedBookings.length === 0 ? (
          <div className="empty-requests">
            <CheckCircle2 size={38} />

            <h3>No completed bookings yet</h3>

            <p>
              Once a professional completes your service, it will
              appear here.
            </p>
          </div>
        ) : (
          <div className="completed-bookings-list">
            {completedBookings.map((booking) => {
              const bookingId = Number(booking.booking_id);

              const existingReview = reviews.find(
                (review) =>
                  Number(review.booking_id) === bookingId
              );

              return (
                <div
                  className="completed-booking-card"
                  key={bookingId}
                >
                  <div className="completed-booking-icon">
                    <CheckCircle2 size={25} />
                  </div>

                  <div className="completed-booking-details">
                    <h3>
                      {booking.service_description ||
                        `Booking #${bookingId}`}
                    </h3>

                    <p>
                      Booking ID: #{bookingId}
                    </p>

                    <p>
                      <MapPin size={14} />
                      {booking.service_address ||
                        "Address not available"}
                    </p>

                    {booking.city && (
                      <p>{booking.city}</p>
                    )}

                    {booking.worker_name && (
                      <p>
                        Professional: <strong>{booking.worker_name}</strong>
                      </p>
                    )}

                    {booking.worker_id && (
                      <p>
                        Worker ID: #{booking.worker_id}
                      </p>
                    )}

                    {booking.booking_date && (
                      <p>
                        Completed booking date:{" "}
                        {new Date(
                          booking.booking_date
                        ).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <div className="completed-booking-actions">
                    {existingReview ? (
                      <div className="review-submitted-status">
                        <span>
                          <CheckCircle2 size={16} />
                          Reviewed
                        </span>

                        <div className="submitted-review-rating">
                          {Array.from(
                            { length: 5 },
                            (_, index) => (
                              <Star
                                key={index}
                                size={15}
                                fill={
                                  index < Number(existingReview.rating)
                                    ? "currentColor"
                                    : "none"
                                }
                              />
                            )
                          )}

                          <strong>
                            {Number(existingReview.rating).toFixed(1)}/5
                          </strong>
                        </div>

                        {existingReview.comment && (
                          <p className="submitted-review-comment">
                            "{existingReview.comment}"
                          </p>
                        )}
                      </div>
                    ) : (
                      <button
                        className="rate-service-button"
                        onClick={() => openReviewModal(booking)}
                      >
                        <Star size={17} />
                        Rate Service
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  function renderRequestCard(request) {
    const status = statusOf(request);

    const professionals = matchingResults[request.id] || [];

    return (
      <div className="request-item" key={request.id}>
        <div className="request-item-icon">
          <House size={22} />
        </div>

        <div className="request-item-details">
          <h3>
            {request.description || `Service Request #${request.id}`}
          </h3>

          <p>
            Request ID: #{request.id}
          </p>

          <p>
            <MapPin size={14} />
            {request.address || "Address not available"}
            {request.city ? `, ${request.city}` : ""}
          </p>

          <p>
            {request.created_at
              ? new Date(request.created_at).toLocaleString()
              : ""}
          </p>

          {request.worker_name && (
            <p>
              Assigned Professional: <strong>{request.worker_name}</strong>
            </p>
          )}
        </div>

        <div className="request-item-status">
          <span className={`status-${getStatusClass(status)}`}>
            {status.replaceAll("_", " ")}
          </span>

          {["PENDING", "MATCHING"].includes(status) && (
            <button
              className="select-worker-button"
              onClick={() => findProfessionals(request.id)}
              disabled={matchingRequestId === request.id}
            >
              {matchingRequestId === request.id
                ? "Finding..."
                : "Choose Professional"}
            </button>
          )}

          {status === "PENDING" && (
            <button
              className="cancel-request-button"
              onClick={() => cancelRequest(request.id)}
            >
              Cancel Request
            </button>
          )}
        </div>

        {professionals.length > 0 && (
          <div className="matching-results">
            <h4>
              <Sparkles size={17} />
              AI Recommended Professionals
            </h4>

            {professionals.map((worker, index) => {
              const workerId =
                worker.worker_id || worker.id || worker.user_id;

              return (
                <div
                  className="matched-worker"
                  key={workerId || index}
                >
                  <div className="matched-worker-avatar">
                    <UserRound size={22} />
                  </div>

                  <div className="matched-worker-info">
                    <strong>
                      {worker.name ||
                        worker.full_name ||
                        worker.worker_name ||
                        "Professional"}
                    </strong>

                    <p>
                      {worker.distance_km !== undefined
                        ? `${worker.distance_km} km away`
                        : worker.distance !== undefined
                        ? `${worker.distance} km away`
                        : "Distance not available"}
                    </p>

                    {worker.rating !== undefined && (
                      <p>Rating: {worker.rating}</p>
                    )}
                  </div>

                  <div className="matching-score">
                    {worker.matching_score !== undefined && (
                      <span>
                        {Math.round(worker.matching_score)}% Match
                      </span>
                    )}

                    {worker.match_score !== undefined && (
                      <span>
                        {Math.round(worker.match_score)}% Match
                      </span>
                    )}

                    {workerId && (
                      <button
                        className="select-worker-button"
                        onClick={() =>
                          selectProfessional(request.id, workerId)
                        }
                      >
                        Select
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {matchingResults[request.id]?.length === 0 && (
          <p className="matching-empty">
            No matching professionals found. Please try again later.
          </p>
        )}
      </div>
    );
  }

  function renderRequestList(list, emptyTitle, emptyText) {
    return (
      <div className="request-list">
        {list.length === 0 ? (
          <div className="empty-requests">
            <ClipboardList size={42} />

            <h3>{emptyTitle}</h3>

            <p>{emptyText}</p>

            <button
              className="customer-primary-button"
              onClick={() => setActivePage("new")}
            >
              Create Service Request
              <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          list.map((request) => renderRequestCard(request))
        )}
      </div>
    );
  }

  function renderRequestForm() {
    return (
      <div className="customer-page-content">
        <div className="customer-section-heading">
          <div>
            <h2>Create a Service Request</h2>
            <p>
              Tell us what service you need. SevaSetu AI will help
              identify and match suitable professionals.
            </p>
          </div>
        </div>

        <form
          className="customer-request-form"
          onSubmit={handleCreateRequest}
        >
          <div className="form-group">
            <label>Describe Your Service Requirement</label>

            <textarea
              name="description"
              value={form.description}
              onChange={updateField}
              placeholder="Example: I need an electrician to repair a ceiling fan..."
              rows="4"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Preferred Language</label>

              <select
                name="language"
                value={form.language}
                onChange={updateField}
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Punjabi">Punjabi</option>
              </select>
            </div>

            <div className="form-group">
              <label>Preferred Search Radius</label>

              <select
                name="preferred_radius_km"
                value={form.preferred_radius_km}
                onChange={updateField}
              >
                <option value="2">2 km</option>
                <option value="5">5 km</option>
                <option value="10">10 km</option>
                <option value="15">15 km</option>
                <option value="25">25 km</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Complete Address</label>

            <input
              type="text"
              name="address"
              value={form.address}
              onChange={updateField}
              placeholder="House number, street, locality"
              required
            />
          </div>

          <div className="form-group">
            <label>City</label>

            <input
              type="text"
              name="city"
              value={form.city}
              onChange={updateField}
              placeholder="Enter your city"
              required
            />
          </div>

          <div className="form-group">
            <div className="map-heading">
              <label>Select Your Location</label>

              <button
                type="button"
                className="location-button"
                onClick={useCurrentLocation}
              >
                <LocateFixed size={16} />
                Use Current Location
              </button>
            </div>

            <p className="map-instruction">
              Click on the map to select your service location.
            </p>

            <div className="customer-map-container">
              <MapContainer
                center={[form.latitude, form.longitude]}
                zoom={13}
                scrollWheelZoom={true}
                style={{
                  height: "320px",
                  width: "100%",
                  borderRadius: "12px",
                }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <LocationMapClick
                  onLocationSelect={handleMapLocationSelect}
                />

                <Marker
                  position={[form.latitude, form.longitude]}
                  icon={locationMarker}
                />
              </MapContainer>
            </div>

            <div className="coordinates-display">
              <MapPin size={15} />

              Latitude: {Number(form.latitude).toFixed(5)}

              &nbsp; | &nbsp;

              Longitude: {Number(form.longitude).toFixed(5)}
            </div>
          </div>

          {aiPrediction && (
            <div className="ai-prediction-box">
              <div>
                <Sparkles size={22} />

                <div>
                  <h3>AI Service Prediction</h3>

                  <p>
                    Our AI system predicts this service as:
                  </p>

                  <strong>
                    {typeof aiPrediction === "string"
                      ? aiPrediction
                      : aiPrediction.service ||
                        aiPrediction.predicted_service ||
                        JSON.stringify(aiPrediction)}
                  </strong>
                </div>
              </div>

              <p>
                Please confirm whether this prediction is correct.
              </p>

              <button
                type="button"
                className="customer-primary-button"
                onClick={confirmAIPrediction}
                disabled={creatingRequest}
              >
                {creatingRequest
                  ? "Creating..."
                  : "Confirm AI Prediction"}
              </button>
            </div>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="customer-secondary-button"
              onClick={resetForm}
            >
              Clear Form
            </button>

            <button
              type="submit"
              className="customer-primary-button"
              disabled={creatingRequest}
            >
              {creatingRequest
                ? "Submitting..."
                : "Submit Service Request"}
              <ArrowRight size={17} />
            </button>
          </div>
        </form>
      </div>
    );
  }

  function renderOverview() {
    const recentRequests = [...requests]
      .sort(
        (a, b) =>
          new Date(b.created_at || 0) -
          new Date(a.created_at || 0)
      )
      .slice(0, 3);

    return (
      <div className="customer-page-content">
        <div className="customer-welcome-section">
          <div>
            <span className="customer-welcome-label">
              CUSTOMER DASHBOARD
            </span>

            <h2>Welcome back, {fullName}!</h2>

            <p>
              Manage your service requests and connect with trusted
              local professionals through SevaSetu.
            </p>

            <button
              className="customer-primary-button"
              onClick={() => setActivePage("new")}
            >
              Request a Service
              <ArrowRight size={17} />
            </button>
          </div>

          <div className="customer-welcome-icon">
            <House size={65} />
          </div>
        </div>

        <div className="customer-overview-grid">
          <div className="customer-overview-card">
            <div className="overview-card-icon">
              <ClipboardList size={23} />
            </div>

            <span>Total Requests</span>

            <strong>{requests.length}</strong>

            <small>All your service requests</small>
          </div>

          <div className="customer-overview-card">
            <div className="overview-card-icon">
              <Clock3 size={23} />
            </div>

            <span>Pending Requests</span>

            <strong>{pendingRequests.length}</strong>

            <small>Waiting for processing</small>
          </div>

          <div className="customer-overview-card">
            <div className="overview-card-icon">
              <CheckCircle2 size={23} />
            </div>

            <span>Completed Services</span>

            <strong>{completedRequests.length}</strong>

            <small>Successfully completed</small>
          </div>
        </div>

        <div className="customer-quick-actions">
          <div className="customer-section-heading">
            <div>
              <h2>Quick Actions</h2>
              <p>Access your most-used customer features.</p>
            </div>
          </div>

          <div className="customer-quick-action-grid">
            <button onClick={() => setActivePage("services")}>
              <BriefcaseBusiness size={23} />
              <span>Browse Services</span>
              <ArrowRight size={17} />
            </button>

            <button onClick={() => setActivePage("requests")}>
              <ClipboardList size={23} />
              <span>My Requests</span>
              <ArrowRight size={17} />
            </button>

            <button onClick={() => setActivePage("active")}>
              <Clock3 size={23} />
              <span>Active Bookings</span>
              <ArrowRight size={17} />
            </button>
          </div>
        </div>

        <div className="customer-recent-section">
          <div className="customer-section-heading">
            <div>
              <h2>Recent Requests</h2>
              <p>Your latest service requests.</p>
            </div>

            <button
              className="customer-text-button"
              onClick={() => setActivePage("requests")}
            >
              View All
              <ArrowRight size={16} />
            </button>
          </div>

          {renderRequestList(
            recentRequests,
            "No requests yet",
            "Your recent service requests will appear here."
          )}
        </div>
      </div>
    );
  }

  function renderServices() {
    const services = [
      {
        name: "AC Repair",
        description: "Installation, repair and maintenance of air conditioners.",
        icon: Wrench,
        prompt: "I need an AC technician for repair or maintenance.",
      },
      {
        name: "Plumbing",
        description: "Tap repair, pipe leakage and plumbing assistance.",
        icon: Droplets,
        prompt: "I need a plumber for plumbing repair work.",
      },
      {
        name: "Electrical Work",
        description: "Electrical repairs, wiring and appliance assistance.",
        icon: Zap,
        prompt: "I need an electrician for electrical repair work.",
      },
      {
        name: "Cleaning",
        description: "Home cleaning and general cleaning assistance.",
        icon: House,
        prompt: "I need a professional for home cleaning.",
      },
      {
        name: "Painting",
        description: "Wall painting and home painting services.",
        icon: Paintbrush,
        prompt: "I need a painter for home painting work.",
      },
      {
        name: "Gardening",
        description: "Garden maintenance and plant care assistance.",
        icon: Trees,
        prompt: "I need a gardener for garden maintenance.",
      },
    ];

    return (
      <div className="customer-page-content">
        <div className="customer-section-heading">
          <div>
            <h2>Available Services</h2>

            <p>
              Choose a service to start creating your request.
              SevaSetu AI will help classify your requirement.
            </p>
          </div>
        </div>

        <div className="customer-service-grid">
          {services.map((service) => {
            const Icon = service.icon;

            return (
              <div
                className="customer-service-card"
                key={service.name}
              >
                <div className="customer-service-icon">
                  <Icon size={27} />
                </div>

                <h3>{service.name}</h3>

                <p>{service.description}</p>

                <button
                  onClick={() => openNewRequest(service.prompt)}
                >
                  Request Service
                  <ArrowRight size={16} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  function renderProfile() {
    return (
      <div className="customer-page-content">
        <div className="customer-section-heading">
          <div>
            <h2>My Profile</h2>

            <p>
              View your account information.
            </p>
          </div>
        </div>

        <div className="customer-profile-card">
          <div className="customer-profile-avatar">
            <UserRound size={42} />
          </div>

          <h2>{fullName}</h2>

          <p>Customer Account</p>

          <div className="customer-profile-details">
            <div>
              <span>Full Name</span>
              <strong>{fullName}</strong>
            </div>

            <div>
              <span>Email Address</span>
              <strong>{email}</strong>
            </div>

            <div>
              <span>Account Type</span>
              <strong>Customer</strong>
            </div>

            <div>
              <span>Total Service Requests</span>
              <strong>{requests.length}</strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function renderPage() {
    switch (activePage) {
      case "overview":
        return renderOverview();

      case "services":
        return renderServices();

      case "new":
        return renderRequestForm();

      case "requests":
        return (
          <div className="customer-page-content">
            <div className="customer-section-heading">
              <div>
                <h2>All Service Requests</h2>
                <p>
                  Track and manage all your submitted requests.
                </p>
              </div>

              <button
                className="customer-secondary-button"
                onClick={refreshDashboard}
                disabled={loading}
              >
                <RefreshCw size={16} />
                {loading ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            {renderRequestList(
              requests,
              "No service requests found",
              "Create your first service request to get started."
            )}
          </div>
        );

      case "active":
        return (
          <div className="customer-page-content">
            <div className="customer-section-heading">
              <div>
                <h2>Active Bookings</h2>
                <p>
                  Services that have been accepted or are currently
                  in progress.
                </p>
              </div>

              <button
                className="customer-secondary-button"
                onClick={refreshDashboard}
                disabled={loading}
              >
                <RefreshCw size={16} />
                {loading ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            {renderRequestList(
              activeBookings,
              "No active bookings",
              "Your accepted and ongoing bookings will appear here."
            )}
          </div>
        );

      case "history":
        return (
          <div className="customer-page-content">
            <div className="customer-section-heading">
              <div>
                <h2>Service History</h2>
                <p>
                  View completed bookings, submit ratings, and
                  access your previous feedback.
                </p>
              </div>

              <button
                className="customer-secondary-button"
                onClick={refreshDashboard}
                disabled={loading}
              >
                <RefreshCw size={16} />
                {loading ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            {renderCompletedBookings()}

            <div className="customer-history-requests">
              <div className="customer-section-heading">
                <div>
                  <h2>Request History</h2>
                  <p>
                    Your completed and cancelled service requests.
                  </p>
                </div>
              </div>

              {renderRequestList(
                historyRequests,
                "No service history",
                "Completed and cancelled requests will appear here."
              )}
            </div>
          </div>
        );

      case "profile":
        return renderProfile();

      default:
        return renderOverview();
    }
  }

  return (
    <div className="customer-dashboard">
      <aside className="customer-sidebar">
        <div className="customer-brand">
          <div className="customer-brand-icon">
            <House size={25} />
          </div>

          <div>
            <h2>SevaSetu</h2>
            <span>Customer Portal</span>
          </div>
        </div>

        <div className="customer-user-info">
          <div className="customer-user-avatar">
            <UserRound size={23} />
          </div>

          <div>
            <strong>{fullName}</strong>
            <span>Customer</span>
          </div>
        </div>

        <div className="customer-menu-heading">
          MAIN MENU
        </div>

        <nav className="customer-menu">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={
                  activePage === item.id ? "selected" : ""
                }
                onClick={() => {
                  setActivePage(item.id);
                  setError("");
                  setSuccess("");
                }}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          className="customer-logout"
          onClick={onLogout}
        >
          <LogOut size={19} />
          <span>Logout</span>
        </button>
      </aside>

      <main className="customer-main">
        <header className="customer-topbar">
          <div>
            <h1>{pageTitles[activePage]}</h1>

            <p>
              SevaSetu / {pageTitles[activePage]}
            </p>
          </div>

          <div className="customer-topbar-right">
            <div className="customer-topbar-avatar">
              <UserRound size={20} />
            </div>

            <span>{fullName}</span>
          </div>
        </header>

        <div className="customer-content">
          {error && (
            <div className="customer-alert customer-error">
              <AlertCircle size={19} />
              <span>{String(error)}</span>

              <button onClick={() => setError("")}>
                ×
              </button>
            </div>
          )}

          {success && (
            <div className="customer-alert customer-success">
              <CheckCircle2 size={19} />
              <span>{success}</span>

              <button onClick={() => setSuccess("")}>
                ×
              </button>
            </div>
          )}

          {renderPage()}
        </div>
      </main>

      {renderReviewModal()}
    </div>
  );
}
