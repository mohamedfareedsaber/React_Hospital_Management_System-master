import React, { useContext, useEffect, useState } from "react";
import { Context } from "../main";
import { Navigate, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { 
  MdAccountBalance,
  MdAdd,
  MdEdit,
  MdDelete,
  MdLocationOn,
  MdPhone,
  MdEmail,
  MdPeople,
  MdAccessTime,
  MdBusiness
} from "react-icons/md";
import "../styles/Branches.css"; // Add this import
const Branches = () => {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  
  const { isAuthenticated, user } = useContext(Context);
  const navigate = useNavigate();

  useEffect(() => {
    fetchBranches();
  }, []);

  const fetchBranches = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(
        "http://localhost:4000/api/v1/branch/getall",
        { withCredentials: true }
      );
      setBranches(data.branches || []);
    } catch (error) {
      console.error("Failed to fetch branches:", error);
      toast.error("Failed to fetch branches");
      setBranches([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBranch = async (branchId) => {
    if (!window.confirm("Are you sure you want to delete this branch? This action cannot be undone.")) {
      return;
    }

    try {
      setDeletingId(branchId);
      await axios.delete(
        `http://localhost:4000/api/v1/branch/${branchId}`,
        { withCredentials: true }
      );
      
      setBranches(prev => prev.filter(branch => branch._id !== branchId));
      toast.success("Branch deleted successfully");
    } catch (error) {
      console.error("Delete branch error:", error);
      const errorMessage = error.response?.data?.message || "Failed to delete branch";
      toast.error(errorMessage);
    } finally {
      setDeletingId(null);
    }
  };

  const handleEditBranch = (branchId) => {
    navigate(`/branches/edit/${branchId}`);
  };

  const handleAddBranch = () => {
    navigate("/branches/add");
  };

  const handleViewDetails = (branchId) => {
    navigate(`/branches/${branchId}`);
  };

  const getWorkingDays = (operatingHours) => {
    if (!operatingHours?.workingDays || operatingHours.workingDays.length === 0) {
      return "Not set";
    }
    return operatingHours.workingDays.join(", ");
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  // Only SuperAdmin can manage branches
  if (user?.role !== "SuperAdmin") {
    return <Navigate to="/" replace />;
  }

  return (
    <section className="branches-page">
      <div className="branches-container">
        {/* Header */}
        <div className="branches-header">
          <div className="header-content">
            <div className="header-icon">
              <MdBusiness />
            </div>
            <div>
              <h1>Branches Management</h1>
              <p>Manage all branch locations and their operations</p>
            </div>
          </div>
          <button 
            className="add-branch-btn"
            onClick={handleAddBranch}
          >
            <MdAdd />
            Add New Branch
          </button>
        </div>

        {/* Branches Grid */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading branches...</p>
          </div>
        ) : (
          <div className="branches-content">
            {branches.length > 0 ? (
              <div className="branches-grid">
                {branches.map((branch) => (
                  <div key={branch._id} className="branch-card">
                    <div className="card-header">
                      <div className="branch-avatar">
                        <MdAccountBalance />
                      </div>
                      <div className="branch-title">
                        <h3>{branch.name}</h3>
                        <div className="branch-meta">
                          <span className="branch-code">{branch.code}</span>
                          {branch.clinicId && (
                            <span className="clinic-name">• {branch.clinicId.name}</span>
                          )}
                        </div>
                      </div>
                      <div className={`status-badge ${branch.isActive ? 'active' : 'inactive'}`}>
                        {branch.isActive ? 'Active' : 'Inactive'}
                      </div>
                    </div>

                    <div className="card-body">
                      {/* Address Information */}
                      <div className="info-section">
                        <div className="info-item">
                          <MdLocationOn className="info-icon" />
                          <div className="info-content">
                            <span className="info-label">Address</span>
                            <span className="info-value">
                              {branch.address?.street}, {branch.address?.city}, {branch.address?.state}
                            </span>
                          </div>
                        </div>

                        <div className="info-item">
                          <MdPhone className="info-icon" />
                          <div className="info-content">
                            <span className="info-label">Phone</span>
                            <span className="info-value">{branch.contact?.phone || 'Not set'}</span>
                          </div>
                        </div>

                        <div className="info-item">
                          <MdEmail className="info-icon" />
                          <div className="info-content">
                            <span className="info-label">Email</span>
                            <span className="info-value">{branch.contact?.email || 'Not set'}</span>
                          </div>
                        </div>

                        <div className="info-item">
                          <MdAccessTime className="info-icon" />
                          <div className="info-content">
                            <span className="info-label">Hours</span>
                            <span className="info-value">
                              {branch.operatingHours?.openingTime || 'N/A'} - {branch.operatingHours?.closingTime || 'N/A'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Facilities & Departments */}
                      {(branch.facilities?.length > 0 || branch.departments?.length > 0) && (
                        <div className="features-section">
                          {branch.departments?.length > 0 && (
                            <div className="feature-tags">
                              <span className="feature-label">Departments:</span>
                              <div className="tags">
                                {branch.departments.slice(0, 3).map((dept, index) => (
                                  <span key={index} className="tag">{dept}</span>
                                ))}
                                {branch.departments.length > 3 && (
                                  <span className="tag-more">+{branch.departments.length - 3} more</span>
                                )}
                              </div>
                            </div>
                          )}
                          
                          {branch.facilities?.length > 0 && (
                            <div className="feature-tags">
                              <span className="feature-label">Facilities:</span>
                              <div className="tags">
                                {branch.facilities.slice(0, 2).map((facility, index) => (
                                  <span key={index} className="tag">{facility}</span>
                                ))}
                                {branch.facilities.length > 2 && (
                                  <span className="tag-more">+{branch.facilities.length - 2} more</span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Statistics */}
                      <div className="stats-section">
                        <div className="stat-item">
                          <span className="stat-number">{branch.stats?.totalDoctors || 0}</span>
                          <span className="stat-label">Doctors</span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-number">{branch.stats?.totalAppointments || 0}</span>
                          <span className="stat-label">Appointments</span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-number">{branch.stats?.totalPatients || 0}</span>
                          <span className="stat-label">Patients</span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-number">{formatCurrency(branch.stats?.monthlyRevenue)}</span>
                          <span className="stat-label">Revenue</span>
                        </div>
                      </div>
                    </div>

                    <div className="card-footer">
                      <button 
                        className="btn-view-details"
                        onClick={() => handleViewDetails(branch._id)}
                      >
                        View Details
                      </button>
                      <div className="action-buttons">
                        <button 
                          className="btn-edit" 
                          onClick={() => handleEditBranch(branch._id)}
                          title="Edit Branch"
                        >
                          <MdEdit />
                        </button>
                        <button 
                          className={`btn-delete ${deletingId === branch._id ? 'deleting' : ''}`}
                          onClick={() => handleDeleteBranch(branch._id)}
                          disabled={deletingId === branch._id}
                          title="Delete Branch"
                        >
                          {deletingId === branch._id ? (
                            <div className="mini-spinner"></div>
                          ) : (
                            <MdDelete />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <MdBusiness className="empty-icon" />
                <h3>No Branches Found</h3>
                <p>No branches are currently registered in the system. Start by adding your first branch.</p>
                <button 
                  className="add-first-branch-btn"
                  onClick={handleAddBranch}
                >
                  <MdAdd />
                  Add First Branch
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default Branches;