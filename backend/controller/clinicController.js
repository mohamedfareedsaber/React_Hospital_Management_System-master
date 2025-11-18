import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import { Clinic } from "../models/clinicSchema.js";
import { User } from "../models/userSchema.js";
import ErrorHandler from "../middlewares/error.js";
import cloudinary from "cloudinary";

export const createClinic = catchAsyncErrors(async (req, res, next) => {
  const {
    name,
    code,
    address,
    contact,
    operatingHours,
    facilities,
    departments,
    settings
  } = req.body;

  if (!name || !code || !address || !contact) {
    return next(new ErrorHandler("Please fill all required fields!", 400));
  }

  // Check if clinic code already exists
  const existingClinic = await Clinic.findOne({ 
    $or: [{ name }, { code }] 
  });
  
  if (existingClinic) {
    return next(new ErrorHandler("Clinic name or code already exists!", 400));
  }

  const clinic = await Clinic.create({
    name,
    code: code.toUpperCase(),
    address,
    contact,
    operatingHours,
    facilities: facilities || [],
    departments: departments || [],
    settings,
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: "Clinic created successfully!",
    clinic,
  });
});

export const getAllClinics = catchAsyncErrors(async (req, res, next) => {
  const clinics = await Clinic.find().populate("createdBy", "firstName lastName email");
  
  res.status(200).json({
    success: true,
    clinics,
  });
});

export const getClinicDetails = catchAsyncErrors(async (req, res, next) => {
  const clinic = await Clinic.findById(req.params.id)
    .populate("createdBy", "firstName lastName email");
  
  if (!clinic) {
    return next(new ErrorHandler("Clinic not found!", 404));
  }

  res.status(200).json({
    success: true,
    clinic,
  });
});

export const updateClinic = catchAsyncErrors(async (req, res, next) => {
  const clinic = await Clinic.findById(req.params.id);
  
  if (!clinic) {
    return next(new ErrorHandler("Clinic not found!", 404));
  }

  const updatedClinic = await Clinic.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      new: true,
      runValidators: true,
    }
  );

  res.status(200).json({
    success: true,
    message: "Clinic updated successfully!",
    clinic: updatedClinic,
  });
});

export const deleteClinic = catchAsyncErrors(async (req, res, next) => {
  const clinic = await Clinic.findById(req.params.id);
  
  if (!clinic) {
    return next(new ErrorHandler("Clinic not found!", 404));
  }

  // Check if there are users associated with this clinic
  const usersCount = await User.countDocuments({ clinicId: clinic._id });
  if (usersCount > 0) {
    return next(new ErrorHandler("Cannot delete clinic with associated users!", 400));
  }

  await clinic.deleteOne();

  res.status(200).json({
    success: true,
    message: "Clinic deleted successfully!",
  });
});

export const getClinicStats = catchAsyncErrors(async (req, res, next) => {
  const clinicId = req.params.id;
  
  const [
    doctorsCount,
    patientsCount,
    appointmentsCount,
    receptionistsCount
  ] = await Promise.all([
    User.countDocuments({ clinicId, role: "Doctor", isActive: true }),
    User.countDocuments({ clinicId, role: "Patient", isActive: true }),
    // Add appointment count logic here
    User.countDocuments({ clinicId, role: "Receptionist", isActive: true })
  ]);

  res.status(200).json({
    success: true,
    stats: {
      doctors: doctorsCount,
      patients: patientsCount,
      appointments: appointmentsCount,
      receptionists: receptionistsCount,
    },
  });
});