const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const authRoutes = require("./routes/auth.js");
const attendanceRoutes = require("./routes/attendance.js");
const User = require("./models/Users.js");

const app = express();
const PORT = 5000;
const MONGO_URL = "mongodb://127.0.0.1:27017/attendance";

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/attendance", attendanceRoutes);

// app.get("/", (req, res) => {
//     res.send("Hello World!");
// })

async function seedDefaultManager() {
  try {
    const existingManager = await User.findOne({ role: "manager" });
    if (existingManager) {
      console.log("Manager already exists:", existingManager.email);
      return;
    }

    const manager = new User({
      name: "Manager Ben",
      email: "managerben@gmail.com",
      password: "manager",
      role: "manager",
      department: "Administration",
    });

    const saved = await manager.save();
    console.log("Default manager created:");
    console.log("   Email   :", saved.email);
    console.log("   Password: manager");
    console.log("   EmployeeId:", saved.employeeId);
  } catch (err) {
    console.error("Error seeding default manager:", err);
  }
}

mongoose
    .connect(MONGO_URL)
    .then(async () => {
        console.log("Connected to MongoDB");
        await seedDefaultManager();
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error("MongoDB connection error:", err);
    });
