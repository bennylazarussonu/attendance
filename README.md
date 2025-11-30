NAME: BENNY
CLG NAME: AU COLLEGE OF ENGINEERING
PHN NO: 9063579077

# 📌 Employee Attendance System

A simple full-stack attendance tracking system built using:

- **React + Vite** (Frontend)
- **Node.js + Express** (Backend)
- **MongoDB + Mongoose** (Database)

The system supports two user roles:

- 👤 **Employee**
- 👔 **Manager**

---

## 🚀 Features

### Employee Features
- Login & Register
- Check-In / Check-Out
- View today's attendance status
- View last 7 days history
- Monthly summary (present / absent / late / total hours worked)

### Manager Features
- View all employee attendance
- Track today's present, absent, and late users
- Weekly attendance chart
- Department-wise attendance overview
- View late arrivals and absent list

---

## 🧑‍💼 Default Manager Login

When the backend runs for the **first time**, a default manager account is automatically created.

| Email | Password |
|--------|----------|
| `manager@tap.com` | `manager123` |

Use this to log into the **Manager Dashboard**.

---

## 🛠️ Installation & Setup

### 1️⃣ Clone the Repository

```sh
git clone <your-repo-url>
cd attendance-system
```

### Setup Backend
```sh
cd backend
npm install
npm run dev
```
Backend will start at: http://localhost:5000

### Setup Frontend
```sh
cd frontend
npm install
npm run dev
```
Frontend will start at: http://localhost:5173

