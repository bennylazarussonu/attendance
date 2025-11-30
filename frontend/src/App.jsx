import { useEffect, useState } from "react";
import api from "./api";
import EmployeeDashboard from "./components/EmployeeDashboard";
import ManagerDashboard from "./components/ManagerDashboard";
import "./styles.css";

function App() {
  const [mode, setMode] = useState("login");
  const [user, setUser] = useState(null);
  const [loadingMe, setLoadingMe] = useState(true);

  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
    department: "",
  });

  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoadingMe(false);
      return;
    }

    api
      .get("/api/auth/me")
      .then((res) => {
        setUser(res.data);
      })
      .catch(() => {
        localStorage.removeItem("token");
      })
      .finally(() => setLoadingMe(false));
  }, []);

  const handleInputChange = (e) => {
    setAuthForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const res = await api.post("/api/auth/register", {
        name: authForm.name,
        email: authForm.email,
        password: authForm.password,
        department: authForm.department,
      });

      localStorage.setItem("token", res.data.token);
      setUser(res.data.user);
      setMessage("Registered & logged in successfully!");
    } catch (err) {
      console.error(err);
      setMessage(
        err.response?.data?.message || "Registration failed. Check console."
      );
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const res = await api.post("/api/auth/login", {
        email: authForm.email,
        password: authForm.password,
      });

      localStorage.setItem("token", res.data.token);
      setUser(res.data.user);
      setMessage("Logged in successfully!");
    } catch (err) {
      console.error(err);
      setMessage(err.response?.data?.message || "Login failed. Check console.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setAuthForm({ name: "", email: "", password: "", department: "" });
    setMessage("Logged out.");
  };

  if (loadingMe) {
    return <div className="center-loading">Loading...</div>;
  }

  if (!user) {
    return (
      <div className="auth-container">
        <div className="auth-card glass">
          <h1 className="app-title">Attendance Portal</h1>
          <p className="app-subtitle">
            Track work, time, and attendance in one place.
          </p>

          <div className="tab-row">
            <button
              onClick={() => setMode("login")}
              className={mode === "login" ? "tab active" : "tab"}
            >
              Login
            </button>
            <button
              onClick={() => setMode("register")}
              className={mode === "register" ? "tab active" : "tab"}
            >
              Register
            </button>
          </div>

          {mode === "register" && (
            <form onSubmit={handleRegister} className="form">

              <input
                type="text"
                name="name"
                placeholder="Full Name"
                value={authForm.name}
                onChange={handleInputChange}
                required
              />
              <input
                type="email"
                name="email"
                placeholder="Work Email"
                value={authForm.email}
                onChange={handleInputChange}
                required
              />
              <input
                type="password"
                name="password"
                placeholder="Password"
                value={authForm.password}
                onChange={handleInputChange}
                required
              />
              <input
                type="text"
                name="department"
                placeholder="Department (optional)"
                value={authForm.department}
                onChange={handleInputChange}
              />
              <button type="submit" className="primary-btn">
                Create account
              </button>
            </form>
          )}

          {mode === "login" && (
            <form onSubmit={handleLogin} className="form">
              <input
                type="email"
                name="email"
                placeholder="Email"
                value={authForm.email}
                onChange={handleInputChange}
                required
              />
              <input
                type="password"
                name="password"
                placeholder="Password"
                value={authForm.password}
                onChange={handleInputChange}
                required
              />
              <button type="submit" className="primary-btn">
                Login
              </button>
            </form>
          )}

          {message && <p className="message">{message}</p>}
        </div>
      </div>
    );
  }

  const isManager = user.role === "manager";

  return isManager ? (
    <ManagerDashboard user={user} onLogout={handleLogout} />
  ) : (
    <EmployeeDashboard user={user} onLogout={handleLogout} />
  );
}

export default App;
