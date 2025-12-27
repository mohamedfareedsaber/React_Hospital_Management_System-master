// contents of file
import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { Branch } from "../models/branchSchema.js";
import { Clinic } from "../models/clinicSchema.js";
import { User } from "../models/userSchema.js";
import { Appointment } from "../models/appointmentSchema.js";

/* ============================================================
   CREATE BRANCH
============================================================ */
export const createBranch = catchAsyncErrors(async (req, res, next) => {
  const {
    name,
    code,
    clinicId,
    address,
    contact,
    operatingHours,
    facilities,
    departments,
    settings
  } = req.body;

  if (!name || !code || !clinicId || !address || !contact) {
    return next(new ErrorHandler("Please fill all required fields!", 400));
  }

  const clinic = await Clinic.findById(clinicId);
  if (!clinic) return next(new ErrorHandler("Clinic not found!", 404));

  const existingBranch = await Branch.findOne({
    clinicId,
    code: code.toUpperCase()
  });

  if (existingBranch) {
    return next(
      new ErrorHandler("Branch code already exists in this clinic!", 400)
    );
  }

  const branch = await Branch.create({
    name,
    code: code.toUpperCase(),
    clinicId,
    address,
    contact,
    operatingHours: operatingHours || {
      start: "09:00",
      end: "17:00",
      timezone: "UTC"
    },
    facilities: facilities || [],
    departments: departments || [],
    settings: {
      appointmentDuration: settings?.appointmentDuration || 30,
      maxAppointmentsPerDay: settings?.maxAppointmentsPerDay || 50,
      allowOnlineBooking: settings?.allowOnlineBooking !== false,
      advanceBookingDays: settings?.advanceBookingDays || 30,
      minTimeBetweenAppointments: settings?.minTimeBetweenAppointments || 10
    }
  });

  res.status(201).json({
    success: true,
    message: "Branch created successfully!",
    branch
  });
});

/* ============================================================
   GET ALL BRANCHES
============================================================ */
export const getAllBranches = catchAsyncErrors(async (req, res, next) => {
  const { clinicId, isActive } = req.query;

  let query = {};

  // If request is authenticated use role-based filtering.
  // If unauthenticated (req.user is undefined) treat as public request:
  // return active branches only (optionally filtered by clinicId).
  if (req.user) {
    if (req.user.role === "SuperAdmin") {
      if (clinicId) query.clinicId = clinicId;
    } else if (req.user.role === "Admin") {
      query.clinicId = req.user.clinicId;
    } else if (req.user.role === "BranchManager") {
      query._id = req.user.branchId;
    } else if (req.user.role === "Doctor" || req.user.role === "Receptionist") {
      query.clinicId = req.user.clinicId;
      if (req.user.branchId) {
        query._id = req.user.branchId;
      }
    } else {
      return next(new ErrorHandler("Not authorized to access branches!", 403));
    }
  } else {
    // Public callers: only show active branches. Allow clinicId filter if provided.
    if (clinicId) query.clinicId = clinicId;
    query.isActive = true;
  }

  // Explicit isActive query param overrides default behaviour above
  if (isActive !== undefined) {
    query.isActive = isActive === "true";
  }

  const branches = await Branch.find(query)
    .populate("clinicId", "name code");

  res.status(200).json({
    success: true,
    branches: branches || []
  });
});

/* ============================================================
   GET BRANCH DETAILS
============================================================ */
export const getBranchDetails = catchAsyncErrors(async (req, res, next) => {
  const branch = await Branch.findById(req.params.id)
    .populate("clinicId", "name code address")
    .populate("manager", "firstName lastName email phone");

  if (!branch) {
    return next(new ErrorHandler("Branch not found!", 404));
  }

  // Authorization check
  if (req.user.role === "Admin") {
    if (branch.clinicId._id.toString() !== req.user.clinicId.toString()) {
      return next(
        new ErrorHandler("Not authorized to access this branch!", 403)
      );
    }
  } else if (req.user.role === "BranchManager") {
    if (branch._id.toString() !== req.user.branchId.toString()) {
      return next(
        new ErrorHandler("Not authorized to access this branch!", 403)
      );
    }
  } else if (req.user.role === "Doctor" || req.user.role === "Receptionist") {
    if (branch.clinicId._id.toString() !== req.user.clinicId.toString()) {
      return next(
        new ErrorHandler("Not authorized to access this branch!", 403)
      );
    }
    if (req.user.branchId && branch._id.toString() !== req.user.branchId.toString()) {
      return next(
        new ErrorHandler("Not authorized to access this branch!", 403)
      );
    }
  }
  // SuperAdmin can access any branch

  res.status(200).json({
    success: true,
    branch
  });
});

/* ============================================================
   UPDATE BRANCH
============================================================ */
export const updateBranch = catchAsyncErrors(async (req, res, next) => {
  const branch = await Branch.findById(req.params.id);

  if (!branch) {
    return next(new ErrorHandler("Branch not found!", 404));
  }

  // Authorization
  if (req.user.role !== "SuperAdmin") {
    if (branch.clinicId.toString() !== req.user.clinicId.toString()) {
      return next(
        new ErrorHandler("Not authorized to update this branch!", 403)
      );
    }
  }

  const updateData = { ...req.body };

  // Handle manager assignment separately
  if (req.body.managerId) {
    const manager = await User.findOne({
      _id: req.body.managerId,
      role: "BranchManager",
      clinicId: branch.clinicId
    });

    if (!manager) {
      return next(
        new ErrorHandler(
          "Manager not found or not authorized for this clinic!",
          400
        )
      );
    }

    // Remove previous manager's branch assignment
    if (branch.manager) {
      await User.findByIdAndUpdate(branch.manager, {
        $unset: { branchId: "" }
      });
    }

    // Assign new manager to branch
    await User.findByIdAndUpdate(req.body.managerId, {
      branchId: branch._id
    });

    updateData.manager = req.body.managerId;
    delete updateData.managerId;
  }

  const updatedBranch = await Branch.findByIdAndUpdate(
    req.params.id,
    updateData,
    { new: true, runValidators: true }
  ).populate("clinicId", "name code")
   .populate("manager", "firstName lastName email phone");

  res.status(200).json({
    success: true,
    message: "Branch updated successfully!",
    branch: updatedBranch
  });
});

/* ============================================================
   DELETE BRANCH
============================================================ */
export const deleteBranch = catchAsyncErrors(async (req, res, next) => {
  const branch = await Branch.findById(req.params.id);

  if (!branch) {
    return next(new ErrorHandler("Branch not found!", 404));
  }

  if (req.user.role !== "SuperAdmin") {
    if (branch.clinicId.toString() !== req.user.clinicId.toString()) {
      return next(
        new ErrorHandler("Not authorized to delete this branch!", 403)
      );
    }
  }

  // Check for associated users
  const usersCount = await User.countDocuments({ 
    branchId: branch._id,
    role: { $in: ["Doctor", "Receptionist", "BranchManager"] }
  });
  
  if (usersCount > 0) {
    return next(
      new ErrorHandler(
        "Cannot delete branch with associated users! Reassign users first.",
        400
      )
    );
  }

  // Check for associated appointments (use clinicInfo.branchId)
  const appointmentsCount = await Appointment.countDocuments({
    "clinicInfo.branchId": branch._id,
    status: { $in: ["Scheduled", "Confirmed", "Checked-In"] }
  });

  if (appointmentsCount > 0) {
    return next(
      new ErrorHandler(
        "Cannot delete branch with active appointments!",
        400
      )
    );
  }

  await Branch.findByIdAndDelete(req.params.id);

  res.status(200).json({
    success: true,
    message: "Branch deleted successfully!"
  });
});

/* ============================================================
   BRANCH STATS
============================================================ */
export const getBranchStats = catchAsyncErrors(async (req, res, next) => {
  const branchId = req.params.id;

  const branch = await Branch.findById(branchId);
  if (!branch) {
    return next(new ErrorHandler("Branch not found!", 404));
  }

  // Authorization check
  if (req.user.role !== "SuperAdmin") {
    if (branch.clinicId.toString() !== req.user.clinicId.toString()) {
      return next(
        new ErrorHandler("Not authorized to access this branch!", 403)
      );
    }
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const monthEnd = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);

  const [
    doctorsCount,
    patientsCount,
    appointmentsCount,
    receptionistsCount,
    todayAppointments,
    monthlyRevenue
  ] = await Promise.all([
    User.countDocuments({ branchId, role: "Doctor", isActive: true }),
    User.countDocuments({ clinicId: branch.clinicId, role: "Patient", isActive: true }),
    Appointment.countDocuments({
      "clinicInfo.branchId": branchId,
      status: { $in: ["Scheduled", "Confirmed", "Checked-In"] }
    }),
    User.countDocuments({
      branchId,
      role: "Receptionist",
      isActive: true
    }),
    Appointment.countDocuments({
      "clinicInfo.branchId": branchId,
      "appointmentDetails.date": {
        $gte: todayStart,
        $lte: todayEnd
      },
      status: { $in: ["Scheduled", "Confirmed", "Checked-In"] }
    }),
    Appointment.aggregate([
      {
        $match: {
          "clinicInfo.branchId": branch._id,
          status: "Completed",
          "appointmentDetails.date": {
            $gte: monthStart,
            $lte: monthEnd
          }
        }
      },
      { 
        $group: { 
          _id: null, 
          total: { $sum: "$financialInfo.consultationFee" } 
        } 
      }
    ])
  ]);

  const utilization = branch.settings?.maxAppointmentsPerDay > 0 
    ? Math.min((todayAppointments / branch.settings.maxAppointmentsPerDay) * 100, 100)
    : 0;

  res.status(200).json({
    success: true,
    stats: {
      doctors: doctorsCount,
      patients: patientsCount,
      appointments: appointmentsCount,
      receptionists: receptionistsCount,
      todayAppointments,
      monthlyRevenue: monthlyRevenue[0]?.total || 0,
      utilization: Math.round(utilization)
    }
  });
});