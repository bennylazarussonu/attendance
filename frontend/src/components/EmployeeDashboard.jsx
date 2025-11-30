import { useEffect, useState } from "react";
import api from "../api";

function getCurrentMonthParam() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export default function EmployeeDashboard({ user, onLogout }) {
  const [todayStatus, setTodayStatus] = useState(null);
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const [todayRes, summaryRes, historyRes] = await Promise.all([
        api.get("/api/attendance/today"),
        api.get("/api/attendance/my-summary", {
          params: { month: getCurrentMonthParam() },
        }),
        api.get("/api/attendance/my-history"),
      ]);

      setTodayStatus(todayRes.data);
      setSummary(summaryRes.data);
      const sorted = historyRes.data.sort(
        (a, b) => new Date(b.date) - new Date(a.date)
      );
      setHistory(sorted.slice(0, 7));
    } catch (err) {
      console.error(err);
      setActionMessage("Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCheckIn = async () => {
    setActionMessage("");
    try {
      const res = await api.post("/api/attendance/checkin");
      setTodayStatus(res.data);
      setActionMessage("Checked in successfully ");
    } catch (err) {
      console.error(err);
      setActionMessage(
        err.response?.data?.message || "Check-in failed. Maybe already checked in?"
      );
    }
  };

  const handleCheckOut = async () => {
    setActionMessage("");
    try {
      const res = await api.post("/api/attendance/checkout");
      setTodayStatus(res.data);
      setActionMessage("Checked out successfully ");
    } catch (err) {
      console.error(err);
      setActionMessage(
        err.response?.data?.message || "Check-out failed. Maybe not checked in?"
      );
    }
  };

  const renderTodayText = () => {
    if (!todayStatus) return "No record yet.";
    if (todayStatus.status === "no-record") return "Not checked in";
    const inTime = todayStatus.checkInTime
      ? new Date(todayStatus.checkInTime).toLocaleTimeString()
      : "—";
    const outTime = todayStatus.checkOutTime
      ? new Date(todayStatus.checkOutTime).toLocaleTimeString()
      : "—";
    return `Status: ${todayStatus.status.toUpperCase()} | In: ${inTime} | Out: ${outTime}`;
  };

  return (
    <div className="page">
      <header className="topbar glass">
        <div>
          <h1 className="topbar-title">Employee Dashboard</h1>
          <p className="topbar-subtitle">
            Welcome, <strong>{user.name}</strong> ({user.employeeId})
          </p>
        </div>
        <div className="topbar-right">
          <span className="pill">{user.role.toUpperCase()}</span>
          <button className="secondary-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="layout">
        <section className="grid-3">
          <div className="card glass">
            <h2>Today's Status</h2>
            <p className="status-text">{renderTodayText()}</p>
            <div className="btn-row">
              <button className="primary-btn" onClick={handleCheckIn}>
                Quick Check-In
              </button>
              <button className="ghost-btn" onClick={handleCheckOut}>
                Quick Check-Out
              </button>
            </div>
          </div>

          <div className="card glass">
            <h2>This Month</h2>
            {summary ? (
              <div className="stats-row">
                <div className="stat">
                  <span className="stat-label">Present</span>
                  <span className="stat-value">{summary.present}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Absent</span>
                  <span className="stat-value">{summary.absent}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Late</span>
                  <span className="stat-value">{summary.late}</span>
                </div>
              </div>
            ) : (
              <p>No summary yet.</p>
            )}
          </div>

          <div className="card glass">
            <h2>Total Hours (This Month)</h2>
            <p className="big-number">
              {summary ? summary.totalHours.toFixed(1) : "0.0"}
            </p>
            <p className="muted">hours logged this month</p>
          </div>
        </section>

        <section className="card glass full-width">
          <div className="card-header">
            <h2>Recent Attendance (Last 7 days)</h2>
            <button className="ghost-btn small" onClick={loadData}>
              Refresh
            </button>
          </div>
          {history.length === 0 ? (
            <p>No attendance records yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Check-In</th>
                  <th>Check-Out</th>
                  <th>Total Hours</th>
                </tr>
              </thead>
              <tbody>
                {history.map((r) => (
                  <tr key={r._id}>
                    <td>{new Date(r.date).toLocaleDateString()}</td>
                    <td>{r.status}</td>
                    <td>
                      {r.checkInTime
                        ? new Date(r.checkInTime).toLocaleTimeString()
                        : "—"}
                    </td>
                    <td>
                      {r.checkOutTime
                        ? new Date(r.checkOutTime).toLocaleTimeString()
                        : "—"}
                    </td>
                    <td>{r.totalHours?.toFixed(2) || "0.00"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {loading && <p className="message">Loading data...</p>}
        {actionMessage && <p className="message">{actionMessage}</p>}
      </main>
    </div>
  );
}
