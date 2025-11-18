import mongoose from "mongoose";
import validator from "validator";

const branchSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Branch Name Is Required!"],
    trim: true,
  },
  code: {
    type: String,
    required: [true, "Branch Code Is Required!"],
    uppercase: true,
    maxLength: [10, "Branch Code Must Be Maximum 10 Characters!"],
  },
  clinicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Clinic",
    required: true,
  },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true },
    country: { type: String, default: "Pakistan" },
    coordinates: {
      lat: Number,
      lng: Number
    }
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
  // Remove single manager field and use virtual for multiple managers
  isActive: {
    type: Boolean,
    default: true,
  },
  settings: {
    appointmentDuration: { type: Number, default: 30 },
    maxAppointmentsPerDay: { type: Number, default: 50 },
    allowOnlineBooking: { type: Boolean, default: true },
    advanceBookingDays: { type: Number, default: 30 },
    minTimeBetweenAppointments: { type: Number, default: 10 }, // minutes
  },
  stats: {
    totalDoctors: { type: Number, default: 0 },
    totalPatients: { type: Number, default: 0 },
    totalAppointments: { type: Number, default: 0 },
    monthlyRevenue: { type: Number, default: 0 },
  }
}, {
  timestamps: true,
});

// Compound index to ensure unique branch codes per clinic
branchSchema.index({ clinicId: 1, code: 1 }, { unique: true });

// Virtual for branch managers
branchSchema.virtual('managers', {
  ref: 'User',
  localField: '_id',
  foreignField: 'branchId',
  match: { role: 'BranchManager', isActive: true }
});

// Ensure virtual fields are serialized
branchSchema.set('toJSON', { virtuals: true });
branchSchema.set('toObject', { virtuals: true });

export const Branch = mongoose.model("Branch", branchSchema);