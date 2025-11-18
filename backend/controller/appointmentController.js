import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { Appointment } from "../models/appointmentSchema.js";
import { User } from "../models/userSchema.js";
import { Branch } from "../models/branchSchema.js";
import mongoose from "mongoose";

export const postAppointment = catchAsyncErrors(async (req, res, next) => {
  const {
    firstName,
    lastName,
    email,
    phone,
    nic,
    dob,
    gender,
    appointment_date,
    appointment_time,
    department,
    doctorId,
    branchId,
    hasVisited,
    address,
    symptoms,
    appointmentType,
    priority
  } = req.body;

  // Validate required fields
  const requiredFields = [
    'firstName', 'lastName', 'email', 'phone', 'nic', 'dob', 'gender',
    'appointment_date', 'appointment_time', 'department', 'doctorId', 'branchId', 'address'
  ];
  
  const missingFields = requiredFields.filter(field => !req.body[field]);
  if (missingFields.length > 0) {
    return next(new ErrorHandler(`Please fill all required fields: ${missingFields.join(', ')}`, 400));
  }

  // Validate appointment date (not in past)
  const appointmentDate = new Date(appointment_date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  if (appointmentDate < today) {
    return next(new ErrorHandler("Appointment date cannot be in the past!", 400));
  }

  // Check if doctor exists and is active
  const doctor = await User.findOne({
    _id: doctorId,
    role: "Doctor",
    isActive: true
  }).populate("clinicId");

  if (!doctor) {
    return next(new ErrorHandler("Doctor not found or inactive!", 404));
  }

  // Check if branch exists
  const branch = await Branch.findOne({
    _id: branchId,
    isActive: true
  });

  if (!branch) {
    return next(new ErrorHandler("Branch not found or inactive!", 404));
  }

  // Check if doctor works at this branch
  if (doctor.branchId?.toString() !== branchId) {
    return next(new ErrorHandler("Doctor is not available at this branch!", 400));
  }

  const patientId = req.user._id;

  // Check for duplicate appointment (same patient, doctor, and date)
  const existingAppointment = await Appointment.findOne({
    patientId,
    doctorId,
    appointment_date: {
      $gte: new Date(appointment_date).setHours(0, 0, 0, 0),
      $lt: new Date(appointment_date).setHours(23, 59, 59, 999)
    },
    status: { $in: ["Pending", "Confirmed"] }
  });

  if (existingAppointment) {
    return next(new ErrorHandler("You already have an appointment with this doctor today!", 400));
  }

  // Check if appointment time is available (10-minute buffer)
  const appointmentDateTime = new Date(`${appointment_date}T${appointment_time}`);
  const bufferStart = new Date(appointmentDateTime.getTime() - 10 * 60000);
  const bufferEnd = new Date(appointmentDateTime.getTime() + 10 * 60000);

  const conflictingAppointment = await Appointment.findOne({
    doctorId,
    appointment_date: {
      $gte: new Date(appointment_date).setHours(0, 0, 0, 0),
      $lt: new Date(appointment_date).setHours(23, 59, 59, 999)
    },
    appointment_time: {
      $gte: bufferStart.toTimeString().slice(0, 5),
      $lte: bufferEnd.toTimeString().slice(0, 5)
    },
    status: { $in: ["Pending", "Confirmed"] }
  });

  if (conflictingAppointment) {
    return next(new ErrorHandler("This time slot is not available. Please choose another time (10-minute buffer required).", 400));
  }

  // Check doctor's working hours and days
  const appointmentDay = appointmentDateTime.toLocaleDateString('en-US', { weekday: 'long' });
  if (!doctor.workingDays.includes(appointmentDay)) {
    return next(new ErrorHandler(`Doctor is not available on ${appointmentDay}!`, 400));
  }

  const appointmentTime = appointment_time;
  if (appointmentTime < doctor.workingHours.start || appointmentTime > doctor.workingHours.end) {
    return next(new ErrorHandler(`Doctor is only available from ${doctor.workingHours.start} to ${doctor.workingHours.end}!`, 400));
  }

  // Check branch's daily appointment limit
  const dailyAppointmentsCount = await Appointment.countDocuments({
    branchId,
    appointment_date: {
      $gte: new Date(appointment_date).setHours(0, 0, 0, 0),
      $lt: new Date(appointment_date).setHours(23, 59, 59, 999)
    },
    status: { $in: ["Pending", "Confirmed"] }
  });

  if (dailyAppointmentsCount >= branch.settings.maxAppointmentsPerDay) {
    return next(new ErrorHandler("This branch has reached its daily appointment limit. Please try another date or branch.", 400));
  }

  const appointment = await Appointment.create({
    firstName,
    lastName,
    email,
    phone,
    nic,
    dob,
    gender,
    appointment_date,
    appointment_time,
    department,
    doctor: {
      id: doctorId,
      firstName: doctor.firstName,
      lastName: doctor.lastName,
    },
    clinic: {
      id: doctor.clinicId._id,
      name: doctor.clinicId.name,
      code: doctor.clinicId.code,
    },
    branch: {
      id: branchId,
      name: branch.name,
      code: branch.code,
    },
    hasVisited: hasVisited || false,
    address,
    symptoms,
    appointmentType: appointmentType || "New",
    priority: priority || "Medium",
    doctorId,
    patientId,
    consultationFee: doctor.consultationFee || 0,
  });

  res.status(201).json({
    success: true,
    appointment,
    message: "Appointment booked successfully!",
  });
});

export const getAllAppointments = catchAsyncErrors(async (req, res, next) => {
  const {
    page = 1,
    limit = 10,
    status,
    doctorId,
    branchId,
    department,
    date,
    search
  } = req.query;

  let query = {};

  // Role-based filtering
  if (req.user.role === "Doctor") {
    query.doctorId = req.user._id;
  } else if (req.user.role === "Patient") {
    query.patientId = req.user._id;
  } else if (req.user.role === "Admin" || req.user.role === "Receptionist" || req.user.role === "BranchManager") {
    query["clinic.id"] = req.user.clinicId;
    if (req.user.role === "BranchManager" && req.user.branchId) {
      query["branch.id"] = req.user.branchId;
    }
  }

  // Additional filters
  if (status) query.status = status;
  if (doctorId) query.doctorId = doctorId;
  if (branchId) query["branch.id"] = branchId;
  if (department) query.department = department;
  if (date) {
    const startDate = new Date(date);
    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);
    query.appointment_date = { $gte: startDate, $lte: endDate };
  }

  if (search) {
    query.$or = [
      { firstName: { $regex: search, $options: "i" } },
      { lastName: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { phone: { $regex: search, $options: "i" } },
      { appointmentNumber: { $regex: search, $options: "i" } }
    ];
  }

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { appointment_date: 1, appointment_time: 1 },
    populate: [
      { path: 'doctorId', select: 'firstName lastName docAvatar' },
      { path: 'patientId', select: 'firstName lastName email phone' }
    ]
  };

  const appointments = await Appointment.find(query)
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit)
    .sort(options.sort)
    .populate(options.populate);

  const total = await Appointment.countDocuments(query);

  res.status(200).json({
    success: true,
    appointments,
    pagination: {
      currentPage: options.page,
      totalPages: Math.ceil(total / options.limit),
      totalAppointments: total,
      hasNext: options.page < Math.ceil(total / options.limit),
      hasPrev: options.page > 1
    }
  });
});

export const updateAppointmentStatus = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;
  const { status, notes, cancellationReason, followUpDate, medicalNotes } = req.body;

  let appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new ErrorHandler("Appointment not found!", 404));
  }

  // Authorization check
  if (req.user.role === "Doctor" && appointment.doctorId.toString() !== req.user._id.toString()) {
    return next(new ErrorHandler("Not authorized to update this appointment!", 403));
  }

  if (req.user.role === "BranchManager" && appointment.branch.id.toString() !== req.user.branchId.toString()) {
    return next(new ErrorHandler("Not authorized to update appointments from other branches!", 403));
  }

  const updateData = { ...req.body };

  // Handle status-specific updates
  if (status === "Confirmed") {
    updateData.confirmedBy = req.user._id;
    updateData.confirmedAt = new Date();
  } else if (status === "Cancelled") {
    updateData.cancellationReason = {
      reason: cancellationReason,
      cancelledBy: req.user._id,
      cancelledAt: new Date()
    };
  } else if (status === "Completed") {
    updateData.completedAt = new Date();
    if (medicalNotes) {
      updateData.medicalNotes = medicalNotes;
    }
  }

  if (followUpDate) {
    updateData.followUpRequired = true;
    updateData.followUpDate = followUpDate;
  }

  appointment = await Appointment.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    message: `Appointment ${status.toLowerCase()} successfully!`,
    appointment,
  });
});

export const deleteAppointment = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;
  const appointment = await Appointment.findById(id);
  
  if (!appointment) {
    return next(new ErrorHandler("Appointment Not Found!", 404));
  }

  // Only allow deletion of pending appointments
  if (appointment.status !== "Pending") {
    return next(new ErrorHandler("Only pending appointments can be deleted!", 400));
  }

  await appointment.deleteOne();
  
  res.status(200).json({
    success: true,
    message: "Appointment Deleted!",
  });
});

export const getAppointmentStats = catchAsyncErrors(async (req, res, next) => {
  const { branchId, startDate, endDate } = req.query;
  
  let matchQuery = {};
  
  if (branchId) {
    matchQuery["branch.id"] = new mongoose.Types.ObjectId(branchId);
  }
  
  if (startDate && endDate) {
    matchQuery.appointment_date = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }

  // Role-based filtering
  if (req.user.role === "Doctor") {
    matchQuery.doctorId = req.user._id;
  } else if (req.user.role === "BranchManager") {
    matchQuery["branch.id"] = req.user.branchId;
  } else if (req.user.role === "Admin" || req.user.role === "Receptionist") {
    matchQuery["clinic.id"] = req.user.clinicId;
  }

  const stats = await Appointment.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        totalRevenue: { $sum: "$consultationFee" }
      }
    }
  ]);

  const totalAppointments = await Appointment.countDocuments(matchQuery);
  const todayAppointments = await Appointment.countDocuments({
    ...matchQuery,
    appointment_date: {
      $gte: new Date().setHours(0, 0, 0, 0),
      $lt: new Date().setHours(23, 59, 59, 999)
    }
  });

  const statusCounts = {
    Pending: 0,
    Confirmed: 0,
    Completed: 0,
    Cancelled: 0,
    NoShow: 0
  };

  stats.forEach(stat => {
    statusCounts[stat._id] = stat.count;
  });

  res.status(200).json({
    success: true,
    stats: {
      total: totalAppointments,
      today: todayAppointments,
      byStatus: statusCounts,
      revenue: stats.reduce((sum, stat) => sum + stat.totalRevenue, 0)
    }
  });
});