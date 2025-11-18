import mongoose from "mongoose";

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: {
    type: String,
    unique: true,
    required: true,
  },
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Appointment",
    required: true,
  },
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  clinicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Clinic",
    required: true,
  },
  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Branch",
    required: true,
  },
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  items: [{
    itemCode: { type: String, required: true },
    description: { type: String, required: true },
    quantity: { type: Number, default: 1 },
    unitPrice: { type: Number, required: true },
    amount: { type: Number, required: true },
    taxRate: { type: Number, default: 0 },
    category: { type: String, enum: ["Consultation", "Medication", "Test", "Procedure", "Other"] }
  }],
  subtotal: {
    type: Number,
    required: true,
  },
  tax: {
    rate: { type: Number, default: 0 },
    amount: { type: Number, default: 0 },
  },
  discount: {
    type: Number,
    default: 0,
    discountType: { type: String, enum: ["Percentage", "Fixed"], default: "Fixed" },
    discountReason: String,
  },
  totalAmount: {
    type: Number,
    required: true,
  },
  paidAmount: {
    type: Number,
    default: 0,
  },
  dueAmount: {
    type: Number,
    default: 0,
  },
  paymentStatus: {
    type: String,
    enum: ["Pending", "Paid", "Partial", "Overdue", "Refunded"],
    default: "Pending",
  },
  paymentMethod: {
    type: String,
    enum: ["Cash", "Card", "Bank Transfer", "Mobile Payment", "Insurance", "Credit"],
    default: "Cash",
  },
  paymentDetails: {
    transactionId: String,
    cardLastFour: String,
    bankName: String,
    paymentDate: Date,
  },
  insuranceDetails: {
    provider: String,
    policyNumber: String,
    coverage: Number,
    approvedAmount: Number,
  },
  dueDate: {
    type: Date,
  },
  issuedDate: {
    type: Date,
    default: Date.now,
  },
  paidDate: {
    type: Date,
  },
  notes: {
    type: String,
    maxLength: 500,
  },
  termsAndConditions: {
    type: String,
    default: "Payment due within 30 days. Late fees may apply."
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  status: {
    type: String,
    enum: ["Draft", "Sent", "Viewed", "Overdue", "Paid", "Void"],
    default: "Draft",
  },
  reminders: [{
    sentDate: Date,
    method: String,
    status: String,
  }],
}, {
  timestamps: true,
});

// Generate invoice number before saving
invoiceSchema.pre("save", async function (next) {
  if (this.isNew) {
    const branch = await mongoose.model("Branch").findById(this.branchId);
    const count = await mongoose.model("Invoice").countDocuments({
      branchId: this.branchId,
      issuedDate: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) }
    });
    this.invoiceNumber = `INV-${branch.code}-${new Date().getFullYear()}${(new Date().getMonth() + 1).toString().padStart(2, '0')}-${(count + 1).toString().padStart(4, '0')}`;
  }
  
  // Calculate due amount
  this.dueAmount = this.totalAmount - this.paidAmount;
  
  next();
});

// Update payment status based on amounts
invoiceSchema.pre("save", function (next) {
  if (this.paidAmount >= this.totalAmount) {
    this.paymentStatus = "Paid";
    this.status = "Paid";
    if (!this.paidDate) {
      this.paidDate = new Date();
    }
  } else if (this.paidAmount > 0) {
    this.paymentStatus = "Partial";
  } else if (this.dueDate && new Date() > this.dueDate && this.paymentStatus !== "Paid") {
    this.paymentStatus = "Overdue";
  }
  next();
});

export const Invoice = mongoose.model("Invoice", invoiceSchema);