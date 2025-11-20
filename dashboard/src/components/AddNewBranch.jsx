// AddNewBranch.js
import React, { useContext, useState, useEffect } from "react";
import { Context } from "../main";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import { 
  MdAccountBalance,
  MdLocationOn,
  MdPhone,
  MdEmail,
  MdAccessTime,
  MdBusiness
} from "react-icons/md";
import "../styles/AddNewBranch.css"; // Add this import
const AddNewBranch = () => {
  const { isAuthenticated, user } = useContext(Context);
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
      country: "Pakistan"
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
    departments: []
  });
  const [loading, setLoading] = useState(false);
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
    "Blood Bank", "Physical Therapy"
  ];

  useEffect(() => {
    fetchClinics();
  }, []);

  useEffect(() => {
    if (formData.clinicId) {
      fetchManagers();
    } else {
      setManagers([]);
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
      toast.error("Failed to load clinics");
    }
  };

  const fetchManagers = async () => {
    try {
      const response = await axios.get(
        `http://localhost:4000/api/v1/user/branch-managers/clinic/${formData.clinicId}`,
        { withCredentials: true }
      );
      setManagers(response.data.branchManagers || []);
    } catch (error) {
      console.error("Failed to fetch managers:", error);
      setManagers([]);
    }
  };

  // Simplified input change handler
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name.startsWith('address.')) {
      const field = name.replace('address.', '');
      setFormData(prev => ({
        ...prev,
        address: {
          ...prev.address,
          [field]: value
        }
      }));
    } else if (name.startsWith('contact.')) {
      const field = name.replace('contact.', '');
      setFormData(prev => ({
        ...prev,
        contact: {
          ...prev.contact,
          [field]: value
        }
      }));
    } else if (name.startsWith('operatingHours.')) {
      const field = name.replace('operatingHours.', '');
      setFormData(prev => ({
        ...prev,
        operatingHours: {
          ...prev.operatingHours,
          [field]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }));
    }
    
    // Clear errors when user starts typing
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

  const handleWorkingDaysChange = (day) => {
    setFormData(prev => ({
      ...prev,
      operatingHours: {
        ...prev.operatingHours,
        workingDays: prev.operatingHours.workingDays.includes(day)
          ? prev.operatingHours.workingDays.filter(d => d !== day)
          : [...prev.operatingHours.workingDays, day]
      }
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    // Basic information validation
    if (!formData.name.trim()) newErrors.name = "Branch name is required";
    if (!formData.code.trim()) newErrors.code = "Branch code is required";
    if (!formData.clinicId) newErrors.clinicId = "Clinic is required";

    // Address validation
    if (!formData.address.street.trim()) newErrors["address.street"] = "Street address is required";
    if (!formData.address.city.trim()) newErrors["address.city"] = "City is required";
    if (!formData.address.state.trim()) newErrors["address.state"] = "State is required";
    if (!formData.address.zipCode.trim()) newErrors["address.zipCode"] = "ZIP code is required";

    // Contact validation
    if (!formData.contact.phone.trim()) newErrors["contact.phone"] = "Phone number is required";
    else if (!/^\d{10,15}$/.test(formData.contact.phone)) {
      newErrors["contact.phone"] = "Phone number must be 10-15 digits";
    }

    if (!formData.contact.email.trim()) newErrors["contact.email"] = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contact.email)) {
      newErrors["contact.email"] = "Please enter a valid email address";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateBranch = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setLoading(true);
    try {
      const branchData = {
        name: formData.name.trim(),
        code: formData.code.toUpperCase().trim(),
        clinicId: formData.clinicId,
        address: {
          street: formData.address.street.trim(),
          city: formData.address.city.trim(),
          state: formData.address.state.trim(),
          zipCode: formData.address.zipCode.trim(),
          country: formData.address.country
        },
        contact: {
          phone: formData.contact.phone.trim(),
          email: formData.contact.email.trim().toLowerCase(),
          emergencyContact: formData.contact.emergencyContact.trim()
        },
        operatingHours: formData.operatingHours,
        facilities: formData.facilities,
        departments: formData.departments
      };

      const response = await axios.post(
        "http://localhost:4000/api/v1/branch/create",
        branchData,
        {
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        }
      );
      
      toast.success(response.data.message);
      navigate("/branches");
      
    } catch (error) {
      console.error("Creation error:", error);
      const errorMessage = error.response?.data?.message || "Failed to create branch. Please try again.";
      toast.error(errorMessage);
      
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== "SuperAdmin") {
    return <Navigate to="/" replace />;
  }

  return (
    <section className="add-new-branch-page">
      <div className="add-new-branch-container">
        <div className="add-new-branch-header">
          <div className="header-content">
            <div className="header-icon">
              <MdBusiness />
            </div>
            <div>
              <h1>Create New Branch</h1>
              <p>Add a new branch location to the clinic</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleCreateBranch} className="add-new-branch-form">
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
                  {errors.name && <span className="error-text">{errors.name}</span>}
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
                  {errors.code && <span className="error-text">{errors.code}</span>}
                </div>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="clinicId" className="form-label">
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
                  {errors.clinicId && <span className="error-text">{errors.clinicId}</span>}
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
                {errors["address.street"] && <span className="error-text">{errors["address.street"]}</span>}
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
                  {errors["address.city"] && <span className="error-text">{errors["address.city"]}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="address.state" className="form-label">
                    State *
                  </label>
                  <input
                    type="text"
                    id="address.state"
                    name="address.state"
                    value={formData.address.state}
                    onChange={handleInputChange}
                    className={`form-input ${errors["address.state"] ? 'error' : ''}`}
                    placeholder="Enter state"
                  />
                  {errors["address.state"] && <span className="error-text">{errors["address.state"]}</span>}
                </div>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="address.zipCode" className="form-label">
                    ZIP Code *
                  </label>
                  <input
                    type="text"
                    id="address.zipCode"
                    name="address.zipCode"
                    value={formData.address.zipCode}
                    onChange={handleInputChange}
                    className={`form-input ${errors["address.zipCode"] ? 'error' : ''}`}
                    placeholder="Enter ZIP code"
                  />
                  {errors["address.zipCode"] && <span className="error-text">{errors["address.zipCode"]}</span>}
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

            {/* Contact Information */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-icon">
                  <MdPhone />
                </div>
                <h3>Contact Information</h3>
              </div>
              
              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="contact.phone" className="form-label">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    id="contact.phone"
                    name="contact.phone"
                    value={formData.contact.phone}
                    onChange={handleInputChange}
                    className={`form-input ${errors["contact.phone"] ? 'error' : ''}`}
                    placeholder="Enter phone number"
                  />
                  {errors["contact.phone"] && <span className="error-text">{errors["contact.phone"]}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="contact.email" className="form-label">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="contact.email"
                    name="contact.email"
                    value={formData.contact.email}
                    onChange={handleInputChange}
                    className={`form-input ${errors["contact.email"] ? 'error' : ''}`}
                    placeholder="Enter email address"
                  />
                  {errors["contact.email"] && <span className="error-text">{errors["contact.email"]}</span>}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="contact.emergencyContact" className="form-label">
                  Emergency Contact
                </label>
                <input
                  type="tel"
                  id="contact.emergencyContact"
                  name="contact.emergencyContact"
                  value={formData.contact.emergencyContact}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Emergency contact number"
                />
              </div>
            </div>

            {/* Operating Hours */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-icon">
                  <MdAccessTime />
                </div>
                <h3>Operating Hours</h3>
              </div>
              
              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="operatingHours.openingTime" className="form-label">
                    Opening Time
                  </label>
                  <input
                    type="time"
                    id="operatingHours.openingTime"
                    name="operatingHours.openingTime"
                    value={formData.operatingHours.openingTime}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="operatingHours.closingTime" className="form-label">
                    Closing Time
                  </label>
                  <input
                    type="time"
                    id="operatingHours.closingTime"
                    name="operatingHours.closingTime"
                    value={formData.operatingHours.closingTime}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Working Days</label>
                <div className="checkbox-group">
                  {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(day => (
                    <label key={day} className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={formData.operatingHours.workingDays.includes(day)}
                        onChange={() => handleWorkingDaysChange(day)}
                      />
                      {day}
                    </label>
                  ))}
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
              disabled={loading}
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
                  Creating Branch...
                </>
              ) : (
                <>
                  <span className="btn-icon">🏢</span>
                  Create Branch
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default AddNewBranch;