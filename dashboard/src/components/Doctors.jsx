import React, { useContext, useEffect, useState } from "react";
import { Context } from "../main";
import { Navigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { 
  MdMedicalServices,
  MdEmail,
  MdPhone,
  MdCake,
  MdBadge,
  MdMale,
  MdFemale,
  MdSearch
} from "react-icons/md";
import "../styles/Doctors.css";

const Doctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [filteredDoctors, setFilteredDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [loading, setLoading] = useState(true);
  
  const { isAuthenticated, user } = useContext(Context);

  useEffect(() => {
// In Doctors.jsx - Update the fetchDoctors function
const fetchDoctors = async () => {
  try {
    setLoading(true);
    const { data } = await axios.get(
      "http://localhost:4000/api/v1/user/doctors",
      { withCredentials: true }
    );
    setDoctors(data.doctors || []);
    setFilteredDoctors(data.doctors || []);
  } catch (error) {
    console.error("Failed to fetch doctors:", error);
    
    // Provide more specific error messages
    if (error.response?.status === 500) {
      toast.error("Server error while fetching doctors");
    } else if (error.response?.status === 401) {
      toast.error("Please login again");
    } else {
      toast.error(error.response?.data?.message || "Failed to fetch doctors");
    }
    
    setDoctors([]);
    setFilteredDoctors([]);
  } finally {
    setLoading(false);
  }
};
    
    if (isAuthenticated) {
      fetchDoctors();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let filtered = doctors;
    
    if (searchTerm) {
      filtered = filtered.filter(doctor =>
        `${doctor.firstName} ${doctor.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doctor.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (doctor.doctorDepartment && doctor.doctorDepartment.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    if (departmentFilter) {
      filtered = filtered.filter(doctor =>
        doctor.doctorDepartment === departmentFilter
      );
    }
    
    setFilteredDoctors(filtered);
  }, [searchTerm, departmentFilter, doctors]);

  const departments = [...new Set(doctors.map(doctor => doctor.doctorDepartment).filter(Boolean))];

  const getDepartmentColor = (department) => {
    const colors = {
      'Pediatrics': '#4CAF50',
      'Orthopedics': '#2196F3',
      'Cardiology': '#F44336',
      'Neurology': '#9C27B0',
      'Oncology': '#FF9800',
      'Radiology': '#607D8B',
      'Physical Therapy': '#795548',
      'Dermatology': '#E91E63',
      'ENT': '#00BCD4',
      'General Surgery': '#3F51B5',
      'Internal Medicine': '#FF5722',
      'Emergency Medicine': '#795548'
    };
    return colors[department] || '#666';
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  return (
    <section className="clinic-doctors-page">
      <div className="doctors-container">
        {/* Header */}
        <div className="doctors-header">
          <div className="header-content">
            <div className="header-icon">
              <MdMedicalServices />
            </div>
            <div>
              <h1>Medical Team</h1>
              <p>Manage and view all registered doctors in the clinic</p>
            </div>
          </div>
          <div className="header-stats">
            <div className="stat">
              <span className="number">{doctors.length}</span>
              <span className="label">Total Doctors</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="filters-section">
          <div className="search-box">
            <MdSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search doctors by name, email, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="department-filter"
          >
            <option value="">All Departments</option>
            {departments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>

        {/* Doctors Grid */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading doctors...</p>
          </div>
        ) : (
          <div className="doctors-grid">
            {filteredDoctors.length > 0 ? (
              filteredDoctors.map((doctor) => (
                <div key={doctor._id} className="doctor-card">
                  <div className="card-header">
                    <div className="doctor-avatar">
                      {doctor.docAvatar && doctor.docAvatar.url ? (
                        <img 
                          src={doctor.docAvatar.url} 
                          alt={`${doctor.firstName} ${doctor.lastName}`}
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className="avatar-fallback">
                        {doctor.firstName?.charAt(0)}{doctor.lastName?.charAt(0)}
                      </div>
                    </div>
                    <div className="doctor-basic-info">
                      <h3>Dr. {doctor.firstName} {doctor.lastName}</h3>
                      {doctor.doctorDepartment && (
                        <span 
                          className="department-badge"
                          style={{ backgroundColor: getDepartmentColor(doctor.doctorDepartment) }}
                        >
                          {doctor.doctorDepartment}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="card-body">
                    <div className="info-item">
                      <MdEmail className="info-icon" />
                      <div>
                        <label>Email</label>
                        <span>{doctor.email}</span>
                      </div>
                    </div>

                    <div className="info-item">
                      <MdPhone className="info-icon" />
                      <div>
                        <label>Phone</label>
                        <span>{doctor.phone}</span>
                      </div>
                    </div>

                    <div className="info-item">
                      <MdCake className="info-icon" />
                      <div>
                        <label>Date of Birth</label>
                        <span>{doctor.dob ? new Date(doctor.dob).toLocaleDateString() : 'N/A'}</span>
                      </div>
                    </div>

                    <div className="info-item">
                      <MdBadge className="info-icon" />
                      <div>
                        <label>CNIC</label>
                        <span>{doctor.nic}</span>
                      </div>
                    </div>

                    <div className="info-item">
                      {doctor.gender === 'Male' ? <MdMale className="info-icon" /> : <MdFemale className="info-icon" />}
                      <div>
                        <label>Gender</label>
                        <span className={`gender-badge ${doctor.gender?.toLowerCase()}`}>
                          {doctor.gender}
                        </span>
                      </div>
                    </div>

                    {doctor.specialization && (
                      <div className="info-item">
                        <MdMedicalServices className="info-icon" />
                        <div>
                          <label>Specialization</label>
                          <span>{doctor.specialization}</span>
                        </div>
                      </div>
                    )}

                    {doctor.experience > 0 && (
                      <div className="info-item">
                        <div>
                          <label>Experience</label>
                          <span>{doctor.experience} years</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="card-footer">
                    <div className="doctor-status">
                      <div className={`status-indicator ${doctor.isActive ? 'active' : 'inactive'}`}></div>
                      <span>{doctor.isActive ? 'Active' : 'Inactive'}</span>
                    </div>
                    <button className="view-profile-btn">
                      View Profile
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <MdMedicalServices className="empty-icon" />
                <h3>No Doctors Found</h3>
                <p>
                  {doctors.length === 0 
                    ? "No doctors are currently registered in the system."
                    : "No doctors match your search criteria."
                  }
                </p>
                {(user?.role === "Admin" || user?.role === "SuperAdmin") && (
                  <button 
                    className="add-first-doctor-btn"
                    onClick={() => window.location.href = '/doctor/addnew'}
                  >
                    Add First Doctor
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Summary */}
        {filteredDoctors.length > 0 && (
          <div className="summary-section">
            <p>
              Showing <strong>{filteredDoctors.length}</strong> of <strong>{doctors.length}</strong> doctors
              {departmentFilter && ` in ${departmentFilter}`}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default Doctors;