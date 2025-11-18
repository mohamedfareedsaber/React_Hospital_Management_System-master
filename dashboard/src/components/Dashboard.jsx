import React, { useContext, useEffect, useState } from "react";
import { Context } from "../main";
import { Navigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { 
  GoCheckCircleFill, 
  GoXCircleFill, 
  GoCalendar, 
  GoPerson, 
  GoGraph,
  GoPlus,
  GoEye,
  GoOrganization,
  GoPulse,
  GoGlobe
} from "react-icons/go";

import "../styles/Dashboard.css";

const Dashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [stats, setStats] = useState({
    totalAppointments: 0,
    pendingAppointments: 0,
    approvedAppointments: 0,
    totalDoctors: 0,
    totalPatients: 0,
    totalClinics: 0,
    totalBranches: 0
  });
  const [loading, setLoading] = useState(true);

  const { isAuthenticated, user } = useContext(Context);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch data based on user role
      if (user?.role === "SuperAdmin") {
        // Use Promise.allSettled to handle individual API failures gracefully
        const [appointmentsRes, doctorsRes, patientsRes, clinicsRes, branchesRes] = await Promise.allSettled([
          axios.get("http://localhost:4000/api/v1/appointment/getall", { withCredentials: true }),
          axios.get("http://localhost:4000/api/v1/user/doctors", { withCredentials: true }),
          axios.get("http://localhost:4000/api/v1/user/patients", { withCredentials: true }),
          axios.get("http://localhost:4000/api/v1/clinic/getall", { withCredentials: true }),
          axios.get("http://localhost:4000/api/v1/branch/getall", { withCredentials: true })
        ]);

        // Extract data with fallbacks for failed requests
        const appointmentsData = appointmentsRes.status === 'fulfilled' ? 
          (appointmentsRes.value.data.appointments || []) : [];
        
        const doctorsData = doctorsRes.status === 'fulfilled' ? 
          (doctorsRes.value.data.doctors || []) : [];
        
        const patientsData = patientsRes.status === 'fulfilled' ? 
          (patientsRes.value.data.patients || []) : [];
        
        const clinicsData = clinicsRes.status === 'fulfilled' ? 
          (clinicsRes.value.data.clinics || []) : [];
        
        const branchesData = branchesRes.status === 'fulfilled' ? 
          (branchesRes.value.data.branches || []) : [];

        const pending = appointmentsData.filter(apt => apt.status === 'pending').length;
        const confirmed = appointmentsData.filter(apt => apt.status === 'confirmed' || apt.status === 'approved').length;

        setAppointments(appointmentsData);
        setStats({
          totalAppointments: appointmentsData.length,
          pendingAppointments: pending,
          approvedAppointments: confirmed,
          totalDoctors: doctorsData.length,
          totalPatients: patientsData.length,
          totalClinics: clinicsData.length,
          totalBranches: branchesData.length
        });

      } else {
        // Regular admin/doctor/receptionist dashboard - handle failures gracefully
        const [appointmentsRes, doctorsRes, patientsRes] = await Promise.allSettled([
          axios.get("http://localhost:4000/api/v1/appointment/getall", { withCredentials: true }),
          axios.get("http://localhost:4000/api/v1/user/doctors", { withCredentials: true }),
          axios.get("http://localhost:4000/api/v1/user/patients", { withCredentials: true })
        ]);

        // Extract data with fallbacks
        const appointmentsData = appointmentsRes.status === 'fulfilled' ? 
          (appointmentsRes.value.data.appointments || []) : [];
        
        const doctorsData = doctorsRes.status === 'fulfilled' ? 
          (doctorsRes.value.data.doctors || []) : [];
        
        const patientsData = patientsRes.status === 'fulfilled' ? 
          (patientsRes.value.data.patients || []) : [];

        const pending = appointmentsData.filter(apt => apt.status === 'pending').length;
        const confirmed = appointmentsData.filter(apt => apt.status === 'confirmed' || apt.status === 'approved').length;

        setAppointments(appointmentsData);
        setStats({
          totalAppointments: appointmentsData.length,
          pendingAppointments: pending,
          approvedAppointments: confirmed,
          totalDoctors: doctorsData.length,
          totalPatients: patientsData.length,
          totalClinics: 0,
          totalBranches: 0
        });
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
      
      // Provide fallback data
      setStats({
        totalAppointments: 0,
        pendingAppointments: 0,
        approvedAppointments: 0,
        totalDoctors: 0,
        totalPatients: 0,
        totalClinics: 0,
        totalBranches: 0
      });
      
      toast.error("Failed to load dashboard data. Some features may not work properly.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchDashboardData();
    }
  }, [isAuthenticated, user]);

  const handleUpdateStatus = async (appointmentId, status) => {
    try {
      const { data } = await axios.put(
        `http://localhost:4000/api/v1/appointment/update/${appointmentId}`,
        { status },
        { withCredentials: true }
      );
      
      setAppointments(prevAppointments =>
        prevAppointments.map(appointment =>
          appointment._id === appointmentId
            ? { ...appointment, status }
            : appointment
        )
      );

      // Update stats
      setStats(prev => {
        const newStats = { ...prev };
        if (status === 'approved' || status === 'confirmed') {
          newStats.pendingAppointments--;
          newStats.approvedAppointments++;
        } else if (status === 'rejected' || status === 'cancelled') {
          newStats.pendingAppointments--;
        }
        return newStats;
      });

      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update appointment");
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { class: 'status-pending', text: 'Pending' },
      approved: { class: 'status-approved', text: 'Approved' },
      rejected: { class: 'status-rejected', text: 'Rejected' },
      confirmed: { class: 'status-confirmed', text: 'Confirmed' },
      completed: { class: 'status-completed', text: 'Completed' },
      cancelled: { class: 'status-cancelled', text: 'Cancelled' }
    };
    
    const config = statusConfig[status] || statusConfig.pending;
    return <span className={`status-badge ${config.class}`}>{config.text}</span>;
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  return (
    <section className="clinic-dashboard">
      {/* Welcome Section */}
      <div className="dashboard-welcome">
        <div className="welcome-content">
          <div className="welcome-text">
            <h1>Welcome back, {user?.firstName} {user?.lastName}!</h1>
            <p>
              {user?.role === "SuperAdmin" 
                ? "Here's an overview of the entire system." 
                : "Here's what's happening at your clinic today."
              }
            </p>
            <span className="user-role-badge">{user?.role}</span>
          </div>
          <div className="welcome-illustration">
            {user?.role === "SuperAdmin" ? <GoGlobe className="illustration-icon" /> : <GoPulse className="illustration-icon" />}
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-icon">
            <GoCalendar />
          </div>
          <div className="stat-content">
            <h3>{stats.totalAppointments}</h3>
            <p>Total Appointments</p>
          </div>
        </div>

        <div className="stat-card warning">
          <div className="stat-icon">
            <GoCalendar />
          </div>
          <div className="stat-content">
            <h3>{stats.pendingAppointments}</h3>
            <p>Pending Approval</p>
          </div>
        </div>

        <div className="stat-card success">
          <div className="stat-icon">
            <GoCheckCircleFill />
          </div>
          <div className="stat-content">
            <h3>{stats.approvedAppointments}</h3>
            <p>Approved</p>
          </div>
        </div>

        <div className="stat-card info">
          <div className="stat-icon">
            <GoPerson />
          </div>
          <div className="stat-content">
            <h3>{stats.totalDoctors}</h3>
            <p>Active Doctors</p>
          </div>
        </div>

        {/* SuperAdmin Specific Stats */}
        {user?.role === "SuperAdmin" && (
          <>
            <div className="stat-card secondary">
              <div className="stat-icon">
                <GoPerson />
              </div>
              <div className="stat-content">
                <h3>{stats.totalPatients}</h3>
                <p>Total Patients</p>
              </div>
            </div>

            <div className="stat-card tertiary">
              <div className="stat-icon">
                <GoOrganization />
              </div>
              <div className="stat-content">
                <h3>{stats.totalClinics}</h3>
                <p>Clinics</p>
              </div>
            </div>

            <div className="stat-card quaternary">
              <div className="stat-icon">
                <GoOrganization />
              </div>
              <div className="stat-content">
                <h3>{stats.totalBranches}</h3>
                <p>Branches</p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Recent Appointments */}
      <div className="appointments-section">
        <div className="section-header">
          <h2>Recent Appointments</h2>
          <span className="badge">{appointments.length} total</span>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading appointments...</p>
          </div>
        ) : (
          <div className="appointments-table-container">
            {appointments.length > 0 ? (
              <table className="appointments-table">
                <thead>
                  <tr>
                    <th>Patient Name</th>
                    <th>Appointment Date</th>
                    <th>Doctor</th>
                    <th>Department</th>
                    <th>Status</th>
                    {user?.role !== "Patient" && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {appointments.slice(0, 10).map((appointment) => (
                    <tr key={appointment._id} className="appointment-row">
                      <td>
                        <div className="patient-info">
                          <div className="patient-avatar">
                            {appointment.patientId?.firstName?.charAt(0) || appointment.firstName?.charAt(0)}
                            {appointment.patientId?.lastName?.charAt(0) || appointment.lastName?.charAt(0)}
                          </div>
                          <div>
                            <strong>
                              {appointment.patientId ? 
                                `${appointment.patientId.firstName} ${appointment.patientId.lastName}` : 
                                `${appointment.firstName} ${appointment.lastName}`
                              }
                            </strong>
                            <small>{appointment.patientId?.email || appointment.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        {appointment.appointment_date ? new Date(appointment.appointment_date).toLocaleDateString() : 'N/A'}
                      </td>
                      <td>
                        {appointment.doctorId ? 
                          `${appointment.doctorId.firstName} ${appointment.doctorId.lastName}` : 
                          appointment.doctorName || 'N/A'
                        }
                      </td>
                      <td>
                        <span className="department-tag">
                          {appointment.doctorId?.doctorDepartment || appointment.department || 'General'}
                        </span>
                      </td>
                      <td>
                        {getStatusBadge(appointment.status)}
                      </td>
                      {user?.role !== "Patient" && (
                        <td>
                          {appointment.status === "pending" && (
                            <div className="action-buttons">
                              <button
                                className="btn-approve"
                                onClick={() => handleUpdateStatus(appointment._id, "approved")}
                                title="Approve Appointment"
                              >
                                <GoCheckCircleFill />
                              </button>
                              <button
                                className="btn-reject"
                                onClick={() => handleUpdateStatus(appointment._id, "rejected")}
                                title="Reject Appointment"
                              >
                                <GoXCircleFill />
                              </button>
                            </div>
                          )}
                          {appointment.status !== "pending" && (
                            <span className="action-completed">Processed</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <GoCalendar className="empty-icon" />
                <h3>No Appointments</h3>
                <p>There are no appointments scheduled at the moment.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <h3>Quick Actions</h3>
        <div className="actions-grid">
          {(user?.role === "SuperAdmin" || user?.role === "Admin") && (
            <div className="action-card" onClick={() => window.location.href = '/doctor/addnew'}>
              <GoPlus className="action-icon" />
              <span>Add Doctor</span>
            </div>
          )}
          <div className="action-card" onClick={() => window.location.href = '/patients'}>
            <GoEye className="action-icon" />
            <span>View Patients</span>
          </div>
          <div className="action-card" onClick={() => window.location.href = '/appointments'}>
            <GoGraph className="action-icon" />
            <span>View Appointments</span>
          </div>
          {(user?.role === "SuperAdmin" || user?.role === "Admin") && (
            <div className="action-card" onClick={() => window.location.href = '/receptionists'}>
              <GoOrganization className="action-icon" />
              <span>Staff Management</span>
            </div>
          )}
          {user?.role === "SuperAdmin" && (
            <div className="action-card" onClick={() => window.location.href = '/clinics'}>
              <GoOrganization className="action-icon" />
              <span>Manage Clinics</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default Dashboard;