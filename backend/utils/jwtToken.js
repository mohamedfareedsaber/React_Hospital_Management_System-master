import jwt from "jsonwebtoken";

// Generate token and set cookie based on user role
export const generateToken = (user, message, statusCode, res) => {
  const token = user.generateJsonWebToken();
  
  // Determine cookie name and expiration based on user role
  let cookieName;
  let expiresInDays;
  
  switch (user.role) {
    case "SuperAdmin":
      cookieName = "adminToken";
      expiresInDays = 1; // 1 day for SuperAdmin
      break;
    case "Admin":
      cookieName = "adminToken";
      expiresInDays = 1; // 1 day for Admin
      break;
    case "Doctor":
      cookieName = "doctorToken";
      expiresInDays = 7; // 7 days for doctors
      break;
    case "Patient":
      cookieName = "patientToken";
      expiresInDays = 30; // 30 days for patients
      break;
    case "Receptionist":
      cookieName = "adminToken";
      expiresInDays = 7; // 7 days for receptionists
      break;
    default:
      cookieName = "token";
      expiresInDays = 7;
  }

  // Calculate expiration date
  const expires = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

  // Prepare user response object
  const userResponse = {
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt
  };

  // Add role-specific fields
  if (user.role === "Doctor") {
    userResponse.doctorDepartment = user.doctorDepartment;
    userResponse.specialization = user.specialization;
    userResponse.qualification = user.qualification;
    userResponse.experience = user.experience;
    userResponse.consultationFee = user.consultationFee;
    userResponse.docAvatar = user.docAvatar;
  }

  if (user.clinicId) {
    userResponse.clinicId = user.clinicId;
  }

  if (user.branchId) {
    userResponse.branchId = user.branchId;
  }

  res.status(statusCode)
    .cookie(cookieName, token, {
      expires: expires,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .cookie("token", token, { // Also set generic token for backward compatibility
      expires: expires,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .json({
      success: true,
      message,
      user: userResponse,
      token,
    });
};

// Alternative: Simple token generation without cookies (for API usage)
export const generateTokenSimple = (user) => {
  return user.generateJsonWebToken();
};