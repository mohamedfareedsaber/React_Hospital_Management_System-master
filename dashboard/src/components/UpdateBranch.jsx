import React, { useContext, useState, useEffect } from "react";
import { Context } from "../main";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import { 
  MdAccountBalance,
  MdLocationOn,
  MdPhone,
  MdEmail,
  MdAccessTime,
  MdBusiness,
  MdUpdate
} from "react-icons/md";

const UpdateBranch = () => {
  const { isAuthenticated, user } = useContext(Context);
  const { id } = useParams();
  const [branch, setBranch] = useState(null);
  const [clinics, setClinics] = useState([]);
  const [managers, setManagers] = useState([]);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    clinicId: "",
    address: {
      street: "",
      city: "",
      state: "",
      zipCode: "",
      country: "Pakistan",
      coordinates: {
        lat: "",
        lng: ""
      }
    },
    contact: {
      phone: "",
      email: "",
      emergencyContact: ""
    },
    operatingHours: {
      openingTime: "08:00",
      closingTime: "20:00",
      workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    },
    facilities: [],
    departments: [],
    managerId: "",
    isActive: true,
    settings: {
      appointmentDuration: 30,
      maxAppointmentsPerDay: 50,
      allowOnlineBooking: true,
      advanceBookingDays: 30,
      minTimeBetweenAppointments: 10
    }
  });
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const [newFacility, setNewFacility] = useState("");
  const [newDepartment, setNewDepartment] = useState("");

  const navigate = useNavigate();

  const departmentsOptions = [
    "Cardiology", "Neurology", "Orthopedics", "Pediatrics", "Dermatology",
    "Ophthalmology", "Dentistry", "Psychiatry", "Radiology", "Emergency",
    "General Surgery", "Internal Medicine", "Gynecology", "Urology"
  ];

  const facilitiesOptions = [
    "Emergency Care", "Pharmacy", "Laboratory", "Radiology", "ICU",
    "Operation Theaters", "Ambulance", "Cafeteria", "Parking", "WiFi",
    "Pharmacy", "Blood Bank", "Physical Therapy"
  ];

  useEffect(() => {
    fetchClinics();
    fetchBranch();
  }, [id]);

  useEffect(() => {
    if (formData.clinicId) {
      fetchManagers();
    }
  }, [formData.clinicId]);

  const fetchClinics = async () => {
    try {
      const response = await axios.get(
        "http://localhost:4000/api/v1/clinic/getall",
        { withCredentials: true }
      );
      setClinics(response.data.clinics || []);
    } catch (error) {
      console.error("Failed to fetch clinics:", error);
    }
  };

  const fetchBranch = async () => {
    try {
      setFetchLoading(true);
      const response = await axios.get(
        `http://localhost:4000/api/v1/branch/${id}`,
        { withCredentials: true }
      );
      const branchData = response.data.branch;
      setBranch(branchData);
      setFormData({
        name: branchData.name,
        code: branchData.code,
        clinicId: branchData.clinicId._id,
        address: branchData.address,
        contact: branchData.contact,
        operatingHours: branchData.operatingHours,
        facilities: branchData.facilities || [],
        departments: branchData.departments || [],
        managerId: branchData.manager?._id || "",
        isActive: branchData.isActive,
        settings: branchData.settings
      });
    } catch (error) {
      console.error("Failed to fetch branch:", error);
      toast.error("Failed to load branch details");
    } finally {
      setFetchLoading(false);
    }
  };

  const fetchManagers = async () => {
    try {
      const response = await axios.get(
        `http://localhost:4000/api/v1/user/admins?clinicId=${formData.clinicId}`,
        { withCredentials: true }
      );
      setManagers(response.data.admins || []);
    } catch (error) {
      console.error("Failed to fetch managers:", error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      if (child.includes('.')) {
        const [subParent, subChild] = child.split('.');
        setFormData(prev => ({
          ...prev,
          [parent]: {
            ...prev[parent],
            [subParent]: {
              ...prev[parent][subParent],
              [subChild]: value
            }
          }
        }));
      } else {
        setFormData(prev => ({
          ...prev,
          [parent]: {
            ...prev[parent],
            [child]: value
          }
        }));
      }
    } else if (name.includes('settings.')) {
      const settingName = name.replace('settings.', '');
      setFormData(prev => ({
        ...prev,
        settings: {
          ...prev.settings,
          [settingName]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const handleArrayChange = (arrayName, value, action) => {
    if (action === 'add' && value.trim()) {
      setFormData(prev => ({
        ...prev,
        [arrayName]: [...prev[arrayName], value.trim()]
      }));
    } else if (action === 'remove') {
      setFormData(prev => ({
        ...prev,
        [arrayName]: prev[arrayName].filter(item => item !== value)
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = "Branch name is required";
    if (!formData.code.trim()) newErrors.code = "Branch code is required";
    if (!formData.clinicId) newErrors.clinicId = "Clinic is required";
    if (!formData.address.street.trim()) newErrors["address.street"] = "Street address is required";
    if (!formData.address.city.trim()) newErrors["address.city"] = "City is required";
    if (!formData.contact.phone.trim()) newErrors["contact.phone"] = "Phone number is required";
    if (!formData.contact.email.trim()) newErrors["contact.email"] = "Email is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleUpdateBranch = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.put(
        `http://localhost:4000/api/v1/branch/update/${id}`,
        formData,
        {
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        }
      );
      
      toast.success(response.data.message);
      navigate("/branches");
      
    } catch (error) {
      console.error("Update error:", error);
      const errorMessage = error.response?.data?.message || "Failed to update branch. Please try again.";
      toast.error(errorMessage);
      
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  if (fetchLoading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading branch details...</p>
      </div>
    );
  }

  if (!branch) {
    return <Navigate to="/branches" />;
  }

  return (
    <section className="update-branch-page">
      <div className="update-branch-container">
        <div className="update-branch-header">
          <div className="header-content">
            <div className="header-icon">
              <MdAccountBalance />
            </div>
            <div>
              <h1>Update Branch</h1>
              <p>Update branch information and settings</p>
              <div className="branch-name">
                {branch.name} ({branch.code})
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleUpdateBranch} className="update-branch-form">
          <div className="form-sections">
            {/* Basic Information */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-icon">
                  <MdBusiness />
                </div>
                <h3>Basic Information</h3>
              </div>
              
              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="name" className="form-label">
                    <MdBusiness className="input-icon" />
                    Branch Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className={`form-input ${errors.name ? 'error' : ''}`}
                    placeholder="Enter branch name"
                  />
                  {errors.name && (
                    <span className="error-text">{errors.name}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="code" className="form-label">
                    Branch Code *
                  </label>
                  <input
                    type="text"
                    id="code"
                    name="code"
                    value={formData.code}
                    onChange={handleInputChange}
                    className={`form-input ${errors.code ? 'error' : ''}`}
                    placeholder="e.g., BR-001"
                    style={{ textTransform: 'uppercase' }}
                  />
                  {errors.code && (
                    <span className="error-text">{errors.code}</span>
                  )}
                </div>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="clinicId" className="form-label">
                    <MdBusiness className="input-icon" />
                    Parent Clinic *
                  </label>
                  <select
                    id="clinicId"
                    name="clinicId"
                    value={formData.clinicId}
                    onChange={handleInputChange}
                    className={`form-input ${errors.clinicId ? 'error' : ''}`}
                  >
                    <option value="">Select Clinic</option>
                    {clinics.map(clinic => (
                      <option key={clinic._id} value={clinic._id}>
                        {clinic.name} ({clinic.code})
                      </option>
                    ))}
                  </select>
                  {errors.clinicId && (
                    <span className="error-text">{errors.clinicId}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="managerId" className="form-label">
                    Branch Manager
                  </label>
                  <select
                    id="managerId"
                    name="managerId"
                    value={formData.managerId}
                    onChange={handleInputChange}
                    className="form-input"
                  >
                    <option value="">Select Manager</option>
                    {managers.map(manager => (
                      <option key={manager._id} value={manager._id}>
                        {manager.firstName} {manager.lastName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Branch Status
                </label>
                <div className="checkbox-label">
                  <input
                    type="checkbox"
                    id="isActive"
                    name="isActive"
                    checked={formData.isActive}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      isActive: e.target.checked
                    }))}
                  />
                  Active Branch
                </div>
              </div>
            </div>

            {/* Address Information */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-icon">
                  <MdLocationOn />
                </div>
                <h3>Address Information</h3>
              </div>
              
              <div className="form-group">
                <label htmlFor="address.street" className="form-label">
                  <MdLocationOn className="input-icon" />
                  Street Address *
                </label>
                <input
                  type="text"
                  id="address.street"
                  name="address.street"
                  value={formData.address.street}
                  onChange={handleInputChange}
                  className={`form-input ${errors["address.street"] ? 'error' : ''}`}
                  placeholder="Enter street address"
                />
                {errors["address.street"] && (
                  <span className="error-text">{errors["address.street"]}</span>
                )}
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="address.city" className="form-label">
                    City *
                  </label>
                  <input
                    type="text"
                    id="address.city"
                    name="address.city"
                    value={formData.address.city}
                    onChange={handleInputChange}
                    className={`form-input ${errors["address.city"] ? 'error' : ''}`}
                    placeholder="Enter city"
                  />
                  {errors["address.city"] && (
                    <span className="error-text">{errors["address.city"]}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="address.state" className="form-label">
                    State
                  </label>
                  <input
                    type="text"
                    id="address.state"
                    name="address.state"
                    value={formData.address.state}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="Enter state"
                  />
                </div>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="address.zipCode" className="form-label">
                    ZIP Code
                  </label>
                  <input
                    type="text"
                    id="address.zipCode"
                    name="address.zipCode"
                    value={formData.address.zipCode}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="Enter ZIP code"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="address.country" className="form-label">
                    Country
                  </label>
                  <input
                    type="text"
                    id="address.country"
                    name="address.country"
                    value={formData.address.country}
                    onChange={handleInputChange}
                    className="form-input"
                    disabled
                  />
                </div>
              </div>
            </div>

            {/* Facilities & Departments */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-icon">
                  <MdAccountBalance />
                </div>
                <h3>Facilities & Departments</h3>
              </div>
              
              <div className="form-group-row">
                <div className="form-group">
                  <label className="form-label">Facilities</label>
                  <div className="tags-input">
                    <div className="tags-container">
                      {formData.facilities.map((facility, index) => (
                        <span key={index} className="tag">
                          {facility}
                          <button
                            type="button"
                            onClick={() => handleArrayChange('facilities', facility, 'remove')}
                            className="tag-remove"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                    <select
                      value={newFacility}
                      onChange={(e) => {
                        if (e.target.value) {
                          handleArrayChange('facilities', e.target.value, 'add');
                          setNewFacility("");
                        }
                      }}
                      className="form-input"
                    >
                      <option value="">Add a facility...</option>
                      {facilitiesOptions.filter(f => !formData.facilities.includes(f)).map(facility => (
                        <option key={facility} value={facility}>{facility}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Departments</label>
                  <div className="tags-input">
                    <div className="tags-container">
                      {formData.departments.map((department, index) => (
                        <span key={index} className="tag">
                          {department}
                          <button
                            type="button"
                            onClick={() => handleArrayChange('departments', department, 'remove')}
                            className="tag-remove"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                    <select
                      value={newDepartment}
                      onChange={(e) => {
                        if (e.target.value) {
                          handleArrayChange('departments', e.target.value, 'add');
                          setNewDepartment("");
                        }
                      }}
                      className="form-input"
                    >
                      <option value="">Add a department...</option>
                      {departmentsOptions.filter(d => !formData.departments.includes(d)).map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button 
              type="button" 
              className="cancel-btn"
              onClick={() => navigate('/branches')}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className={`submit-btn ${loading ? 'loading' : ''}`}
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="spinner"></div>
                  Updating Branch...
                </>
              ) : (
                <>
                  <MdUpdate className="btn-icon" />
                  Update Branch
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default UpdateBranch;