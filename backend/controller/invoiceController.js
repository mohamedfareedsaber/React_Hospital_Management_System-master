import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { Invoice } from "../models/invoiceSchema.js";
import { Appointment } from "../models/appointmentSchema.js";
import { User } from "../models/userSchema.js";

export const createInvoice = catchAsyncErrors(async (req, res, next) => {
  const {
    appointmentId,
    items,
    discount,
    discountType,
    discountReason,
    paymentMethod,
    insuranceDetails,
    notes
  } = req.body;

  if (!appointmentId || !items || items.length === 0) {
    return next(new ErrorHandler("Appointment ID and items are required!", 400));
  }

  // Get appointment details
  const appointment = await Appointment.findById(appointmentId)
    .populate("patientId")
    .populate("doctorId");

  if (!appointment) {
    return next(new ErrorHandler("Appointment not found!", 404));
  }

  // Check if invoice already exists for this appointment
  const existingInvoice = await Invoice.findOne({ appointmentId });
  if (existingInvoice) {
    return next(new ErrorHandler("Invoice already exists for this appointment!", 400));
  }

  // Calculate amounts
  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const taxAmount = items.reduce((sum, item) => sum + (item.amount * (item.taxRate || 0) / 100), 0);
  
  let discountAmount = 0;
  if (discount) {
    discountAmount = discountType === "Percentage" 
      ? (subtotal + taxAmount) * discount / 100 
      : discount;
  }

  const totalAmount = subtotal + taxAmount - discountAmount;

  // Apply insurance coverage if provided
  let insuranceCoverage = 0;
  if (insuranceDetails && insuranceDetails.approvedAmount) {
    insuranceCoverage = Math.min(insuranceDetails.approvedAmount, totalAmount);
  }

  const invoice = await Invoice.create({
    appointmentId,
    patientId: appointment.patientId._id,
    clinicId: appointment.clinic.id,
    branchId: appointment.branch.id,
    doctorId: appointment.doctorId._id,
    items,
    subtotal,
    tax: {
      rate: 0, // You might want to calculate average tax rate
      amount: taxAmount
    },
    discount: discountAmount,
    discountType,
    discountReason,
    totalAmount,
    paidAmount: insuranceCoverage,
    dueAmount: totalAmount - insuranceCoverage,
    paymentMethod,
    insuranceDetails: insuranceDetails || undefined,
    paymentStatus: insuranceCoverage > 0 ? "Partial" : "Pending",
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    notes,
    createdBy: req.user._id,
    status: "Draft"
  });

  // Update appointment with consultation fee if it's the first invoice
  if (!appointment.consultationFee) {
    const consultationItem = items.find(item => item.category === "Consultation");
    if (consultationItem) {
      appointment.consultationFee = consultationItem.amount;
      await appointment.save();
    }
  }

  res.status(201).json({
    success: true,
    message: "Invoice created successfully!",
    invoice,
  });
});

export const getAllInvoices = catchAsyncErrors(async (req, res, next) => {
  const {
    page = 1,
    limit = 10,
    status,
    paymentStatus,
    branchId,
    startDate,
    endDate,
    search
  } = req.query;

  let query = {};

  // Role-based filtering
  if (req.user.role === "Doctor") {
    query.doctorId = req.user._id;
  } else if (req.user.role === "Patient") {
    query.patientId = req.user._id;
  } else if (["Admin", "Receptionist", "BranchManager"].includes(req.user.role)) {
    query.clinicId = req.user.clinicId;
    if (req.user.role === "BranchManager" && req.user.branchId) {
      query.branchId = req.user.branchId;
    }
  }

  if (branchId) query.branchId = branchId;
  if (status) query.status = status;
  if (paymentStatus) query.paymentStatus = paymentStatus;

  if (startDate && endDate) {
    query.issuedDate = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }

  if (search) {
    query.$or = [
      { invoiceNumber: { $regex: search, $options: "i" } },
      { "patient.firstName": { $regex: search, $options: "i" } },
      { "patient.lastName": { $regex: search, $options: "i" } }
    ];
  }

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { issuedDate: -1 }
  };

  const invoices = await Invoice.find(query)
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit)
    .sort(options.sort)
    .populate("patientId", "firstName lastName email phone")
    .populate("doctorId", "firstName lastName")
    .populate("appointmentId", "appointmentNumber appointment_date")
    .populate("branchId", "name code");

  const total = await Invoice.countDocuments(query);

  res.status(200).json({
    success: true,
    invoices,
    pagination: {
      currentPage: options.page,
      totalPages: Math.ceil(total / options.limit),
      totalInvoices: total,
      hasNext: options.page < Math.ceil(total / options.limit),
      hasPrev: options.page > 1
    }
  });
});

export const getInvoiceDetails = catchAsyncErrors(async (req, res, next) => {
  const invoice = await Invoice.findById(req.params.id)
    .populate("patientId", "firstName lastName email phone nic dob gender address")
    .populate("doctorId", "firstName lastName specialization qualification")
    .populate("appointmentId", "appointmentNumber appointment_date appointment_time symptoms medicalNotes")
    .populate("branchId", "name code address contact")
    .populate("clinicId", "name code address contact")
    .populate("createdBy", "firstName lastName");

  if (!invoice) {
    return next(new ErrorHandler("Invoice not found!", 404));
  }

  // Authorization check
  if (req.user.role === "Patient" && invoice.patientId._id.toString() !== req.user._id.toString()) {
    return next(new ErrorHandler("Not authorized to view this invoice!", 403));
  }

  if (req.user.role === "Doctor" && invoice.doctorId._id.toString() !== req.user._id.toString()) {
    return next(new ErrorHandler("Not authorized to view this invoice!", 403));
  }

  res.status(200).json({
    success: true,
    invoice,
  });
});

export const updateInvoice = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;
  const { items, discount, paymentMethod, paymentDetails, status } = req.body;

  let invoice = await Invoice.findById(id);
  if (!invoice) {
    return next(new ErrorHandler("Invoice not found!", 404));
  }

  // Prevent modification of paid invoices
  if (invoice.paymentStatus === "Paid" && req.user.role !== "SuperAdmin") {
    return next(new ErrorHandler("Cannot modify paid invoice!", 400));
  }

  // Recalculate amounts if items are updated
  if (items) {
    const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
    const taxAmount = items.reduce((sum, item) => sum + (item.amount * (item.taxRate || 0) / 100), 0);
    
    let discountAmount = invoice.discount;
    if (discount !== undefined) {
      discountAmount = invoice.discountType === "Percentage" 
        ? (subtotal + taxAmount) * discount / 100 
        : discount;
    }

    const totalAmount = subtotal + taxAmount - discountAmount;
    const dueAmount = totalAmount - invoice.paidAmount;

    invoice.items = items;
    invoice.subtotal = subtotal;
    invoice.tax.amount = taxAmount;
    invoice.discount = discountAmount;
    invoice.totalAmount = totalAmount;
    invoice.dueAmount = dueAmount;
  }

  if (paymentMethod) invoice.paymentMethod = paymentMethod;
  if (paymentDetails) invoice.paymentDetails = paymentDetails;
  if (status) invoice.status = status;

  await invoice.save();

  res.status(200).json({
    success: true,
    message: "Invoice updated successfully!",
    invoice,
  });
});

export const processPayment = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;
  const { amount, paymentMethod, paymentDetails, transactionId } = req.body;

  const invoice = await Invoice.findById(id);
  if (!invoice) {
    return next(new ErrorHandler("Invoice not found!", 404));
  }

  if (amount <= 0) {
    return next(new ErrorHandler("Payment amount must be greater than 0!", 400));
  }

  if (amount > invoice.dueAmount) {
    return next(new ErrorHandler("Payment amount cannot exceed due amount!", 400));
  }

  invoice.paidAmount += amount;
  invoice.dueAmount = invoice.totalAmount - invoice.paidAmount;
  
  if (paymentMethod) invoice.paymentMethod = paymentMethod;
  
  invoice.paymentDetails = {
    ...invoice.paymentDetails,
    transactionId: transactionId || invoice.paymentDetails?.transactionId,
    paymentDate: new Date(),
    ...paymentDetails
  };

  // Update payment status automatically based on amounts
  if (invoice.paidAmount >= invoice.totalAmount) {
    invoice.paymentStatus = "Paid";
    invoice.status = "Paid";
    invoice.paidDate = new Date();
  } else if (invoice.paidAmount > 0) {
    invoice.paymentStatus = "Partial";
  }

  await invoice.save();

  res.status(200).json({
    success: true,
    message: "Payment processed successfully!",
    invoice,
  });
});

export const getInvoiceStats = catchAsyncErrors(async (req, res, next) => {
  const { branchId, startDate, endDate } = req.query;
  
  let matchQuery = {};
  
  if (branchId) {
    matchQuery.branchId = branchId;
  }
  
  if (startDate && endDate) {
    matchQuery.issuedDate = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }

  // Role-based filtering
  if (req.user.role === "Doctor") {
    matchQuery.doctorId = req.user._id;
  } else if (req.user.role === "BranchManager") {
    matchQuery.branchId = req.user.branchId;
  } else if (req.user.role === "Admin" || req.user.role === "Receptionist") {
    matchQuery.clinicId = req.user.clinicId;
  }

  const stats = await Invoice.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: "$paymentStatus",
        count: { $sum: 1 },
        totalAmount: { $sum: "$totalAmount" },
        paidAmount: { $sum: "$paidAmount" },
        dueAmount: { $sum: "$dueAmount" }
      }
    }
  ]);

  const totalInvoices = await Invoice.countDocuments(matchQuery);
  const totalRevenue = await Invoice.aggregate([
    { $match: matchQuery },
    { $group: { _id: null, total: { $sum: "$totalAmount" } } }
  ]);

  const overdueInvoices = await Invoice.countDocuments({
    ...matchQuery,
    paymentStatus: "Overdue"
  });

  res.status(200).json({
    success: true,
    stats: {
      totalInvoices,
      totalRevenue: totalRevenue[0]?.total || 0,
      overdueInvoices,
      byStatus: stats
    }
  });
});