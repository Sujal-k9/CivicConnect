
import React, { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

const styles = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

* { box-sizing:border-box; }
body { margin:0; font-family:Inter,sans-serif; background:#f4f7fb; color:#172033; }
button,input,textarea,select { font:inherit; }
button { cursor:pointer; }
.app { min-height:100vh; }
.auth-page { min-height:100vh; display:grid; grid-template-columns:1fr 1fr; }
.auth-side { background:#102d2a; color:white; padding:70px; display:flex; flex-direction:column; justify-content:center; }
.auth-side h1 { font-size:48px; line-height:1.1; margin:20px 0; }
.auth-side p { color:#b9d3cb; line-height:1.8; max-width:430px; }
.auth-card { background:white; display:flex; align-items:center; justify-content:center; padding:35px; }
.auth-form { width:100%; max-width:410px; }
.auth-form h2 { font-size:29px; margin-bottom:8px; }
.muted { color:#8993a5; font-size:14px; }
.field { margin:18px 0; }
.field label { display:block; font-size:13px; font-weight:600; margin-bottom:8px; }
.field input,.field textarea,.field select {
 width:100%; padding:13px; border:1px solid #dce3ec; border-radius:9px; outline:none; background:white;
}
.field input:focus,.field textarea:focus,.field select:focus { border-color:#0d9678; }
.field textarea { min-height:105px; resize:vertical; }
.btn { border:0; border-radius:9px; padding:12px 18px; font-weight:600; }
.btn-primary { background:#07866d; color:white; }
.btn-primary:hover { background:#066d59; }
.btn-light { background:#edf3f1; color:#176a58; }
.btn-danger { background:#fff0f0; color:#cf4545; }
.btn-full { width:100%; }
.auth-switch { margin-top:22px; text-align:center; font-size:14px; }
.link { color:#07866d; font-weight:700; cursor:pointer; }
.layout { display:flex; min-height:100vh; }
.sidebar { width:250px; flex-shrink:0; background:#102d2a; color:white; padding:27px 18px; }
.brand { font-size:23px; font-weight:800; padding:8px 12px 30px; }
.brand span { color:#47d3a8; }
.nav-label { color:#78988f; font-size:11px; letter-spacing:1.5px; padding:10px 12px; }
.nav-item { display:block; width:100%; text-align:left; border:0; background:transparent; color:#b9d0c9; padding:13px 14px; border-radius:8px; margin:3px 0; }
.nav-item.active,.nav-item:hover { background:#214d42; color:white; }
.sidebar-bottom { margin-top:auto; padding:20px 10px 0; color:#b9d0c9; font-size:13px; }
.main { flex:1; min-width:0; }
.topbar { height:75px; background:white; border-bottom:1px solid #e9edf2; display:flex; align-items:center; justify-content:space-between; padding:0 35px; }
.topbar h2 { font-size:19px; margin:0; }
.user-info { display:flex; align-items:center; gap:12px; font-size:13px; }
.avatar { width:37px; height:37px; border-radius:50%; background:#d9f4e9; color:#087c60; display:grid; place-items:center; font-weight:800; }
.content { padding:32px 35px; max-width:1450px; margin:auto; }
.heading { display:flex; justify-content:space-between; align-items:center; gap:15px; margin-bottom:25px; }
.heading h1 { font-size:25px; margin:0 0 7px; }
.stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:17px; margin-bottom:25px; }
.stat { background:white; padding:21px; border-radius:13px; border:1px solid #edf0f4; }
.stat-label { color:#8a94a5; font-size:13px; }
.stat-number { font-size:30px; font-weight:800; margin-top:12px; }
.panel { background:white; padding:23px; border-radius:13px; border:1px solid #edf0f4; margin-bottom:20px; }
.panel-title { display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; }
.panel-title h3 { margin:0; font-size:17px; }
.grid-two { display:grid; grid-template-columns:1.2fr .8fr; gap:20px; }
.complaint { border:1px solid #e9edf2; border-radius:11px; padding:17px; margin-bottom:13px; }
.complaint-head { display:flex; justify-content:space-between; gap:10px; }
.complaint h3 { margin:0 0 8px; font-size:16px; }
.complaint p { color:#7c8798; font-size:13px; line-height:1.6; }
.meta { color:#8792a2; font-size:12px; display:flex; gap:15px; flex-wrap:wrap; }
.status { display:inline-block; border-radius:30px; padding:6px 10px; font-size:11px; font-weight:700; background:#eef2f5; color:#637080; }
.status.Submitted { background:#e7f0ff; color:#3568b2; }
.status.Under-Review { background:#fff3d9; color:#9a6b13; }
.status.Assigned { background:#f0eaff; color:#7852b5; }
.status.In-Progress { background:#e3f5ff; color:#23749a; }
.status.Resolved,.status.Closed { background:#e1f7eb; color:#198455; }
.complaint-image { width:100%; max-height:180px; object-fit:cover; border-radius:8px; margin-top:12px; }
.form-grid { display:grid; grid-template-columns:1fr 1fr; gap:0 15px; }
.table-wrap { overflow-x:auto; }
table { width:100%; border-collapse:collapse; min-width:600px; }
th,td { text-align:left; padding:14px 12px; border-bottom:1px solid #edf0f4; font-size:13px; }
th { color:#8993a5; font-weight:600; }
.actions { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
.actions select { padding:8px; border:1px solid #dce3ec; border-radius:7px; }
.empty { padding:45px 15px; text-align:center; color:#8a94a5; }
.notice { padding:12px 14px; border-radius:8px; margin:12px 0; font-size:13px; }
.error { background:#fff0f0; color:#bb3333; }
.success { background:#e7f8ef; color:#147c4b; }
.mobile-menu { display:none; }
@media(max-width:900px) {
 .sidebar { width:205px; }
 .stats { grid-template-columns:repeat(2,1fr); }
 .grid-two { grid-template-columns:1fr; }
 .content { padding:22px 17px; }
 .topbar { padding:0 18px; }
}
@media(max-width:650px) {
 .auth-page { grid-template-columns:1fr; }
 .auth-side { padding:35px 25px; }
 .auth-side h1 { font-size:35px; }
 .sidebar { display:none; }
 .topbar { height:65px; }
 .heading { align-items:flex-start; flex-direction:column; }
 .stats { gap:10px; }
 .stat { padding:15px; }
 .stat-number { font-size:24px; }
 .form-grid { grid-template-columns:1fr; }
}

/* Notifications */
.notification-bell { position:relative; font-size:19px; padding:9px 13px; }
.notification-count {
 position:absolute; top:-7px; right:-7px; background:#ef4444; color:white;
 border-radius:20px; min-width:19px; height:19px; padding:2px 5px;
 font-size:11px; font-weight:700; display:flex; align-items:center; justify-content:center;
}
.notification-item {
 display:flex; align-items:flex-start; gap:14px; padding:17px;
 border-bottom:1px solid #edf0f4; cursor:pointer; border-radius:8px;
}
.notification-item:hover { background:#f6f8fb; }
.notification-item.unread { background:#eff8f5; }
.notification-icon { font-size:21px; }
.notification-link { display:inline-block; margin-top:6px; color:#0d9b70; font-size:12px; font-weight:600; }
.unread-dot { width:9px; height:9px; background:#10b981; border-radius:50%; margin-top:6px; }
/* Complaint timeline */
.timeline-details { background:#f6f8fb; border-radius:10px; padding:15px; margin-top:15px; }
.timeline-details p { margin:8px 0; font-size:13px; }
.timeline { margin-top:25px; padding-left:10px; }
.timeline-item { display:flex; gap:17px; position:relative; padding-bottom:28px; }
.timeline-item:not(:last-child)::before {
 content:""; position:absolute; left:7px; top:16px; bottom:0; width:2px; background:#dce8e3;
}
.timeline-marker {
 width:16px; height:16px; border-radius:50%; background:#10b981;
 border:3px solid #d9f5e9; flex-shrink:0; z-index:1;
}
.timeline-content { flex:1; background:#f8fafc; border-radius:9px; padding:14px; }
.timeline-content p { margin:7px 0; font-size:13px; }

`;

const initialForm = {
 title: "", description: "", category: "Road Damage",
 location: "", latitude: "", longitude: "", priority: "Normal"
};

function App() {
 const [token, setToken] = useState(localStorage.getItem("civic_token") || "");
 const [user, setUser] = useState(
  JSON.parse(localStorage.getItem("civic_user") || "null")
 );
 const [page, setPage] = useState("Dashboard");
 const [authMode, setAuthMode] = useState("login");
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState("");
 const [success, setSuccess] = useState("");
 const [complaints, setComplaints] = useState([]);
 const [stats, setStats] = useState({});
 const [staff, setStaff] = useState([]);
 const [users, setUsers] = useState([]);
 const [notifications, setNotifications] = useState([]);
 const [unreadCount, setUnreadCount] = useState(0);
 const [selectedComplaint, setSelectedComplaint] = useState(null);
 const [timeline, setTimeline] = useState([]);
 const [timelineLoading, setTimelineLoading] = useState(false);
 const [form, setForm] = useState(initialForm);
 const [photo, setPhoto] = useState(null);
 const [registerData, setRegisterData] = useState({
  name: "", email: "", password: ""
 });
 const [loginData, setLoginData] = useState({
  email: "", password: ""
 });
 const [staffData, setStaffData] = useState({
  name: "", email: "", password: ""
 });

 const request = async (path, options = {}) => {
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API}${path}`, {
   ...options,
   headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
   throw new Error(data.detail || "Something went wrong");
  }

  return data;
 };

 const notify = (message, isError = false) => {
  setError(isError ? message : "");
  setSuccess(isError ? "" : message);
 };

 const logout = () => {
  localStorage.removeItem("civic_token");
  localStorage.removeItem("civic_user");
  setToken("");
  setUser(null);
  setComplaints([]);
  setPage("Dashboard");
 };

 const loadData = async () => {
  if (!token || !user) return;

  try {
   const data = await request("/complaints");
   setComplaints(data);

   const notificationData = await request("/notifications");
   setNotifications(notificationData.notifications || []);
   setUnreadCount(notificationData.unread_count || 0);

   if (user.role === "admin") {
    const [s, st, u] = await Promise.all([
     request("/admin/stats"),
     request("/admin/staff"),
     request("/admin/users")
    ]);
    setStats(s);
    setStaff(st);
    setUsers(u);
   }
  } catch (e) {
   notify(e.message, true);
   if (e.message.toLowerCase().includes("token")) logout();
  }
 };

 useEffect(() => {
  if (token && user) loadData();
 }, [token, user]);

 // Keep a live connection for instant notifications while logged in.
 useEffect(() => {
  if (!token || !user) return;

  const socketUrl =
   `${API.replace(/^http/, "ws")}/ws/notifications?token=${encodeURIComponent(token)}`;
  const socket = new WebSocket(socketUrl);

  socket.onmessage = (event) => {
   try {
    const data = JSON.parse(event.data);
    if (data.type === "notification" && data.notification) {
     setNotifications(previous => [data.notification, ...previous]);
     setUnreadCount(previous => previous + 1);
    }
   } catch (error) {
    console.error("Invalid notification message", error);
   }
  };

  socket.onerror = () => console.warn("Notification connection error");

  return () => socket.close();
 }, [token, user]);

 const login = async (e) => {
  e.preventDefault();
  setLoading(true);
  notify("");

  try {
   const data = await request("/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(loginData)
   });

   localStorage.setItem("civic_token", data.access_token);
   localStorage.setItem("civic_user", JSON.stringify(data.user));
   setToken(data.access_token);
   setUser(data.user);
   setPage("Dashboard");
   setSuccess("Welcome to CivicConnect!");
  } catch (e) {
   notify(e.message, true);
  } finally {
   setLoading(false);
  }
 };

 const register = async (e) => {
  e.preventDefault();
  setLoading(true);
  notify("");

  try {
   await request("/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(registerData)
   });
   notify("Registration successful. Please log in.");
   setAuthMode("login");
   setLoginData({
    email: registerData.email,
    password: registerData.password
   });
  } catch (e) {
   notify(e.message, true);
  } finally {
   setLoading(false);
  }
 };

 const submitComplaint = async (e) => {
  e.preventDefault();
  setLoading(true);
  notify("");

  try {
   const fd = new FormData();
   Object.entries(form).forEach(([key, value]) => {
    fd.append(key, value);
   });
   if (photo) fd.append("image", photo);

   await request("/complaints", {
    method: "POST",
    body: fd
   });

   setForm(initialForm);
   setPhoto(null);
   notify("Your complaint has been submitted successfully!");
   setPage("My Complaints");
   await loadData();
  } catch (e) {
   notify(e.message, true);
  } finally {
   setLoading(false);
  }
 };

 const updateStatus = async (id, status) => {
  try {
   await request(`/complaints/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
   });
   notify("Complaint status updated successfully");
   await loadData();
  } catch (e) {
   notify(e.message, true);
  }
 };

 const assignStaff = async (id, staffId) => {
  if (!staffId) return;

  try {
   await request(`/complaints/${id}/assign/${staffId}`, {
    method: "POST"
   });
   notify("Complaint assigned successfully");
   await loadData();
  } catch (e) {
   notify(e.message, true);
  }
 };

 const createStaff = async (e) => {
  e.preventDefault();

  try {
   await request("/admin/staff", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(staffData)
   });
   setStaffData({ name: "", email: "", password: "" });
   notify("Staff account created successfully");
   await loadData();
  } catch (e) {
   notify(e.message, true);
  }
 };

 const openTimeline = async (complaint) => {
  setSelectedComplaint(complaint);
  setTimeline([]);
  setTimelineLoading(true);
  setPage("Complaint Timeline");
  notify("");

  try {
   const data = await request(`/complaints/${complaint.id}/timeline`);
   setTimeline(data);
  } catch (e) {
   notify(e.message, true);
  } finally {
   setTimelineLoading(false);
  }
 };

 const markNotificationRead = async (notification) => {
  try {
   if (!notification.is_read) {
    await request(`/notifications/${notification.id}/read`, { method: "PATCH" });
    setNotifications(previous => previous.map(n =>
     n.id === notification.id ? { ...n, is_read: true } : n
    ));
    setUnreadCount(previous => Math.max(0, previous - 1));
   }

   if (notification.complaint_id) {
    const complaint = complaints.find(c => c.id === notification.complaint_id);
    if (complaint) await openTimeline(complaint);
   }
  } catch (e) {
   notify(e.message, true);
  }
 };

 const markAllRead = async () => {
  try {
   await request("/notifications/read-all", { method: "PATCH" });
   setNotifications(previous => previous.map(n => ({ ...n, is_read: true })));
   setUnreadCount(0);
   notify("All notifications marked as read");
  } catch (e) {
   notify(e.message, true);
  }
 };

 const isAdmin = user?.role === "admin";
 const isStaff = user?.role === "staff";

 const menu = isAdmin
  ? ["Dashboard", "All Complaints", "Notifications", "Staff Management", "Users"]
  : isStaff
   ? ["Dashboard", "Assigned Complaints", "Notifications"]
   : ["Dashboard", "My Complaints", "Report an Issue", "Notifications"];

 const visibleComplaints = isAdmin
  ? complaints
  : complaints;

 const statItems = isAdmin
  ? [
    ["Total Complaints", stats.total || 0],
    ["Pending Review", stats.submitted || 0],
    ["In Progress", stats.in_progress || 0],
    ["Resolved", stats.resolved || 0]
   ]
  : [
    ["Total Complaints", complaints.length],
    ["Submitted", complaints.filter(c => c.status === "Submitted").length],
    ["In Progress", complaints.filter(c => c.status === "In Progress").length],
    ["Resolved", complaints.filter(c => ["Resolved", "Closed"].includes(c.status)).length]
   ];

 const complaintCards = (items) => (
  items.length === 0
   ? <div className="empty">No complaints found.</div>
   : items.map(c => (
    <div className="complaint" key={c.id}>
     <div className="complaint-head">
      <div>
       <h3>#{c.id} · {c.title}</h3>
       <div className="meta">
        <span>{c.category}</span>
        <span>{c.location}</span>
       </div>
      </div>
      <span className={`status ${c.status.replaceAll(" ", "-")}`}>
       {c.status}
      </span>
     </div>
     <p>{c.description}</p>
     {c.image && (
      <img className="complaint-image" src={`${API}${c.image}`} alt="Complaint evidence"/>
     )}
     <div className="meta">
      <span>Citizen: {c.citizen_name}</span>
      <span>Priority: {c.priority}</span>
      <span>Assigned: {c.staff_name || "Not assigned"}</span>
      <span>{new Date(c.created_at).toLocaleDateString()}</span>
     </div>

     <div style={{ marginTop: 12 }}>
      <button className="btn btn-light" onClick={() => openTimeline(c)}>
       View Complaint Timeline
      </button>
     </div>

     {isAdmin && (
      <div className="actions" style={{ marginTop: 14 }}>
       <select defaultValue="" onChange={e => assignStaff(c.id, e.target.value)}>
        <option value="">Assign staff...</option>
        {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
       </select>
       <select value={c.status} onChange={e => updateStatus(c.id, e.target.value)}>
        {["Submitted", "Under Review", "Assigned", "In Progress", "Resolved", "Closed"].map(s =>
         <option key={s}>{s}</option>
        )}
       </select>
      </div>
     )}

     {isStaff && (
      <div className="actions" style={{ marginTop: 14 }}>
       <button className="btn btn-light" onClick={() => updateStatus(c.id, "In Progress")}>
        Start Work
       </button>
       <button className="btn btn-primary" onClick={() => updateStatus(c.id, "Resolved")}>
        Mark Resolved
       </button>
      </div>
     )}
    </div>
   ))
 );

 if (!token || !user) {
  return (
   <div className="app">
    <style>{styles}</style>
    <div className="auth-page">
     <section className="auth-side">
      <div style={{ fontSize: 25, fontWeight: 800 }}>
       Civic<span style={{ color: "#47d3a8" }}>Connect.</span>
      </div>
      <h1>Building better communities, together.</h1>
      <p>
       Report civic issues, track their progress, and help make
       your neighborhood a better place to live.
      </p>
      <div style={{ marginTop: 30, color: "#83b3a1" }}>
       Transparent · Accountable · Connected
      </div>
     </section>

     <section className="auth-card">
      <form className="auth-form" onSubmit={authMode === "login" ? login : register}>
       <h2>{authMode === "login" ? "Welcome back" : "Create your account"}</h2>
       <p className="muted">
        {authMode === "login"
         ? "Sign in to your CivicConnect account."
         : "Join CivicConnect and report local issues."}
       </p>

       {authMode === "register" && (
        <div className="field">
         <label>Full Name</label>
         <input required value={registerData.name}
          onChange={e => setRegisterData({ ...registerData, name: e.target.value })}
          placeholder="Enter your name"/>
        </div>
       )}

       <div className="field">
        <label>Email Address</label>
        <input type="email" required
         value={authMode === "login" ? loginData.email : registerData.email}
         onChange={e => authMode === "login"
          ? setLoginData({ ...loginData, email: e.target.value })
          : setRegisterData({ ...registerData, email: e.target.value })}
         placeholder="name@example.com"/>
       </div>

       <div className="field">
        <label>Password</label>
        <input type="password" required minLength={8}
         value={authMode === "login" ? loginData.password : registerData.password}
         onChange={e => authMode === "login"
          ? setLoginData({ ...loginData, password: e.target.value })
          : setRegisterData({ ...registerData, password: e.target.value })}
         placeholder="Minimum 8 characters"/>
       </div>

       {error && <div className="notice error">{error}</div>}
       {success && <div className="notice success">{success}</div>}

       <button disabled={loading} className="btn btn-primary btn-full">
        {loading ? "Please wait..." : authMode === "login" ? "Sign In" : "Create Account"}
       </button>

       <div className="auth-switch">
        {authMode === "login" ? "Don't have an account? " : "Already registered? "}
        <span className="link" onClick={() => {
         setAuthMode(authMode === "login" ? "register" : "login");
         notify("");
        }}>
         {authMode === "login" ? "Register" : "Login"}
        </span>
       </div>
      </form>
     </section>
    </div>
   </div>
  );
 }

 return (
  <div className="app">
   <style>{styles}</style>
   <div className="layout">
    <aside className="sidebar">
     <div className="brand">Civic<span>Connect.</span></div>
     <div className="nav-label">MAIN MENU</div>
     {menu.map(item => (
      <button key={item}
       className={`nav-item ${page === item ? "active" : ""}`}
       onClick={() => { setPage(item); notify(""); }}>
       {item === "Dashboard" ? "▦" :
        item.includes("Complaints") ? "▤" :
        item.includes("Report") ? "＋" :
        item === "Staff Management" ? "♙" : "♧"}
       &nbsp;&nbsp;{item}
      </button>
     ))}
     <div className="sidebar-bottom">
      <div>{user.name}</div>
      <div style={{ opacity: .7, margin: "5px 0 15px" }}>{user.role.toUpperCase()}</div>
      <button className="btn btn-light btn-full" onClick={logout}>Sign Out</button>
     </div>
    </aside>

    <main className="main">
     <header className="topbar">
      <h2>{page}</h2>
      <div className="user-info">
       <button className="btn btn-light notification-bell"
        onClick={() => setPage("Notifications")} title="Notifications">
        🔔
        {unreadCount > 0 && (
         <span className="notification-count">
          {unreadCount > 99 ? "99+" : unreadCount}
         </span>
        )}
       </button>
       <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
       <div>
        <strong>{user.name}</strong>
        <div className="muted">{user.role}</div>
       </div>
      </div>
     </header>

     <section className="content">
      {error && <div className="notice error">{error}</div>}
      {success && <div className="notice success">{success}</div>}

      {page === "Dashboard" && (
       <>
        <div className="heading">
         <div>
          <h1>Hello, {user.name.split(" ")[0]}!</h1>
          <div className="muted">
           {isAdmin ? "Monitor and manage civic complaints." :
            isStaff ? "View and resolve your assigned complaints." :
            "Here's what's happening with your complaints."}
          </div>
         </div>
         {!isAdmin && !isStaff && (
          <button className="btn btn-primary" onClick={() => setPage("Report an Issue")}>
           + Report an Issue
          </button>
         )}
        </div>

        <div className="stats">
         {statItems.map(([label, number]) => (
          <div className="stat" key={label}>
           <div className="stat-label">{label}</div>
           <div className="stat-number">{number}</div>
          </div>
         ))}
        </div>

        <div className="panel">
         <div className="panel-title">
          <h3>{isAdmin ? "Recent Complaints" : isStaff ? "Assigned Work" : "Recent Complaints"}</h3>
          <button className="btn btn-light" onClick={() => setPage(menu[1])}>View All</button>
         </div>
         {complaintCards(complaints.slice(0, 5))}
        </div>

        {isAdmin && (
         <div className="panel">
          <h3>Platform Overview</h3>
          <p className="muted">Registered citizens: {stats.citizens || 0}</p>
          <p className="muted">Municipal staff: {stats.staff || 0}</p>
          <p className="muted">Closed complaints: {stats.closed || 0}</p>
         </div>
        )}
       </>
      )}

      {page === "Report an Issue" && (
       <div className="panel">
        <div className="panel-title">
         <h3>Submit a New Complaint</h3>
        </div>
        <form onSubmit={submitComplaint}>
         <div className="form-grid">
          <div className="field">
           <label>Complaint Title</label>
           <input required value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Damaged road near school"/>
          </div>
          <div className="field">
           <label>Category</label>
           <select value={form.category}
            onChange={e => setForm({ ...form, category: e.target.value })}>
            {["Road Damage", "Garbage Collection", "Water Supply",
              "Streetlight", "Drainage", "Public Safety", "Other"].map(c =>
              <option key={c}>{c}</option>
            )}
           </select>
          </div>
          <div className="field">
           <label>Location / Address</label>
           <input required value={form.location}
            onChange={e => setForm({ ...form, location: e.target.value })}
            placeholder="Enter complaint location"/>
          </div>
          <div className="field">
           <label>Priority</label>
           <select value={form.priority}
            onChange={e => setForm({ ...form, priority: e.target.value })}>
            <option>Low</option><option>Normal</option><option>High</option>
           </select>
          </div>
         </div>
         <div className="field">
          <label>Description</label>
          <textarea required value={form.description}
           onChange={e => setForm({ ...form, description: e.target.value })}
           placeholder="Describe the issue in detail..."/>
         </div>
         <div className="form-grid">
          <div className="field">
           <label>Latitude (optional)</label>
           <input value={form.latitude}
            onChange={e => setForm({ ...form, latitude: e.target.value })}
            placeholder="e.g. 19.2403"/>
          </div>
          <div className="field">
           <label>Longitude (optional)</label>
           <input value={form.longitude}
            onChange={e => setForm({ ...form, longitude: e.target.value })}
            placeholder="e.g. 73.1305"/>
          </div>
         </div>
         <div className="field">
          <label>Upload Photograph (JPG / PNG / WEBP)</label>
          <input type="file" accept="image/jpeg,image/png,image/webp"
           onChange={e => setPhoto(e.target.files[0] || null)}/>
         </div>
         <button className="btn btn-primary" disabled={loading}>
          {loading ? "Submitting..." : "Submit Complaint"}
         </button>
        </form>
       </div>
      )}

      {(page === "My Complaints" || page === "All Complaints" || page === "Assigned Complaints") && (
       <div className="panel">
        <div className="panel-title">
         <h3>{page}</h3>
         <button className="btn btn-light" onClick={loadData}>Refresh</button>
        </div>
        {complaintCards(visibleComplaints)}
       </div>
      )}

      {page === "Notifications" && (
       <div className="panel">
        <div className="panel-title">
         <div>
          <h3>Notifications</h3>
          <p className="muted">You have {unreadCount} unread notifications.</p>
         </div>
         <button className="btn btn-light" onClick={markAllRead} disabled={unreadCount === 0}>
          Mark All as Read
         </button>
        </div>
        {notifications.length === 0 ? (
         <div className="empty">No notifications available.</div>
        ) : notifications.map(n => (
         <div key={n.id}
          className={`notification-item ${n.is_read ? "" : "unread"}`}
          onClick={() => markNotificationRead(n)} role="button" tabIndex={0}
          onKeyDown={e => { if (e.key === "Enter") markNotificationRead(n); }}>
          <div className="notification-icon">🔔</div>
          <div style={{ flex: 1 }}>
           <strong>{n.message}</strong>
           <div className="muted">{new Date(n.created_at).toLocaleString()}</div>
           {n.complaint_id && <span className="notification-link">View complaint #{n.complaint_id}</span>}
          </div>
          {!n.is_read && <span className="unread-dot"></span>}
         </div>
        ))}
       </div>
      )}

      {page === "Complaint Timeline" && selectedComplaint && (
       <div className="panel">
        <div className="panel-title">
         <div>
          <h3>Complaint #{selectedComplaint.id}</h3>
          <p className="muted">{selectedComplaint.title}</p>
         </div>
         <button className="btn btn-light" onClick={() => setPage(
          isAdmin ? "All Complaints" : isStaff ? "Assigned Complaints" : "My Complaints"
         )}>Back to Complaints</button>
        </div>
        <div className="timeline-details">
         <p><strong>Category:</strong> {selectedComplaint.category}</p>
         <p><strong>Location:</strong> {selectedComplaint.location}</p>
         <p><strong>Current Status:</strong> {selectedComplaint.status}</p>
         <p><strong>Assigned Staff:</strong> {selectedComplaint.staff_name || "Not assigned"}</p>
        </div>
        <h3 style={{ marginTop: 25 }}>Status History</h3>
        {timelineLoading ? <div className="empty">Loading timeline...</div> :
         timeline.length === 0 ? <div className="empty">No timeline history available.</div> :
         <div className="timeline">
          {timeline.map(item => (
           <div className="timeline-item" key={item.id}>
            <div className="timeline-marker"></div>
            <div className="timeline-content">
             <strong>{item.new_status}</strong>
             <p>{item.remarks || "Complaint status updated"}</p>
             <div className="muted">Updated by: {item.updated_by_name}</div>
             <div className="muted">{new Date(item.created_at).toLocaleString()}</div>
            </div>
           </div>
          ))}
         </div>
        }
       </div>
      )}

      {page === "Staff Management" && (
       <div className="grid-two">
        <div className="panel">
         <h3>Create Staff Account</h3>
         <form onSubmit={createStaff}>
          <div className="field">
           <label>Full Name</label>
           <input required value={staffData.name}
            onChange={e => setStaffData({ ...staffData, name: e.target.value })}/>
          </div>
          <div className="field">
           <label>Email</label>
           <input type="email" required value={staffData.email}
            onChange={e => setStaffData({ ...staffData, email: e.target.value })}/>
          </div>
          <div className="field">
           <label>Password</label>
           <input type="password" required minLength={8} value={staffData.password}
            onChange={e => setStaffData({ ...staffData, password: e.target.value })}/>
          </div>
          <button className="btn btn-primary">Create Staff</button>
         </form>
        </div>
        <div className="panel">
         <h3>Registered Staff ({staff.length})</h3>
         {staff.map(s => (
          <div className="complaint" key={s.id}>
           <strong>{s.name}</strong>
           <p>{s.email}</p>
          </div>
         ))}
        </div>
       </div>
      )}

      {page === "Users" && (
       <div className="panel">
        <div className="panel-title"><h3>Registered Users</h3></div>
        <div className="table-wrap">
         <table>
          <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th></tr></thead>
          <tbody>
           {users.map(u => (
            <tr key={u.id}>
             <td>{u.id}</td><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td>
            </tr>
           ))}
          </tbody>
         </table>
        </div>
       </div>
      )}
     </section>
    </main>
   </div>
  </div>
 );
}

export default App;