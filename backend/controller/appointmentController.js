// contents of file
import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { Appointment } from "../models/appointmentSchema.js";
import { User } from "../models/userSchema.js";
import { Branch } from "../models/branchSchema.js";
import mongoose from "mongoose";

export const postAppointment = catchAsyncErrors(async (req, res, next) => {
  const {
    patientId,
    patientInfo,
    doctorId,
    appointmentDetails,
    medicalInfo,
    clinicInfo,
    financialInfo
  } = req.body;

  // Enhanced validation
  if (!patientId && !patientInfo) {
    return next(new ErrorHandler("Either patientId or patientInfo is required!", 400));
  }

  let patientData = patientInfo;
  
  // If patientId is provided, fetch patient data
  if (patientId) {
    const patient = await User.findOne({
      _id: patientId,
      role: "Patient",
      isActive: true
    });

    if (!patient) {
      return next(new ErrorHandler("Patient not found!", 404));
    }

    // Merge patient data with provided patientInfo
    patientData = {
      firstName: patient.firstName,
      lastName: patient.lastName,
      email: patient.email,
      phone: patient.phone,
      nic: patient.nic,
      dob: patient.dob,
      gender: patient.gender,
      address: patient.address,
      ...patientInfo // Allow overriding with provided data
    };
  }

  // Validate required patient fields
  const requiredPatientFields = ['firstName', 'lastName', 'email', 'phone', 'nic', 'dob', 'gender', 'address'];
  const missingPatientFields = requiredPatientFields.filter(field => !patientData[field]);
  if (missingPatientFields.length > 0) {
    return next(new ErrorHandler(`Missing patient fields: ${missingPatientFields.join(', ')}`, 400));
  }

  // Validate appointment details
  if (!appointmentDetails || !appointmentDetails.date || !appointmentDetails.time) {
    return next(new ErrorHandler("Appointment date and time are required!", 400));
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

  // Validate clinic and branch
  const branch = await Branch.findOne({
    _id: clinicInfo.branchId,
    isActive: true
  });

  if (!branch) {
    return next(new ErrorHandler("Branch not found or inactive!", 404));
  }

  // Check if doctor works at this branch
  if (doctor.branchId && doctor.branchId.toString() !== clinicInfo.branchId) {
    return next(new ErrorHandler("Doctor is not available at this branch!", 400));
  }

  const appointmentDate = new Date(appointmentDetails.date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Fix date comparison
  const appointmentDateOnly = new Date(appointmentDate);
  appointmentDateOnly.setHours(0, 0, 0, 0);
  if (appointmentDateOnly < today) {
    return next(new ErrorHandler("Appointment date cannot be in the past!", 400));
  }

  // Check for duplicate appointment (same patient / same email on same day)
  const startOfDay = new Date(appointmentDetails.date);
  startOfDay.setHours(0,0,0,0);
  const endOfDay = new Date(appointmentDetails.date);
  endOfDay.setHours(23,59,59,999);

  const existingAppointment = await Appointment.findOne({
    $or: [
      { patientId: patientId || req.user._id },
      { "patientInfo.email": patientData.email }
    ],
    doctorId,
    "appointmentDetails.date": { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ["Scheduled", "Confirmed", "Checked-In"] }
  });

  if (existingAppointment) {
    return next(new ErrorHandler("You already have an appointment with this doctor on this date!", 400));
  }

  // Check appointment time availability — simplified, robust JS overlap check
  const duration = appointmentDetails.duration || 30;
  const newStart = new Date(`${appointmentDetails.date}T${appointmentDetails.time}`);
  if (isNaN(newStart.getTime())) {
    return next(new ErrorHandler("Invalid appointment date/time format", 400));
  }
  const newEnd = new Date(newStart.getTime() + duration * 60000);

  // get same-day appointments for doctor
  const sameDayAppointments = await Appointment.find({
    doctorId,
    "appointmentDetails.date": { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ["Scheduled", "Confirmed", "Checked-In"] }
  });

  const conflict = sameDayAppointments.some(apt => {
    // Build aptStart using apt.appointmentDetails.date and time (ensure both exist)
    if (!apt.appointmentDetails || !apt.appointmentDetails.time || !apt.appointmentDetails.date) return false;
    const aDate = new Date(apt.appointmentDetails.date);
    const aptStart = new Date(`${aDate.toISOString().slice(0,10)}T${apt.appointmentDetails.time}`);
    const aptDuration = apt.appointmentDetails.duration || 30;
    const aptEnd = new Date(aptStart.getTime() + aptDuration * 60000);
    // overlap check: startA < endB && endA > startB
    return (aptStart < newEnd && aptEnd > newStart);
  });

  if (conflict) {
    return next(new ErrorHandler("This time slot is not available. Please choose another time.", 400));
  }

  // Check doctor's working hours and days
  const appointmentDay = newStart.toLocaleDateString('en-US', { weekday: 'long' });
  if (!doctor.workingDays?.includes(appointmentDay)) {
    return next(new ErrorHandler(`Doctor is not available on ${appointmentDay}!`, 400));
  }

  if (appointmentDetails.time < doctor.workingHours?.start || appointmentDetails.time > doctor.workingHours?.end) {
    return next(new ErrorHandler(`Doctor is only available from ${doctor.workingHours?.start} to ${doctor.workingHours?.end}!`, 400));
  }

  // Check branch's daily appointment limit
  const dailyAppointmentsCount = await Appointment.countDocuments({
    "clinicInfo.branchId": clinicInfo.branchId,
    "appointmentDetails.date": { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ["Scheduled", "Confirmed", "Checked-In"] }
  });

  if (dailyAppointmentsCount >= (branch.settings?.maxAppointmentsPerDay || 50)) {
    return next(new ErrorHandler("This branch has reached its daily appointment limit. Please try another date or branch.", 400));
  }

  const appointment = await Appointment.create({
    patientId: patientId || req.user._id,
    doctorId,
    patientInfo: patientData,
    appointmentDetails: {
      date: appointmentDetails.date,
      time: appointmentDetails.time,
      duration: appointmentDetails.duration || 30,
      department: appointmentDetails.department,
      type: appointmentDetails.type || "New",
      priority: appointmentDetails.priority || "Medium",
      mode: appointmentDetails.mode || "In-Person",
      ...appointmentDetails
    },
    medicalInfo: medicalInfo || {},
    clinicInfo: {
      clinicId: doctor.clinicId?._id || clinicInfo.clinicId,
      clinicName: doctor.clinicId?.name || clinicInfo.clinicName || "Clinic",
      branchId: clinicInfo.branchId,
      branchName: branch.name,
      roomNumber: clinicInfo.roomNumber
    },
    doctorInfo: {
      firstName: doctor.firstName,
      lastName: doctor.lastName,
      specialization: doctor.specialization,
      qualification: doctor.qualification
    },
    financialInfo: {
      consultationFee: financialInfo?.consultationFee || doctor.consultationFee || 0,
      paymentStatus: financialInfo?.paymentStatus || "Pending",
      paymentMethod: financialInfo?.paymentMethod || "None",
      insuranceInfo: financialInfo?.insuranceInfo,
      discounts: financialInfo?.discounts || []
    },
    status: "Scheduled",
    statusHistory: [{
      status: "Scheduled",
      changedBy: req.user._id,
      timestamp: new Date(),
      notes: "Appointment created"
    }]
  });

  // Send confirmation notification
  await sendAppointmentConfirmation(appointment);

  res.status(201).json({
    success: true,
    appointment,
    message: "Appointment booked successfully!",
  });
});

export const getSingleAppointment = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;
  
  const appointment = await Appointment.findById(id)
    .populate('patientId', 'firstName lastName email phone nic dob gender address')
    .populate('doctorId', 'firstName lastName specialization qualification docAvatar workingDays workingHours')
    .populate('clinicInfo.branchId', 'name address phone');

  if (!appointment) {
    return next(new ErrorHandler("Appointment not found!", 404));
  }

  // FIXED: Better authorization logic for doctors
  if (req.user.role === "Patient") {
    if (appointment.patientId?._id.toString() !== req.user._id.toString()) {
      return next(new ErrorHandler("Not authorized to view this appointment!", 403));
    }
  } else if (req.user.role === "Doctor") {
    if (appointment.doctorId?._id.toString() !== req.user._id.toString()) {
      return next(new ErrorHandler("Not authorized to view this appointment!", 403));
    }
  } else if (["BranchManager", "Receptionist"].includes(req.user.role)) {
    if (appointment.clinicInfo.branchId?._id.toString() !== req.user.branchId?.toString()) {
      return next(new ErrorHandler("Not authorized to view appointments from other branches!", 403));
    }
  }
  // Admin and SuperAdmin can view all appointments

  res.status(200).json({
    success: true,
    appointment,
  });
});

export const deleteAppointment = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new ErrorHandler("Appointment not found!", 404));
  }

  // Only allow cancellation, not hard deletion, or restrict to admins
  if (req.user.role !== "Admin" && req.user.role !== "SuperAdmin") {
    return next(new ErrorHandler("Not authorized to delete appointments!", 403));
  }

  // Instead of deleting, mark as cancelled with reason
  appointment.status = "Cancelled";
  appointment.cancellationReason = {
    reason: "Deleted by admin",
    cancelledBy: req.user._id,
    cancelledAt: new Date()
  };
  appointment.statusHistory.push({
    status: "Cancelled",
    changedBy: req.user._id,
    timestamp: new Date(),
    notes: "Appointment deleted by admin"
  });

  await appointment.save();

  res.status(200).json({
    success: true,
    message: "Appointment cancelled successfully!",
  });
});

// Enhanced get all appointments with advanced filtering - FIXED FOR DOCTORS
export const getAllAppointments = catchAsyncErrors(async (req, res, next) => {
  const {
    page = 1,
    limit = 10,
    status,
    doctorId,
    branchId,
    department,
    date,
    startDate,
    endDate,
    search,
    patientId,
    appointmentType,
    priority,
    mode,
    sortBy = "appointmentDetails.date",
    sortOrder = "asc"
  } = req.query;

  let query = {};

  // FIXED: Role-based filtering - Doctors should see their own appointments
  if (req.user.role === "Doctor") {
    query.doctorId = req.user._id;
  } else if (req.user.role === "Patient") {
    query.patientId = req.user._id;
  } else if (["Admin", "Receptionist", "BranchManager"].includes(req.user.role)) {
    // For clinic staff, show appointments from their clinic
    if (req.user.clinicId) {
      query["clinicInfo.clinicId"] = req.user.clinicId;
    }
    // Branch managers only see their branch appointments
    if (req.user.role === "BranchManager" && req.user.branchId) {
      query["clinicInfo.branchId"] = req.user.branchId;
    }
  }

  // Advanced filters
  if (status) query.status = status;
  if (doctorId && req.user.role !== "Doctor") { // Only non-doctors can filter by doctorId
    query.doctorId = doctorId;
  }
  if (branchId) query["clinicInfo.branchId"] = branchId;
  if (department) query["appointmentDetails.department"] = department;
  if (patientId) query.patientId = patientId;
  if (appointmentType) query["appointmentDetails.type"] = appointmentType;
  if (priority) query["appointmentDetails.priority"] = priority;
  if (mode) query["appointmentDetails.mode"] = mode;

  // Date filtering
  if (date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    query["appointmentDetails.date"] = { $gte: startOfDay, $lte: endOfDay };
  } else if (startDate && endDate) {
    query["appointmentDetails.date"] = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }

  // Advanced search
  if (search) {
    query.$or = [
      { "patientInfo.firstName": { $regex: search, $options: "i" } },
      { "patientInfo.lastName": { $regex: search, $options: "i" } },
      { "patientInfo.email": { $regex: search, $options: "i" } },
      { "patientInfo.phone": { $regex: search, $options: "i" } },
      { "patientInfo.nic": { $regex: search, $options: "i" } },
      { appointmentNumber: { $regex: search, $options: "i" } },
      { "doctorInfo.firstName": { $regex: search, $options: "i" } },
      { "doctorInfo.lastName": { $regex: search, $options: "i" } }
    ];
  }

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { [sortBy]: sortOrder === "desc" ? -1 : 1 }
  };

  // FIXED: Better population for different roles
  const appointments = await Appointment.find(query)
    .limit(options.limit * 1)
    .skip((options.page - 1) * options.limit)
    .sort(options.sort)
    .populate('patientId', 'firstName lastName email phone nic dob gender address')
    .populate('doctorId', 'firstName lastName specialization qualification docAvatar workingDays workingHours')
    .populate('clinicInfo.branchId', 'name address phone');

  const total = await Appointment.countDocuments(query);

  // Get statistics for the current query
  const stats = await Appointment.aggregate([
    { $match: query },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        totalRevenue: { $sum: "$financialInfo.consultationFee" }
      }
    }
  ]);

  res.status(200).json({
    success: true,
    appointments,
    pagination: {
      currentPage: options.page,
      totalPages: Math.ceil(total / options.limit),
      totalAppointments: total,
      hasNext: options.page < Math.ceil(total / options.limit),
      hasPrev: options.page > 1
    },
    stats: stats.reduce((acc, stat) => {
      acc[stat._id] = { count: stat.count, revenue: stat.totalRevenue };
      return acc;
    }, {})
  });
});

export const rescheduleAppointment = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;
  const { newDate, newTime, reason } = req.body;

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new ErrorHandler("Appointment not found!", 404));
  }

  if (appointment.status === "Completed" || appointment.status === "Cancelled") {
    return next(new ErrorHandler("Cannot reschedule completed or cancelled appointments!", 400));
  }

  // Authorization check for doctors
  if (req.user.role === "Doctor" && appointment.doctorId.toString() !== req.user._id.toString()) {
    return next(new ErrorHandler("Not authorized to reschedule this appointment!", 403));
  }

  // Check new slot availability (JS overlap)
  const duration = appointment.appointmentDetails.duration || 30;
  const newStart = new Date(`${newDate}T${newTime}`);
  const newEnd = new Date(newStart.getTime() + duration * 60000);

  const dayStart = new Date(newDate);
  dayStart.setHours(0,0,0,0);
  const dayEnd = new Date(newDate);
  dayEnd.setHours(23,59,59,999);

  const sameDayAppointments = await Appointment.find({
    doctorId: appointment.doctorId,
    "appointmentDetails.date": { $gte: dayStart, $lte: dayEnd },
    status: { $in: ["Scheduled", "Confirmed", "Checked-In"] },
    _id: { $ne: id }
  });

  const conflict = sameDayAppointments.some(apt => {
    if (!apt.appointmentDetails || !apt.appointmentDetails.time || !apt.appointmentDetails.date) return false;
    const aDate = new Date(apt.appointmentDetails.date);
    const aptStart = new Date(`${aDate.toISOString().slice(0,10)}T${apt.appointmentDetails.time}`);
    const aptEnd = new Date(aptStart.getTime() + (apt.appointmentDetails.duration || 30) * 60000);
    return (aptStart < newEnd && aptEnd > newStart);
  });

  if (conflict) {
    return next(new ErrorHandler("New time slot is not available!", 400));
  }

  // Store old appointment details
  const oldDate = appointment.appointmentDetails.date;
  const oldTime = appointment.appointmentDetails.time;

  // Update appointment
  appointment.appointmentDetails.date = newDate;
  appointment.appointmentDetails.time = newTime;
  appointment.statusHistory.push({
    status: "Rescheduled",
    changedBy: req.user._id,
    timestamp: new Date(),
    notes: `Rescheduled from ${oldDate} ${oldTime} to ${newDate} ${newTime}. Reason: ${reason}`
  });

  await appointment.save();

  // Send rescheduling notification
  await sendReschedulingNotification(appointment, oldDate, oldTime);

  res.status(200).json({
    success: true,
    message: "Appointment rescheduled successfully!",
    appointment,
  });
});

// Enhanced update appointment status with more actions - FIXED FOR DOCTORS
export const updateAppointmentStatus = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;
  const { 
    status, 
    notes, 
    cancellationReason, 
    followUp, 
    medicalNotes,
    vitalSigns,
    paymentInfo,
    checkInTime
  } = req.body;

  let appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new ErrorHandler("Appointment not found!", 404));
  }

  // FIXED: Authorization check for doctors
  if (req.user.role === "Doctor" && appointment.doctorId.toString() !== req.user._id.toString()) {
    return next(new ErrorHandler("Not authorized to update this appointment!", 403));
  }

  if (req.user.role === "BranchManager" && appointment.clinicInfo.branchId.toString() !== req.user.branchId.toString()) {
    return next(new ErrorHandler("Not authorized to update appointments from other branches!", 403));
  }

  const updateData = {};
  const statusUpdate = {
    status: status,
    changedBy: req.user._id,
    timestamp: new Date(),
    notes: notes || `Status changed to ${status}`
  };

  // Handle different update types
  if (status) {
    updateData.status = status;
    
    switch (status) {
      case "Confirmed":
        statusUpdate.notes = "Appointment confirmed";
        break;
      case "Checked-In":
        updateData.checkedInAt = checkInTime || new Date();
        statusUpdate.notes = "Patient checked in";
        break;
      case "In-Progress":
        statusUpdate.notes = "Consultation started";
        break;
      case "Completed":
        updateData.completedAt = new Date();
        statusUpdate.notes = "Consultation completed";
        break;
      case "Cancelled":
        updateData.cancellationReason = {
          reason: cancellationReason?.reason || "Patient Request",
          notes: cancellationReason?.notes,
          cancelledBy: req.user._id,
          cancelledAt: new Date()
        };
        statusUpdate.notes = `Appointment cancelled: ${cancellationReason?.reason}`;
        break;
      case "No-Show":
        statusUpdate.notes = "Patient did not show up";
        break;
    }
  }

  // Update medical information
  if (medicalNotes || vitalSigns) {
    updateData.medicalInfo = {
      ...appointment.medicalInfo.toObject(),
      ...(medicalNotes && { medicalNotes }),
      ...(vitalSigns && { 
        vitalSigns: { 
          ...appointment.medicalInfo.vitalSigns, 
          ...vitalSigns 
        } 
      })
    };
  }

  // Update payment information
  if (paymentInfo) {
    updateData.financialInfo = {
      ...appointment.financialInfo.toObject(),
      ...paymentInfo
    };
  }

  // Handle follow-up
  if (followUp) {
    updateData.followUp = {
      required: true,
      date: followUp.date,
      reason: followUp.reason,
      originalAppointment: appointment._id
    };
  }

  // Add to status history
  updateData.$push = { statusHistory: statusUpdate };

  appointment = await Appointment.findByIdAndUpdate(
    id, 
    updateData, 
    { new: true, runValidators: true }
  ).populate('patientId doctorId');

  res.status(200).json({
    success: true,
    message: `Appointment ${status ? status.toLowerCase() : 'updated'} successfully!`,
    appointment,
  });
});

export const bulkUpdateAppointments = catchAsyncErrors(async (req, res, next) => {
  const { appointmentIds, updateData } = req.body;

  if (!appointmentIds || !Array.isArray(appointmentIds) || appointmentIds.length === 0) {
    return next(new ErrorHandler("Appointment IDs array is required!", 400));
  }

  // Only allow admins to perform bulk operations
  if (!["Admin", "SuperAdmin"].includes(req.user.role)) {
    return next(new ErrorHandler("Not authorized for bulk operations!", 403));
  }

  const result = await Appointment.updateMany(
    { _id: { $in: appointmentIds } },
    { $set: updateData }
  );

  res.status(200).json({
    success: true,
    message: `Successfully updated ${result.modifiedCount} appointments`,
    modifiedCount: result.modifiedCount
  });
});

// Advanced appointment statistics - FIXED FOR DOCTORS
export const getAppointmentStats = catchAsyncErrors(async (req, res, next) => {
  const { branchId, startDate, endDate, doctorId, department } = req.query;
  
  let matchQuery = {};
  
  // FIXED: Role-based filtering for doctors
  if (req.user.role === "Doctor") {
    matchQuery.doctorId = new mongoose.Types.ObjectId(req.user._id);
  } else if (req.user.role === "BranchManager") {
    matchQuery["clinicInfo.branchId"] = new mongoose.Types.ObjectId(req.user.branchId);
  } else if (["Admin", "Receptionist"].includes(req.user.role)) {
    matchQuery["clinicInfo.clinicId"] = new mongoose.Types.ObjectId(req.user.clinicId);
  }

  // Additional filters
  if (branchId) matchQuery["clinicInfo.branchId"] = new mongoose.Types.ObjectId(branchId);
  if (doctorId && req.user.role !== "Doctor") matchQuery.doctorId = new mongoose.Types.ObjectId(doctorId);
  if (department) matchQuery["appointmentDetails.department"] = department;
  
  if (startDate && endDate) {
    matchQuery["appointmentDetails.date"] = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }

  const stats = await Appointment.aggregate([
    { $match: matchQuery },
    {
      $facet: {
        statusStats: [
          {
            $group: {
              _id: "$status",
              count: { $sum: 1 },
              totalRevenue: { $sum: "$financialInfo.consultationFee" },
              totalPaid: { $sum: "$financialInfo.paidAmount" }
            }
          }
        ],
        departmentStats: [
          {
            $group: {
              _id: "$appointmentDetails.department",
              count: { $sum: 1 },
              avgDuration: { $avg: "$appointmentDetails.duration" }
            }
          }
        ],
        dailyStats: [
          {
            $group: {
              _id: {
                $dateToString: { format: "%Y-%m-%d", date: "$appointmentDetails.date" }
              },
              appointments: { $sum: 1 },
              revenue: { $sum: "$financialInfo.consultationFee" }
            }
          },
          { $sort: { _id: -1 } },
          { $limit: 30 }
        ],
        doctorStats: [
          {
            $group: {
              _id: "$doctorId",
              count: { $sum: 1 },
              totalRevenue: { $sum: "$financialInfo.consultationFee" },
              avgRating: { $avg: "$rating.score" }
            }
          },
          {
            $lookup: {
              from: "users",
              localField: "_id",
              foreignField: "_id",
              as: "doctorInfo"
            }
          },
          { $unwind: "$doctorInfo" },
          {
            $project: {
              doctorName: { $concat: ["$doctorInfo.firstName", " ", "$doctorInfo.lastName"] },
              count: 1,
              totalRevenue: 1,
              avgRating: { $ifNull: ["$avgRating", 0] }
            }
          },
          { $sort: { count: -1 } }
        ]
      }
    }
  ]);

  const totalAppointments = await Appointment.countDocuments(matchQuery);
  const todayStart = new Date();
  todayStart.setHours(0,0,0,0);
  const todayEnd = new Date();
  todayEnd.setHours(23,59,59,999);

  const todayAppointments = await Appointment.countDocuments({
    ...matchQuery,
    "appointmentDetails.date": {
      $gte: todayStart,
      $lte: todayEnd
    }
  });

  const upcomingAppointments = await Appointment.countDocuments({
    ...matchQuery,
    "appointmentDetails.date": { $gte: new Date() },
    status: { $in: ["Scheduled", "Confirmed"] }
  });

  res.status(200).json({
    success: true,
    stats: {
      summary: {
        total: totalAppointments,
        today: todayAppointments,
        upcoming: upcomingAppointments
      },
      byStatus: stats[0]?.statusStats || [],
      byDepartment: stats[0]?.departmentStats || [],
      dailyTrends: stats[0]?.dailyStats || [],
      doctorPerformance: stats[0]?.doctorStats || []
    }
  });
});

// New: Get available slots with duration consideration
// In your appointmentController.js - Fix the getAvailableSlots function
export const getAvailableSlots = catchAsyncErrors(async (req, res, next) => {
  const { doctorId, date, duration = 30 } = req.query;

  if (!doctorId || !date) {
    return next(new ErrorHandler("Doctor ID and date are required!", 400));
  }

  // Validate doctorId format
  if (!mongoose.Types.ObjectId.isValid(doctorId)) {
    return next(new ErrorHandler("Invalid doctor ID format!", 400));
  }

  const doctor = await User.findOne({
    _id: doctorId,
    role: "Doctor",
    isActive: true
  });

  if (!doctor) {
    return next(new ErrorHandler("Doctor not found!", 404));
  }

  // Validate date format
  const appointmentDate = new Date(date);
  if (isNaN(appointmentDate.getTime())) {
    return next(new ErrorHandler("Invalid date format!", 400));
  }

  const dayName = appointmentDate.toLocaleDateString('en-US', { weekday: 'long' });

  if (!doctor.workingDays?.includes(dayName)) {
    return next(new ErrorHandler(`Doctor doesn't work on ${dayName}`, 400));
  }

  try {
    // Get start and end of the selected date
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // Get existing appointments for the doctor on that date
    const existingAppointments = await Appointment.find({
      doctorId,
      "appointmentDetails.date": {
        $gte: startOfDay,
        $lte: endOfDay
      },
      status: { $in: ["Scheduled", "Confirmed", "Checked-In"] }
    });

    // Generate available slots
    const availableSlots = generateAvailableSlots(
      doctor.workingHours.start,
      doctor.workingHours.end,
      parseInt(duration),
      existingAppointments
    );

    res.status(200).json({
      success: true,
      availableSlots,
      workingHours: doctor.workingHours,
      duration: parseInt(duration),
      doctorName: `Dr. ${doctor.firstName} ${doctor.lastName}`,
      workingDay: dayName
    });
  } catch (error) {
    console.error("Error generating slots:", error);
    return next(new ErrorHandler("Failed to generate available slots", 500));
  }
});

// Helper function to generate available time slots
function generateAvailableSlots(startTime, endTime, duration, existingAppointments) {
  const slots = [];
  const slotDuration = duration; // in minutes
  
  // Convert time strings to Date objects for easier calculation
  const baseDate = "1970-01-01T";
  const start = new Date(`${baseDate}${startTime}:00`);
  const end = new Date(`${baseDate}${endTime}:00`);
  
  let currentTime = new Date(start);
  
  // Generate all possible slots for the day
  while (currentTime < end) {
    const slotStart = new Date(currentTime);
    const slotEnd = new Date(slotStart.getTime() + slotDuration * 60000);
    
    // Check if this slot would extend beyond working hours
    if (slotEnd > end) {
      break;
    }
    
    const slotStartTime = slotStart.toTimeString().slice(0, 5);
    const slotEndTime = slotEnd.toTimeString().slice(0, 5);
    
    // Check if slot conflicts with any existing appointment
    const isAvailable = !existingAppointments.some(appointment => {
      if (!appointment.appointmentDetails?.time || !appointment.appointmentDetails?.date) {
        return false;
      }
      
      const appointmentStart = new Date(`${baseDate}${appointment.appointmentDetails.time}:00`);
      const appointmentDuration = appointment.appointmentDetails.duration || 30;
      const appointmentEnd = new Date(appointmentStart.getTime() + appointmentDuration * 60000);
      
      // Check for overlap: new slot starts before existing appointment ends AND new slot ends after existing appointment starts
      return slotStart < appointmentEnd && slotEnd > appointmentStart;
    });
    
    if (isAvailable) {
      slots.push({
        time: slotStartTime,
        end: slotEndTime,
        duration: slotDuration
      });
    }
    
    // Move to next potential slot (15-minute intervals)
    currentTime.setMinutes(currentTime.getMinutes() + 15);
  }
  
  return slots;
}

// New: Check-in patient - FIXED FOR DOCTORS
export const checkInPatient = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;
  const { checkInTime } = req.body;

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new ErrorHandler("Appointment not found!", 404));
  }

  // FIXED: Authorization for doctors
  if (req.user.role === "Doctor" && appointment.doctorId.toString() !== req.user._id.toString()) {
    return next(new ErrorHandler("Not authorized to check in this patient!", 403));
  }

  if (appointment.status !== "Confirmed") {
    return next(new ErrorHandler("Only confirmed appointments can be checked in!", 400));
  }

  appointment.status = "Checked-In";
  appointment.checkedInAt = checkInTime || new Date();
  appointment.statusHistory.push({
    status: "Checked-In",
    changedBy: req.user._id,
    timestamp: new Date(),
    notes: "Patient checked in"
  });

  await appointment.save();

  res.status(200).json({
    success: true,
    message: "Patient checked in successfully!",
    appointment
  });
});

// New: Add payment - FIXED FOR DOCTORS
export const addPayment = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;
  const { amount, paymentMethod, notes, transactionId } = req.body;

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new ErrorHandler("Appointment not found!", 404));
  }

  // FIXED: Authorization for doctors
  if (req.user.role === "Doctor" && appointment.doctorId.toString() !== req.user._id.toString()) {
    return next(new ErrorHandler("Not authorized to process payments for this appointment!", 403));
  }

  const newPaidAmount = (appointment.financialInfo.paidAmount || 0) + parseFloat(amount);
  const totalAmount = appointment.financialInfo.consultationFee;

  appointment.financialInfo.paidAmount = newPaidAmount;
  appointment.financialInfo.paymentMethod = paymentMethod;
  
  if (newPaidAmount >= totalAmount) {
    appointment.financialInfo.paymentStatus = "Paid";
  } else if (newPaidAmount > 0) {
    appointment.financialInfo.paymentStatus = "Partial";
  }

  // Add payment record to history
  if (!appointment.paymentHistory) {
    appointment.paymentHistory = [];
  }
  
  appointment.paymentHistory.push({
    amount: parseFloat(amount),
    method: paymentMethod,
    paidBy: req.user._id,
    paidAt: new Date(),
    notes,
    transactionId
  });

  await appointment.save();

  res.status(200).json({
    success: true,
    message: "Payment added successfully!",
    appointment,
    remainingAmount: appointment.getRemainingAmount()
  });
});

// Helper function to send appointment confirmation
async function sendAppointmentConfirmation(appointment) {
  // Integrate with your email/SMS service here
  console.log(`Appointment confirmation sent for ${appointment.appointmentNumber}`);
  // Example: await emailService.sendConfirmation(appointment);
}

// Helper function to send rescheduling notification
async function sendReschedulingNotification(appointment, oldDate, oldTime) {
  // Integrate with your email/SMS service here
  console.log(`Rescheduling notification sent for ${appointment.appointmentNumber}`);
}