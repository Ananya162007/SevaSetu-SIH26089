import { useEffect, useState } from "react";

import {
  Home,
  ClipboardList,
  User,
  LogOut,
  CheckCircle,
  Clock,
  MapPin,
  Briefcase,
  RefreshCw,
  ShieldCheck,
  Power,
  Zap,
  CalendarCheck,
  XCircle,
  Award,
} from "lucide-react";

import "./WorkerDashboard.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const WORKER_SKILLS = [
  "AC Technician",
  "Electrician",
  "Plumber",
  "Carpenter",
  "Painter",
  "Cleaner",
  "Gardener",
];

const DISTANCE_OPTIONS = [5, 10, 15, 20, 30];

function WorkerDashboard({ user, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [offers, setOffers] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);

  // SKILLS EDITING
  const [editingSkills, setEditingSkills] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState([]);

  // PROFILE EDITING
  const [editingProfile, setEditingProfile] = useState(false);

  const [profileForm, setProfileForm] = useState({
    full_name: "",
    city: "",
    experience_years: 0,
    max_service_distance: 15,
  });

  const token = localStorage.getItem("sevasetu_token");

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  // INPUT STYLING

  const profileInputStyle = {
    display: "block",
    width: "100%",
    padding: "12px",
    marginTop: "8px",
    border: "1px solid #cbd5e1",
    borderRadius: "9px",
    fontSize: "14px",
    outline: "none",
    boxSizing: "border-box",
    background: "#ffffff",
    color: "#1e293b",
  };

  // LOAD WORKER DASHBOARD

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const [profileRes, offersRes, bookingsRes] =
        await Promise.all([
          fetch(`${API}/workers/me`, { headers }),
          fetch(`${API}/offers/worker/my-offers`, { headers }),
          fetch(`${API}/bookings/worker/my-bookings`, { headers }),
        ]);

      if (!profileRes.ok || !offersRes.ok || !bookingsRes.ok) {
        throw new Error("Unable to load dashboard data.");
      }

      const profileData = await profileRes.json();
      const offersData = await offersRes.json();
      const bookingsData = await bookingsRes.json();

      setProfile(profileData);

      setProfileForm({
        full_name: profileData.full_name || "",
        city: profileData.city || "",
        experience_years: profileData.experience_years ?? 0,
        max_service_distance:
          profileData.max_service_distance ?? 15,
      });

      setSelectedSkills(
        Array.isArray(profileData.skills)
          ? profileData.skills
          : []
      );

      setOffers(
        Array.isArray(offersData)
          ? offersData
          : offersData.offers || []
      );

      setBookings(
        Array.isArray(bookingsData)
          ? bookingsData
          : bookingsData.bookings || []
      );

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // NAVIGATION

  const navigate = (tab) => {
    setActiveTab(tab);
    setMessage("");
    setError("");
  };

  // RESPOND TO JOB OFFER

  const respondToOffer = async (offerId, decision) => {
    try {
      setProcessing(true);
      setMessage("");
      setError("");

      const response = await fetch(
        `${API}/offers/${offerId}/respond`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({ decision }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to respond to offer."
        );
      }

      setMessage(
        data.message || "Your response has been submitted."
      );

      await loadDashboard();

    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  // START / COMPLETE BOOKING

  const updateBooking = async (bookingId, action) => {
    try {
      setProcessing(true);
      setMessage("");
      setError("");

      const response = await fetch(
        `${API}/bookings/${bookingId}/${action}`,
        {
          method: "PATCH",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to update booking."
        );
      }

      setMessage(
        action === "start"
          ? "Service started successfully!"
          : "Service completed successfully!"
      );

      await loadDashboard();

    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  // UPDATE AVAILABILITY

  const toggleAvailability = async () => {
    if (!profile) return;

    try {
      setProcessing(true);
      setMessage("");
      setError("");

      const newStatus = !profile.is_available;

      const response = await fetch(
        `${API}/workers/availability?is_available=${newStatus}`,
        {
          method: "PATCH",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to update availability."
        );
      }

      setMessage("Availability updated successfully!");

      await loadDashboard();

    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  // ==========================================
  // PROFILE: EDIT AND SAVE
  // ==========================================

  const openProfileEditing = () => {
    setProfileForm({
      full_name: profile?.full_name || "",
      city: profile?.city || "",
      experience_years: profile?.experience_years ?? 0,
      max_service_distance:
        profile?.max_service_distance ?? 15,
    });

    setEditingProfile(true);
    setMessage("");
    setError("");
  };

  const cancelProfileEditing = () => {
    setProfileForm({
      full_name: profile?.full_name || "",
      city: profile?.city || "",
      experience_years: profile?.experience_years ?? 0,
      max_service_distance:
        profile?.max_service_distance ?? 15,
    });

    setEditingProfile(false);
    setError("");
  };

  const saveWorkerProfile = async () => {
    if (!profileForm.full_name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!profileForm.city.trim()) {
      setError("Please enter your city.");
      return;
    }

    const experience = Number(profileForm.experience_years);

    if (
      !Number.isInteger(experience) ||
      experience < 0 ||
      experience > 60
    ) {
      setError("Experience must be between 0 and 60 years.");
      return;
    }

    const distance = Number(
      profileForm.max_service_distance
    );

    if (!DISTANCE_OPTIONS.includes(distance)) {
      setError("Please select a valid working distance.");
      return;
    }

    try {
      setProcessing(true);
      setMessage("");
      setError("");

      const response = await fetch(
        `${API}/workers/me/profile`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            full_name: profileForm.full_name.trim(),
            city: profileForm.city.trim(),
            experience_years: experience,
            max_service_distance: distance,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to update profile."
        );
      }

      setProfile((currentProfile) => ({
        ...currentProfile,
        full_name: data.full_name,
        city: data.city,
        experience_years: data.experience_years,
        max_service_distance: data.max_service_distance,
      }));

      setEditingProfile(false);

      setMessage(
        data.message || "Profile updated successfully!"
      );

    } catch (err) {
      setError(err.message || "Unable to update profile.");
    } finally {
      setProcessing(false);
    }
  };

  // ==========================================
  // WORKER SKILLS: EDIT AND SAVE
  // ==========================================

  const toggleSkillSelection = (skill) => {
    setSelectedSkills((currentSkills) =>
      currentSkills.includes(skill)
        ? currentSkills.filter((item) => item !== skill)
        : [...currentSkills, skill]
    );
  };

  const saveWorkerSkills = async () => {
    if (selectedSkills.length === 0) {
      setError("Please select at least one skill.");
      return;
    }

    try {
      setProcessing(true);
      setMessage("");
      setError("");

      const response = await fetch(
        `${API}/workers/me/skills`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            skills: selectedSkills,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to update your skills."
        );
      }

      setProfile((currentProfile) => ({
        ...currentProfile,
        skills: data.skills || selectedSkills,
      }));

      setSelectedSkills(data.skills || selectedSkills);
      setEditingSkills(false);

      setMessage(
        data.message || "Your skills have been updated."
      );

    } catch (err) {
      setError(err.message || "Unable to update your skills.");
    } finally {
      setProcessing(false);
    }
  };

  const cancelSkillEditing = () => {
    setSelectedSkills(
      Array.isArray(profile?.skills)
        ? profile.skills
        : []
    );

    setEditingSkills(false);
    setError("");
  };

  // STATUS HELPERS

  const normalizedStatus = (status) =>
    String(status || "").toUpperCase();

  const pendingBookings = bookings.filter((booking) =>
    ["CONFIRMED", "IN_PROGRESS"].includes(
      normalizedStatus(booking.booking_status)
    )
  );

  const completedBookings = bookings.filter(
    (booking) =>
      normalizedStatus(booking.booking_status) === "COMPLETED"
  );

  // REUSABLE JOB OFFER CARD

  const renderOfferCard = (offer) => (
    <div
      className="worker-offer-card"
      key={offer.offer_id}
    >
      <div className="worker-offer-icon">
        <Zap size={25} />
      </div>

      <div className="worker-offer-details">

        <span>
          REQUEST #{offer.request_id}
        </span>

        <h3>Service Opportunity</h3>

        <p>
          {offer.description || "Service request"}
        </p>

        <div className="worker-offer-location">
          <MapPin size={15} />
          {offer.city || "Location not specified"}
        </div>

        <div className="worker-match-score">
          AI Matching Score:{" "}
          <strong>
            {Number(
              offer.matching_score || 0
            ).toFixed(1)}%
          </strong>
        </div>

        {offer.expires_at && (
          <small>
            Expires:{" "}
            {new Date(
              offer.expires_at
            ).toLocaleString()}
          </small>
        )}

      </div>

      <div className="worker-offer-actions">

        <button
          className="worker-accept"
          disabled={processing}
          onClick={() =>
            respondToOffer(offer.offer_id, "accepted")
          }
        >
          <CheckCircle size={16} />
          Accept
        </button>

        <button
          className="worker-reject"
          disabled={processing}
          onClick={() =>
            respondToOffer(offer.offer_id, "rejected")
          }
        >
          <XCircle size={16} />
          Reject
        </button>

      </div>
    </div>
  );

  // REUSABLE BOOKING CARD

  const renderBookingCard = (booking) => {
    const status = normalizedStatus(
      booking.booking_status
    );

    return (
      <div
        className="worker-booking-card"
        key={booking.booking_id}
      >

        <div>

          <span>
            BOOKING #{booking.booking_id}
          </span>

          <h3>
            Service Request #{booking.request_id}
          </h3>

          <p>
            {booking.service_description || "Service request"}
          </p>

          <p className="worker-offer-location">
            <MapPin size={15} />
            {booking.city || "Location not specified"}
          </p>

          <span className="worker-booking-status">
            {status.replace("_", " ")}
          </span>

        </div>

        <div className="worker-booking-actions">

          {status === "CONFIRMED" && (
            <button
              className="worker-start"
              disabled={processing}
              onClick={() =>
                updateBooking(booking.booking_id, "start")
              }
            >
              <Zap size={16} />
              Start Service
            </button>
          )}

          {status === "IN_PROGRESS" && (
            <button
              className="worker-complete"
              disabled={processing}
              onClick={() =>
                updateBooking(booking.booking_id, "complete")
              }
            >
              <CheckCircle size={16} />
              Complete Service
            </button>
          )}

          {status === "COMPLETED" && (
            <span className="worker-booking-status">
              <CheckCircle size={15} />
              Service Completed
            </span>
          )}

        </div>

      </div>
    );
  };

  // LOADING SCREEN

  if (loading && !profile) {
    return (
      <div className="worker-loading">

        <RefreshCw
          size={38}
          className="worker-spinner"
        />

        <h2>Loading Worker Workspace...</h2>

        <p>
          Please wait while we prepare your dashboard.
        </p>

      </div>
    );
  }

  // MAIN DASHBOARD

  return (
    <div className="worker-dashboard">

      {/* SIDEBAR */}

      <aside className="worker-sidebar">

        <div className="worker-brand">

          <div className="worker-brand-icon">
            <Briefcase size={24} color="white" />
          </div>

          <div>
            <strong>SEVASETU</strong>
            <span>WORKER PORTAL</span>
          </div>

        </div>

        {/* WORKER PROFILE */}

        <div className="worker-profile">

          <div className="worker-avatar">
            {profile?.full_name?.charAt(0) || "W"}
          </div>

          <div>
            <strong>
              {profile?.full_name || user?.full_name || "Worker"}
            </strong>

            <span>Verified Professional</span>
          </div>

        </div>

        {/* NAVIGATION */}

        <nav className="worker-menu">

          <a
            href="#dashboard"
            className={
              activeTab === "dashboard" ? "selected" : ""
            }
            onClick={(e) => {
              e.preventDefault();
              navigate("dashboard");
            }}
          >
            <Home size={19} />
            Dashboard
          </a>

          <a
            href="#offers"
            className={
              activeTab === "offers" ? "selected" : ""
            }
            onClick={(e) => {
              e.preventDefault();
              navigate("offers");
            }}
          >
            <Briefcase size={19} />
            New Job Offers
          </a>

          <a
            href="#bookings"
            className={
              activeTab === "bookings" ? "selected" : ""
            }
            onClick={(e) => {
              e.preventDefault();
              navigate("bookings");
            }}
          >
            <ClipboardList size={19} />
            My Bookings
          </a>

          <a
            href="#profile"
            className={
              activeTab === "profile" ? "selected" : ""
            }
            onClick={(e) => {
              e.preventDefault();
              navigate("profile");
            }}
          >
            <User size={19} />
            My Profile
          </a>

        </nav>

        <button
          className="worker-logout"
          onClick={onLogout}
        >
          <LogOut size={19} />
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}

      <main className="worker-main">

        {/* TOP BAR */}

        <header className="worker-topbar">

          <div>

            <span>SEVASETU / WORKER WORKSPACE</span>

            <h1>
              {activeTab === "dashboard" && "Worker Dashboard"}
              {activeTab === "offers" && "Incoming Job Offers"}
              {activeTab === "bookings" && "My Bookings"}
              {activeTab === "profile" && "My Profile"}
            </h1>

          </div>

          <button
            className="worker-refresh"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

        </header>

        {/* SUCCESS MESSAGE */}

        {message && (
          <div className="worker-success">
            <CheckCircle size={19} />
            {message}
          </div>
        )}

        {/* ERROR MESSAGE */}

        {error && (
          <div className="worker-error">
            <XCircle size={19} />
            {error}
          </div>
        )}

        {/* ================================== */}
        {/* DASHBOARD TAB */}
        {/* ================================== */}

        {activeTab === "dashboard" && (
          <>

            <section className="worker-welcome">

              <div>

                <span>YOUR COMMUNITY, CONNECTED</span>

                <h2>
                  Welcome, {profile?.full_name || "Professional"}!
                </h2>

                <p>
                  Your skills make a difference in your community.
                  Manage your service requests, connect with customers
                  and grow your professional journey with SevaSetu.
                </p>

                <div className="worker-verification">
                  <ShieldCheck size={17} />

                  Verification Status:{" "}

                  <strong>
                    {profile?.verification_status || "Pending"}
                  </strong>
                </div>

              </div>

              <div className="worker-availability">

                <span>YOUR AVAILABILITY</span>

                <strong>
                  {profile?.is_available
                    ? "Available"
                    : "Unavailable"}
                </strong>

                <button
                  onClick={toggleAvailability}
                  disabled={processing}
                >
                  <Power size={16} />

                  {profile?.is_available
                    ? "Go Unavailable"
                    : "Go Available"}
                </button>

              </div>

            </section>

            {/* STATISTICS */}

            <section className="worker-stats">

              <div>
                <Briefcase size={25} />
                <span>New Job Offers</span>
                <strong>{offers.length}</strong>
              </div>

              <div>
                <Clock size={25} />
                <span>Active Bookings</span>
                <strong>{pendingBookings.length}</strong>
              </div>

              <div>
                <CheckCircle size={25} />
                <span>Completed Jobs</span>
                <strong>{completedBookings.length}</strong>
              </div>

              <div>
                <ShieldCheck size={25} />
                <span>Verification</span>
                <strong>
                  {profile?.verification_status || "Pending"}
                </strong>
              </div>

            </section>

            {/* RECENT OFFERS */}

            <section className="worker-panel">

              <div className="worker-panel-heading">

                <div>
                  <span>OPPORTUNITIES</span>
                  <h2>Incoming Job Offers</h2>
                </div>

                <Briefcase size={25} />

              </div>

              {offers.length === 0 ? (

                <div className="worker-empty">
                  <Briefcase size={35} />
                  <h3>No new job offers</h3>
                  <p>
                    New service opportunities will appear here
                    when customers select you.
                  </p>
                </div>

              ) : (

                <div className="worker-offer-list">
                  {offers.slice(0, 3).map(renderOfferCard)}
                </div>

              )}

              {offers.length > 3 && (
                <button
                  className="worker-refresh"
                  onClick={() => navigate("offers")}
                >
                  View All Offers
                </button>
              )}

            </section>

            {/* RECENT BOOKINGS */}

            <section className="worker-panel">

              <div className="worker-panel-heading">

                <div>
                  <span>SERVICE MANAGEMENT</span>
                  <h2>Recent Bookings</h2>
                </div>

                <CalendarCheck size={25} />

              </div>

              {bookings.length === 0 ? (

                <div className="worker-empty">
                  <CalendarCheck size={35} />
                  <h3>No bookings yet</h3>
                  <p>
                    Accepted service requests will appear here.
                  </p>
                </div>

              ) : (

                <div className="worker-booking-list">
                  {bookings.slice(0, 3).map(renderBookingCard)}
                </div>

              )}

              {bookings.length > 3 && (
                <button
                  className="worker-refresh"
                  onClick={() => navigate("bookings")}
                >
                  View All Bookings
                </button>
              )}

            </section>

          </>
        )}

        {/* ================================== */}
        {/* JOB OFFERS TAB */}
        {/* ================================== */}

        {activeTab === "offers" && (

          <section className="worker-panel">

            <div className="worker-panel-heading">

              <div>
                <span>YOUR OPPORTUNITIES</span>
                <h2>All Incoming Job Offers</h2>
              </div>

              <Briefcase size={25} />

            </div>

            {offers.length === 0 ? (

              <div className="worker-empty">
                <Briefcase size={40} />
                <h3>No pending job offers</h3>
                <p>
                  Keep your profile updated and availability on
                  to receive new opportunities.
                </p>
              </div>

            ) : (

              <div className="worker-offer-list">
                {offers.map(renderOfferCard)}
              </div>

            )}

          </section>

        )}

        {/* ================================== */}
        {/* BOOKINGS TAB */}
        {/* ================================== */}

        {activeTab === "bookings" && (

          <section className="worker-panel">

            <div className="worker-panel-heading">

              <div>
                <span>SERVICE MANAGEMENT</span>
                <h2>My Bookings</h2>
              </div>

              <CalendarCheck size={25} />

            </div>

            {bookings.length === 0 ? (

              <div className="worker-empty">
                <CalendarCheck size={40} />
                <h3>No bookings yet</h3>
                <p>
                  Your accepted service requests will appear here.
                </p>
              </div>

            ) : (

              <div className="worker-booking-list">
                {bookings.map(renderBookingCard)}
              </div>

            )}

          </section>

        )}

        {/* ================================== */}
        {/* PROFILE TAB */}
        {/* ================================== */}

        {activeTab === "profile" && (

          <section className="worker-panel">

            <div className="worker-panel-heading">

              <div>
                <span>PROFESSIONAL INFORMATION</span>
                <h2>My Profile</h2>
              </div>

              <User size={25} />

            </div>

            {/* PROFILE HEADER */}

            <div className="worker-profile">

              <div className="worker-avatar">
                {profile?.full_name?.charAt(0) || "W"}
              </div>

              <div>
                <strong>
                  {profile?.full_name || user?.full_name}
                </strong>

                <span>SevaSetu Professional</span>
              </div>

            </div>

            {/* EDIT PROFILE SECTION */}

            <div
              className="worker-panel"
              style={{ marginTop: "22px" }}
            >

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                  marginBottom: "20px",
                }}
              >

                <div>
                  <h3 style={{ margin: 0 }}>
                    Professional Information
                  </h3>

                  <p
                    style={{
                      color: "#64748b",
                      margin: "6px 0 0",
                    }}
                  >
                    Manage your personal and professional details.
                  </p>
                </div>

                {!editingProfile && (
                  <button
                    className="worker-refresh"
                    onClick={openProfileEditing}
                  >
                    Edit Profile
                  </button>
                )}

              </div>

              {editingProfile ? (

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "18px",
                  }}
                >

                  {/* FULL NAME */}

                  <label>
                    <strong>Full Name</strong>

                    <input
                      type="text"
                      value={profileForm.full_name}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          full_name: e.target.value,
                        })
                      }
                      disabled={processing}
                      maxLength={100}
                      style={profileInputStyle}
                      placeholder="Enter your full name"
                    />
                  </label>

                  {/* CITY */}

                  <label>
                    <strong>City</strong>

                    <input
                      type="text"
                      value={profileForm.city}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          city: e.target.value,
                        })
                      }
                      disabled={processing}
                      maxLength={100}
                      style={profileInputStyle}
                      placeholder="Enter your city"
                    />
                  </label>

                  {/* EXPERIENCE */}

                  <label>
                    <strong>Experience (Years)</strong>

                    <input
                      type="number"
                      min="0"
                      max="60"
                      step="1"
                      value={profileForm.experience_years}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          experience_years: e.target.value,
                        })
                      }
                      disabled={processing}
                      style={profileInputStyle}
                    />
                  </label>

                  {/* WORKING DISTANCE */}

                  <label>
                    <strong>Maximum Working Distance</strong>

                    <select
                      value={profileForm.max_service_distance}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          max_service_distance: Number(e.target.value),
                        })
                      }
                      disabled={processing}
                      style={profileInputStyle}
                    >

                      {DISTANCE_OPTIONS.map((distance) => (
                        <option
                          key={distance}
                          value={distance}
                        >
                          {distance} KM
                        </option>
                      ))}

                    </select>

                    <small
                      style={{
                        display: "block",
                        marginTop: "7px",
                        color: "#64748b",
                      }}
                    >
                      Maximum distance you are willing to travel
                      for a service request.
                    </small>

                  </label>

                  {/* BUTTONS */}

                  <div
                    style={{
                      gridColumn: "1 / -1",
                      display: "flex",
                      gap: "10px",
                      flexWrap: "wrap",
                      marginTop: "8px",
                    }}
                  >

                    <button
                      className="worker-accept"
                      onClick={saveWorkerProfile}
                      disabled={processing}
                    >
                      {processing
                        ? "Saving..."
                        : "Save Profile"}
                    </button>

                    <button
                      className="worker-reject"
                      onClick={cancelProfileEditing}
                      disabled={processing}
                    >
                      Cancel
                    </button>

                  </div>

                </div>

              ) : (

                <div className="worker-stats">

                  <div>
                    <User size={22} />
                    <span>Full Name</span>
                    <strong>
                      {profile?.full_name || "Not available"}
                    </strong>
                  </div>

                  <div>
                    <MapPin size={22} />
                    <span>City</span>
                    <strong>
                      {profile?.city || "Not available"}
                    </strong>
                  </div>

                  <div>
                    <Award size={22} />
                    <span>Experience</span>
                    <strong>
                      {profile?.experience_years ?? 0} years
                    </strong>
                  </div>

                  <div>
                    <ShieldCheck size={22} />
                    <span>Verification</span>
                    <strong>
                      {profile?.verification_status || "Pending"}
                    </strong>
                  </div>

                  <div>
                    <MapPin size={22} />
                    <span>Maximum Working Distance</span>
                    <strong>
                      {profile?.max_service_distance ?? 15} KM
                    </strong>
                  </div>

                </div>

              )}

            </div>

            {/* WORKER SKILLS */}

            <div
              className="worker-panel"
              style={{ marginTop: "22px" }}
            >

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                  marginBottom: "14px",
                }}
              >

                <div>
                  <h3 style={{ margin: 0 }}>
                    My Professional Skills
                  </h3>

                  <p
                    style={{
                      margin: "6px 0 0",
                      color: "#64748b",
                    }}
                  >
                    These skills help SevaSetu match you with
                    relevant service requests.
                  </p>
                </div>

                {!editingSkills && (
                  <button
                    className="worker-refresh"
                    onClick={() => {
                      setSelectedSkills(
                        Array.isArray(profile?.skills)
                          ? profile.skills
                          : []
                      );

                      setEditingSkills(true);
                      setMessage("");
                      setError("");
                    }}
                  >
                    Edit Skills
                  </button>
                )}

              </div>

              {editingSkills ? (

                <>

                  <p
                    style={{
                      color: "#64748b",
                      marginBottom: "12px",
                    }}
                  >
                    Select all services you are qualified to
                    provide. Choose at least one.
                  </p>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(190px, 1fr))",
                      gap: "10px",
                    }}
                  >

                    {WORKER_SKILLS.map((skill) => {
                      const isSelected =
                        selectedSkills.includes(skill);

                      return (
                        <label
                          key={skill}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "9px",
                            padding: "12px",
                            border: isSelected
                              ? "1px solid #2563eb"
                              : "1px solid #dbe3ef",
                            borderRadius: "10px",
                            background: isSelected
                              ? "#eff6ff"
                              : "#ffffff",
                            color: isSelected
                              ? "#1d4ed8"
                              : "#334155",
                            cursor: "pointer",
                            fontWeight: isSelected ? 600 : 500,
                          }}
                        >

                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() =>
                              toggleSkillSelection(skill)
                            }
                            disabled={processing}
                            style={{
                              accentColor: "#2563eb",
                            }}
                          />

                          {skill}

                        </label>
                      );
                    })}

                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      flexWrap: "wrap",
                      marginTop: "18px",
                    }}
                  >

                    <button
                      className="worker-accept"
                      onClick={saveWorkerSkills}
                      disabled={
                        processing ||
                        selectedSkills.length === 0
                      }
                    >
                      {processing
                        ? "Saving..."
                        : "Save Changes"}
                    </button>

                    <button
                      className="worker-reject"
                      onClick={cancelSkillEditing}
                      disabled={processing}
                    >
                      Cancel
                    </button>

                  </div>

                </>

              ) : (

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "10px",
                    minHeight: "42px",
                    alignItems: "center",
                  }}
                >

                  {Array.isArray(profile?.skills) &&
                  profile.skills.length > 0 ? (

                    profile.skills.map((skill) => (
                      <span
                        key={skill}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          padding: "9px 13px",
                          borderRadius: "20px",
                          background: "#eff6ff",
                          color: "#1d4ed8",
                          border: "1px solid #bfdbfe",
                          fontSize: "13px",
                          fontWeight: 600,
                        }}
                      >
                        {skill}
                      </span>
                    ))

                  ) : (

                    <p
                      style={{
                        color: "#64748b",
                        margin: 0,
                      }}
                    >
                      No skills added yet. Select Edit Skills
                      to add your professional skills.
                    </p>

                  )}

                </div>

              )}

            </div>

            {/* ACCOUNT AVAILABILITY */}

            <div
              className="worker-panel"
              style={{ marginTop: "22px" }}
            >

              <h3>Account Availability</h3>

              <p>
                {profile?.is_available
                  ? "Your profile is currently available for new service requests."
                  : "Your profile is currently unavailable for new service requests."}
              </p>

              <button
                className={
                  profile?.is_available
                    ? "worker-accept"
                    : "worker-start"
                }
                disabled={processing}
                onClick={toggleAvailability}
              >
                <Power size={17} />

                {profile?.is_available
                  ? "Go Unavailable"
                  : "Go Available"}
              </button>

            </div>

          </section>

        )}

        {/* FOOTER */}

        <footer className="worker-footer">
          SevaSetu © 2026 — Connecting Communities,
          Empowering Local Workers
        </footer>

      </main>

    </div>
  );
}

export default WorkerDashboard;