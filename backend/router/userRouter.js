import express from "express";
import { 
  addNewAdmin, 
  addNewDoctor, 
  addNewReceptionist,
  getAllDoctors, 
  getAllAdmins,
  getAllReceptionists,
  getUserDetails, 
  login, 
  logoutAdmin, 
  logoutPatient, 
  patientRegister,
  getAllAppointments,
  updateUserStatus,
  getMyProfile,
  updateProfile,
  getAllPatients,
  createSuperAdmin,
  addNewBranchManager,
  getAllBranchManagers,
  getBranchManagersByClinic,
  getAvailableBranchManagers,
  getAdminDetails
} from "../controller/userController.js";
import { isAdminAuthenticated, isPatientAuthenticated, isAuthorized } from "../middlewares/auth.js";

const router = express.Router();

// Public routes
router.post("/patient/register", patientRegister);
router.post("/login", login);

// Super Admin routes
router.post("/super-admin/create", createSuperAdmin);

// Patient routes
router.get("/patient/me", isPatientAuthenticated, getUserDetails);
router.get("/patient/logout", isPatientAuthenticated, logoutPatient);

// Admin routes
router.get("/admin/me", isAdminAuthenticated, getAdminDetails);
router.get("/admin/logout", isAdminAuthenticated, logoutAdmin);

// User management routes
router.post("/admin/addnew", isAdminAuthenticated, addNewAdmin);
router.post("/doctor/addnew", isAdminAuthenticated, addNewDoctor);
router.post("/receptionist/addnew", isAdminAuthenticated, addNewReceptionist);
router.post("/branch-manager/addnew", isAdminAuthenticated, addNewBranchManager);

// Get all users routes
router.get("/doctors", isAdminAuthenticated, getAllDoctors);
router.get("/admins", isAdminAuthenticated, getAllAdmins);
router.get("/receptionists", isAdminAuthenticated, getAllReceptionists);
router.get("/patients", isAdminAuthenticated, getAllPatients);
router.get("/branch-managers", isAdminAuthenticated, getAllBranchManagers);

// Branch Manager specific routes
router.get("/branch-managers/clinic/:clinicId", isAdminAuthenticated, getBranchManagersByClinic);
router.get("/branch-managers/branch/:branchId/available", isAdminAuthenticated, getAvailableBranchManagers);

// User status management
router.put("/user/:id/status", isAdminAuthenticated, updateUserStatus);

// Profile routes
router.get("/profile/me", isAuthorized("SuperAdmin", "Admin", "Doctor", "Receptionist", "Patient", "BranchManager"), getMyProfile);
router.put("/profile/update", isAuthorized("SuperAdmin", "Admin", "Doctor", "Receptionist", "Patient", "BranchManager"), updateProfile);

// Appointments route
router.get("/appointments/getall", isAuthorized("SuperAdmin", "Admin", "Doctor", "Receptionist", "Patient"), getAllAppointments);

export default router;