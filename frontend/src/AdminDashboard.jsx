import { useCallback, useEffect, useState } from "react";

import {
  LayoutDashboard,
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  RefreshCw,
  LogOut,
  MapPin,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Database,
  ClipboardList,
  ChartNoAxesCombined,
  Activity,
  House,
  ChevronLeft,
  ChevronRight,
  Radio,
} from "lucide-react";

import "./AdminDashboard.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const HOUSEHOLD_PAGE_SIZE = 20;

async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("sevasetu_token");

  const response = await fetch(`${API}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || "Something went wrong.");
  }

  return data;
}

function formatMetric(value) {
  if (value === undefined || value === null || value === "") {
    return "—";
  }

  const number = Number(value);

  if (Number.isFinite(number)) {
    return Number.isInteger(number)
      ? number.toLocaleString("en-IN")
      : number.toLocaleString("en-IN", {
          maximumFractionDigits: 3,
        });
  }

  return String(value).replaceAll("_", " ");
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getStatusClass(status) {
  return String(status || "pending")
    .toLowerCase()
    .replaceAll("_", "-");
}

export default function AdminDashboard({ user, onLogout }) {
  const [activePage, setActivePage] = useState("dashboard");

  const [workers, setWorkers] = useState([]);

  const [liveRequests, setLiveRequests] = useState([]);
  const [liveRequestTotal, setLiveRequestTotal] = useState(0);
  const [liveRequestLoading, setLiveRequestLoading] = useState(false);
  const [liveRequestError, setLiveRequestError] = useState("");

  const [overview, setOverview] = useState(null);
  const [simulatedWorkers, setSimulatedWorkers] = useState([]);
  const [simulationRequests, setSimulationRequests] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [utilization, setUtilization] = useState([]);

  const [households, setHouseholds] = useState([]);
  const [householdTotal, setHouseholdTotal] = useState(0);
  const [householdPage, setHouseholdPage] = useState(0);
  const [householdLoading, setHouseholdLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [simulationLoading, setSimulationLoading] = useState(true);

  const [actionLoading, setActionLoading] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [simulationError, setSimulationError] = useState("");

  // LOAD REGISTERED WORKERS

  const loadWorkers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/workers/admin/all");
      setWorkers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // LOAD LIVE REQUESTS

  const loadLiveRequests = useCallback(async () => {
    setLiveRequestLoading(true);
    setLiveRequestError("");

    try {
      const data = await apiRequest(
        "/admin/live-requests?limit=100&offset=0"
      );

      setLiveRequests(data.requests || []);
      setLiveRequestTotal(data.total || 0);
    } catch (err) {
      setLiveRequestError(err.message);
    } finally {
      setLiveRequestLoading(false);
    }
  }, []);

  // LOAD HOUSEHOLDS

  const loadHouseholds = useCallback(async (page = 0) => {
    setHouseholdLoading(true);

    try {
      const offset = page * HOUSEHOLD_PAGE_SIZE;

      const data = await apiRequest(
        `/admin/simulation/households?limit=${HOUSEHOLD_PAGE_SIZE}&offset=${offset}`
      );

      setHouseholds(data.households || []);
      setHouseholdTotal(data.total || 0);
      setHouseholdPage(page);
    } catch (err) {
      setSimulationError(err.message);
    } finally {
      setHouseholdLoading(false);
    }
  }, []);

  // LOAD SIMULATION DATA

  const loadSimulationData = useCallback(async () => {
    setSimulationLoading(true);
    setSimulationError("");

    try {
      const [
        overviewData,
        workerData,
        requestData,
        performanceData,
        utilizationData,
        householdData,
      ] = await Promise.all([
        apiRequest("/admin/simulation/overview"),
        apiRequest("/admin/simulation/workers?limit=200"),
        apiRequest("/admin/simulation/requests?limit=1000"),
        apiRequest("/admin/simulation/performance"),
        apiRequest("/admin/simulation/utilization"),
        apiRequest(
          `/admin/simulation/households?limit=${HOUSEHOLD_PAGE_SIZE}&offset=0`
        ),
      ]);

      setOverview(overviewData);
      setSimulatedWorkers(workerData.items || []);
      setSimulationRequests(requestData.items || []);
      setPerformance(performanceData.metrics || []);
      setUtilization(utilizationData.items || []);

      setHouseholds(householdData.households || []);
      setHouseholdTotal(householdData.total || 0);
      setHouseholdPage(0);
    } catch (err) {
      setSimulationError(err.message);
    } finally {
      setSimulationLoading(false);
    }
  }, []);

  // REFRESH ALL DATA

  const loadDashboard = useCallback(() => {
    loadWorkers();
    loadLiveRequests();
    loadSimulationData();
  }, [loadWorkers, loadLiveRequests, loadSimulationData]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // WORKER VERIFICATION

  async function updateVerification(workerId, decision) {
    setActionLoading(workerId);
    setMessage("");
    setError("");

    try {
      const result = await apiRequest(
        `/workers/admin/${workerId}/verification?decision=${decision}`,
        { method: "PATCH" }
      );

      setMessage(
        result.message || `Worker ${decision} successfully.`
      );

      await loadWorkers();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  }

  // STATISTICS

  const pendingWorkers = workers.filter(
    (worker) =>
      String(worker.verification_status).toLowerCase() === "pending"
  );

  const approvedWorkers = workers.filter(
    (worker) =>
      String(worker.verification_status).toLowerCase() === "approved"
  );

  const rejectedWorkers = workers.filter(
    (worker) =>
      String(worker.verification_status).toLowerCase() === "rejected"
  );

  const countRequests = (status) =>
    liveRequests.filter(
      (request) =>
        String(request.status).toLowerCase() === status
    ).length;

  const pendingRequests = countRequests("pending");
  const matchingRequests = countRequests("matching");
  const acceptedRequests = countRequests("accepted");
  const inProgressRequests = countRequests("in_progress");
  const completedRequests = countRequests("completed");
  const cancelledRequests = countRequests("cancelled");

  const totalHouseholdPages = Math.ceil(
    householdTotal / HOUSEHOLD_PAGE_SIZE
  );

  // PAGE TITLES

  const pageTitles = {
    dashboard: "Dashboard Overview",
    workers: "Worker Management",
    "live-requests": "Live Request Monitoring",
    simulation: "Simulation Analytics",
    households: "Household Profiles",
    "simulated-workers": "Simulated Worker Profiles",
    requests: "Demo Requests",
    "visual-analytics": "Visual Analytics",
    performance: "AI Performance",
    utilization: "Worker Utilization",
  };

  // REUSABLE TABLE WRAPPER

  const TableWrapper = ({ children }) => (
    <div className="admin-table-wrapper">
      {children}
    </div>
  );

  // WORKER MANAGEMENT CONTENT

  const WorkerManagement = () => (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <span>LIVE REGISTERED ACCOUNTS</span>
          <h2>Worker Verification and Management</h2>
        </div>
        <BriefcaseBusiness size={25} />
      </div>

      {loading ? (
        <div className="admin-empty">
          <RefreshCw className="admin-spinner" size={32} />
          <p>Loading registered workers...</p>
        </div>
      ) : workers.length === 0 ? (
        <div className="admin-empty">
          <Users size={42} />
          <h3>No Workers Found</h3>
          <p>Registered workers will appear here.</p>
        </div>
      ) : (
        <div className="admin-worker-list">
          {workers.map((worker) => {
            const status = String(
              worker.verification_status || "pending"
            ).toLowerCase();

            return (
              <div
                className="admin-worker-card"
                key={worker.worker_id}
              >
                <div className="admin-worker-avatar">
                  <Users size={23} />
                </div>

                <div className="admin-worker-info">
                  <h3>{worker.full_name}</h3>
                  <p>{worker.email}</p>

                  <div className="admin-worker-location">
                    <MapPin size={14} />
                    {worker.city || "Location not provided"}
                  </div>

                  <div className="admin-worker-details">
                    <span>Worker ID: {worker.worker_id}</span>
                    <span>User ID: {worker.user_id}</span>
                  </div>
                </div>

                <div className="admin-worker-status">
                  <span className={`admin-status ${status}`}>
                    {status}
                  </span>

                  <span className="admin-availability">
                    {worker.is_available
                      ? "Available"
                      : "Unavailable"}
                  </span>
                </div>

                <div className="admin-worker-actions">
                  {status === "pending" && (
                    <>
                      <button
                        className="admin-approve"
                        disabled={actionLoading === worker.worker_id}
                        onClick={() =>
                          updateVerification(
                            worker.worker_id,
                            "approved"
                          )
                        }
                      >
                        <UserCheck size={16} />
                        {actionLoading === worker.worker_id
                          ? "Please wait..."
                          : "Approve"}
                      </button>

                      <button
                        className="admin-reject"
                        disabled={actionLoading === worker.worker_id}
                        onClick={() =>
                          updateVerification(
                            worker.worker_id,
                            "rejected"
                          )
                        }
                      >
                        <UserX size={16} />
                        Reject
                      </button>
                    </>
                  )}

                  {status === "approved" && (
                    <span className="admin-approved-label">
                      <CheckCircle2 size={16} />
                      Verified
                    </span>
                  )}

                  {status === "rejected" && (
                    <span className="admin-rejected-label">
                      <UserX size={16} />
                      Rejected
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );

  // LIVE REQUEST CONTENT

  const LiveRequestContent = () => (
    <>
      <section className="admin-simulation-stats">
        {[
          ["Total Live Requests", liveRequestTotal, ClipboardList],
          ["Pending", pendingRequests, Clock3],
          ["Matching", matchingRequests, Activity],
          ["Accepted", acceptedRequests, UserCheck],
          ["In Progress", inProgressRequests, BriefcaseBusiness],
          ["Completed", completedRequests, CheckCircle2],
          ["Cancelled", cancelledRequests, AlertCircle],
        ].map(([label, value, Icon]) => (
          <div className="simulation-stat-card" key={label}>
            <Icon size={25} />
            <span>{label}</span>
            <strong>{formatMetric(value)}</strong>
            <small>Actual database records</small>
          </div>
        ))}
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <span>ACTUAL CUSTOMER ACTIVITY</span>
            <h2>Service Request Records</h2>
            <p>
              {formatMetric(liveRequestTotal)} real database requests.
            </p>
          </div>

          <button
            className="admin-refresh"
            type="button"
            onClick={loadLiveRequests}
            disabled={liveRequestLoading}
          >
            <RefreshCw
              size={16}
              className={liveRequestLoading ? "admin-spinner" : ""}
            />
            Refresh Requests
          </button>
        </div>

        {liveRequestError && (
          <div className="admin-error">
            <AlertCircle size={19} />
            {liveRequestError}
          </div>
        )}

        {liveRequestLoading ? (
          <div className="admin-empty">
            <RefreshCw className="admin-spinner" size={32} />
            <p>Loading live service requests...</p>
          </div>
        ) : liveRequests.length === 0 ? (
          <div className="admin-empty">
            <ClipboardList size={42} />
            <h3>No Live Requests Found</h3>
            <p>Customer requests will appear here when submitted.</p>
          </div>
        ) : (
          <TableWrapper>
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Customer</th>
                  <th>Service</th>
                  <th>Location</th>
                  <th>Radius</th>
                  <th>Assigned Worker</th>
                  <th>Status</th>
                  <th>Created At</th>
                </tr>
              </thead>

              <tbody>
                {liveRequests.map((request) => (
                  <tr key={request.request_id}>
                    <td>#{request.request_id}</td>

                    <td>
                      <strong>
                        {request.customer_name || "Unknown"}
                      </strong>
                      <br />
                      <small>Customer ID: {request.customer_id}</small>
                    </td>

                    <td>
                      <strong>{request.service_name}</strong>
                      <br />
                      <small>{request.description}</small>
                    </td>

                    <td>
                      <div className="admin-live-location">
                        <MapPin size={14} />
                        <span>
                          {request.city}
                          <br />
                          <small>{request.address}</small>
                        </span>
                      </div>
                    </td>

                    <td>
                      {formatMetric(request.preferred_radius_km)} km
                    </td>

                    <td>
                      {request.assigned_worker ? (
                        <span className="admin-worker-assigned">
                          <UserCheck size={15} />
                          {request.assigned_worker}
                        </span>
                      ) : (
                        <span className="admin-worker-unassigned">
                          Not assigned
                        </span>
                      )}
                    </td>

                    <td>
                      <span
                        className={`admin-live-status ${getStatusClass(
                          request.status
                        )}`}
                      >
                        {formatMetric(request.status)}
                      </span>
                    </td>

                    <td>{formatDate(request.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
        )}

        <div className="admin-live-footer">
          <span>
            Showing {liveRequests.length} of{" "}
            {formatMetric(liveRequestTotal)} requests
          </span>

          <span>
            <Radio size={14} />
            Live database records
          </span>
        </div>
      </section>
    </>
  );

  // HOUSEHOLD CONTENT

  const HouseholdContent = () => (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <span>SYNTHETIC DEMO DATA</span>
          <h2>Household Profiles</h2>
          <p>
            {formatMetric(householdTotal)} fictional household profiles
            generated for platform testing.
          </p>
        </div>
        <House size={27} />
      </div>

      <div className="admin-household-summary">
        <div>
          <Database size={21} />
          <span>Total Demo Households</span>
          <strong>{formatMetric(householdTotal)}</strong>
        </div>

        <span className="admin-demo-badge">
          Synthetic Demo Dataset
        </span>
      </div>

      <TableWrapper>
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>Household ID</th>
              <th>Household Name</th>
              <th>City</th>
              <th>Members</th>
              <th>Latitude</th>
              <th>Longitude</th>
              <th>Linked Request</th>
            </tr>
          </thead>

          <tbody>
            {householdLoading ? (
              <tr>
                <td colSpan="7">Loading household profiles...</td>
              </tr>
            ) : households.length === 0 ? (
              <tr>
                <td colSpan="7">No household profiles found.</td>
              </tr>
            ) : (
              households.map((household) => (
                <tr key={household.household_id}>
                  <td>{household.household_id}</td>
                  <td>{household.household_name}</td>
                  <td>{household.city}</td>
                  <td>{formatMetric(household.household_size)}</td>
                  <td>{household.latitude}</td>
                  <td>{household.longitude}</td>
                  <td>#{household.source_request_id}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </TableWrapper>

      <div className="admin-household-pagination">
        <span>
          Showing{" "}
          {householdTotal === 0
            ? 0
            : householdPage * HOUSEHOLD_PAGE_SIZE + 1}
          {" – "}
          {Math.min(
            (householdPage + 1) * HOUSEHOLD_PAGE_SIZE,
            householdTotal
          )}
          {" of "}
          {formatMetric(householdTotal)} households
        </span>

        <div>
          <button
            type="button"
            disabled={householdPage === 0 || householdLoading}
            onClick={() => loadHouseholds(householdPage - 1)}
          >
            <ChevronLeft size={17} />
            Previous
          </button>

          <strong>
            {householdTotal === 0 ? 0 : householdPage + 1}
            {" / "}
            {totalHouseholdPages}
          </strong>

          <button
            type="button"
            disabled={
              householdPage + 1 >= totalHouseholdPages ||
              householdLoading
            }
            onClick={() => loadHouseholds(householdPage + 1)}
          >
            Next
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );

  // SIMULATED WORKERS CONTENT

  const SimulatedWorkerContent = () => (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <span>SYNTHETIC DATASET</span>
          <h2>Simulated Worker Profiles</h2>
          <p>{simulatedWorkers.length} worker records loaded.</p>
        </div>
        <Users size={25} />
      </div>

      <TableWrapper>
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>Worker ID</th>
              <th>City</th>
              <th>Experience</th>
              <th>Rating</th>
              <th>Skills</th>
              <th>Verification</th>
            </tr>
          </thead>

          <tbody>
            {simulatedWorkers.map((worker, index) => (
              <tr key={worker.worker_id || index}>
                <td>{worker.worker_id}</td>
                <td>{worker.city}</td>
                <td>{worker.experience_years} years</td>
                <td>{worker.average_rating}</td>
                <td>{worker.skills}</td>
                <td>
                  <span className="admin-demo-badge">
                    {worker.verification_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrapper>
    </section>
  );

  // SIMULATED REQUESTS CONTENT

  const DemoRequestContent = () => (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <span>SYNTHETIC DATASET</span>
          <h2>Simulated Service Requests</h2>
          <p>{simulationRequests.length} request records loaded.</p>
        </div>
        <ClipboardList size={25} />
      </div>

      <TableWrapper>
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Service</th>
              <th>City</th>
              <th>Latitude</th>
              <th>Longitude</th>
            </tr>
          </thead>

          <tbody>
            {simulationRequests.map((request, index) => (
              <tr key={request.request_id || index}>
                <td>{request.request_id}</td>
                <td>{request.service_name}</td>
                <td>{request.city}</td>
                <td>{request.latitude}</td>
                <td>{request.longitude}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrapper>
    </section>
  );

  // VISUAL ANALYTICS CONTENT

  const VisualAnalyticsContent = () => (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <span>AI EXPERIMENT VISUALIZATION</span>
          <h2>Visual Analytics & Graphs</h2>
          <p>
            Graphical comparison of the proposed algorithm and baseline
            algorithm using experimental results.
          </p>
        </div>
        <ChartNoAxesCombined size={27} />
      </div>

      <div className="admin-graphs-grid">
        <div className="admin-graph-card">
          <h3>Request Coverage Comparison</h3>
          <p>Percentage of service requests successfully covered.</p>
          <img
            src="/graphs/request_coverage.png"
            alt="Request Coverage Comparison"
          />
        </div>

        <div className="admin-graph-card">
          <h3>Offer Acceptance Rate</h3>
          <p>Comparison of worker offer acceptance rates.</p>
          <img
            src="/graphs/offer_acceptance_rate.png"
            alt="Offer Acceptance Rate Comparison"
          />
        </div>

        <div className="admin-graph-card">
          <h3>Mean Travel Distance</h3>
          <p>Comparison of average worker travel distances.</p>
          <img
            src="/graphs/mean_travel_distance.png"
            alt="Mean Travel Distance Comparison"
          />
        </div>

        <div className="admin-graph-card">
          <h3>Worker Allocation Fairness</h3>
          <p>Comparison of fairness in workload distribution.</p>
          <img
            src="/graphs/worker_fairness.png"
            alt="Worker Fairness Comparison"
          />
        </div>
      </div>
    </section>
  );

  // AI PERFORMANCE CONTENT

  const PerformanceContent = () => (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <span>EXPERIMENTAL EVALUATION</span>
          <h2>Proposed vs Baseline Performance</h2>
          <p>
            Original experiment metrics from comparison_summary.csv.
          </p>
        </div>
        <ChartNoAxesCombined size={25} />
      </div>

      <TableWrapper>
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>Performance Metric</th>
              <th>Proposed Algorithm</th>
              <th>Baseline Algorithm</th>
            </tr>
          </thead>

          <tbody>
            {performance.map((item, index) => (
              <tr key={item.metric || index}>
                <td className="metric-name">
                  {formatMetric(item.metric)}
                </td>
                <td>{formatMetric(item.proposed)}</td>
                <td>{formatMetric(item.baseline)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrapper>
    </section>
  );

  // WORKER UTILIZATION CONTENT

  const UtilizationContent = () => (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <span>WORKFORCE ANALYSIS</span>
          <h2>Simulated Worker Utilization</h2>
          <p>{utilization.length} worker utilization records.</p>
        </div>
        <Activity size={25} />
      </div>

      <TableWrapper>
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>Worker ID</th>
              <th>Proposed Jobs</th>
              <th>Baseline Jobs</th>
            </tr>
          </thead>

          <tbody>
            {utilization.map((worker, index) => (
              <tr key={worker.worker_id || index}>
                <td>{worker.worker_id}</td>
                <td>{formatMetric(worker.proposed_jobs)}</td>
                <td>{formatMetric(worker.baseline_jobs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrapper>
    </section>
  );

  // SIMULATION OVERVIEW CONTENT

  const SimulationContent = () => (
    <>
      {simulationLoading ? (
        <div className="admin-panel admin-empty">
          <RefreshCw className="admin-spinner" size={32} />
          <p>Loading simulation analytics...</p>
        </div>
      ) : overview ? (
        <>
          <section className="admin-simulation-stats">
            <div className="simulation-stat-card">
              <Users size={25} />
              <span>Simulated Workers</span>
              <strong>{formatMetric(overview.workers)}</strong>
              <small>Synthetic worker profiles</small>
            </div>

            <div className="simulation-stat-card">
              <ClipboardList size={25} />
              <span>Service Requests</span>
              <strong>{formatMetric(overview.requests)}</strong>
              <small>Synthetic service requests</small>
            </div>

            <div className="simulation-stat-card">
              <House size={25} />
              <span>Household Profiles</span>
              <strong>{formatMetric(overview.households)}</strong>
              <small>Synthetic household profiles</small>
            </div>

            <div className="simulation-stat-card">
              <ChartNoAxesCombined size={25} />
              <span>Proposed AI Results</span>
              <strong>{formatMetric(overview.proposed_results)}</strong>
              <small>Experimental results</small>
            </div>

            <div className="simulation-stat-card">
              <Activity size={25} />
              <span>Baseline Results</span>
              <strong>{formatMetric(overview.baseline_results)}</strong>
              <small>Comparison results</small>
            </div>
          </section>
        </>
      ) : (
        <div className="admin-empty">
          <AlertCircle size={30} />
          <p>Simulation overview is not available.</p>
        </div>
      )}
    </>
  );

  // PAGE CONTENT SWITCHER

  function renderPage() {
    switch (activePage) {
      case "dashboard":
        return (
          <>
            <section className="admin-welcome">
              <div>
                <span>SEVASETU ADMINISTRATION</span>
                <h2>Welcome, Administrator!</h2>
                <p>
                  Manage registered professionals, monitor platform
                  activity and evaluate intelligent workforce allocation.
                </p>
              </div>
              <ShieldCheck size={65} />
            </section>

            <div className="admin-section-title">
              <span>LIVE PLATFORM DATA</span>
              <h2>Registered Worker Overview</h2>
              <p>
                Actual accounts registered on the SevaSetu platform.
              </p>
            </div>

            <section className="admin-stats">
              <div>
                <Users size={24} />
                <span>Total Registered Workers</span>
                <strong>{workers.length}</strong>
              </div>

              <div>
                <Clock3 size={24} />
                <span>Pending Verification</span>
                <strong>{pendingWorkers.length}</strong>
              </div>

              <div>
                <UserCheck size={24} />
                <span>Approved Workers</span>
                <strong>{approvedWorkers.length}</strong>
              </div>

              <div>
                <UserX size={24} />
                <span>Rejected Workers</span>
                <strong>{rejectedWorkers.length}</strong>
              </div>
            </section>

            <div className="admin-section-title">
              <span>LIVE PLATFORM ACTIVITY</span>
              <h2>Request Overview</h2>
              <p>Summary of actual customer requests.</p>
            </div>

            <section className="admin-simulation-stats">
              <div className="simulation-stat-card">
                <ClipboardList size={25} />
                <span>Total Live Requests</span>
                <strong>{formatMetric(liveRequestTotal)}</strong>
              </div>

              <div className="simulation-stat-card">
                <Clock3 size={25} />
                <span>Pending</span>
                <strong>{formatMetric(pendingRequests)}</strong>
              </div>

              <div className="simulation-stat-card">
                <Activity size={25} />
                <span>Matching</span>
                <strong>{formatMetric(matchingRequests)}</strong>
              </div>

              <div className="simulation-stat-card">
                <UserCheck size={25} />
                <span>Accepted</span>
                <strong>{formatMetric(acceptedRequests)}</strong>
              </div>

              <div className="simulation-stat-card">
                <CheckCircle2 size={25} />
                <span>Completed</span>
                <strong>{formatMetric(completedRequests)}</strong>
              </div>
            </section>

            <div className="admin-section-title">
              <span>RESEARCH DATA</span>
              <h2>Simulation Overview</h2>
              <p>Synthetic datasets used for system evaluation.</p>
            </div>

            {simulationLoading ? (
              <div className="admin-panel admin-empty">
                <RefreshCw className="admin-spinner" size={32} />
                <p>Loading simulation overview...</p>
              </div>
            ) : overview ? (
              <section className="admin-simulation-stats">
                <div className="simulation-stat-card">
                  <Users size={25} />
                  <span>Simulated Workers</span>
                  <strong>{formatMetric(overview.workers)}</strong>
                </div>

                <div className="simulation-stat-card">
                  <House size={25} />
                  <span>Households</span>
                  <strong>{formatMetric(overview.households)}</strong>
                </div>

                <div className="simulation-stat-card">
                  <ClipboardList size={25} />
                  <span>Simulation Requests</span>
                  <strong>{formatMetric(overview.requests)}</strong>
                </div>
              </section>
            ) : null}
          </>
        );

      case "workers":
        return <WorkerManagement />;

      case "live-requests":
        return <LiveRequestContent />;

      case "simulation":
        return <SimulationContent />;

      case "households":
        return <HouseholdContent />;

      case "simulated-workers":
        return <SimulatedWorkerContent />;

      case "requests":
        return <DemoRequestContent />;

      case "visual-analytics":
        return <VisualAnalyticsContent />;

      case "performance":
        return <PerformanceContent />;

      case "utilization":
        return <UtilizationContent />;

      default:
        return <div className="admin-panel">Page not found.</div>;
    }
  }

  // MAIN UI

  return (
    <div className="admin-dashboard">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <ShieldCheck size={23} />
          </div>

          <div>
            <strong>SevaSetu</strong>
            <span>Admin Portal</span>
          </div>
        </div>

        <div className="admin-user">
          <div className="admin-avatar">
            <ShieldCheck size={22} />
          </div>

          <div>
            <strong>{user?.full_name || "Administrator"}</strong>
            <span>Platform Administrator</span>
          </div>
        </div>

        <nav className="admin-menu">
          {[
            ["dashboard", "Dashboard Overview", LayoutDashboard],
            ["workers", "Worker Management", Users],
            ["live-requests", "Live Request Monitoring", Radio],
            ["simulation", "Simulation Analytics", Database],
            ["households", "Household Profiles", House],
            ["simulated-workers", "Simulated Workers", Users],
            ["requests", "Demo Requests", ClipboardList],
            ["visual-analytics", "Visual Analytics", ChartNoAxesCombined],
            ["performance", "AI Performance", Activity],
            ["utilization", "Worker Utilization", BriefcaseBusiness],
          ].map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              className={activePage === id ? "selected" : ""}
              onClick={() => {
                setActivePage(id);
                setMessage("");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        <button className="admin-logout" onClick={onLogout}>
          <LogOut size={18} />
          Logout
        </button>
      </aside>

      {/* MAIN CONTENT */}

      <main className="admin-main">

        <header className="admin-topbar">
          <div>
            <span>PLATFORM MANAGEMENT</span>
            <h1>{pageTitles[activePage]}</h1>
          </div>

          <button
            className="admin-refresh"
            onClick={loadDashboard}
            disabled={
              loading ||
              simulationLoading ||
              liveRequestLoading
            }
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </header>

        {message && (
          <div className="admin-success">
            <CheckCircle2 size={19} />
            {message}
          </div>
        )}

        {error && (
          <div className="admin-error">
            <AlertCircle size={19} />
            {error}
          </div>
        )}

        {simulationError && (
          <div className="admin-error">
            <AlertCircle size={19} />
            Simulation data: {simulationError}
          </div>
        )}

        {renderPage()}

        <footer className="admin-footer">
          SevaSetu © 2026 — Administration Portal
        </footer>
      </main>
    </div>
  );
}