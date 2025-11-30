const express = require("express");
const Attendance = require("../models/Attendance");
const { authenticateJWT, requireRole } = require("../auth/auth");

const router = express.Router();

function startOfDay(date = new Date()) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
}

router.post("/checkin", authenticateJWT, async (req, res) => {
    try {
        const employeeId = req.user.employeeId;
        const today = startOfDay();

        let attendance = await Attendance.findOne({ employeeId, date: today });
        if (attendance && attendance.checkInTime) {
            return res
                .status(400)
                .json({ message: "Already checked in today" });
        }
        const now = new Date();
        if (!attendance) {
            attendance = new Attendance({
                employeeId,
                date: today,
                checkInTime: now,
                status: "present",
            });
        } else {
            attendance.checkInTime = now;
        }
        const saved = await attendance.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/checkout", authenticateJWT, async (req, res) => {
    try {
        const employeeId = req.user.employeeId;
        const today = startOfDay();

        const attendance = await Attendance.findOne({
            employeeId,
            date: today,
        });

        if (!attendance || !attendance.checkInTime) {
            return res
                .status(400)
                .json({ message: "No check-in record for today" });
        }

        if (attendance.checkOutTime) {
            return res
                .status(400)
                .json({ message: "Already checked out today" });
        }

        const now = new Date();
        attendance.checkOutTime = now;

        const diffMs = now - attendance.checkInTime;
        const hours = diffMs / (1000 * 60 * 60);
        attendance.totalHours = Number(hours.toFixed(2));

        const saved = await attendance.save();
        res.json(saved);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/my-history", authenticateJWT, async (req, res) => {
    try {
        const employeeId = req.user.employeeId;
        const records = await Attendance.find({ employeeId }).sort({
            date: -1,
        });
        res.json(records);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/my-summary", authenticateJWT, async (req, res) => {
    try {
        const employeeId = req.user.employeeId;
        const { month } = req.query;

        const base = month ? new Date(month + "-01") : new Date();
        const start = new Date(base.getFullYear(), base.getMonth(), 1);
        const end = new Date(base.getFullYear(), base.getMonth() + 1, 1);

        const records = await Attendance.find({
            employeeId,
            date: { $gte: start, $lt: end },
        });

        const summary = {
            employeeId,
            month: `${start.getFullYear()}-${start.getMonth() + 1}`,
            totalDays: records.length,
            totalHours: records.reduce(
                (sum, r) => sum + (r.totalHours || 0),
                0
            ),
            present: records.filter((r) => r.status === "present").length,
            late: records.filter((r) => r.status === "late").length,
            halfDay: records.filter((r) => r.status === "half-day").length,
            absent: records.filter((r) => r.status === "absent").length,
        };

        res.json(summary);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/today", authenticateJWT, async (req, res) => {
    try {
        const employeeId = req.user.employeeId;
        const today = startOfDay();

        const record = await Attendance.findOne({ employeeId, date: today });
        res.json(record || { status: "no-record" });
    } catch (err) {
        console.error("Today status error:", err);
        res.status(500).json({ message: "Server error" });
    }
});

router.get(
    "/all",
    authenticateJWT,
    requireRole("manager"),
    async (req, res) => {
        try {
            const records = await Attendance.find().sort({ date: -1 });
            res.json(records);
        } catch (err) {
            res.status(500).json({ message: "Server error" });
        }
    }
);

router.get(
    "/employee/:id",
    authenticateJWT,
    requireRole("manager"),
    async (req, res) => {
        try {
            const employeeId = req.params.id;
            const records = await Attendance.find({ employeeId }).sort({
                date: -1,
            });
            res.json(records);
        } catch (err) {
            res.status(500).json({ message: "Server error" });
        }
    }
);

router.get(
    "/summary",
    authenticateJWT,
    requireRole("manager"),
    async (req, res) => {
        try {
            const { month } = req.query;
            const base = month ? new Date(month + "-01") : new Date();
            const start = new Date(base.getFullYear(), base.getMonth(), 1);
            const end = new Date(base.getFullYear(), base.getMonth() + 1, 1);
            const records = await Attendance.find({
                date: { $gte: start, $lt: end },
            });
            const summaryMap = {};
            for (const r of records) {
                if (!summaryMap[r.employeeId]) {
                    summaryMap[r.employeeId] = {
                        employeeId: r.employeeId,
                        totalDays: 0,
                        totalHours: 0,
                        present: 0,
                        late: 0,
                        halfDay: 0,
                        absent: 0,
                    };
                }
                const s = summaryMap[r.employeeId];
                s.totalDays += 1;
                s.totalHours += r.totalHours || 0;
                s[
                    r.status.replace("-", "") === "halfday"
                        ? "halfDay"
                        : r.status
                ] += 1;
            }
            res.json(Object.values(summaryMap));
        } catch (err) {
            res.status(500).json({ message: "Server error" });
        }
    }
);

router.get(
    "/export",
    authenticateJWT,
    requireRole("manager"),
    async (req, res) => {
        try {
            const records = await Attendance.find().sort({ date: -1 });
            const header = [
                "employeeId",
                "date",
                "checkInTime",
                "checkOutTime",
                "status",
                "totalHours",
            ];
            const rows = records.map((r) => [
                r.employeeId,
                r.date.toISOString().split("T")[0],
                r.checkInTime ? r.checkInTime.toISOString() : "",
                r.checkOutTime ? r.checkOutTime.toISOString() : "",
                r.status,
                r.totalHours,
            ]);
            const csv =
                header.join(",") +
                "\n" +
                rows.map((row) => row.join(",")).join("\n");
            res.setHeader("Content-Type", "text/csv");
            res.setHeader(
                "Content-Disposition",
                "attachment; filename=attendance.csv"
            );
            res.send(csv);
        } catch (err) {
            res.status(500).json({ message: "Server error" });
        }
    }
);

router.get(
    "/today-status",
    authenticateJWT,
    requireRole("manager"),
    async (req, res) => {
        try {
            const today = startOfDay();
            const records = await Attendance.find({ date: today });
            res.json(records);
        } catch (err) {
            res.status(500).json({ message: "Server error" });
        }
    }
);

module.exports = router;
