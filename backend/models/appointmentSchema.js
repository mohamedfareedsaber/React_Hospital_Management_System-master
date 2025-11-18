import mongoose from "mongoose";
import validator from "validator";

const appointmentSchema = new mongoose.Schema({
  appointmentNumber: {
    type: String,
    unique: true,
    required: true,
  },
  firstName: {
    type: String,
    required: [true, "First Name Is Required!"],
    minLength: [3, "First Name Must Contain At Least 3 Characters!"],
  },
  lastName: {
    type: String,
    required: [true, "Last Name Is Required!"],
    minLength: [3, "Last Name Must Contain At Least 3 Characters!"],
  },
  email: {
    type: String,
    required: [true, "Email Is Required!"],
    validate: [validator.isEmail, "Provide A Valid Email!"],
  },
  phone: {
    type: String,
    required: [true, "Phone Is Required!"],
    minLength: [11, "Phone Number Must Contain Exact 11 Digits!"],
    maxLength: [11, "Phone Number Must Contain Exact 11 Digits!"],
  },
  nic: {
    type: String,
    required: [true, "NIC Is Required!"],
    minLength: [13, "NIC Must Contain Only 13 Digits!"],
    maxLength: [13, "NIC Must Contain Only 13 Digits!"],
  },
  dob: {
    type: Date,
    required: [true, "DOB Is Required!"],
  },
  gender: {
    type: String,
    required: [true, "Gender Is Required!"],
    enum: ["Male", "Female", "Other"],
  },
  appointment_date: {
    type: Date,
    required: [true, "Appointment Date Is Required!"],
  },
  appointment_time: {
    type: String,
    required: [true, "Appointment Time Is Required!"],
  },
  department: {
    type: String,
    required: [true, "Department Name Is Required!"],
  },
  doctor: {
    id: {
      type: mongoose.Schema.ObjectId,
      ref: "User",
      required: true,
    },
    firstName: {
      type: String,
      required: [true, "Doctor Name Is Required!"],
    },
    lastName: {
      type: String,
      required: [true, "Doctor Name Is Required!"],
    },
  },
  clinic: {
    id: {
      type: mongoose.Schema.ObjectId,
      ref: "Clinic",
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    code: {
      type: String,
      required: true,
    },
  },
  branch: {
    id: {
      type: mongoose.Schema.ObjectId,
      ref: "Branch",
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    code: {
      type: String,
      required: true,
    },
  },
  hasVisited: {
    type: Boolean,
    default: false,
  },
  address: {
    type: String,
    required: [true, "Address Is Required!"],
  },
  doctorId: {
    type: mongoose.Schema.ObjectId,
    required: [true, "Doctor Id Is Invalid!"],
  },
  patientId: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
    required: [true, "Patient Id Is Required!"],
  },
  status: {
    type: String,
    enum: ["Pending", "Confirmed", "Completed", "Cancelled", "NoShow", "Rescheduled"],
    default: "Pending",
  },
  priority: {
    type: String,
    enum: ["Low", "Medium", "High", "Emergency"],
    default: "Medium",
  },
  symptoms: {
    type: String,
    maxLength: 500,
  },
  notes: {
    type: String,
    maxLength: 1000,
  },
  consultationFee: {
    type: Number,
    default: 0,
  },
  paidAmount: {
    type: Number,
    default: 0,
  },
  paymentStatus: {
    type: String,
    enum: ["Pending", "Paid", "Partial", "Refunded"],
    default: "Pending",
  },
  appointmentType: {
    type: String,
    enum: ["New", "Follow-up", "Emergency", "Routine Checkup", "Consultation"],
    default: "New",
  },
  confirmedBy: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
  },
  confirmedAt: {
    type: Date,
  },
  checkedIn: {
    type: Boolean,
    default: false,
  },
  checkedInAt: {
    type: Date,
  },
  completedAt: {
    type: Date,
  },
  estimatedWaitTime: {
    type: Number,
    default: 0,
  },
  followUpRequired: {
    type: Boolean,
    default: false,
  },
  followUpDate: {
    type: Date,
  },
  referral: {
    referredBy: String,
    reason: String,
  },
  medicalNotes: {
    diagnosis: String,
    prescription: String,
    testsRecommended: [String],
    advice: String,
  },
  cancellationReason: {
    reason: String,
    notes: String,
    cancelledBy: {
      type: mongoose.Schema.ObjectId,
      ref: "User",
    },
    cancelledAt: Date,
  },
  rescheduledFrom: {
    appointmentId: {
      type: mongoose.Schema.ObjectId,
      ref: "Appointment",
    },
    originalDate: Date,
    originalTime: String,
  }
}, {
  timestamps: true,
});

// Generate appointment number before saving
appointmentSchema.pre("save", async function (next) {
  if (this.isNew) {
    const branchCode = this.branch.code;
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const count = await mongoose.model("Appointment").countDocuments({
      branch: this.branch.id,
      createdAt: { $gte: new Date().setHours(0, 0, 0, 0) }
    });
    this.appointmentNumber = `${branchCode}-${date}-${(count + 1).toString().padStart(4, '0')}`;
  }
  next();
});

// Index for better query performance
appointmentSchema.index({ patientId: 1, appointment_date: 1 });
appointmentSchema.index({ doctorId: 1, appointment_date: 1 });
appointmentSchema.index({ branch: 1, status: 1 });
appointmentSchema.index({ appointment_date: 1, appointment_time: 1 });

export const Appointment = mongoose.model("Appointment", appointmentSchema);