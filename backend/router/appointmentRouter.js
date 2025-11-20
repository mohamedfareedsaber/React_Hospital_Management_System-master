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

// Apply middleware arrays properly
const applyMiddleware = (middlewareArray) => {
  return (req, res, next) => {
    const executeMiddleware = (index) => {
      if (index < middlewareArray.length) {
        middlewareArray[index](req, res, (err) => {
          if (err) return next(err);
          executeMiddleware(index + 1);
        });
      } else {
        next();
      }
    };
    executeMiddleware(0);
  };
};

// Public routes (no authentication required)
router.get("/public/slots/available", getAvailableSlots);

// Patient routes
router.post("/patient/post", applyMiddleware(isPatientAuthenticated), postAppointment);
router.get("/patient/appointments", applyMiddleware(isPatientAuthenticated), getAllAppointments);
router.get("/patient/appointments/:id", applyMiddleware(isPatientAuthenticated), getSingleAppointment);
router.put("/patient/reschedule/:id", applyMiddleware(isPatientAuthenticated), rescheduleAppointment);
router.delete("/patient/cancel/:id", applyMiddleware(isPatientAuthenticated), deleteAppointment);
router.get("/patient/slots/available", applyMiddleware(isPatientAuthenticated), getAvailableSlots);

// Doctor routes
router.get("/doctor/appointments", applyMiddleware(isDoctorAuthenticated), getAllAppointments);
router.get("/doctor/appointments/:id", applyMiddleware(isDoctorAuthenticated), getSingleAppointment);
router.put("/doctor/appointments/:id", applyMiddleware(isDoctorAuthenticated), updateAppointmentStatus);
router.put("/doctor/reschedule/:id", applyMiddleware(isDoctorAuthenticated), rescheduleAppointment);
router.get("/doctor/stats", applyMiddleware(isDoctorAuthenticated), getAppointmentStats);
router.get("/doctor/slots/available", applyMiddleware(isDoctorAuthenticated), getAvailableSlots);
router.post("/doctor/checkin/:id", applyMiddleware(isDoctorAuthenticated), checkInPatient);
router.post("/doctor/payment/:id", applyMiddleware(isDoctorAuthenticated), addPayment);

// Receptionist routes
router.post("/receptionist/post", applyMiddleware(isReceptionistAuthenticated), postAppointment);
router.get("/receptionist/appointments", applyMiddleware(isReceptionistAuthenticated), getAllAppointments);
router.get("/receptionist/appointments/:id", applyMiddleware(isReceptionistAuthenticated), getSingleAppointment);
router.put("/receptionist/update/:id", applyMiddleware(isReceptionistAuthenticated), updateAppointmentStatus);
router.put("/receptionist/reschedule/:id", applyMiddleware(isReceptionistAuthenticated), rescheduleAppointment);
router.post("/receptionist/checkin/:id", applyMiddleware(isReceptionistAuthenticated), checkInPatient);
router.post("/receptionist/payment/:id", applyMiddleware(isReceptionistAuthenticated), addPayment);
router.get("/receptionist/slots/available", applyMiddleware(isReceptionistAuthenticated), getAvailableSlots);
router.get("/receptionist/stats", applyMiddleware(isReceptionistAuthenticated), getAppointmentStats);

// Branch Manager routes
router.post("/branch/post", applyMiddleware(isBranchManagerAuthenticated), postAppointment);
router.get("/branch/appointments", applyMiddleware(isBranchManagerAuthenticated), getAllAppointments);
router.get("/branch/appointments/:id", applyMiddleware(isBranchManagerAuthenticated), getSingleAppointment);
router.put("/branch/update/:id", applyMiddleware(isBranchManagerAuthenticated), updateAppointmentStatus);
router.put("/branch/reschedule/:id", applyMiddleware(isBranchManagerAuthenticated), rescheduleAppointment);
router.post("/branch/checkin/:id", applyMiddleware(isBranchManagerAuthenticated), checkInPatient);
router.post("/branch/payment/:id", applyMiddleware(isBranchManagerAuthenticated), addPayment);
router.get("/branch/slots/available", applyMiddleware(isBranchManagerAuthenticated), getAvailableSlots);
router.get("/branch/stats", applyMiddleware(isBranchManagerAuthenticated), getAppointmentStats);

// Admin routes (Admin & SuperAdmin)
router.post("/post", applyMiddleware(isAdminAuthenticated), postAppointment);
router.get("/getall", applyMiddleware(isAdminAuthenticated), getAllAppointments);
router.get("/stats", applyMiddleware(isAdminAuthenticated), getAppointmentStats);
router.put("/update/:id", applyMiddleware(isAdminAuthenticated), updateAppointmentStatus);
router.delete("/delete/:id", applyMiddleware(isAdminAuthenticated), deleteAppointment);
router.get("/:id", applyMiddleware(isAdminAuthenticated), getSingleAppointment);
router.put("/reschedule/:id", applyMiddleware(isAdminAuthenticated), rescheduleAppointment);
router.put("/bulk/update", applyMiddleware(isAdminAuthenticated), bulkUpdateAppointments);
router.post("/checkin/:id", applyMiddleware(isAdminAuthenticated), checkInPatient);
router.post("/payment/:id", applyMiddleware(isAdminAuthenticated), addPayment);

// Staff routes (Admin, Doctor, Receptionist, BranchManager)
router.get("/staff/appointments", applyMiddleware(isStaffAuthenticated), getAllAppointments);
router.get("/staff/appointments/:id", applyMiddleware(isStaffAuthenticated), getSingleAppointment);
router.get("/staff/slots/available", applyMiddleware(isStaffAuthenticated), getAvailableSlots);

// Clinic Management routes (Admin, SuperAdmin, BranchManager)
router.get("/management/stats", applyMiddleware(isClinicManagementAuthenticated), getAppointmentStats);
router.get("/management/appointments", applyMiddleware(isClinicManagementAuthenticated), getAllAppointments);

export default router;