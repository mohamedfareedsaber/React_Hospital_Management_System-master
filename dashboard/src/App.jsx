import React, { useContext, useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { Context } from "./main";
import { api } from "./api/client";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Components
import Dashboard from "./components/Dashboard";
import Login from "./components/Login";
import AddNewDoctor from "./components/AddNewDoctor";
import Messages from "./components/Messages";
import Doctors from "./components/Doctors";
import Patients from "./components/Patients";
import Receptionists from "./components/Receptionists";
import AddNewAdmin from "./components/AddNewAdmin";
import Sidebar from "./components/Sidebar";
import AddNewPatient from "./components/AddNewPatient";
import Clinics from "./components/Clinics";
import Appointments from "./components/Appointments";
import Invoices from "./components/Invoices";
import Profile from "./components/Profile";
import Settings from "./components/Settings";
import LoadingSpinner from "./components/LoadingSpinner";
import CreateInvoice from "./components/CreateInvoice";
import InvoiceDetails from "./components/InvoiceDetails";
import UpdateClinic from "./components/UpdateClinic";
import UpdateAppointment from "./components/UpdateAppointment";
import UpdateDoctor from "./components/UpdateDoctor";
import AddNewClinic from "./components/AddNewClinic";
import AddNewBranch from "./components/AddNewBranch";
import Branches from "./components/Branches";
// In your main App.js or routing file
import AddAppointment from "./components/AddAppointment";
import UserArea from "./users/UserArea";
import DoctorPatients from "./users/doctor/Patients";



const App = () => {
  const {
    isAuthenticated,
    setIsAuthenticated,
    setUser,
    user,
    loading: contextLoading,
  } = useContext(Context);

  const [localLoading, setLocalLoading] = useState(true);

  // ============================
  // FETCH USER DATA ONCE
  // ============================
  useEffect(() => {
    const getUser = async () => {
      try {
        const res = await api.get("/user/profile/me");

        if (res.data?.success) {
          setUser(res.data.user);
          setIsAuthenticated(true);
        } else {
          setUser(null);
          setIsAuthenticated(false);
        }
      } catch (error) {
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        setLocalLoading(false);
      }
    };

    if (!contextLoading) {
      getUser();
    }
  }, [contextLoading, setUser, setIsAuthenticated]);

  // ============================
  // PROTECTED ROUTES
  // ============================
  const ProtectedRoute = ({ children, allowedRoles = [] }) => {
    if (contextLoading || localLoading) return <LoadingSpinner />;

    if (!isAuthenticated) return <Navigate to="/login" replace />;

    if (allowedRoles.length > 0 && user && !allowedRoles.includes(user.role)) {
      return <Navigate to="/" replace />;
    }

    return children;
  };

  // ============================
  // PUBLIC ROUTES
  // ============================
  const PublicRoute = ({ children }) => {
    if (contextLoading || localLoading) return <LoadingSpinner />;

    if (isAuthenticated) return <Navigate to="/" replace />;

    return children;
  };

  // ============================
  // INITIAL LOADING
  // ============================
  if (contextLoading || localLoading) return <LoadingSpinner />;

  return (
    <Router>
      <div className="app-container">
        {isAuthenticated && <Sidebar />}

        <div className={`main-content ${isAuthenticated ? "with-sidebar" : ""}`}>
          <Routes>
            {/* LOGIN */}
            <Route
              path="/login"
              element={
                <PublicRoute>
                  <Login />
                </PublicRoute>
              }
            />

            {/* DASHBOARD */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/me"
              element={
                <ProtectedRoute>
                  <UserArea />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/patients"
              element={
                <ProtectedRoute allowedRoles={["Doctor"]}>
                  <DoctorPatients />
                </ProtectedRoute>
              }
            />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            {/* DOCTORS */}
            <Route
              path="/doctors"
              element={
                <ProtectedRoute allowedRoles={["Admin", "SuperAdmin"]}>
                  <Doctors />
                </ProtectedRoute>
              }
            />

            <Route
              path="/doctor/addnew"
              element={
                <ProtectedRoute allowedRoles={["Admin", "SuperAdmin"]}>
                  <AddNewDoctor />
                </ProtectedRoute>
              }
            />

            <Route
              path="/doctor/update/:id"
              element={
                <ProtectedRoute allowedRoles={["Admin", "SuperAdmin"]}>
                  <UpdateDoctor />
                </ProtectedRoute>
              }
            />

            {/* ADMINS */}
            <Route
              path="/admin/addnew"
              element={
                <ProtectedRoute allowedRoles={["SuperAdmin"]}>
                  <AddNewAdmin />
                </ProtectedRoute>
              }
            />

            {/* MESSAGES */}
            <Route
              path="/messages"
              element={
                <ProtectedRoute allowedRoles={["Admin", "SuperAdmin"]}>
                  <Messages />
                </ProtectedRoute>
              }
            />

            {/* PATIENTS */}
            <Route
              path="/patients"
              element={
                <ProtectedRoute allowedRoles={["Admin", "SuperAdmin"]}>
                  <Patients />
                </ProtectedRoute>
              }
            />

            <Route
              path="/patient/addnew"
              element={
                <ProtectedRoute allowedRoles={["Admin", "SuperAdmin", "Receptionist"]}>
                  <AddNewPatient />
                </ProtectedRoute>
              }
            />

            {/* RECEPTIONISTS */}
            <Route
              path="/receptionists"
              element={
                <ProtectedRoute>
                  <Receptionists />
                </ProtectedRoute>
              }
            />

            {/* CLINICS */}
            <Route
              path="/clinics"
              element={
                <ProtectedRoute allowedRoles={["SuperAdmin"]}>
                  <Clinics />
                </ProtectedRoute>
              }
            />

            <Route
              path="/clinic/addnew"
              element={
                <ProtectedRoute allowedRoles={["SuperAdmin"]}>
                  <AddNewClinic />
                </ProtectedRoute>
              }
            />

            <Route
              path="/clinic/update/:id"
              element={
                <ProtectedRoute allowedRoles={["SuperAdmin"]}>
                  <UpdateClinic />
                </ProtectedRoute>
              }
            />

            {/* BRANCHES */}
            <Route
              path="/branches"
              element={
                <ProtectedRoute allowedRoles={["SuperAdmin", "Admin"]}>
                  <Branches />
                </ProtectedRoute>
              }
            />

            <Route
              path="/branch/addnew"
              element={
                <ProtectedRoute allowedRoles={["SuperAdmin"]}>
                  <AddNewBranch />
                </ProtectedRoute>
              }
            />

            {/* APPOINTMENTS */}
            
            <Route
              path="/appointments"
              element={
                <ProtectedRoute>
                  <Appointments />
                </ProtectedRoute>
              }
            />
            <Route
              path="/appointment/addnew"
              element={
                <ProtectedRoute allowedRoles={["Admin", "Receptionist", "BranchManager", "Patient"]}>
                  <AddAppointment />
                </ProtectedRoute>
              }
            />

            <Route
              path="/appointment/update/:id"
              element={
                <ProtectedRoute>
                  <UpdateAppointment />
                </ProtectedRoute>
              }
            />

            {/* INVOICES */}
            <Route
              path="/invoices"
              element={
                <ProtectedRoute allowedRoles={["Admin", "SuperAdmin"]}>
                  <Invoices />
                </ProtectedRoute>
              }
            />

            <Route
              path="/invoice/create"
              element={
                <ProtectedRoute allowedRoles={["Admin", "SuperAdmin"]}>
                  <CreateInvoice />
                </ProtectedRoute>
              }
            />

            <Route
              path="/invoice/:id"
              element={
                <ProtectedRoute allowedRoles={["Admin", "SuperAdmin"]}>
                  <InvoiceDetails />
                </ProtectedRoute>
              }
            />

            {/* PROFILE */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />

            {/* SETTINGS */}
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <Settings />
                </ProtectedRoute>
              }
            />

            {/* 404 */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>

        <ToastContainer position="top-right" autoClose={5000} theme="light" />
      </div>
    </Router>
  );
};

export default App;
