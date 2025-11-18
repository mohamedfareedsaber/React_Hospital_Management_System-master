import express from "express";
import {
  createInvoice,
  getAllInvoices,
  getInvoiceDetails,
  updateInvoice,
  processPayment,
  getInvoiceStats
} from "../controller/invoiceController.js";
import { isAdminAuthenticated, isPatientAuthenticated, isAuthorized } from "../middlewares/auth.js";

const router = express.Router();

router.post("/create", isAdminAuthenticated, createInvoice);
router.get("/getall", isAdminAuthenticated, getAllInvoices);
router.get("/stats", isAdminAuthenticated, getInvoiceStats);
router.get("/:id", isAdminAuthenticated, getInvoiceDetails);
router.put("/:id", isAdminAuthenticated, updateInvoice);
router.post("/:id/payment", isAdminAuthenticated, processPayment);

// Patient routes
router.get("/patient/invoices", isPatientAuthenticated, getAllInvoices);
router.get("/patient/invoices/:id", isPatientAuthenticated, getInvoiceDetails);
router.post("/patient/invoices/:id/payment", isPatientAuthenticated, processPayment);

export default router;