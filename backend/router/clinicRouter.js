import express from "express";
import {
  createClinic,
  getAllClinics,
  getClinicDetails,
  updateClinic,
  deleteClinic,
  getClinicStats
} from "../controller/clinicController.js";
import { isAdminAuthenticated, isSuperAdminAuthenticated } from "../middlewares/auth.js";

const router = express.Router();

// Clinic management routes (SuperAdmin only)
router.post("/create", isSuperAdminAuthenticated, createClinic);
router.get("/getall", isSuperAdminAuthenticated, getAllClinics);
router.get("/:id", isSuperAdminAuthenticated, getClinicDetails);
router.put("/:id", isSuperAdminAuthenticated, updateClinic);
router.delete("/:id", isSuperAdminAuthenticated, deleteClinic);
router.get("/:id/stats", isSuperAdminAuthenticated, getClinicStats);

export default router;