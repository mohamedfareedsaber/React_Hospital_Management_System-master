// routes/branchRoutes.js
import express from "express";
import {
  createBranch,
  getAllBranches,
  getBranchDetails,
  updateBranch,
  deleteBranch,
  getBranchStats
} from "../controller/branchController.js";
import { isAuthenticated, isAuthorized } from "../middlewares/auth.js";

const router = express.Router();

// Public route - allow fetching branches without authentication for appointment booking
router.get("/all", getAllBranches);

// Protected routes - require admin authentication
router.post("/create", isAuthenticated, isAuthorized("Admin", "SuperAdmin"), createBranch);
router.get("/getall", isAuthenticated, isAuthorized("Admin", "SuperAdmin"), getAllBranches);
router.get("/:id", isAuthenticated, isAuthorized("Admin", "SuperAdmin"), getBranchDetails);
router.put("/:id/update", isAuthenticated, isAuthorized("Admin", "SuperAdmin"), updateBranch);
router.delete("/:id/delete", isAuthenticated, isAuthorized("Admin", "SuperAdmin"), deleteBranch);
router.get("/:id/stats", isAuthenticated, isAuthorized("Admin", "SuperAdmin"), getBranchStats);

export default router;