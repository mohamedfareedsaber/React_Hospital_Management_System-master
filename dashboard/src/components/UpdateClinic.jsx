import React, { useContext, useState, useEffect } from "react";
import { Context } from "../main";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import { 
  MdBusiness,
  MdLocationOn,
  MdPhone,
  MdEmail,
  MdAccessTime,
  MdSettings,
  MdUpdate
} from "react-icons/md";

const UpdateClinic = () => {
  const { isAuthenticated, user } = useContext(Context);
  const { id } = useParams();
  const [clinic, setClinic] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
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
    departments: [],
    isActive: true,
    settings: {
      appointmentDuration: 30,
      maxAppointmentsPerDay: 50,
      allowOnlineBooking: true,
      advanceBookingDays: 30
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
    fetchClinic();
  }, [id]);

  const fetchClinic = async () => {
    try {
      setFetchLoading(true);
      const response = await axios.get(
        `http://localhost:4000/api/v1/clinic/${id}`,
        { withCredentials: true }
      );
      const clinicData = response.data.clinic;
      setClinic(clinicData);
      setFormData({
        name: clinicData.name,
        code: clinicData.code,
        address: clinicData.address,
        contact: clinicData.contact,
        operatingHours: clinicData.operatingHours,
        facilities: clinicData.facilities || [],
        departments: clinicData.departments || [],
        isActive: clinicData.isActive,
        settings: clinicData.settings
      });
    } catch (error) {
      console.error("Failed to fetch clinic:", error);
      toast.error("Failed to load clinic details");
    } finally {
      setFetchLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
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

    if (!formData.name.trim()) newErrors.name = "Clinic name is required";
    if (!formData.code.trim()) newErrors.code = "Clinic code is required";
    if (!formData.address.street.trim()) newErrors["address.street"] = "Street address is required";
    if (!formData.address.city.trim()) newErrors["address.city"] = "City is required";
    if (!formData.contact.phone.trim()) newErrors["contact.phone"] = "Phone number is required";
    if (!formData.contact.email.trim()) newErrors["contact.email"] = "Email is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleUpdateClinic = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.put(
        `http://localhost:4000/api/v1/clinic/update/${id}`,
        formData,
        {
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        }
      );
      
      toast.success(response.data.message);
      navigate("/clinics");
      
    } catch (error) {
      console.error("Update error:", error);
      const errorMessage = error.response?.data?.message || "Failed to update clinic. Please try again.";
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
        <p>Loading clinic details...</p>
      </div>
    );
  }

  if (!clinic) {
    return <Navigate to="/clinics" />;
  }

  return (
    <section className="update-clinic-page">
      <div className="update-clinic-container">
        <div className="update-clinic-header">
          <div className="header-content">
            <div className="header-icon">
              <MdBusiness />
            </div>
            <div>
              <h1>Update Clinic</h1>
              <p>Update clinic information and settings</p>
              <div className="clinic-name">
                {clinic.name} ({clinic.code})
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleUpdateClinic} className="update-clinic-form">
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
                    Clinic Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className={`form-input ${errors.name ? 'error' : ''}`}
                    placeholder="Enter clinic name"
                  />
                  {errors.name && (
                    <span className="error-text">{errors.name}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="code" className="form-label">
                    Clinic Code *
                  </label>
                  <input
                    type="text"
                    id="code"
                    name="code"
                    value={formData.code}
                    onChange={handleInputChange}
                    className={`form-input ${errors.code ? 'error' : ''}`}
                    placeholder="e.g., MC-MAIN"
                    style={{ textTransform: 'uppercase' }}
                  />
                  {errors.code && (
                    <span className="error-text">{errors.code}</span>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Clinic Status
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
                  Active Clinic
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
                    <MdPhone className="input-icon" />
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
                  {errors["contact.phone"] && (
                    <span className="error-text">{errors["contact.phone"]}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="contact.email" className="form-label">
                    <MdEmail className="input-icon" />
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
                  {errors["contact.email"] && (
                    <span className="error-text">{errors["contact.email"]}</span>
                  )}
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

            {/* Facilities & Departments */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-icon">
                  <MdSettings />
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
              onClick={() => navigate('/clinics')}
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
      Updating Clinic...
    </>
  ) : (
    <>
      <MdUpdate className="btn-icon" />
      Update Clinic
    </>
  )}
</button>
          </div> {/* end form-actions */}
        </form>
      </div>
    </section>
  );
};

export default UpdateClinic;
