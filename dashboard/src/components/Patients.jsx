import React, { useState, useEffect, useContext } from "react";
import { Context } from "../main";
import { Navigate, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { 
  MdPerson,
  MdSearch,
  MdAdd,
  MdEdit,
  MdDelete,
  MdEmail,
  MdPhone,
  MdCake,
  MdCalendarToday, // Added missing import
  MdVisibility,
  MdMoreVert,
  MdFilterList,
  MdDownload,
  MdPrint
} from "react-icons/md";
import "../styles/Patients.css";

const Patients = () => {
  const [patients, setPatients] = useState([]);
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedPatients, setSelectedPatients] = useState([]);
  const [filterGender, setFilterGender] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");
  const { isAuthenticated, user } = useContext(Context);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPatients();
  }, []);

  useEffect(() => {
    let filtered = patients;
    
    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(patient =>
        `${patient.firstName || ''} ${patient.lastName || ''}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (patient.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (patient.phone || '').includes(searchTerm) ||
        (patient.nic || '').includes(searchTerm)
      );
    }
    
    // Gender filter
    if (filterGender) {
      filtered = filtered.filter(patient => patient.gender === filterGender);
    }
    
    // Sort patients
    filtered = sortPatients(filtered, sortBy, sortOrder);
    
    setFilteredPatients(filtered);
  }, [searchTerm, patients, filterGender, sortBy, sortOrder]);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      console.log("Current user role:", user?.role);
      console.log("Current user clinic:", user?.clinicId);
      
      const { data } = await axios.get(
        "http://localhost:4000/api/v1/user/patients",
        { withCredentials: true }
      );
      setPatients(data.patients || []);
      setFilteredPatients(data.patients || []);
    } catch (error) {
      console.error("Failed to fetch patients:", error);
      console.error("Error details:", error.response?.data);
      toast.error("Failed to fetch patients");
      setPatients([]);
      setFilteredPatients([]);
    } finally {
      setLoading(false);
    }
  };

  const sortPatients = (patientsList, sortBy, order) => {
    return [...patientsList].sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case "name":
          aValue = `${a.firstName} ${a.lastName}`.toLowerCase();
          bValue = `${b.firstName} ${b.lastName}`.toLowerCase();
          break;
        case "email":
          aValue = a.email?.toLowerCase() || '';
          bValue = b.email?.toLowerCase() || '';
          break;
        case "dob":
          aValue = new Date(a.dob || 0);
          bValue = new Date(b.dob || 0);
          break;
        case "created":
          aValue = new Date(a.createdAt || 0);
          bValue = new Date(b.createdAt || 0);
          break;
        default:
          aValue = a[sortBy] || '';
          bValue = b[sortBy] || '';
      }
      
      if (order === "asc") {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });
  };

  const handleDeletePatient = async (patientId) => {
    if (!window.confirm("Are you sure you want to delete this patient?")) {
      return;
    }

    try {
      await axios.delete(
        `http://localhost:4000/api/v1/user/patient/${patientId}`,
        { withCredentials: true }
      );
      
      setPatients(prev => prev.filter(patient => patient._id !== patientId));
      setFilteredPatients(prev => prev.filter(patient => patient._id !== patientId));
      
      toast.success("Patient deleted successfully");
    } catch (error) {
      console.error("Failed to delete patient:", error);
      toast.error("Failed to delete patient");
    }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${selectedPatients.length} patients?`)) {
      return;
    }

    try {
      await Promise.all(
        selectedPatients.map(patientId =>
          axios.delete(`http://localhost:4000/api/v1/user/patient/${patientId}`, {
            withCredentials: true
          })
        )
      );
      
      setPatients(prev => prev.filter(patient => !selectedPatients.includes(patient._id)));
      setFilteredPatients(prev => prev.filter(patient => !selectedPatients.includes(patient._id)));
      setSelectedPatients([]);
      
      toast.success(`${selectedPatients.length} patients deleted successfully`);
    } catch (error) {
      console.error("Failed to delete patients:", error);
      toast.error("Failed to delete patients");
    }
  };

  const handleAddAppointment = (patientId) => {
    navigate(`/appointment/addnew?patientId=${patientId}`);
  };

  const handleEditPatient = (patientId) => {
    navigate(`/patient/update/${patientId}`);
  };

  const handleViewDetails = (patientId) => {
    navigate(`/patients/${patientId}`);
  };

  const handleSelectPatient = (patientId) => {
    setSelectedPatients(prev =>
      prev.includes(patientId)
        ? prev.filter(id => id !== patientId)
        : [...prev, patientId]
    );
  };

  const handleSelectAll = () => {
    setSelectedPatients(
      selectedPatients.length === filteredPatients.length
        ? []
        : filteredPatients.map(patient => patient._id)
    );
  };

  const exportPatients = () => {
    const dataToExport = filteredPatients.map(patient => ({
      "First Name": patient.firstName,
      "Last Name": patient.lastName,
      "Email": patient.email,
      "Phone": patient.phone,
      "NIC": patient.nic,
      "Date of Birth": formatDate(patient.dob),
      "Gender": patient.gender,
      "Blood Group": patient.bloodGroup || "Not set",
      "Address": patient.address || "Not provided"
    }));

    const csv = convertToCSV(dataToExport);
    downloadCSV(csv, "patients.csv");
    toast.success("Patients data exported successfully");
  };

  const convertToCSV = (data) => {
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

  const formatAge = (dob) => {
    if (!dob) return 'N/A';
    try {
      const birthDate = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      
      return `${age} years`;
    } catch (error) {
      return 'N/A';
    }
  };

  const getPatientStatus = (patient) => {
    // You can implement logic based on last visit, appointments, etc.
    return "Active"; // Default status
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  return (
    <section className="patients-page">
      <div className="patients-container">
        {/* Header */}
        <div className="patients-header">
          <div className="header-content">
            <div className="header-icon">
              <MdPerson />
            </div>
            <div>
              <h1>Patients Management</h1>
              <p>Manage all patient records and information</p>
            </div>
          </div>
          <div className="header-stats">
            <div className="stat">
              <span className="number">{patients.length}</span>
              <span className="label">Total Patients</span>
            </div>
            <div className="stat">
              <span className="number">
                {patients.filter(p => p.gender === "Male").length}
              </span>
              <span className="label">Male</span>
            </div>
            <div className="stat">
              <span className="number">
                {patients.filter(p => p.gender === "Female").length}
              </span>
              <span className="label">Female</span>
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
                placeholder="Search patients by name, email, phone, or NIC..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>
            
            <select
              value={filterGender}
              onChange={(e) => setFilterGender(e.target.value)}
              className="filter-select"
            >
              <option value="">All Genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="filter-select"
            >
              <option value="name">Sort by Name</option>
              <option value="email">Sort by Email</option>
              <option value="dob">Sort by Date of Birth</option>
              <option value="created">Sort by Created Date</option>
            </select>

            <button
              onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
              className="sort-order-btn"
            >
              {sortOrder === "asc" ? "↑" : "↓"}
            </button>
          </div>

          <div className="filters-right">
            {selectedPatients.length > 0 && (
              <button
                onClick={handleBulkDelete}
                className="bulk-delete-btn"
              >
                <MdDelete />
                Delete Selected ({selectedPatients.length})
              </button>
            )}
            
            <button
              onClick={exportPatients}
              className="export-btn"
            >
              <MdDownload />
              Export
            </button>

            <Link to="/patient/addnew" className="add-patient-btn">
              <MdAdd />
              Add New Patient
            </Link>
          </div>
        </div>

        {/* Patients Table */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading patients...</p>
          </div>
        ) : (
          <div className="patients-content">
            {filteredPatients.length > 0 ? (
              <div className="patients-table-container">
                <table className="patients-table">
                  <thead>
                    <tr>
                      <th>
                        <input
                          type="checkbox"
                          checked={selectedPatients.length === filteredPatients.length && filteredPatients.length > 0}
                          onChange={handleSelectAll}
                          className="select-all-checkbox"
                        />
                      </th>
                      <th>Patient</th>
                      <th>Contact</th>
                      <th>Age & DOB</th>
                      <th>Gender</th>
                      <th>Blood Group</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPatients.map((patient) => (
                      <tr key={patient._id} className="patient-row">
                        <td>
                          <input
                            type="checkbox"
                            checked={selectedPatients.includes(patient._id)}
                            onChange={() => handleSelectPatient(patient._id)}
                            className="patient-checkbox"
                          />
                        </td>
                        <td>
                          <div className="patient-info">
                            <div className="patient-avatar">
                              {patient.firstName?.charAt(0) || 'P'}{patient.lastName?.charAt(0) || 'T'}
                            </div>
                            <div className="patient-details">
                              <strong>{`${patient.firstName || ''} ${patient.lastName || ''}`}</strong>
                              <small>NIC: {patient.nic || 'N/A'}</small>
                              {patient.address && (
                                <small className="patient-address">
                                  {patient.address.length > 30 
                                    ? `${patient.address.substring(0, 30)}...` 
                                    : patient.address
                                  }
                                </small>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="contact-info">
                            <div className="contact-item">
                              <MdEmail className="contact-icon" />
                              <span>{patient.email || 'No email'}</span>
                            </div>
                            <div className="contact-item">
                              <MdPhone className="contact-icon" />
                              <span>{patient.phone || 'No phone'}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="date-info">
                            <div className="age-display">
                              <strong>{formatAge(patient.dob)}</strong>
                            </div>
                            <div className="dob-display">
                              <MdCake className="date-icon" />
                              <span>{formatDate(patient.dob)}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`gender-tag gender-${patient.gender?.toLowerCase()}`}>
                            {patient.gender || 'Not specified'}
                          </span>
                        </td>
                        <td>
                          <span className={`blood-group ${patient.bloodGroup ? 'has-group' : 'no-group'}`}>
                            {patient.bloodGroup || 'Not set'}
                          </span>
                        </td>
                        <td>
                          <span className="status-badge active">
                            {getPatientStatus(patient)}
                          </span>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button
                              className="btn-view"
                              onClick={() => handleViewDetails(patient._id)}
                              title="View Details"
                            >
                              <MdVisibility />
                            </button>
                            <button
                              className="btn-appointment"
                              onClick={() => handleAddAppointment(patient._id)}
                              title="Add Appointment"
                            >
                              <MdCalendarToday />
                            </button>
                            <button
                              className="btn-edit"
                              onClick={() => handleEditPatient(patient._id)}
                              title="Edit Patient"
                            >
                              <MdEdit />
                            </button>
                            <button
                              className="btn-delete"
                              onClick={() => handleDeletePatient(patient._id)}
                              title="Delete Patient"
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
              <div className="empty-state">
                <MdPerson className="empty-icon" />
                <h3>No Patients Found</h3>
                <p>
                  {patients.length === 0 
                    ? "No patients are currently registered. Start by adding your first patient."
                    : "No patients match your search criteria. Try adjusting your filters."
                  }
                </p>
                <Link to="/patient/addnew" className="add-first-btn">
                  <MdAdd />
                  Register First Patient
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Summary and Pagination */}
        {filteredPatients.length > 0 && (
          <div className="summary-section">
            <div className="summary-left">
              <p>
                Showing <strong>{filteredPatients.length}</strong> of <strong>{patients.length}</strong> patients
                {filterGender && ` • Gender: ${filterGender}`}
                {searchTerm && ` • Search: "${searchTerm}"`}
              </p>
            </div>
            <div className="summary-right">
              <span className="selected-count">
                {selectedPatients.length > 0 && `${selectedPatients.length} selected`}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Patients;