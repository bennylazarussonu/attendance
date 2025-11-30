import { useEffect, useMemo, useState } from "react";
import api from "../api";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from "recharts";

function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export default function ManagerDashboard({ user, onLogout }) {
  const [todayRecords, setTodayRecords] = useState([]);
  const [allRecords, setAllRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const loadData = async () => {
    setLoading(true);
    setMsg("");
    try {
      const [todayRes, allRes] = await Promise.all([
        api.get("/api/attendance/today-status"),
        api.get("/api/attendance/all"),
      ]);
      setTodayRecords(todayRes.data || []);
      setAllRecords(allRes.data || []);
    } catch (err) {
      console.error(err);
      setMsg("Failed to load manager dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalEmployees = useMemo(() => {
    const set = new Set(allRecords.map((r) => r.employeeId));
    return set.size;
  }, [allRecords]);

  const todayStats = useMemo(() => {
    const presentish = todayRecords.filter(
      (r) => r.status === "present" || r.status === "half-day" || r.status === "late"
    ).length;
    const late = todayRecords.filter((r) => r.status === "late").length;

    const absent = todayRecords.filter((r) => r.status === "absent").length;
    return { presentish, late, absent };
  }, [todayRecords]);

  const weeklyTrend = useMemo(() => {
    if (!allRecords.length) return [];
    const now = startOfDay();
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().split("T")[0];

      const recordsForDay = allRecords.filter((r) => {
        const rd = startOfDay(new Date(r.date));
        return rd.getTime() === d.getTime();
      });

      const presentish = recordsForDay.filter(
        (r) =>
          r.status === "present" ||
          r.status === "half-day" ||
          r.status === "late"
      ).length;

      days.push({
        date: key.slice(5),
        present: presentish,
      });
    }
    return days;
  }, [allRecords]);

  const departmentData = useMemo(() => {
    const map = {};
    todayRecords.forEach((r) => {
      const dept = r.department || "Unknown";
      if (!map[dept]) {
        map[dept] = { department: dept, present: 0 };
      }
      if (
        r.status === "present" ||
        r.status === "half-day" ||
        r.status === "late"
      ) {
        map[dept].present += 1;
      }
    });
    return Object.values(map);
  }, [todayRecords]);

  const lateArrivals = useMemo(
    () => todayRecords.filter((r) => r.status === "late"),
    [todayRecords]
  );

  const absentToday = useMemo(
    () => todayRecords.filter((r) => r.status === "absent"),
    [todayRecords]
  );

  return (
    <div className="page">
      <header className="topbar glass">
        <div>
          <h1 className="topbar-title">Manager Dashboard</h1>
          <p className="topbar-subtitle">
            Hello, <strong>{user.name}</strong> — monitoring team attendance.
          </p>
        </div>
        <div className="topbar-right">
          <span className="pill pill-manager">MANAGER</span>
          <button className="secondary-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="layout">
        <section className="grid-3">
          <div className="card glass">
            <h2>Total Employees (with attendance)</h2>
            <p className="big-number">{totalEmployees}</p>
            <p className="muted">
              Unique employees seen in attendance records.
            </p>
          </div>

          <div className="card glass">
            <h2>Today's Attendance</h2>
            <div className="stats-row">
              <div className="stat">
                <span className="stat-label">Present</span>
                <span className="stat-value">{todayStats.presentish}</span>
              </div>
              <div className="stat">
                <span className="stat-label">Late</span>
                <span className="stat-value">{todayStats.late}</span>
              </div>
              <div className="stat">
                <span className="stat-label">Absent</span>
                <span className="stat-value">{todayStats.absent}</span>
              </div>
            </div>
          </div>

          <div className="card glass">
            <div className="card-header">
              <h2>Actions</h2>
              <button className="ghost-btn small" onClick={loadData}>
                Refresh
              </button>
            </div>
            <p className="muted">
              Use export in your existing API for CSV reports.
            </p>
          </div>
        </section>

        <section className="grid-2">
          <div className="card glass">
            <h2>Weekly Attendance Trend</h2>
            {weeklyTrend.length === 0 ? (
              <p>No data yet.</p>
            ) : (
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={weeklyTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="present" stroke="#3b82f6" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="card glass">
            <h2>Department-wise Attendance (Today)</h2>
            {departmentData.length === 0 ? (
              <p>No department data today.</p>
            ) : (
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={departmentData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="department" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="present" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>

        <section className="grid-2">
          <div className="card glass">
            <h2>Late Arrivals Today</h2>
            {lateArrivals.length === 0 ? (
              <p>No late arrivals 🎉</p>
            ) : (
              <ul className="list">
                {lateArrivals.map((r) => (
                  <li key={r._id}>
                    {r.employeeId} —{" "}
                    {r.checkInTime
                      ? new Date(r.checkInTime).toLocaleTimeString()
                      : "No check-in time"}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card glass">
            <h2>Absent Employees (Recorded as Absent)</h2>
            {absentToday.length === 0 ? (
              <p>No one marked absent explicitly.</p>
            ) : (
              <ul className="list">
                {absentToday.map((r) => (
                  <li key={r._id}>{r.employeeId}</li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {loading && <p className="message">Loading data...</p>}
        {msg && <p className="message">{msg}</p>}
      </main>
    </div>
  );
}
