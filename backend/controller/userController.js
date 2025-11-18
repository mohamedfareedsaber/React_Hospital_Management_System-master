import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import { User } from "../models/userSchema.js";
import { Clinic } from "../models/clinicSchema.js";
import { Branch } from "../models/branchSchema.js";
import { Appointment } from "../models/appointmentSchema.js";
import ErrorHandler from "../middlewares/error.js";
import { generateToken } from "../utils/jwtToken.js";
import cloudinary from "cloudinary";
import validator from "validator";

// Super Admin Functions
export const createSuperAdmin = catchAsyncErrors(async (req, res, next) => {
  const { firstName, lastName, email, phone, nic, dob, gender, password } = req.body;
  
  if (!firstName || !lastName || !email || !phone || !nic || !dob || !gender || !password) {
    return next(new ErrorHandler("Please Fill Full Form!", 400));
  }

  if (!validator.isEmail(email)) {
    return next(new ErrorHandler("Please provide a valid email address!", 400));
  }

  const isRegistered = await User.findOne({ email });
  if (isRegistered) {
    return next(new ErrorHandler("Super Admin With This Email Already Exists!", 400));
  }

  const superAdmin = await User.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    nic: nic.trim(),
    dob,
    gender,
    password,
    role: "SuperAdmin",
  });

  const adminResponse = superAdmin.toObject();
  delete adminResponse.password;

  res.status(201).json({
    success: true,
    message: "Super Admin Created Successfully!",
    user: adminResponse,
  });
});

export const patientRegister = catchAsyncErrors(async (req, res, next) => {
  const { firstName, lastName, email, phone, nic, dob, gender, password } = req.body;
  
  if (!firstName || !lastName || !email || !phone || !nic || !dob || !gender || !password) {
    return next(new ErrorHandler("Please Fill Full Form!", 400));
  }

  if (!validator.isEmail(email)) {
    return next(new ErrorHandler("Please provide a valid email address!", 400));
  }

  const isRegistered = await User.findOne({ email });
  if (isRegistered) {
    return next(new ErrorHandler("User already Registered!", 400));
  }

  const user = await User.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    nic: nic.trim(),
    dob,
    gender,
    password,
    role: "Patient",
  });
  
  generateToken(user, "User Registered!", 200, res);
});

export const login = catchAsyncErrors(async (req, res, next) => {
  const { email, password, confirmPassword, role } = req.body;
  
  if (!email || !password || !confirmPassword || !role) {
    return next(new ErrorHandler("Please Fill Full Form!", 400));
  }
  
  if (password !== confirmPassword) {
    return next(new ErrorHandler("Password & Confirm Password Do Not Match!", 400));
  }

  if (!validator.isEmail(email)) {
    return next(new ErrorHandler("Please provide a valid email address!", 400));
  }
  
  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    return next(new ErrorHandler("Invalid Email Or Password!", 400));
  }

  const isPasswordMatch = await user.comparePassword(password);
  if (!isPasswordMatch) {
    return next(new ErrorHandler("Invalid Email Or Password!", 400));
  }
  
  // Check if user is active
  if (!user.isActive) {
    return next(new ErrorHandler("Your account has been deactivated. Please contact administrator.", 403));
  }
  
  // Verify role matches
  if (role !== user.role) {
    return next(new ErrorHandler(`User not found with ${role} role!`, 400));
  }
  
  // Generate token based on user role
  generateToken(user, "Login Successfully!", 200, res);
});

export const addNewAdmin = catchAsyncErrors(async (req, res, next) => {
  const { firstName, lastName, email, phone, nic, dob, gender, password, clinicId } = req.body;
  
  if (!firstName || !lastName || !email || !phone || !nic || !dob || !gender || !password) {
    return next(new ErrorHandler("Please Fill Full Form!", 400));
  }

  if (!validator.isEmail(email)) {
    return next(new ErrorHandler("Please provide a valid email address!", 400));
  }

  // SuperAdmin doesn't need clinicId, others do
  if (req.user.role !== "SuperAdmin" && !clinicId) {
    return next(new ErrorHandler("Clinic is required!", 400));
  }

  // If current user is Admin (not SuperAdmin), use their clinicId
  const finalClinicId = req.user.role === "SuperAdmin" ? clinicId : req.user.clinicId;

  if (finalClinicId) {
    const clinic = await Clinic.findById(finalClinicId);
    if (!clinic) {
      return next(new ErrorHandler("Clinic not found!", 404));
    }
  }

  const isRegistered = await User.findOne({ email });
  if (isRegistered) {
    return next(new ErrorHandler("Admin With This Email Already Exists!", 400));
  }

  const admin = await User.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    nic: nic.trim(),
    dob,
    gender,
    password,
    role: "Admin",
    clinicId: finalClinicId,
  });

  const adminResponse = admin.toObject();
  delete adminResponse.password;

  res.status(201).json({
    success: true,
    message: "New Admin Registered Successfully!",
    admin: adminResponse,
  });
});

export const addNewReceptionist = catchAsyncErrors(async (req, res, next) => {
  const { firstName, lastName, email, phone, nic, dob, gender, password, branchId } = req.body;
  
  if (!firstName || !lastName || !email || !phone || !nic || !dob || !gender || !password || !branchId) {
    return next(new ErrorHandler("Please Fill Full Form!", 400));
  }

  if (!validator.isEmail(email)) {
    return next(new ErrorHandler("Please provide a valid email address!", 400));
  }

  // Get branch details to get clinicId
  const branch = await Branch.findById(branchId);
  if (!branch) {
    return next(new ErrorHandler("Branch not found!", 404));
  }

  // Verify that the branch belongs to the user's clinic
  if (req.user.role === "Admin" && branch.clinicId.toString() !== req.user.clinicId.toString()) {
    return next(new ErrorHandler("Not authorized to add receptionist to this branch!", 403));
  }

  const isRegistered = await User.findOne({ email });
  if (isRegistered) {
    return next(new ErrorHandler("Receptionist With This Email Already Exists!", 400));
  }

  const receptionist = await User.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    nic: nic.trim(),
    dob,
    gender,
    password,
    role: "Receptionist",
    clinicId: branch.clinicId,
    branchId: branchId,
  });

  const receptionistResponse = receptionist.toObject();
  delete receptionistResponse.password;

  res.status(201).json({
    success: true,
    message: "New Receptionist Registered Successfully!",
    receptionist: receptionistResponse,
  });
});

// Add New Doctor
export const addNewDoctor = catchAsyncErrors(async (req, res, next) => {
  if (!req.files || !req.files.docAvatar) {
    return next(new ErrorHandler("Doctor Avatar Required!", 400));
  }

  const { docAvatar } = req.files;
  const allowedFormats = ["image/png", "image/jpeg", "image/webp", "image/jpg"];
  
  if (!allowedFormats.includes(docAvatar.mimetype)) {
    return next(new ErrorHandler("File Format Not Supported! Please use PNG, JPEG, or WebP.", 400));
  }

  const {
    firstName,
    lastName,
    email,
    phone,
    nic,
    dob,
    gender,
    password,
    doctorDepartment,
    specialization,
    qualification,
    experience,
    consultationFee,
    clinicId,
    branchId,
    workingHours,
    workingDays,
  } = req.body;

  // Required fields validation
  if (!firstName || !lastName || !email || !phone || !nic || !dob || !gender || !password || !doctorDepartment) {
    return next(new ErrorHandler("Please Fill Full Form!", 400));
  }

  if (!validator.isEmail(email)) {
    return next(new ErrorHandler("Please provide a valid email address!", 400));
  }

  // Determine clinic ID based on user role
  let finalClinicId = clinicId;
  let finalBranchId = branchId;
  
  if (req.user.role === "Admin") {
    finalClinicId = req.user.clinicId;
    // Admin can only add doctors to their clinic's branches
    if (branchId) {
      const branch = await Branch.findOne({ _id: branchId, clinicId: req.user.clinicId });
      if (!branch) {
        return next(new ErrorHandler("Branch not found in your clinic!", 404));
      }
    }
  }

  if (!finalClinicId) {
    return next(new ErrorHandler("Clinic is required!", 400));
  }

  // Check if clinic exists
  const clinic = await Clinic.findById(finalClinicId);
  if (!clinic) {
    return next(new ErrorHandler("Clinic not found!", 404));
  }

  // Check if email already exists
  const isRegistered = await User.findOne({ email });
  if (isRegistered) {
    return next(new ErrorHandler("Doctor With This Email Already Exists!", 400));
  }

  let cloudinaryResponse;
  try {
    // Upload image to Cloudinary
    cloudinaryResponse = await cloudinary.uploader.upload(
      docAvatar.tempFilePath,
      {
        folder: "doctor_avatars",
        quality: "auto:good",
        fetch_format: "auto"
      }
    );

    // Parse working hours and days
    let parsedWorkingHours = { start: "09:00", end: "17:00" };
    if (workingHours) {
      try {
        parsedWorkingHours = typeof workingHours === 'string' ? JSON.parse(workingHours) : workingHours;
      } catch (e) {
        console.log("Failed to parse working hours, using default");
      }
    }

    let parsedWorkingDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    if (workingDays) {
      try {
        parsedWorkingDays = typeof workingDays === 'string' ? JSON.parse(workingDays) : workingDays;
      } catch (e) {
        console.log("Failed to parse working days, using default");
      }
    }

    // Create doctor
    const doctor = await User.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      nic: nic.trim(),
      dob,
      gender,
      password,
      role: "Doctor",
      doctorDepartment,
      specialization: specialization || "",
      qualification: qualification || "",
      experience: experience ? parseInt(experience) : 0,
      consultationFee: consultationFee ? parseFloat(consultationFee) : 0,
      clinicId: finalClinicId,
      branchId: finalBranchId || null,
      workingHours: parsedWorkingHours,
      workingDays: parsedWorkingDays,
      docAvatar: {
        public_id: cloudinaryResponse.public_id,
        url: cloudinaryResponse.secure_url,
      },
    });

    const doctorResponse = doctor.toObject();
    delete doctorResponse.password;

    res.status(201).json({
      success: true,
      message: "New Doctor Registered Successfully!",
      doctor: doctorResponse,
    });

  } catch (error) {
    console.error("Doctor registration error:", error);
    
    // Clean up Cloudinary upload if user creation fails
    if (cloudinaryResponse && cloudinaryResponse.public_id) {
      await cloudinary.uploader.destroy(cloudinaryResponse.public_id);
    }
    
    return next(new ErrorHandler("Failed to register doctor. Please try again.", 500));
  }
});

// Get All Doctors
export const getAllDoctors = catchAsyncErrors(async (req, res, next) => {
  let query = { role: "Doctor", isActive: true };
  
  // Role-based filtering
  if (req.user.role === "Admin") {
    query.clinicId = req.user.clinicId;
  } else if (req.user.role === "Receptionist") {
    query.clinicId = req.user.clinicId;
    if (req.user.branchId) {
      query.branchId = req.user.branchId;
    }
  }
  // SuperAdmin can see all doctors (no filter)

  const doctors = await User.find(query)
    .populate("clinicId", "name code")
    .populate("branchId", "name code")
    .select("-password");

  res.status(200).json({
    success: true,
    doctors: doctors || [],
  });
});

export const getAllReceptionists = catchAsyncErrors(async (req, res, next) => {
  let query = { role: "Receptionist", isActive: true };
  
  // Super Admin can see all receptionists, others only from their clinic
  if (req.user.role !== "SuperAdmin") {
    query.clinicId = req.user.clinicId;
  }
  
  const receptionists = await User.find(query)
    .populate("clinicId", "name code")
    .populate("branchId", "name code")
    .select("-password");
  
  res.status(200).json({
    success: true,
    receptionists,
  });
});

// Get All Admins function (single implementation)
export const getAllAdmins = catchAsyncErrors(async (req, res, next) => {
  let query = { 
    role: { $in: ["Admin", "BranchManager"] }, 
    isActive: true 
  };
  
  // Role-based filtering
  if (req.user.role === "SuperAdmin") {
    // SuperAdmin can see all admins and branch managers
  } else if (req.user.role === "Admin") {
    query.clinicId = req.user.clinicId;
  } else if (req.user.role === "BranchManager") {
    // Branch Manager can only see themselves and other managers in their branch
    query.branchId = req.user.branchId;
    query.role = "BranchManager";
  } else {
    return next(new ErrorHandler("Not authorized to access this resource!", 403));
  }
  
  const admins = await User.find(query)
    .populate("clinicId", "name code")
    .populate("branchId", "name code")
    .select("-password");
  
  res.status(200).json({
    success: true,
    admins,
  });
});

export const getUserDetails = catchAsyncErrors(async (req, res, next) => {
  const user = await User.findById(req.user.id)
    .populate("clinicId", "name code")
    .populate("branchId", "name code")
    .select("-password");
  
  res.status(200).json({
    success: true,
    user,
  });
});

export const logoutAdmin = catchAsyncErrors(async (req, res, next) => {
  res
    .status(200)
    .cookie("adminToken", "", {
      httpOnly: true,
      expires: new Date(Date.now()),
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .cookie("token", "", {
      httpOnly: true,
      expires: new Date(Date.now()),
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .json({
      success: true,
      message: "Admin Logged Out Successfully.",
    });
});

export const logoutPatient = catchAsyncErrors(async (req, res, next) => {
  res
    .status(200)
    .cookie("patientToken", "", {
      httpOnly: true,
      expires: new Date(Date.now()),
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .cookie("token", "", {
      httpOnly: true,
      expires: new Date(Date.now()),
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .json({
      success: true,
      message: "Patient Logged Out Successfully.",
    });
});

export const getAdminDetails = catchAsyncErrors(async (req, res, next) => {
  // Allow both Admin and SuperAdmin to access this endpoint
  if (req.user.role !== "Admin" && req.user.role !== "SuperAdmin") {
    return next(new ErrorHandler("Not authorized to access this resource!", 403));
  }
  
  const user = await User.findById(req.user.id)
    .populate("clinicId", "name code")
    .populate("branchId", "name code")
    .select("-password");
  
  res.status(200).json({
    success: true,
    user,
  });
});

export const getAllAppointments = catchAsyncErrors(async (req, res, next) => {
  let query = {};

  // Role-based filtering - SuperAdmin can see all appointments
  if (req.user.role === "Doctor") {
    query.doctorId = req.user.id;
  } else if (req.user.role === "Patient") {
    query.patientId = req.user.id;
  } else if (req.user.role === "Admin" || req.user.role === "Receptionist") {
    query["clinic.id"] = req.user.clinicId;
  }
  // SuperAdmin - no filter, can see all appointments

  const appointments = await Appointment.find(query)
    .populate("doctorId", "firstName lastName docAvatar")
    .populate("patientId", "firstName lastName email phone");

  res.status(200).json({
    success: true,
    appointments: appointments || [],
  });
});

export const updateUserStatus = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;
  const { isActive } = req.body;
  
  const user = await User.findById(id);
  if (!user) {
    return next(new ErrorHandler("User not found!", 404));
  }
  
  // Check permissions based on role
  if (req.user.role === "Admin") {
    // Admin can only manage users in their clinic
    if (user.clinicId && user.clinicId.toString() !== req.user.clinicId.toString()) {
      return next(new ErrorHandler("Not authorized to update this user!", 403));
    }
  } else if (req.user.role === "SuperAdmin") {
    // SuperAdmin can manage all users
  } else {
    return next(new ErrorHandler("Not authorized to update users!", 403));
  }
  
  user.isActive = isActive;
  await user.save();
  
  res.status(200).json({
    success: true,
    message: `User ${isActive ? 'activated' : 'deactivated'} successfully!`,
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      isActive: user.isActive
    },
  });
});

// Get current user profile
export const getMyProfile = catchAsyncErrors(async (req, res, next) => {
  const user = await User.findById(req.user.id)
    .populate("clinicId", "name code address")
    .populate("branchId", "name code address")
    .select("-password");
  
  res.status(200).json({
    success: true,
    user,
  });
});

// Get all patients
export const getAllPatients = catchAsyncErrors(async (req, res, next) => {
  let query = { role: "Patient", isActive: true };
  
  // Super Admin can see all patients, others only from their clinic
  if (req.user.role !== "SuperAdmin") {
    query.clinicId = req.user.clinicId;
  }
  
  const patients = await User.find(query)
    .populate("clinicId", "name code")
    .populate("branchId", "name code")
    .select("-password");
  
  res.status(200).json({
    success: true,
    patients,
  });
});

// Update user profile
export const updateProfile = catchAsyncErrors(async (req, res, next) => {
  const { firstName, lastName, phone, dob, gender } = req.body;
  
  const user = await User.findByIdAndUpdate(
    req.user.id,
    {
      firstName,
      lastName,
      phone,
      dob,
      gender,
    },
    {
      new: true,
      runValidators: true,
    }
  ).select("-password");

  res.status(200).json({
    success: true,
    message: "Profile updated successfully!",
    user,
  });
});

export const addNewBranchManager = catchAsyncErrors(async (req, res, next) => {
  const { firstName, lastName, email, phone, nic, dob, gender, password, branchId } = req.body;
  
  if (!firstName || !lastName || !email || !phone || !nic || !dob || !gender || !password || !branchId) {
    return next(new ErrorHandler("Please Fill Full Form!", 400));
  }

  if (!validator.isEmail(email)) {
    return next(new ErrorHandler("Please provide a valid email address!", 400));
  }

  // Get branch details to get clinicId
  const branch = await Branch.findById(branchId);
  if (!branch) {
    return next(new ErrorHandler("Branch not found!", 404));
  }

  // Verify that the branch belongs to the user's clinic
  if (req.user.role === "Admin" && branch.clinicId.toString() !== req.user.clinicId.toString()) {
    return next(new ErrorHandler("Not authorized to add branch manager to this branch!", 403));
  }

  // Check if email already exists
  const isRegistered = await User.findOne({ email });
  if (isRegistered) {
    return next(new ErrorHandler("Branch Manager With This Email Already Exists!", 400));
  }

  const branchManager = await User.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    nic: nic.trim(),
    dob,
    gender,
    password,
    role: "BranchManager",
    clinicId: branch.clinicId,
    branchId: branchId,
  });

  const branchManagerResponse = branchManager.toObject();
  delete branchManagerResponse.password;

  res.status(201).json({
    success: true,
    message: "New Branch Manager Registered Successfully!",
    branchManager: branchManagerResponse,
  });
});

// Get All Branch Managers
export const getAllBranchManagers = catchAsyncErrors(async (req, res, next) => {
  let query = { role: "BranchManager", isActive: true };
  
  // Role-based filtering
  if (req.user.role === "SuperAdmin") {
    // SuperAdmin can see all branch managers
  } else if (req.user.role === "Admin") {
    query.clinicId = req.user.clinicId;
  } else if (req.user.role === "BranchManager") {
    // Branch Manager can only see themselves and managers in their branch
    query.branchId = req.user.branchId;
  } else {
    return next(new ErrorHandler("Not authorized to access branch managers!", 403));
  }

  const branchManagers = await User.find(query)
    .populate("clinicId", "name code")
    .populate("branchId", "name code")
    .select("-password");

  res.status(200).json({
    success: true,
    branchManagers: branchManagers || [],
  });
});

// Get Branch Managers by Clinic
export const getBranchManagersByClinic = catchAsyncErrors(async (req, res, next) => {
  const { clinicId } = req.params;
  
  if (!clinicId) {
    return next(new ErrorHandler("Clinic ID is required!", 400));
  }

  // Verify clinic exists
  const clinic = await Clinic.findById(clinicId);
  if (!clinic) {
    return next(new ErrorHandler("Clinic not found!", 404));
  }

  // Authorization check
  if (req.user.role === "Admin" && clinicId !== req.user.clinicId.toString()) {
    return next(new ErrorHandler("Not authorized to access managers from this clinic!", 403));
  }

  const branchManagers = await User.find({
    role: "BranchManager",
    clinicId: clinicId,
    isActive: true
  })
  .populate("branchId", "name code")
  .select("firstName lastName email phone branchId");

  res.status(200).json({
    success: true,
    branchManagers: branchManagers || [],
  });
});

// Get Available Branch Managers for a Branch
export const getAvailableBranchManagers = catchAsyncErrors(async (req, res, next) => {
  const { branchId } = req.params;
  
  if (!branchId) {
    return next(new ErrorHandler("Branch ID is required!", 400));
  }

  const branch = await Branch.findById(branchId);
  if (!branch) {
    return next(new ErrorHandler("Branch not found!", 404));
  }

  // Authorization check
  if (req.user.role === "Admin" && branch.clinicId.toString() !== req.user.clinicId.toString()) {
    return next(new ErrorHandler("Not authorized to access this branch!", 403));
  }

  // Get all branch managers for this clinic (including those already assigned to this branch)
  const branchManagers = await User.find({
    role: "BranchManager",
    clinicId: branch.clinicId,
    isActive: true
  })
  .populate("branchId", "name code")
  .select("firstName lastName email phone branchId");

  res.status(200).json({
    success: true,
    branchManagers: branchManagers || [],
  });
});