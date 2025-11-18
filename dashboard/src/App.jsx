import React, { useContext, useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import { Context } from "./main";
import axios from "axios";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Dashboard from "./components/Dashboard";
import Login from "./components/Login";
import AddNewDoctor from "./components/AddNewDoctor";
import Messages from "./components/Messages";
import Doctors from "./components/Doctors";
import Patients from "./components/Patients";
import Receptionists from "./components/Receptionists";
import AddNewAdmin from "./components/AddNewAdmin";
import Sidebar from "./components/Sidebar";
import AddNewReceptionist from "./components/AddNewReceptionist";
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

import "./App.css";

const App = () => {
  const { isAuthenticated, setIsAuthenticated, setUser, user, loading: contextLoading } = useContext(Context);
  const [localLoading, setLocalLoading] = useState(true);

  // ====================
  // FETCH USER
  // ====================
  useEffect(() => {
    const getUser = async () => {
      try {
        setLocalLoading(true);
        const res = await axios.get(
          "http://localhost:4000/api/v1/user/admin/me",
          { withCredentials: true }
        );

        if (res.data && res.data.success) {
          setIsAuthenticated(true);
          setUser(res.data.user);
        } else {
          setIsAuthenticated(false);
          setUser(null);
        }
      } catch (err) {
        setIsAuthenticated(false);
        setUser(null);
      } finally {
        setLocalLoading(false);
      }
    };

    // Only fetch if context is done loading and not authenticated
    if (!contextLoading && !isAuthenticated) {
      getUser();
    } else if (contextLoading) {
      setLocalLoading(true);
    } else {
      setLocalLoading(false);
    }
  }, [setIsAuthenticated, setUser, contextLoading, isAuthenticated]);

  // ====================
  // PROTECTED ROUTE
  // ====================
  const ProtectedRoute = ({ children, allowedRoles = [] }) => {
    if (localLoading || contextLoading) return <LoadingSpinner />;

    if (!isAuthenticated) return <Navigate to="/login" replace />;

    if (allowedRoles.length > 0 && user) {
      if (!allowedRoles.includes(user.role)) {
        return <Navigate to="/" replace />;
      }
    }

    return children;
  };

  // ====================
  // PUBLIC ROUTE
  // ====================
  const PublicRoute = ({ children }) => {
    if (localLoading || contextLoading) return <LoadingSpinner />;
    if (isAuthenticated) return <Navigate to="/" replace />;
    return children;
  };

  if (localLoading || contextLoading) return <LoadingSpinner />;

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
                <ProtectedRoute>
                  <Doctors />
                </ProtectedRoute>
              }
            />

            <Route
              path="/doctor/addnew"
              element={
                <ProtectedRoute>
                  <AddNewDoctor />
                </ProtectedRoute>
              }
            />

            <Route
              path="/doctor/update/:id"
              element={
                <ProtectedRoute>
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
                <ProtectedRoute>
                  <Messages />
                </ProtectedRoute>
              }
            />

            {/* PATIENTS */}
            <Route
              path="/patients"
              element={
                <ProtectedRoute>
                  <Patients />
                </ProtectedRoute>
              }
            />

            <Route
              path="/patient/addnew"
              element={
                <ProtectedRoute>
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

            <Route
              path="/receptionist/addnew"
              element={
                <ProtectedRoute>
                  <AddNewReceptionist />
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
                <ProtectedRoute allowedRoles={["SuperAdmin"]}>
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
                <ProtectedRoute>
                  <Invoices />
                </ProtectedRoute>
              }
            />

            <Route
              path="/invoice/create"
              element={
                <ProtectedRoute>
                  <CreateInvoice />
                </ProtectedRoute>
              }
            />

            <Route
              path="/invoice/:id"
              element={
                <ProtectedRoute>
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

            {/* 404 → Redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>

        <ToastContainer position="top-right" autoClose={5000} theme="light" />
      </div>
    </Router>
  );
};

export default App;