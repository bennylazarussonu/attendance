const mongoose = require('mongoose');
const User = require('./Users');

const attendanceSchema = new mongoose.Schema({
    employeeId: { type: String, required: true },
    date: { type: Date, required: true },
    checkInTime: { type: Date },
    checkOutTime: { type: Date },
    status: { type: String, enum: ['present', 'absent', 'late', 'half-day'], default: 'absent', required: true },
    totalHours: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
});

attendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });

attendanceSchema.pre('save', async function() {
    const userExists = await User.findOne({ employeeId: this.employeeId });
    if(!userExists){
        throw new Error(`Employee with the ID ${this.employeeId} does not exist`);
    }
});

const Attendance = mongoose.model('Attendance', attendanceSchema);
module.exports = Attendance;