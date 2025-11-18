import React, { useContext, useEffect, useState } from "react";
import { Context } from "../main";
import { Navigate, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { 
  MdBusiness,
  MdAdd,
  MdEdit,
  MdDelete,
  MdLocationOn,
  MdPhone,
  MdEmail,
  MdPeople,
  MdAccessTime,
  MdSettings
} from "react-icons/md";

const Clinics = () => {
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  
  const { isAuthenticated } = useContext(Context);
  const navigate = useNavigate();

  useEffect(() => {
    fetchUser();
    fetchClinics();
  }, []);

  const fetchUser = async () => {
    try {
      const response = await axios.get(
        "http://localhost:4000/api/v1/user/admin/me",
        { withCredentials: true }
      );
      setUser(response.data.user);
    } catch (error) {
      console.error("Failed to fetch user:", error);
    }
  };

  const fetchClinics = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(
        "http://localhost:4000/api/v1/clinic/getall",
        { withCredentials: true }
      );
      setClinics(data.clinics || []);
    } catch (error) {
      console.error("Failed to fetch clinics:", error);
      
      if (error.response?.status === 404) {
        toast.error("Clinics feature not available for your role");
      } else if (error.response?.status === 403) {
        toast.error("You don't have permission to access clinics");
      } else {
        toast.error("Failed to fetch clinics");
      }
      
      setClinics([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClinic = async (clinicId) => {
    if (!window.confirm("Are you sure you want to delete this clinic? This action cannot be undone.")) {
      return;
    }

    try {
      await axios.delete(
        `http://localhost:4000/api/v1/clinic/${clinicId}`,
        { withCredentials: true }
      );
      
      setClinics(prev => prev.filter(clinic => clinic._id !== clinicId));
      toast.success("Clinic deleted successfully");
    } catch (error) {
      const errorMessage = error.response?.data?.message || "Failed to delete clinic";
      toast.error(errorMessage);
    }
  };

  const handleEditClinic = (clinicId) => {
    navigate(`/clinic/update/${clinicId}`);
  };

  const handleAddClinic = () => {
    navigate("/clinic/addnew");
  };

  const handleViewDetails = (clinicId) => {
    navigate(`/clinic/${clinicId}`);
  };

  const formatOperatingHours = (clinic) => {
    if (!clinic.operatingHours) return "Not set";
    return `${clinic.operatingHours.openingTime} - ${clinic.operatingHours.closingTime}`;
  };

  const formatWorkingDays = (clinic) => {
    if (!clinic.operatingHours?.workingDays) return "Not set";
    return clinic.operatingHours.workingDays.join(", ");
  };

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  // Only SuperAdmin can access clinics management
  if (user?.role !== "SuperAdmin") {
    return <Navigate to="/" />;
  }

  return (
    <section className="clinic-management-page">
      <div className="clinics-container">
        {/* Header */}
        <div className="clinics-header">
          <div className="header-content">
            <div className="header-icon">
              <MdBusiness />
            </div>
            <div>
              <h1>Clinics Management</h1>
              <p>Manage all clinic locations and their settings</p>
            </div>
          </div>
          <div className="header-stats">
            <div className="stat">
              <span className="number">{clinics.length}</span>
              <span className="label">Total Clinics</span>
            </div>
            <div className="stat">
              <span className="number">
                {clinics.filter(clinic => clinic.isActive).length}
              </span>
              <span className="label">Active</span>
            </div>
          </div>
          <button className="add-clinic-btn" onClick={handleAddClinic}>
            <MdAdd />
            Add New Clinic
          </button>
        </div>

        {/* Clinics Grid */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading clinics...</p>
          </div>
        ) : (
          <div className="clinics-grid">
            {clinics.length > 0 ? (
              clinics.map((clinic) => (
                <div key={clinic._id} className="clinic-card">
                  <div className="card-header">
                    <div className="clinic-avatar">
                      <MdBusiness />
                    </div>
                    <div className="clinic-basic-info">
                      <h3>{clinic.name}</h3>
                      <span className="clinic-code">{clinic.code}</span>
                      <div className="clinic-meta">
                        <span className={`status-badge ${clinic.isActive ? 'active' : 'inactive'}`}>
                          {clinic.isActive ? 'Active' : 'Inactive'}
                        </span>
                        {clinic.createdBy && (
                          <span className="created-by">
                            Created by: {clinic.createdBy.firstName} {clinic.createdBy.lastName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="card-body">
                    <div className="info-item">
                      <MdLocationOn className="info-icon" />
                      <div>
                        <label>Address</label>
                        <span>
                          {clinic.address?.street}, {clinic.address?.city}, {clinic.address?.state}
                          {clinic.address?.zipCode && `, ${clinic.address.zipCode}`}
                        </span>
                      </div>
                    </div>

                    <div className="info-item">
                      <MdPhone className="info-icon" />
                      <div>
                        <label>Phone</label>
                        <span>{clinic.contact?.phone || 'Not provided'}</span>
                      </div>
                    </div>

                    <div className="info-item">
                      <MdEmail className="info-icon" />
                      <div>
                        <label>Email</label>
                        <span>{clinic.contact?.email || 'Not provided'}</span>
                      </div>
                    </div>

                    <div className="info-item">
                      <MdAccessTime className="info-icon" />
                      <div>
                        <label>Operating Hours</label>
                        <span>{formatOperatingHours(clinic)}</span>
                      </div>
                    </div>

                    <div className="info-item">
                      <MdPeople className="info-icon" />
                      <div>
                        <label>Working Days</label>
                        <span>{formatWorkingDays(clinic)}</span>
                      </div>
                    </div>

                    {clinic.departments && clinic.departments.length > 0 && (
                      <div className="departments-section">
                        <label>Departments</label>
                        <div className="departments-list">
                          {clinic.departments.slice(0, 3).map((department, index) => (
                            <span key={index} className="department-tag">
                              {department}
                            </span>
                          ))}
                          {clinic.departments.length > 3 && (
                            <span className="department-more">
                              +{clinic.departments.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {clinic.facilities && clinic.facilities.length > 0 && (
                      <div className="facilities-section">
                        <label>Facilities</label>
                        <div className="facilities-list">
                          {clinic.facilities.slice(0, 3).map((facility, index) => (
                            <span key={index} className="facility-tag">
                              {facility}
                            </span>
                          ))}
                          {clinic.facilities.length > 3 && (
                            <span className="facility-more">
                              +{clinic.facilities.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {clinic.settings && (
                      <div className="settings-section">
                        <label>Settings</label>
                        <div className="settings-list">
                          <div className="setting-item">
                            <span>Appointment Duration:</span>
                            <span>{clinic.settings.appointmentDuration} min</span>
                          </div>
                          <div className="setting-item">
                            <span>Max Appointments/Day:</span>
                            <span>{clinic.settings.maxAppointmentsPerDay}</span>
                          </div>
                          <div className="setting-item">
                            <span>Online Booking:</span>
                            <span className={clinic.settings.allowOnlineBooking ? 'enabled' : 'disabled'}>
                              {clinic.settings.allowOnlineBooking ? 'Enabled' : 'Disabled'}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="card-footer">
                    <div className="action-buttons">
                      <button 
                        className="btn-view"
                        onClick={() => handleViewDetails(clinic._id)}
                        title="View Details"
                      >
                        View Details
                      </button>
                      <button 
                        className="btn-edit"
                        onClick={() => handleEditClinic(clinic._id)}
                        title="Edit Clinic"
                      >
                        <MdEdit />
                      </button>
                      <button 
                        className="btn-delete"
                        onClick={() => handleDeleteClinic(clinic._id)}
                        title="Delete Clinic"
                      >
                        <MdDelete />
                      </button>
                    </div>
                    <div className="clinic-stats">
                      <div className="stat-item">
                        <span className="stat-number">
                          {clinic.branchesCount || 0}
                        </span>
                        <span className="stat-label">Branches</span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-number">
                          {clinic.doctorsCount || 0}
                        </span>
                        <span className="stat-label">Doctors</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <MdBusiness className="empty-icon" />
                <h3>No Clinics Found</h3>
                <p>No clinics are currently registered in the system.</p>
                <button 
                  className="add-first-clinic-btn"
                  onClick={handleAddClinic}
                >
                  <MdAdd />
                  Add First Clinic
                </button>
              </div>
            )}
          </div>
        )}

        {/* Summary Section */}
        {clinics.length > 0 && (
          <div className="summary-section">
            <div className="summary-content">
              <div className="summary-item">
                <span className="label">Total Clinics:</span>
                <span className="value">{clinics.length}</span>
              </div>
              <div className="summary-item">
                <span className="label">Active Clinics:</span>
                <span className="value">
                  {clinics.filter(clinic => clinic.isActive).length}
                </span>
              </div>
              <div className="summary-item">
                <span className="label">Inactive Clinics:</span>
                <span className="value">
                  {clinics.filter(clinic => !clinic.isActive).length}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Clinics;