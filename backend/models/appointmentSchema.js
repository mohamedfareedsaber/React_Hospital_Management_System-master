import mongoose from "mongoose";
import validator from "validator";

const appointmentSchema = new mongoose.Schema({
  appointmentNumber: {
    type: String,
    unique: true,
    sparse: true,
  },
  patientId: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
    required: [true, "Patient Id Is Required!"],
  },
  doctorId: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
    required: [true, "Doctor Id Is Required!"],
  },
  // Patient Information (can be auto-filled from User or manually entered)
  patientInfo: {
    firstName: {
      type: String,
      required: [true, "First Name Is Required!"],
      minLength: [2, "First Name Must Contain At Least 2 Characters!"],
      trim: true
    },
    lastName: {
      type: String,
      required: [true, "Last Name Is Required!"],
      minLength: [2, "Last Name Must Contain At Least 2 Characters!"],
      trim: true
    },
    email: {
      type: String,
      required: [true, "Email Is Required!"],
      validate: [validator.isEmail, "Provide A Valid Email!"],
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      required: [true, "Phone Is Required!"],
      validate: {
        validator: function(v) {
          return /^[0-9]{10,15}$/.test(v);
        },
        message: "Please provide a valid phone number!"
      },
      trim: true
    },
    nic: {
      type: String,
      required: [true, "NIC Is Required!"],
      validate: {
        validator: function(v) {
          return /^[0-9]{9,15}[vVxX]?$/.test(v);
        },
        message: "Please provide a valid NIC number!"
      },
      trim: true
    },
    dob: {
      type: Date,
      required: [true, "DOB Is Required!"],
      validate: {
        validator: function(v) {
          return v <= new Date();
        },
        message: "Date of birth cannot be in the future!"
      }
    },
    gender: {
      type: String,
      required: [true, "Gender Is Required!"],
      enum: ["Male", "Female", "Other"],
    },
    address: {
      type: String,
      required: [true, "Address Is Required!"],
      maxLength: [500, "Address cannot exceed 500 characters!"]
    },
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String
    }
  },
  
  // Appointment Details
  appointmentDetails: {
    date: {
      type: Date,
      required: [true, "Appointment Date Is Required!"],
      validate: {
        validator: function(v) {
          return v >= new Date().setHours(0, 0, 0, 0);
        },
        message: "Appointment date cannot be in the past!"
      }
    },
    time: {
      type: String,
      required: [true, "Appointment Time Is Required!"],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Please provide a valid time in HH:MM format!"]
    },
    duration: {
      type: Number,
      default: 30, // minutes
      min: [15, "Duration must be at least 15 minutes!"],
      max: [180, "Duration cannot exceed 3 hours!"]
    },
    department: {
      type: String,
      required: [true, "Department Is Required!"],
      enum: [
        "Cardiology", "Dermatology", "Neurology", "Orthopedics", 
        "Pediatrics", "General Medicine", "Dentistry", "Ophthalmology",
        "Psychiatry", "Gynecology", "Urology", "ENT"
      ]
    },
    type: {
      type: String,
      enum: ["New", "Follow-up", "Emergency", "Routine Checkup", "Consultation", "Surgery"],
      default: "New"
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Emergency"],
      default: "Medium"
    },
    mode: {
      type: String,
      enum: ["In-Person", "Video Call", "Phone Call"],
      default: "In-Person"
    }
  },
  
  // Medical Information
  medicalInfo: {
    symptoms: {
      type: String,
      maxLength: [1000, "Symptoms description cannot exceed 1000 characters!"]
    },
    chiefComplaint: {
      type: String,
      maxLength: [500, "Chief complaint cannot exceed 500 characters!"]
    },
    medicalHistory: String,
    allergies: [String],
    currentMedications: [String],
    vitalSigns: {
      bloodPressure: String,
      heartRate: Number,
      temperature: Number,
      weight: Number,
      height: Number
    },
    medicalNotes: String // Added missing field
  },
  
  // Clinic & Branch Information
  clinicInfo: {
    clinicId: {
      type: mongoose.Schema.ObjectId,
      ref: "Clinic",
      required: true
    },
    clinicName: {
      type: String,
      required: true
    },
    branchId: {
      type: mongoose.Schema.ObjectId,
      ref: "Branch",
      required: true
    },
    branchName: {
      type: String,
      required: true
    },
    roomNumber: String
  },
  
  // Doctor Information
  doctorInfo: {
    firstName: {
      type: String,
      required: true
    },
    lastName: {
      type: String,
      required: true
    },
    specialization: String,
    qualification: String
  },
  
  // Status & Tracking
  status: {
    type: String,
    enum: [
      "Scheduled", "Confirmed", "Checked-In", "In-Progress", 
      "Completed", "Cancelled", "No-Show", "Rescheduled"
    ],
    default: "Scheduled"
  },
  statusHistory: [{
    status: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    changedBy: {
      type: mongoose.Schema.ObjectId,
      ref: "User"
    },
    notes: String
  }],
  
  // Timestamps for tracking
  checkedInAt: Date,
  completedAt: Date,
  
  // Financial Information
  financialInfo: {
    consultationFee: {
      type: Number,
      default: 0,
      min: [0, "Consultation fee cannot be negative!"]
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: [0, "Paid amount cannot be negative!"]
    },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Partial", "Refunded", "Insurance"],
      default: "Pending"
    },
    paymentMethod: {
      type: String,
      enum: ["Cash", "Card", "Online", "Insurance", "None"],
      default: "None"
    },
    insuranceInfo: {
      provider: String,
      policyNumber: String,
      coverage: Number
    },
    discounts: [{
      type: {
        type: String,
        enum: ["Percentage", "Fixed"]
      },
      value: Number,
      reason: String
    }]
  },
  
  // Payment History (Added missing field)
  paymentHistory: [{
    amount: Number,
    method: String,
    paidBy: {
      type: mongoose.Schema.ObjectId,
      ref: "User"
    },
    paidAt: {
      type: Date,
      default: Date.now
    },
    notes: String,
    transactionId: String
  }],
  
  // Additional Features
  reminders: {
    smsSent: { type: Boolean, default: false },
    emailSent: { type: Boolean, default: false },
    reminderDate: Date
  },
  
  notes: {
    type: String,
    maxLength: [2000, "Notes cannot exceed 2000 characters!"]
  },
  
  attachments: [{
    name: String,
    url: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  followUp: {
    required: { type: Boolean, default: false },
    date: Date,
    reason: String,
    originalAppointment: {
      type: mongoose.Schema.ObjectId,
      ref: "Appointment"
    }
  },
  
  cancellationReason: {
    reason: {
      type: String,
      enum: [
        "Patient Request", "Doctor Unavailable", "Emergency", 
        "Weather", "Technical Issues", "Other"
      ]
    },
    notes: String,
    cancelledBy: {
      type: mongoose.Schema.ObjectId,
      ref: "User"
    },
    cancelledAt: Date
  },
  
  rating: {
    score: {
      type: Number,
      min: 1,
      max: 5
    },
    feedback: String,
    submittedAt: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full name
appointmentSchema.virtual('patientInfo.fullName').get(function() {
  return `${this.patientInfo.firstName} ${this.patientInfo.lastName}`;
});

appointmentSchema.virtual('doctorInfo.fullName').get(function() {
  return `Dr. ${this.doctorInfo.firstName} ${this.doctorInfo.lastName}`;
});

// Generate appointment number before saving
appointmentSchema.pre("save", async function (next) {
  if (this.isNew && !this.appointmentNumber) {
    try {
      const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const branchCode = this.clinicInfo.branchName?.substring(0, 3).toUpperCase() || "BRC";
      
      const count = await mongoose.model("Appointment").countDocuments({
        "clinicInfo.branchId": this.clinicInfo.branchId,
        createdAt: { 
          $gte: new Date().setHours(0, 0, 0, 0),
          $lte: new Date().setHours(23, 59, 59, 999)
        }
      });
      
      this.appointmentNumber = `APT-${branchCode}-${date}-${(count + 1).toString().padStart(4, '0')}`;
    } catch (error) {
      return next(error);
    }
  }
  
  // Track status changes
  if (this.isModified('status') && this.statusHistory) {
    this.statusHistory.push({
      status: this.status,
      changedBy: this.doctorId,
      timestamp: new Date(),
      notes: `Status changed to ${this.status}`
    });
  }
  
  next();
});

// Indexes for better performance
appointmentSchema.index({ patientId: 1, "appointmentDetails.date": 1 });
appointmentSchema.index({ doctorId: 1, "appointmentDetails.date": 1 });
appointmentSchema.index({ "clinicInfo.branchId": 1, status: 1 });
appointmentSchema.index({ "appointmentDetails.date": 1, "appointmentDetails.time": 1 });
appointmentSchema.index({ appointmentNumber: 1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ "appointmentDetails.date": 1 });

// Static method to get available slots
appointmentSchema.statics.getAvailableSlots = async function(doctorId, date, duration = 30) {
  const doctor = await mongoose.model("User").findById(doctorId);
  if (!doctor || doctor.role !== "Doctor") {
    throw new Error("Doctor not found");
  }

  const appointments = await this.find({
    doctorId,
    "appointmentDetails.date": {
      $gte: new Date(date).setHours(0, 0, 0, 0),
      $lt: new Date(date).setHours(23, 59, 59, 999)
    },
    status: { $in: ["Scheduled", "Confirmed", "Checked-In"] }
  });

  return generateTimeSlots(doctor.workingHours.start, doctor.workingHours.end, duration, appointments);
};

// Instance method to calculate remaining amount
appointmentSchema.methods.getRemainingAmount = function() {
  const totalDiscount = this.financialInfo.discounts?.reduce((sum, discount) => {
    return discount.type === "Percentage" 
      ? sum + (this.financialInfo.consultationFee * discount.value / 100)
      : sum + discount.value;
  }, 0) || 0;
  
  const totalAmount = this.financialInfo.consultationFee - totalDiscount;
  return Math.max(0, totalAmount - (this.financialInfo.paidAmount || 0));
};

// Helper function to generate time slots
function generateTimeSlots(startTime, endTime, duration, existingAppointments) {
  const slots = [];
  const start = new Date(`1970-01-01T${startTime}:00`);
  const end = new Date(`1970-01-01T${endTime}:00`);
  
  let current = new Date(start);
  
  while (current < end) {
    const timeString = current.toTimeString().slice(0, 5);
    const slotEnd = new Date(current.getTime() + duration * 60000);
    
    // Check if slot conflicts with existing appointments
    const isAvailable = !existingAppointments.some(apt => {
      const aptStart = new Date(`1970-01-01T${apt.appointmentDetails.time}:00`);
      const aptEnd = new Date(aptStart.getTime() + (apt.appointmentDetails.duration || 30) * 60000);
      return !(slotEnd <= aptStart || current >= aptEnd);
    });
    
    if (isAvailable && slotEnd <= end) {
      slots.push({
        time: timeString,
        end: slotEnd.toTimeString().slice(0, 5),
        duration
      });
    }
    
    current.setMinutes(current.getMinutes() + 15); // 15-minute intervals
  }
  
  return slots;
}

export const Appointment = mongoose.model("Appointment", appointmentSchema);