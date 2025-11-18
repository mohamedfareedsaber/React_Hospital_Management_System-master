import mongoose from "mongoose";
import validator from "validator";

const clinicSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Clinic Name Is Required!"],
    trim: true,
    unique: true,
  },
  code: {
    type: String,
    required: [true, "Clinic Code Is Required!"],
    uppercase: true,
    unique: true,
    maxLength: [10, "Clinic Code Must Be Maximum 10 Characters!"],
  },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true },
    country: { type: String, default: "Pakistan" },
  },
  contact: {
    phone: {
      type: String,
      required: true,
      validate: [validator.isMobilePhone, "Provide A Valid Phone Number!"],
    },
    email: {
      type: String,
      required: true,
      validate: [validator.isEmail, "Provide A Valid Email!"],
    },
    emergencyContact: String,
  },
  operatingHours: {
    openingTime: { type: String, default: "08:00" },
    closingTime: { type: String, default: "20:00" },
    workingDays: [{
      type: String,
      enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      default: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    }],
  },
  facilities: [String],
  departments: [String],
  isActive: {
    type: Boolean,
    default: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  settings: {
    appointmentDuration: { type: Number, default: 30 }, // in minutes
    maxAppointmentsPerDay: { type: Number, default: 50 },
    allowOnlineBooking: { type: Boolean, default: true },
    advanceBookingDays: { type: Number, default: 30 },
  }
}, {
  timestamps: true,
});

export const Clinic = mongoose.model("Clinic", clinicSchema);