import mongoose from "mongoose";
import validator from "validator";

const appointmentSchema = new mongoose.Schema({
  appointmentNumber: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  
  // Reference fields
  patientId: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
    required: [true, "Patient Id Is Required!"],
    index: true
  },
  doctorId: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
    required: [true, "Doctor Id Is Required!"],
    index: true
  },
  
  // Patient Information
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
    },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"]
    },
    height: Number,
    weight: Number
  },
  
  // Appointment Details
  appointmentDetails: {
    date: {
      type: Date,
      required: [true, "Appointment Date Is Required!"],
      index: true
    },
    time: {
      type: String,
      required: [true, "Appointment Time Is Required!"],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Please provide a valid time in HH:MM format!"]
    },
    endTime: {
      type: String,
      default: function() {
        if (!this.time || !this.duration) return null;
        const [hours, minutes] = this.time.split(':').map(Number);
        const endMinutes = minutes + this.duration;
        const endHours = hours + Math.floor(endMinutes / 60);
        const endMins = endMinutes % 60;
        return `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;
      }
    },
    duration: {
      type: Number,
      default: 30,
      min: [15, "Duration must be at least 15 minutes!"],
      max: [180, "Duration cannot exceed 3 hours!"]
    },
    department: {
      type: String,
      required: [true, "Department Is Required!"],
      enum: [
        "Cardiology", "Dermatology", "Neurology", "Orthopedics", 
        "Pediatrics", "General Medicine", "Dentistry", "Ophthalmology",
        "Psychiatry", "Gynecology", "Urology", "ENT", "Physiotherapy"
      ],
      index: true
    },
    type: {
      type: String,
      enum: ["New", "Follow-up", "Emergency", "Routine Checkup", "Consultation", "Surgery", "Procedure"],
      default: "New"
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Emergency"],
      default: "Medium"
    },
    mode: {
      type: String,
      enum: ["In-Person", "Video Call", "Phone Call", "Home Visit"],
      default: "In-Person"
    },
    reason: {
      type: String,
      maxLength: [500, "Reason cannot exceed 500 characters!"]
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
    allergies: [{
      name: String,
      severity: {
        type: String,
        enum: ["Mild", "Moderate", "Severe"]
      },
      reaction: String
    }],
    currentMedications: [{
      name: String,
      dosage: String,
      frequency: String,
      prescribedBy: String
    }],
    vitalSigns: {
      bloodPressure: {
        systolic: Number,
        diastolic: Number
      },
      heartRate: Number,
      temperature: Number,
      oxygenSaturation: Number,
      respiratoryRate: Number,
      weight: Number,
      height: Number,
      bmi: {
        type: Number,
        default: function() {
          if (!this.weight || !this.height) return null;
          return (this.weight / ((this.height/100) ** 2)).toFixed(1);
        }
      }
    },
    medicalNotes: String,
    diagnosis: String,
    prescription: String,
    testsRecommended: [String],
    followUpInstructions: String
  },
  
  // Clinic & Branch Information
  clinicInfo: {
    clinicId: {
      type: mongoose.Schema.ObjectId,
      ref: "Clinic",
      required: true,
      index: true
    },
    clinicName: {
      type: String,
      required: true
    },
    branchId: {
      type: mongoose.Schema.ObjectId,
      ref: "Branch",
      required: true,
      index: true
    },
    branchName: {
      type: String,
      required: true
    },
    roomNumber: String,
    floor: String,
    building: String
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
    qualification: String,
    doctorId: {
      type: mongoose.Schema.ObjectId,
      ref: "User"
    }
  },
  
  // Status & Tracking
  status: {
    type: String,
    enum: [
      "Scheduled", "Confirmed", "Checked-In", "In-Progress", 
      "Completed", "Cancelled", "No-Show", "Rescheduled",
      "On-Hold", "Waitlisted", "Teleconsultation", "Discharged"
    ],
    default: "Scheduled",
    index: true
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
    notes: String,
    ipAddress: String,
    userAgent: String
  }],
  
  // Timestamps for tracking
  checkedInAt: Date,
  consultationStartAt: Date,
  consultationEndAt: Date,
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
    pendingAmount: {
      type: Number,
      default: function() {
        const totalFees = this.consultationFee + (this.procedureFee || 0) + (this.medicationFee || 0);
        const discounts = this.discounts?.reduce((sum, discount) => {
          return discount.type === "Percentage" 
            ? sum + (totalFees * discount.value / 100)
            : sum + discount.value;
        }, 0) || 0;
        return Math.max(0, totalFees - discounts - this.paidAmount);
      }
    },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Partial", "Refunded", "Insurance", "Failed"],
      default: "Pending"
    },
    paymentMethod: {
      type: String,
      enum: ["Cash", "Card", "Online", "Insurance", "Bank Transfer", "Mobile Payment", "None"],
      default: "None"
    },
    insuranceInfo: {
      provider: String,
      policyNumber: String,
      coverage: {
        type: Number,
        min: 0,
        max: 100
      },
      claimNumber: String,
      approvalDate: Date
    },
    discounts: [{
      type: {
        type: String,
        enum: ["Percentage", "Fixed"]
      },
      value: Number,
      reason: String,
      approvedBy: {
        type: mongoose.Schema.ObjectId,
        ref: "User"
      }
    }],
    taxes: [{
      name: String,
      rate: Number,
      amount: Number
    }],
    totalAmount: {
      type: Number,
      default: function() {
        const base = this.consultationFee + (this.procedureFee || 0) + (this.medicationFee || 0);
        const taxAmount = this.taxes?.reduce((sum, tax) => sum + tax.amount, 0) || 0;
        return base + taxAmount;
      }
    }
  },
  
  // Payment History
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
    transactionId: String,
    referenceNumber: String,
    gateway: String,
    status: {
      type: String,
      enum: ["Success", "Failed", "Pending", "Refunded"]
    },
    receiptUrl: String
  }],
  
  // Additional Features
  reminders: {
    smsSent: { 
      type: Boolean, 
      default: false 
    },
    emailSent: { 
      type: Boolean, 
      default: false 
    },
    reminderDate: Date,
    reminderType: {
      type: String,
      enum: ["24h", "1h", "Custom"]
    },
    sentAt: Date
  },
  
  notes: {
    type: String,
    maxLength: [2000, "Notes cannot exceed 2000 characters!"]
  },
  
  attachments: [{
    name: String,
    url: String,
    type: {
      type: String,
      enum: ["Prescription", "Report", "Scan", "Document", "Other"]
    },
    uploadedBy: {
      type: mongoose.Schema.ObjectId,
      ref: "User"
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    size: Number,
    mimeType: String
  }],
  
  followUp: {
    required: { 
      type: Boolean, 
      default: false 
    },
    date: Date,
    time: String,
    reason: String,
    originalAppointment: {
      type: mongoose.Schema.ObjectId,
      ref: "Appointment"
    },
    status: {
      type: String,
      enum: ["Pending", "Scheduled", "Completed", "Cancelled"]
    }
  },
  
  cancellationReason: {
    reason: {
      type: String,
      enum: [
        "Patient Request", "Doctor Unavailable", "Emergency", 
        "Weather", "Technical Issues", "Schedule Conflict", 
        "Financial Reasons", "Found Another Doctor", "Other"
      ]
    },
    notes: String,
    cancelledBy: {
      type: mongoose.Schema.ObjectId,
      ref: "User"
    },
    cancelledAt: Date,
    refundStatus: {
      type: String,
      enum: ["None", "Partial", "Full", "Processing"]
    }
  },
  
  rating: {
    score: {
      type: Number,
      min: 1,
      max: 5
    },
    feedback: String,
    submittedAt: Date,
    doctorResponse: String,
    responseDate: Date
  },
  
  // Audit Trail
  createdBy: {
    type: mongoose.Schema.ObjectId,
    ref: "User"
  },
  updatedBy: {
    type: mongoose.Schema.ObjectId,
    ref: "User"
  },
  
  // Metadata
  tags: [String],
  source: {
    type: String,
    enum: ["Web", "Mobile App", "Reception", "Call Center", "Partner Portal"],
    default: "Web"
  },
  
  // Optimistic Concurrency Control
  version: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// Virtual fields
appointmentSchema.virtual('patientInfo.fullName').get(function() {
  return `${this.patientInfo.firstName} ${this.patientInfo.lastName}`;
});

appointmentSchema.virtual('doctorInfo.fullName').get(function() {
  return `Dr. ${this.doctorInfo.firstName} ${this.doctorInfo.lastName}`;
});

appointmentSchema.virtual('appointmentDateTime').get(function() {
  if (!this.appointmentDetails.date || !this.appointmentDetails.time) return null;
  const dateStr = this.appointmentDetails.date.toISOString().split('T')[0];
  return new Date(`${dateStr}T${this.appointmentDetails.time}`);
});

appointmentSchema.virtual('appointmentEndDateTime').get(function() {
  if (!this.appointmentDateTime || !this.appointmentDetails.duration) return null;
  return new Date(this.appointmentDateTime.getTime() + this.appointmentDetails.duration * 60000);
});

appointmentSchema.virtual('isUpcoming').get(function() {
  if (!this.appointmentDateTime) return false;
  return this.appointmentDateTime > new Date() && 
         ["Scheduled", "Confirmed", "Checked-In"].includes(this.status);
});

appointmentSchema.virtual('isPast').get(function() {
  if (!this.appointmentDateTime) return false;
  return this.appointmentDateTime <= new Date();
});

appointmentSchema.virtual('timeRemaining').get(function() {
  if (!this.isUpcoming) return null;
  const now = new Date();
  const diff = this.appointmentDateTime - now;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return { hours, minutes };
});

// Pre-save middleware
appointmentSchema.pre("save", async function (next) {
  try {
    // Generate appointment number
    if (this.isNew && !this.appointmentNumber) {
      await this.generateAppointmentNumber();
    }
    
    // Calculate end time
    if (this.isModified('appointmentDetails.time') || this.isModified('appointmentDetails.duration')) {
      if (this.appointmentDetails.time && this.appointmentDetails.duration) {
        const [hours, minutes] = this.appointmentDetails.time.split(':').map(Number);
        const totalMinutes = hours * 60 + minutes + this.appointmentDetails.duration;
        const endHours = Math.floor(totalMinutes / 60);
        const endMinutes = totalMinutes % 60;
        this.appointmentDetails.endTime = 
          `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
      }
    }
    
    // Calculate BMI if vital signs updated
    if (this.isModified('medicalInfo.vitalSigns.weight') || 
        this.isModified('medicalInfo.vitalSigns.height')) {
      const { weight, height } = this.medicalInfo.vitalSigns;
      if (weight && height) {
        this.medicalInfo.vitalSigns.bmi = (weight / ((height/100) ** 2)).toFixed(1);
      }
    }
    
    // Calculate pending amount if financial info updated
    if (this.isModified('financialInfo')) {
      this.financialInfo.pendingAmount = this.getRemainingAmount();
    }
    
    // Track changes for status history
    if (this.isModified('status') && !this.isNew) {
      const userAgent = this.$__.userAgent || 'Unknown';
      const ipAddress = this.$__.ipAddress || 'Unknown';
      
      this.statusHistory.push({
        status: this.status,
        changedBy: this.$__.updatedBy || this.createdBy,
        timestamp: new Date(),
        notes: `Status changed to ${this.status}`,
        ipAddress,
        userAgent
      });
    }
    
    // Increment version for optimistic concurrency
    if (this.isModified()) {
      this.version += 1;
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Instance methods
appointmentSchema.methods.generateAppointmentNumber = async function() {
  try {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const branchCode = this.clinicInfo.branchName?.substring(0, 3).toUpperCase() || "BRC";
    
    const start = new Date();
    start.setHours(0,0,0,0);
    const end = new Date();
    end.setHours(23,59,59,999);
    
    const count = await mongoose.model("Appointment").countDocuments({
      "clinicInfo.branchId": this.clinicInfo.branchId,
      createdAt: { $gte: start, $lte: end }
    });
    
    this.appointmentNumber = `APT-${branchCode}-${date}-${(count + 1).toString().padStart(4, '0')}`;
  } catch (error) {
    throw error;
  }
};

appointmentSchema.methods.getRemainingAmount = function() {
  const totalFees = this.financialInfo.totalAmount || this.financialInfo.consultationFee;
  const discounts = this.financialInfo.discounts?.reduce((sum, discount) => {
    return discount.type === "Percentage" 
      ? sum + (totalFees * discount.value / 100)
      : sum + discount.value;
  }, 0) || 0;
  
  const payableAmount = Math.max(0, totalFees - discounts);
  return Math.max(0, payableAmount - (this.financialInfo.paidAmount || 0));
};

appointmentSchema.methods.addPayment = function(paymentData) {
  if (!this.paymentHistory) {
    this.paymentHistory = [];
  }
  
  this.paymentHistory.push({
    ...paymentData,
    paidAt: paymentData.paidAt || new Date()
  });
  
  this.financialInfo.paidAmount += paymentData.amount;
  
  if (this.financialInfo.paidAmount >= this.getRemainingAmount()) {
    this.financialInfo.paymentStatus = "Paid";
  } else if (this.financialInfo.paidAmount > 0) {
    this.financialInfo.paymentStatus = "Partial";
  }
  
  return this;
};

appointmentSchema.methods.reschedule = async function(newDate, newTime, changedBy, reason = "") {
  const oldDate = this.appointmentDetails.date;
  const oldTime = this.appointmentDetails.time;
  
  this.appointmentDetails.date = newDate;
  this.appointmentDetails.time = newTime;
  this.status = "Rescheduled";
  
  this.statusHistory.push({
    status: "Rescheduled",
    changedBy,
    timestamp: new Date(),
    notes: `Rescheduled from ${oldDate} ${oldTime} to ${newDate} ${newTime}. Reason: ${reason}`
  });
  
  return this;
};

appointmentSchema.methods.cancel = function(reasonData, cancelledBy) {
  this.status = "Cancelled";
  this.cancellationReason = {
    ...reasonData,
    cancelledBy,
    cancelledAt: new Date()
  };
  
  this.statusHistory.push({
    status: "Cancelled",
    changedBy: cancelledBy,
    timestamp: new Date(),
    notes: `Appointment cancelled: ${reasonData.reason}`
  });
  
  return this;
};

// Static methods
appointmentSchema.statics.getAvailableSlots = async function(doctorId, date, duration = 30) {
  const doctor = await mongoose.model("User").findById(doctorId);
  if (!doctor || doctor.role !== "Doctor") {
    throw new Error("Doctor not found");
  }

  const start = new Date(date);
  start.setHours(0,0,0,0);
  const end = new Date(date);
  end.setHours(23,59,59,999);

  const appointments = await this.find({
    doctorId,
    "appointmentDetails.date": {
      $gte: start,
      $lte: end
    },
    status: { $in: ["Scheduled", "Confirmed", "Checked-In", "In-Progress"] }
  }).select("appointmentDetails.time appointmentDetails.duration");

  return generateTimeSlots(doctor.workingHours.start, doctor.workingHours.end, duration, appointments);
};

appointmentSchema.statics.getDoctorSchedule = async function(doctorId, startDate, endDate) {
  return this.find({
    doctorId,
    "appointmentDetails.date": {
      $gte: startDate,
      $lte: endDate
    },
    status: { $in: ["Scheduled", "Confirmed", "Checked-In", "In-Progress"] }
  }).sort({ "appointmentDetails.date": 1, "appointmentDetails.time": 1 });
};

appointmentSchema.statics.getWaitlist = async function(doctorId, department, date) {
  return this.find({
    doctorId,
    "appointmentDetails.department": department,
    "appointmentDetails.date": date,
    status: "Waitlisted"
  }).sort({ createdAt: 1 });
};

appointmentSchema.statics.findConflictingAppointments = async function(doctorId, date, time, duration, excludeId = null) {
  const appointmentDate = new Date(date);
  const appointmentStart = new Date(`${appointmentDate.toISOString().split('T')[0]}T${time}`);
  const appointmentEnd = new Date(appointmentStart.getTime() + duration * 60000);
  
  const query = {
    doctorId,
    "appointmentDetails.date": appointmentDate,
    status: { $in: ["Scheduled", "Confirmed", "Checked-In", "In-Progress"] },
    $or: [
      {
        "appointmentDetails.time": {
          $gte: time,
          $lt: appointmentEnd.toTimeString().slice(0, 5)
        }
      },
      {
        $expr: {
          $lt: [
            { $add: [
              { $toLong: { $toDate: "$appointmentDetails.date" } },
              { $multiply: [
                { $add: [
                  { $multiply: [{ $toInt: { $substr: ["$appointmentDetails.time", 0, 2] } }, 60] },
                  { $toInt: { $substr: ["$appointmentDetails.time", 3, 2] } }
                ]}, 60000]
              }
            ]},
            appointmentEnd.getTime()
          ]
        }
      }
    ]
  };
  
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  
  return this.find(query);
};

// Indexes for better performance
appointmentSchema.index({ 
  patientId: 1, 
  "appointmentDetails.date": 1 
});

appointmentSchema.index({ 
  doctorId: 1, 
  "appointmentDetails.date": 1,
  "appointmentDetails.time": 1 
});

appointmentSchema.index({ 
  "clinicInfo.branchId": 1, 
  status: 1,
  "appointmentDetails.date": 1 
});

appointmentSchema.index({ 
  "appointmentDetails.date": 1, 
  "appointmentDetails.time": 1 
});

appointmentSchema.index({ 
  status: 1, 
  "appointmentDetails.date": 1 
});

appointmentSchema.index({ 
  "patientInfo.email": 1, 
  "appointmentDetails.date": 1 
});

appointmentSchema.index({ 
  "patientInfo.phone": 1, 
  "appointmentDetails.date": 1 
});

appointmentSchema.index({ 
  appointmentNumber: 1 
}, { 
  unique: true,
  sparse: true 
});

appointmentSchema.index({ 
  createdAt: -1 
});

appointmentSchema.index({ 
  "medicalInfo.testsRecommended": 1 
});

// Helper function to generate time slots
function generateTimeSlots(startTime, endTime, duration, existingAppointments) {
  const slots = [];
  const baseDate = "1970-01-01T";
  const start = new Date(`${baseDate}${startTime}:00`);
  const end = new Date(`${baseDate}${endTime}:00`);
  
  let current = new Date(start);
  
  while (current < end) {
    const timeString = current.toTimeString().slice(0, 5);
    const slotEnd = new Date(current.getTime() + duration * 60000);
    
    const isAvailable = !existingAppointments.some(apt => {
      if (!apt.appointmentDetails?.time || !apt.appointmentDetails?.duration) return false;
      
      const aptStart = new Date(`${baseDate}${apt.appointmentDetails.time}:00`);
      const aptEnd = new Date(aptStart.getTime() + apt.appointmentDetails.duration * 60000);
      
      return !(slotEnd <= aptStart || current >= aptEnd);
    });
    
    if (isAvailable && slotEnd <= end) {
      slots.push({
        time: timeString,
        end: slotEnd.toTimeString().slice(0, 5),
        duration,
        available: true
      });
    }
    
    current.setMinutes(current.getMinutes() + 15); // 15-minute intervals
  }
  
  return slots;
}

export const Appointment = mongoose.model("Appointment", appointmentSchema);