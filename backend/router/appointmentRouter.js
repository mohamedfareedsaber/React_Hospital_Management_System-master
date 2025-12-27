// contents of file
import express from "express";
import {
  postAppointment,
  getAllAppointments,
  updateAppointmentStatus,
  deleteAppointment,
  getAppointmentStats,
  getSingleAppointment,
  rescheduleAppointment,
  bulkUpdateAppointments,
  getAvailableSlots,
  checkInPatient,
  addPayment
} from "../controller/appointmentController.js";
import {
  isAuthenticated,
  isAuthorized,
  isAdminAuthenticated,
  isDoctorAuthenticated,
  isPatientAuthenticated,
  isReceptionistAuthenticated,
  isBranchManagerAuthenticated,
  isStaffAuthenticated,
  isClinicManagementAuthenticated
} from "../middlewares/auth.js";

const router = express.Router();

// Public routes (no authentication required)
router.get("/public/slots/available", getAvailableSlots);

// Patient routes
router.post("/patient/post", isPatientAuthenticated, postAppointment);
router.get("/patient/appointments", isPatientAuthenticated, getAllAppointments);
router.get("/patient/appointments/:id", isPatientAuthenticated, getSingleAppointment);
router.put("/patient/reschedule/:id", isPatientAuthenticated, rescheduleAppointment);
router.delete("/patient/cancel/:id", isPatientAuthenticated, deleteAppointment);
router.get("/patient/slots/available", isPatientAuthenticated, getAvailableSlots);

// Doctor routes
router.get("/doctor/appointments", isDoctorAuthenticated, getAllAppointments);
router.get("/doctor/appointments/:id", isDoctorAuthenticated, getSingleAppointment);
router.put("/doctor/appointments/:id", isDoctorAuthenticated, updateAppointmentStatus);
router.put("/doctor/reschedule/:id", isDoctorAuthenticated, rescheduleAppointment);
router.get("/doctor/stats", isDoctorAuthenticated, getAppointmentStats);
router.get("/doctor/slots/available", isDoctorAuthenticated, getAvailableSlots);
router.post("/doctor/checkin/:id", isDoctorAuthenticated, checkInPatient);
router.post("/doctor/payment/:id", isDoctorAuthenticated, addPayment);

// Receptionist routes
router.post("/receptionist/post", isReceptionistAuthenticated, postAppointment);
router.get("/receptionist/appointments", isReceptionistAuthenticated, getAllAppointments);
router.get("/receptionist/appointments/:id", isReceptionistAuthenticated, getSingleAppointment);
router.put("/receptionist/update/:id", isReceptionistAuthenticated, updateAppointmentStatus);
router.put("/receptionist/reschedule/:id", isReceptionistAuthenticated, rescheduleAppointment);
router.post("/receptionist/checkin/:id", isReceptionistAuthenticated, checkInPatient);
router.post("/receptionist/payment/:id", isReceptionistAuthenticated, addPayment);
router.get("/receptionist/slots/available", isReceptionistAuthenticated, getAvailableSlots);
router.get("/receptionist/stats", isReceptionistAuthenticated, getAppointmentStats);

// Branch Manager routes
router.post("/branch/post", isBranchManagerAuthenticated, postAppointment);
router.get("/branch/appointments", isBranchManagerAuthenticated, getAllAppointments);
router.get("/branch/appointments/:id", isBranchManagerAuthenticated, getSingleAppointment);
router.put("/branch/update/:id", isBranchManagerAuthenticated, updateAppointmentStatus);
router.put("/branch/reschedule/:id", isBranchManagerAuthenticated, rescheduleAppointment);
router.post("/branch/checkin/:id", isBranchManagerAuthenticated, checkInPatient);
router.post("/branch/payment/:id", isBranchManagerAuthenticated, addPayment);
router.get("/branch/slots/available", isBranchManagerAuthenticated, getAvailableSlots);
router.get("/branch/stats", isBranchManagerAuthenticated, getAppointmentStats);

// Admin routes (Admin & SuperAdmin)
router.post("/post", isAdminAuthenticated, postAppointment);
router.get("/getall", isAdminAuthenticated, getAllAppointments);
router.get("/stats", isAdminAuthenticated, getAppointmentStats);
router.put("/update/:id", isAdminAuthenticated, updateAppointmentStatus);
router.delete("/delete/:id", isAdminAuthenticated, deleteAppointment);
router.get("/:id", isAdminAuthenticated, getSingleAppointment);
router.put("/reschedule/:id", isAdminAuthenticated, rescheduleAppointment);
router.put("/bulk/update", isAdminAuthenticated, bulkUpdateAppointments);
router.post("/checkin/:id", isAdminAuthenticated, checkInPatient);
router.post("/payment/:id", isAdminAuthenticated, addPayment);

// Staff routes (Admin, Doctor, Receptionist, BranchManager)
router.get("/staff/appointments", isStaffAuthenticated, getAllAppointments);
router.get("/staff/appointments/:id", isStaffAuthenticated, getSingleAppointment);
router.get("/staff/slots/available", isStaffAuthenticated, getAvailableSlots);

// Clinic Management routes (Admin, SuperAdmin, BranchManager)
router.get("/management/stats", isClinicManagementAuthenticated, getAppointmentStats);
router.get("/management/appointments", isClinicManagementAuthenticated, getAllAppointments);

export default router;