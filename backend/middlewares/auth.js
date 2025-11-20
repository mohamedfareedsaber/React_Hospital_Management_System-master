import { User } from "../models/userSchema.js";
import { catchAsyncErrors } from "./catchAsyncErrors.js";
import ErrorHandler from "./error.js";
import jwt from "jsonwebtoken";

// Generic authentication middleware (for any authenticated user)
export const isAuthenticated = catchAsyncErrors(async (req, res, next) => {
  const token = req.cookies.token || 
                req.cookies.adminToken || 
                req.cookies.patientToken || 
                req.cookies.doctorToken ||
                req.cookies.branchManagerToken;
  
  if (!token) {
    return next(new ErrorHandler("Please login to access this resource!", 401));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    req.user = await User.findById(decoded.id);
    
    if (!req.user) {
      return next(new ErrorHandler("User not found!", 404));
    }
    
    // Add user ID to req for consistency
    req.user.id = req.user._id;
    
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new ErrorHandler("Authentication token has expired!", 401));
    } else if (error.name === 'JsonWebTokenError') {
      return next(new ErrorHandler("Invalid authentication token!", 401));
    } else {
      return next(new ErrorHandler("Authentication failed!", 401));
    }
  }
});

// Role-based authorization middleware
export const isAuthorized = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ErrorHandler("User not authenticated!", 401));
    }
    
    if (!roles.includes(req.user.role)) {
      return next(
        new ErrorHandler(
          `${req.user.role} is not allowed to access this resource!`,
          403
        )
      );
    }
    next();
  };
};

// Specific role middleware using the generic ones
export const isAdminAuthenticated = [isAuthenticated, isAuthorized("Admin", "SuperAdmin")];
export const isSuperAdminAuthenticated = [isAuthenticated, isAuthorized("SuperAdmin")];
export const isDoctorAuthenticated = [isAuthenticated, isAuthorized("Doctor")];
export const isPatientAuthenticated = [isAuthenticated, isAuthorized("Patient")];
export const isReceptionistAuthenticated = [isAuthenticated, isAuthorized("Receptionist")];
export const isBranchManagerAuthenticated = [isAuthenticated, isAuthorized("BranchManager")];

// Staff middleware (Admin, Doctor, Receptionist, BranchManager)
export const isStaffAuthenticated = [isAuthenticated, isAuthorized("Admin", "SuperAdmin", "Doctor", "Receptionist", "BranchManager")];

// Clinic management middleware (Admin, SuperAdmin, and BranchManager)
export const isClinicManagementAuthenticated = [isAuthenticated, isAuthorized("Admin", "SuperAdmin", "BranchManager")];

// Management middleware (Admin, SuperAdmin, BranchManager, Receptionist)
export const isManagementAuthenticated = [isAuthenticated, isAuthorized("Admin", "SuperAdmin", "BranchManager", "Receptionist")];