import express from "express";
import {
  postAppointment,
  getAllAppointments,
  updateAppointmentStatus,
  deleteAppointment,
  getAppointmentStats
} from "../controller/appointmentController.js";
import { isAdminAuthenticated, isPatientAuthenticated, isDoctorAuthenticated } from "../middlewares/auth.js";

const router = express.Router();

router.post("/post", isPatientAuthenticated, postAppointment);
router.get("/getall", isAdminAuthenticated, getAllAppointments);
router.get("/stats", isAdminAuthenticated, getAppointmentStats);
router.put("/update/:id", isAdminAuthenticated, updateAppointmentStatus);
router.delete("/delete/:id", isAdminAuthenticated, deleteAppointment);

// Doctor routes
router.get("/doctor/appointments", isDoctorAuthenticated, getAllAppointments);
router.put("/doctor/appointments/:id", isDoctorAuthenticated, updateAppointmentStatus);
router.get("/doctor/stats", isDoctorAuthenticated, getAppointmentStats);

// Patient routes
router.get("/patient/appointments", isPatientAuthenticated, getAllAppointments);

export default router;