// backend/models/Users.js
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Counter = require('./Counter');

const usersSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['employee', 'manager'], default: 'employee' },
    employeeId: { type: String, unique: true },
    department: { type: String },
  },
  { timestamps: true } 
);

// employeeID unique code generation
usersSchema.pre('save', async function () {
  if (this.employeeId) return;

    const counter = await Counter.findOneAndUpdate(
      { name: 'employee' },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );

    const num = counter.seq;
    this.employeeId = `EMP${String(num).padStart(4, '0')}`;

});

// password hashing
usersSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

usersSchema.methods.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model('User', usersSchema);
