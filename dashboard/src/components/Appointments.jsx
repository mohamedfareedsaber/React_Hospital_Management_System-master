import React, { useContext, useEffect, useState } from "react";
import { Context } from "../main";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { 
  MdCalendarToday,
  MdSearch,
  MdFilterList,
  MdAdd,
  MdEdit,
  MdDelete,
  MdCheckCircle,
  MdCancel
} from "react-icons/md";
//import "../styles/Appointments.css";

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [filteredAppointments, setFilteredAppointments] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const Navigate = useNavigate();
  const { isAuthenticated } = useContext(Context);

  useEffect(() => {
    fetchAppointments();
  }, []);

  useEffect(() => {
    let filtered = appointments;
    
    if (searchTerm) {
      filtered = filtered.filter(apt =>
        `${apt.firstName} ${apt.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        apt.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        apt.department.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (statusFilter) {
      filtered = filtered.filter(apt => apt.status === statusFilter);
    }
    
    setFilteredAppointments(filtered);
  }, [searchTerm, statusFilter, appointments]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(
        "http://localhost:4000/api/v1/appointment/getall",
        { withCredentials: true }
      );
      setAppointments(data.appointments || []);
      setFilteredAppointments(data.appointments || []);
    } catch (error) {
      toast.error("Failed to fetch appointments");
      setAppointments([]);
      setFilteredAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (appointmentId, newStatus) => {
    try {
      const { data } = await axios.put(
        `http://localhost:4000/api/v1/appointment/update/${appointmentId}`,
        { status: newStatus },
        { withCredentials: true }
      );
      
      setAppointments(prev => prev.map(apt => 
        apt._id === appointmentId ? { ...apt, status: newStatus } : apt
      ));
      
      toast.success(data.message);
    } catch (error) {
      toast.error("Failed to update appointment status");
    }
  };
const handleAddAppointment = () => {
  Navigate("/add-appointment");
}
  const handleDeleteAppointment = async (appointmentId) => {
    if (!window.confirm("Are you sure you want to delete this appointment?")) {
      return;
    }

    try {
      await axios.delete(
        `http://localhost:4000/api/v1/appointment/delete/${appointmentId}`,
        { withCredentials: true }
      );
      
      setAppointments(prev => prev.filter(apt => apt._id !== appointmentId));
      setFilteredAppointments(prev => prev.filter(apt => apt._id !== appointmentId));
      
      toast.success("Appointment deleted successfully");
    } catch (error) {
      toast.error("Failed to delete appointment");
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { class: 'status-pending', text: 'Pending', color: '#f39c12' },
      confirmed: { class: 'status-confirmed', text: 'Confirmed', color: '#27ae60' },
      completed: { class: 'status-completed', text: 'Completed', color: '#3498db' },
      cancelled: { class: 'status-cancelled', text: 'Cancelled', color: '#e74c3c' },
      noshow: { class: 'status-noshow', text: 'No Show', color: '#95a5a6' }
    };
    
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span 
        className={`status-badge ${config.class}`}
        style={{ backgroundColor: config.color }}
      >
        {config.text}
      </span>
    );
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  return (
    <section className="clinic-appointments-page">
      <div className="appointments-container">
        {/* Header */}
        <div className="appointments-header">
          <div className="header-content">
            <div className="header-icon">
              <MdCalendarToday />
            </div>
            <div>
              <h1>Appointments Management</h1>
              <p>Manage and track all patient appointments</p>
            </div>
          </div>
          <div className="header-stats">
            <div className="stat">
              <span className="number">{appointments.length}</span>
              <span className="label">Total Appointments</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="filters-section">
          <div className="search-box">
            <MdSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search appointments by patient name, email, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="status-filter"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button onClick={handleAddAppointment} className="add-appointment-btn">
            <MdAdd />
            New Appointment
          </button>
        </div>

        {/* Appointments Table */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading appointments...</p>
          </div>
        ) : (
          <div className="appointments-table-container">
            {filteredAppointments.length > 0 ? (
              <table className="appointments-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Appointment Date</th>
                    <th>Doctor</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.map((appointment) => (
                    <tr key={appointment._id} className="appointment-row">
                      <td>
                        <div className="patient-info">
                          <div className="patient-avatar">
                            {appointment.firstName?.charAt(0)}{appointment.lastName?.charAt(0)}
                          </div>
                          <div>
                            <strong>{`${appointment.firstName} ${appointment.lastName}`}</strong>
                            <small>{appointment.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="date-time">
                          <strong>{formatDate(appointment.appointment_date)}</strong>
                          <small>{appointment.appointment_time}</small>
                        </div>
                      </td>
                      <td>
                        {appointment.doctor ? 
                          `Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}` : 
                          'N/A'
                        }
                      </td>
                      <td>
                        <span className="department-tag">
                          {appointment.department}
                        </span>
                      </td>
                      <td>
                        {getStatusBadge(appointment.status)}
                      </td>
                      <td>
                        <div className="action-buttons">
                          {appointment.status === "pending" && (
                            <>
                              <button
                                className="btn-confirm"
                                onClick={() => handleStatusUpdate(appointment._id, "confirmed")}
                                title="Confirm Appointment"
                              >
                                <MdCheckCircle />
                              </button>
                              <button
                                className="btn-cancel"
                                onClick={() => handleStatusUpdate(appointment._id, "cancelled")}
                                title="Cancel Appointment"
                              >
                                <MdCancel />
                              </button>
                            </>
                          )}
                          <button
                            className="btn-edit"
                            title="Edit Appointment"
                          >
                            <MdEdit />
                          </button>
                          <button
                            className="btn-delete"
                            onClick={() => handleDeleteAppointment(appointment._id)}
                            title="Delete Appointment"
                          >
                            <MdDelete />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <MdCalendarToday className="empty-icon" />
                <h3>No Appointments Found</h3>
                <p>
                  {appointments.length === 0 
                    ? "No appointments are currently scheduled."
                    : "No appointments match your search criteria."
                  }
                </p>
              </div>
            )}
          </div>
        )}

        {/* Summary */}
        {filteredAppointments.length > 0 && (
          <div className="summary-section">
            <p>
              Showing <strong>{filteredAppointments.length}</strong> of <strong>{appointments.length}</strong> appointments
              {statusFilter && ` with status: ${statusFilter}`}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default Appointments;