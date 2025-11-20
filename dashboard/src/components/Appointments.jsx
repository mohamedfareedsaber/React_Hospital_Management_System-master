// components/Appointments.js (Super Admin)
import React, { useContext, useEffect, useState } from "react";
import { Context } from "../main";
import { useNavigate, Navigate } from "react-router-dom";
import { api } from "../api/client";
import { toast } from "react-toastify";
import { 
  MdCalendarToday,
  MdSearch,
  MdFilterList,
  MdAdd,
  MdEdit,
  MdDelete,
  MdCheckCircle,
  MdCancel,
  MdRefresh,
  MdDownload,
  MdPrint,
  MdVisibility,
  MdMoreVert,
  MdPerson,
  MdLocalHospital,
  MdAccessTime,
  MdDateRange,
  MdPayment,
  MdSchedule
} from "react-icons/md";
import "../styles/Appointments.css";

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [filteredAppointments, setFilteredAppointments] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [stats, setStats] = useState({});
  const [selectedAppointments, setSelectedAppointments] = useState([]);
  const [viewMode, setViewMode] = useState("table");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  
  const navigate = useNavigate();
  const { isAuthenticated, user } = useContext(Context);

  useEffect(() => {
    fetchAppointments();
    fetchBranchesAndDoctors();
  }, [currentPage]);

  useEffect(() => {
    filterAppointments();
  }, [searchTerm, statusFilter, departmentFilter, branchFilter, doctorFilter, dateFilter, appointments]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      let path = "/appointment/getall";
      switch (user?.role) {
        case "Doctor":
          path = "/appointment/doctor/appointments";
          break;
        case "Receptionist":
          path = "/appointment/receptionist/appointments";
          break;
        case "BranchManager":
          path = "/appointment/branch/appointments";
          break;
        case "Patient":
          path = "/appointment/patient/appointments";
          break;
        default:
          path = "/appointment/getall";
      }

      const { data } = await api.get(path, {
        params: {
          page: currentPage,
          limit: itemsPerPage,
          status: statusFilter,
          branchId: branchFilter,
          doctorId: doctorFilter,
          department: departmentFilter,
          date: dateFilter,
          search: searchTerm
        }
      });
      setAppointments(data.appointments || []);
      setFilteredAppointments(data.appointments || []);
      setStats(data.stats || {});
    } catch (error) {
      console.error("Failed to fetch appointments:", error);
      toast.error("Failed to fetch appointments");
      setAppointments([]);
      setFilteredAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchBranchesAndDoctors = async () => {
    try {
      const [branchesRes, doctorsRes] = await Promise.all([
        api.get("/branch/all"),
        api.get("/user/doctors")
      ]);
      setBranches(branchesRes.data.branches || []);
      setDoctors(doctorsRes.data.doctors || []);
    } catch (error) {
      console.error("Failed to fetch branches or doctors:", error);
    }
  };

  const filterAppointments = () => {
    let filtered = appointments;
    
    if (searchTerm) {
      filtered = filtered.filter(apt =>
        `${apt.patientInfo?.firstName || ''} ${apt.patientInfo?.lastName || ''}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (apt.patientInfo?.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (apt.patientInfo?.phone || '').includes(searchTerm) ||
        (apt.appointmentNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (apt.doctorInfo?.firstName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (apt.doctorInfo?.lastName || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredAppointments(filtered);
  };

  const handleStatusUpdate = async (appointmentId, newStatus, notes = "") => {
    try {
      let path = `/appointment/update/${appointmentId}`;
      if (user?.role === "Doctor") path = `/appointment/doctor/appointments/${appointmentId}`;
      else if (user?.role === "Receptionist") path = `/appointment/receptionist/update/${appointmentId}`;
      else if (user?.role === "BranchManager") path = `/appointment/branch/update/${appointmentId}`;
      const { data } = await api.put(path, { status: newStatus, notes });
      
      setAppointments(prev => prev.map(apt => 
        apt._id === appointmentId ? { ...apt, status: newStatus } : apt
      ));
      
      toast.success(data.message);
    } catch (error) {
      console.error("Failed to update appointment status:", error);
      toast.error(error.response?.data?.message || "Failed to update appointment status");
    }
  };

  const handleAddAppointment = () => {
    navigate("/appointment/addnew");
  };

  const handleEditAppointment = (appointmentId) => {
    navigate(`/appointment/edit/${appointmentId}`);
  };

  const handleViewAppointment = (appointmentId) => {
    navigate(`/appointments/${appointmentId}`);
  };

  const handleDeleteAppointment = async (appointmentId) => {
    if (!window.confirm("Are you sure you want to delete this appointment?")) {
      return;
    }

    try {
      if (!["Admin", "SuperAdmin"].includes(user?.role)) {
        toast.error("Not authorized to delete appointments");
        return;
      }
      await api.delete(`/appointment/delete/${appointmentId}`);
      
      setAppointments(prev => prev.filter(apt => apt._id !== appointmentId));
      setFilteredAppointments(prev => prev.filter(apt => apt._id !== appointmentId));
      
      toast.success("Appointment deleted successfully");
    } catch (error) {
      console.error("Failed to delete appointment:", error);
      toast.error(error.response?.data?.message || "Failed to delete appointment");
    }
  };

  const handleBulkStatusUpdate = async (newStatus) => {
    if (selectedAppointments.length === 0) {
      toast.warning("Please select appointments to update");
      return;
    }

    try {
      if (!["Admin", "SuperAdmin"].includes(user?.role)) {
        toast.error("Not authorized to bulk update");
        return;
      }
      await api.put(`/appointment/bulk/update`, { appointmentIds: selectedAppointments, updateData: { status: newStatus } });
      
      setAppointments(prev => prev.map(apt => 
        selectedAppointments.includes(apt._id) ? { ...apt, status: newStatus } : apt
      ));
      
      setSelectedAppointments([]);
      toast.success(`Updated ${selectedAppointments.length} appointments to ${newStatus}`);
    } catch (error) {
      console.error("Failed to bulk update appointments:", error);
      toast.error("Failed to update appointments");
    }
  };

  const handleBulkDelete = async () => {
    if (selectedAppointments.length === 0) {
      toast.warning("Please select appointments to delete");
      return;
    }

    if (!window.confirm(`Are you sure you want to delete ${selectedAppointments.length} appointments?`)) {
      return;
    }

    try {
      await Promise.all(
        selectedAppointments.map(appointmentId => api.delete(`/appointment/delete/${appointmentId}`))
      );
      
      setAppointments(prev => prev.filter(apt => !selectedAppointments.includes(apt._id)));
      setFilteredAppointments(prev => prev.filter(apt => !selectedAppointments.includes(apt._id)));
      setSelectedAppointments([]);
      
      toast.success(`${selectedAppointments.length} appointments deleted successfully`);
    } catch (error) {
      console.error("Failed to delete appointments:", error);
      toast.error("Failed to delete appointments");
    }
  };

  const handleSelectAppointment = (appointmentId) => {
    setSelectedAppointments(prev =>
      prev.includes(appointmentId)
        ? prev.filter(id => id !== appointmentId)
        : [...prev, appointmentId]
    );
  };

  const handleSelectAll = () => {
    setSelectedAppointments(
      selectedAppointments.length === filteredAppointments.length
        ? []
        : filteredAppointments.map(apt => apt._id)
    );
  };

  const exportAppointments = () => {
    const dataToExport = filteredAppointments.map(apt => ({
      "Appointment ID": apt.appointmentNumber,
      "Patient Name": `${apt.patientInfo?.firstName} ${apt.patientInfo?.lastName}`,
      "Patient Email": apt.patientInfo?.email,
      "Patient Phone": apt.patientInfo?.phone,
      "Doctor": `Dr. ${apt.doctorInfo?.firstName} ${apt.doctorInfo?.lastName}`,
      "Department": apt.appointmentDetails?.department,
      "Date": formatDate(apt.appointmentDetails?.date),
      "Time": apt.appointmentDetails?.time,
      "Status": apt.status,
      "Branch": apt.clinicInfo?.branchName,
      "Consultation Fee": apt.financialInfo?.consultationFee,
      "Payment Status": apt.financialInfo?.paymentStatus
    }));

    const csv = convertToCSV(dataToExport);
    downloadCSV(csv, "appointments.csv");
    toast.success("Appointments data exported successfully");
  };

  const convertToCSV = (data) => {
    if (data.length === 0) return "";
    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(",")];
    
    for (const row of data) {
      const values = headers.map(header => {
        const escaped = ('' + row[header]).replace(/"/g, '\\"');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(","));
    }
    
    return csvRows.join("\n");
  };

  const downloadCSV = (csv, filename) => {
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("hidden", "");
    a.setAttribute("href", url);
    a.setAttribute("download", filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      Scheduled: { class: 'status-scheduled', text: 'Scheduled' },
      Confirmed: { class: 'status-confirmed', text: 'Confirmed' },
      'Checked-In': { class: 'status-checkedin', text: 'Checked In' },
      'In-Progress': { class: 'status-inprogress', text: 'In Progress' },
      Completed: { class: 'status-completed', text: 'Completed' },
      Cancelled: { class: 'status-cancelled', text: 'Cancelled' },
      'No-Show': { class: 'status-noshow', text: 'No Show' },
      Rescheduled: { class: 'status-rescheduled', text: 'Rescheduled' }
    };
    
    const config = statusConfig[status] || statusConfig.Scheduled;
    return (
      <span className={`status-badge ${config.class}`}>
        {config.text}
      </span>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const formatDateTime = (dateString, timeString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      const options = { 
        weekday: 'short',
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      };
      return `${date.toLocaleDateString('en-US', options)} at ${timeString || ''}`;
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const getStatusActions = (appointment) => {
    const status = appointment.status;
    const actions = [];

    switch (status) {
      case 'Scheduled':
        actions.push(
          { label: 'Confirm', status: 'Confirmed', class: 'btn-confirm' },
          { label: 'Cancel', status: 'Cancelled', class: 'btn-cancel' }
        );
        break;
      case 'Confirmed':
        actions.push(
          { label: 'Check In', status: 'Checked-In', class: 'btn-checkin' },
          { label: 'Cancel', status: 'Cancelled', class: 'btn-cancel' }
        );
        break;
      case 'Checked-In':
        actions.push(
          { label: 'Start', status: 'In-Progress', class: 'btn-start' },
          { label: 'No Show', status: 'No-Show', class: 'btn-noshow' }
        );
        break;
      case 'In-Progress':
        actions.push(
          { label: 'Complete', status: 'Completed', class: 'btn-complete' }
        );
        break;
      default:
        break;
    }

    return actions;
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("");
    setDepartmentFilter("");
    setBranchFilter("");
    setDoctorFilter("");
    setDateFilter("");
    setCurrentPage(1);
  };

  const refreshData = () => {
    fetchAppointments();
    toast.success("Appointments data refreshed");
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  return (
    <section className="appointments-page">
      <div className="appointments-container">
        {/* Header */}
        <div className="appointments-header">
          <div className="header-content">
            <div className="header-icon">
              <MdCalendarToday />
            </div>
            <div>
              <h1>Appointments Management</h1>
              <p>Manage and track all patient appointments across the system</p>
            </div>
          </div>
          <div className="header-stats">
            <div className="stat">
              <span className="number">{stats.summary?.total || 0}</span>
              <span className="label">Total</span>
            </div>
            <div className="stat">
              <span className="number">{stats.Scheduled?.count || 0}</span>
              <span className="label">Scheduled</span>
            </div>
            <div className="stat">
              <span className="number">{stats.Confirmed?.count || 0}</span>
              <span className="label">Confirmed</span>
            </div>
            <div className="stat">
              <span className="number">{stats.Completed?.count || 0}</span>
              <span className="label">Completed</span>
            </div>
          </div>
        </div>

        {/* Advanced Filters */}
        <div className="filters-section">
          <div className="filters-left">
            <div className="search-box">
              <MdSearch className="search-icon" />
              <input
                type="text"
                placeholder="Search by patient name, email, phone, appointment ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>
            
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="filter-select"
            >
              <option value="">All Status</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Checked-In">Checked In</option>
              <option value="In-Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
              <option value="No-Show">No Show</option>
              <option value="Rescheduled">Rescheduled</option>
            </select>

            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="filter-select"
            >
              <option value="">All Departments</option>
              <option value="Cardiology">Cardiology</option>
              <option value="Dermatology">Dermatology</option>
              <option value="Neurology">Neurology</option>
              <option value="Orthopedics">Orthopedics</option>
              <option value="Pediatrics">Pediatrics</option>
              <option value="General Medicine">General Medicine</option>
            </select>

            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="filter-select"
            >
              <option value="">All Branches</option>
              {branches.map(branch => (
                <option key={branch._id} value={branch._id}>
                  {branch.name}
                </option>
              ))}
            </select>

            <select
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              className="filter-select"
            >
              <option value="">All Doctors</option>
              {doctors.map(doctor => (
                <option key={doctor._id} value={doctor._id}>
                  Dr. {doctor.firstName} {doctor.lastName}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="date-filter"
            />

            <button onClick={clearFilters} className="clear-filters-btn">
              <MdRefresh />
              Clear
            </button>

            <button onClick={refreshData} className="refresh-btn">
              <MdRefresh />
              Refresh
            </button>
          </div>

          <div className="filters-right">
            <div className="view-toggle">
              <button
                className={`view-btn ${viewMode === 'table' ? 'active' : ''}`}
                onClick={() => setViewMode('table')}
              >
                Table
              </button>
              <button
                className={`view-btn ${viewMode === 'card' ? 'active' : ''}`}
                onClick={() => setViewMode('card')}
              >
                Cards
              </button>
            </div>

            {selectedAppointments.length > 0 && (
              <div className="bulk-actions">
                <select
                  onChange={(e) => handleBulkStatusUpdate(e.target.value)}
                  className="bulk-status-select"
                >
                  <option value="">Bulk Status</option>
                  <option value="Confirmed">Confirm</option>
                  <option value="Cancelled">Cancel</option>
                  <option value="Completed">Complete</option>
                </select>
                <button
                  onClick={handleBulkDelete}
                  className="bulk-delete-btn"
                >
                  <MdDelete />
                  Delete ({selectedAppointments.length})
                </button>
              </div>
            )}
            
            <button
              onClick={exportAppointments}
              className="export-btn"
            >
              <MdDownload />
              Export
            </button>

            {(["Admin", "Receptionist", "BranchManager", "Patient"].includes(user?.role)) && (
            <button onClick={handleAddAppointment} className="add-appointment-btn">
              <MdAdd />
              New Appointment
            </button>
            )}
          </div>
        </div>

        {/* Appointments Content */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading appointments...</p>
          </div>
        ) : (
          <div className="appointments-content">
            {filteredAppointments.length > 0 ? (
              viewMode === 'table' ? (
                <div className="appointments-table-container">
                  <table className="appointments-table">
                    <thead>
                      <tr>
                        <th>
                          <input
                            type="checkbox"
                            checked={selectedAppointments.length === filteredAppointments.length && filteredAppointments.length > 0}
                            onChange={handleSelectAll}
                            className="select-all-checkbox"
                          />
                        </th>
                        <th>Appointment ID</th>
                        <th>Patient</th>
                        <th>Appointment Details</th>
                        <th>Doctor & Department</th>
                        <th>Branch</th>
                        <th>Financial</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAppointments.map((appointment) => (
                        <tr key={appointment._id} className="appointment-row">
                          <td>
                            <input
                              type="checkbox"
                              checked={selectedAppointments.includes(appointment._id)}
                              onChange={() => handleSelectAppointment(appointment._id)}
                              className="appointment-checkbox"
                            />
                          </td>
                          <td>
                            <div className="appointment-id">
                              <strong>{appointment.appointmentNumber}</strong>
                            </div>
                          </td>
                          <td>
                            <div className="patient-info">
                              <div className="patient-avatar">
                                {appointment.patientInfo?.firstName?.charAt(0) || 'P'}{appointment.patientInfo?.lastName?.charAt(0) || 'T'}
                              </div>
                              <div className="patient-details">
                                <strong>{`${appointment.patientInfo?.firstName || ''} ${appointment.patientInfo?.lastName || ''}`}</strong>
                                <small>
                                  <MdEmail /> {appointment.patientInfo?.email || 'No email'}
                                </small>
                                <small>
                                  <MdPhone /> {appointment.patientInfo?.phone || 'No phone'}
                                </small>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="appointment-details">
                              <div className="date-time">
                                <MdDateRange />
                                <strong>{formatDate(appointment.appointmentDetails?.date)}</strong>
                              </div>
                              <div className="time">
                                <MdAccessTime />
                                <span>{appointment.appointmentDetails?.time}</span>
                              </div>
                              <div className="type">
                                <span className="type-tag">{appointment.appointmentDetails?.type}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="doctor-info">
                              <div className="doctor-name">
                                <strong>
                                  Dr. {appointment.doctorInfo?.firstName} {appointment.doctorInfo?.lastName}
                                </strong>
                              </div>
                              <div className="department">
                                <MdLocalHospital />
                                <span>{appointment.appointmentDetails?.department}</span>
                              </div>
                              <div className="specialization">
                                <small>{appointment.doctorInfo?.specialization}</small>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="branch-info">
                              <strong>{appointment.clinicInfo?.branchName}</strong>
                              {appointment.clinicInfo?.roomNumber && (
                                <small>Room: {appointment.clinicInfo.roomNumber}</small>
                              )}
                            </div>
                          </td>
                          <td>
                            <div className="financial-info">
                              <div className="fee">
                                <strong>${appointment.financialInfo?.consultationFee || 0}</strong>
                              </div>
                              <div className="payment-status">
                                <span className={`payment-badge ${appointment.financialInfo?.paymentStatus?.toLowerCase()}`}>
                                  {appointment.financialInfo?.paymentStatus}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td>
                            {getStatusBadge(appointment.status)}
                          </td>
                          <td>
                            <div className="action-buttons">
                              <button
                                className="btn-view"
                                onClick={() => handleViewAppointment(appointment._id)}
                                title="View Details"
                              >
                                <MdVisibility />
                              </button>
                              
                              {getStatusActions(appointment).map((action, index) => (
                                <button
                                  key={index}
                                  className={`btn-action ${action.class}`}
                                  onClick={() => handleStatusUpdate(appointment._id, action.status)}
                                  title={action.label}
                                >
                                  {action.label}
                                </button>
                              ))}
                              
                              <button
                                className="btn-edit"
                                onClick={() => handleEditAppointment(appointment._id)}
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
                </div>
              ) : (
                // Card View
                <div className="appointments-grid">
                  {filteredAppointments.map((appointment) => (
                    <div key={appointment._id} className="appointment-card">
                      <div className="card-header">
                        <div className="appointment-id">
                          {appointment.appointmentNumber}
                        </div>
                        <div className="card-actions">
                          <input
                            type="checkbox"
                            checked={selectedAppointments.includes(appointment._id)}
                            onChange={() => handleSelectAppointment(appointment._id)}
                            className="card-checkbox"
                          />
                          {getStatusBadge(appointment.status)}
                        </div>
                      </div>
                      
                      <div className="card-patient">
                        <div className="patient-avatar">
                          {appointment.patientInfo?.firstName?.charAt(0) || 'P'}{appointment.patientInfo?.lastName?.charAt(0) || 'T'}
                        </div>
                        <div className="patient-info">
                          <h4>{`${appointment.patientInfo?.firstName || ''} ${appointment.patientInfo?.lastName || ''}`}</h4>
                          <p>{appointment.patientInfo?.phone}</p>
                        </div>
                      </div>
                      
                      <div className="card-details">
                        <div className="detail-item">
                          <MdDateRange />
                          <span>{formatDate(appointment.appointmentDetails?.date)}</span>
                        </div>
                        <div className="detail-item">
                          <MdAccessTime />
                          <span>{appointment.appointmentDetails?.time}</span>
                        </div>
                        <div className="detail-item">
                          <MdLocalHospital />
                          <span>{appointment.appointmentDetails?.department}</span>
                        </div>
                        <div className="detail-item">
                          <MdPerson />
                          <span>Dr. {appointment.doctorInfo?.firstName} {appointment.doctorInfo?.lastName}</span>
                        </div>
                      </div>
                      
                      <div className="card-footer">
                        <div className="financial-info">
                          <span className="fee">${appointment.financialInfo?.consultationFee || 0}</span>
                          <span className={`payment-status ${appointment.financialInfo?.paymentStatus?.toLowerCase()}`}>
                            {appointment.financialInfo?.paymentStatus}
                          </span>
                        </div>
                        <div className="card-actions">
                          <button
                            className="btn-view"
                            onClick={() => handleViewAppointment(appointment._id)}
                            title="View Details"
                          >
                            <MdVisibility />
                          </button>
                          <button
                            className="btn-edit"
                            onClick={() => handleEditAppointment(appointment._id)}
                            title="Edit"
                          >
                            <MdEdit />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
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
                <button 
                  className="add-first-btn"
                  onClick={handleAddAppointment}
                >
                  <MdAdd />
                  Schedule First Appointment
                </button>
              </div>
            )}
          </div>
        )}

        {/* Summary and Pagination */}
        {filteredAppointments.length > 0 && (
          <div className="summary-section">
            <div className="summary-left">
              <p>
                Showing <strong>{filteredAppointments.length}</strong> of <strong>{appointments.length}</strong> appointments
                {statusFilter && ` • Status: ${statusFilter}`}
                {departmentFilter && ` • Department: ${departmentFilter}`}
                {branchFilter && ` • Branch: ${branches.find(b => b._id === branchFilter)?.name}`}
              </p>
            </div>
            <div className="summary-right">
              <span className="selected-count">
                {selectedAppointments.length > 0 && `${selectedAppointments.length} selected`}
              </span>
              
              <div className="pagination">
                <button 
                  className="pagination-btn"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => prev - 1)}
                >
                  Previous
                </button>
                <span className="page-info">Page {currentPage}</span>
                <button 
                  className="pagination-btn"
                  onClick={() => setCurrentPage(prev => prev + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Appointments;