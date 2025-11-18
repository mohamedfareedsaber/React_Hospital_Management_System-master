import express from "express";
import {
  createBranch,
  getAllBranches,
  getBranchDetails,
  updateBranch,
  deleteBranch,
  getBranchStats
} from "../controller/branchController.js";
import { isAdminAuthenticated } from "../middlewares/auth.js";

const router = express.Router();

// All routes require admin authentication
router.post("/create", isAdminAuthenticated, createBranch);
router.get("/getall", isAdminAuthenticated, getAllBranches);
router.get("/:id", isAdminAuthenticated, getBranchDetails);
router.put("/:id/update", isAdminAuthenticated, updateBranch);
router.delete("/:id/delete", isAdminAuthenticated, deleteBranch);
router.get("/:id/stats", isAdminAuthenticated, getBranchStats);

export default router;