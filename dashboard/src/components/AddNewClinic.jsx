import React, { useContext, useState } from "react";
import { Context } from "../main";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import { 
  MdBusiness,
  MdLocationOn,
  MdPhone,
  MdEmail,
  MdAccessTime,
  MdSettings
} from "react-icons/md";
import "../styles/AddNewClinic.css"; // Add this import
const AddNewClinic = () => {
  const { isAuthenticated, user } = useContext(Context);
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
    settings: {
      appointmentDuration: 30,
      maxAppointmentsPerDay: 50,
      allowOnlineBooking: true,
      advanceBookingDays: 30
    }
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
          [settingName]: name.includes('allowOnlineBooking') ? value === 'true' : value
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

    if (!formData.name.trim()) newErrors.name = "Clinic name is required";
    if (!formData.code.trim()) newErrors.code = "Clinic code is required";
    if (!formData.address.street.trim()) newErrors["address.street"] = "Street address is required";
    if (!formData.address.city.trim()) newErrors["address.city"] = "City is required";
    if (!formData.contact.phone.trim()) newErrors["contact.phone"] = "Phone number is required";
    if (!formData.contact.email.trim()) newErrors["contact.email"] = "Email is required";
    
    // Email validation
    if (formData.contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contact.email)) {
      newErrors["contact.email"] = "Please enter a valid email address";
    }

    // Phone validation
    if (formData.contact.phone && !/^\d{10,15}$/.test(formData.contact.phone)) {
      newErrors["contact.phone"] = "Phone number must be 10-15 digits";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateClinic = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setLoading(true);
    try {
      // Prepare data for API
      const clinicData = {
        ...formData,
        code: formData.code.toUpperCase(),
        // Ensure settings are properly formatted
        settings: {
          appointmentDuration: parseInt(formData.settings.appointmentDuration) || 30,
          maxAppointmentsPerDay: parseInt(formData.settings.maxAppointmentsPerDay) || 50,
          allowOnlineBooking: formData.settings.allowOnlineBooking !== false,
          advanceBookingDays: parseInt(formData.settings.advanceBookingDays) || 30
        }
      };

      const response = await axios.post(
        "http://localhost:4000/api/v1/clinic/create",
        clinicData,
        {
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        }
      );
      
      toast.success(response.data.message);
      navigate("/clinics");
      
    } catch (error) {
      console.error("Creation error:", error);
      const errorMessage = error.response?.data?.message || "Failed to create clinic. Please try again.";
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
    <section className="clinic-create-page">
      <div className="clinic-create-container">
        <div className="clinic-create-header">
          <div className="header-content">
            <div className="header-icon">
              <MdBusiness />
            </div>
            <div>
              <h1>Create New Clinic</h1>
              <p>Add a new clinic location to the healthcare system</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleCreateClinic} className="clinic-create-form">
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

            {/* Settings */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-icon">
                  <MdSettings />
                </div>
                <h3>Clinic Settings</h3>
              </div>
              
              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="settings.appointmentDuration" className="form-label">
                    Appointment Duration (minutes)
                  </label>
                  <input
                    type="number"
                    id="settings.appointmentDuration"
                    name="settings.appointmentDuration"
                    value={formData.settings.appointmentDuration}
                    onChange={handleInputChange}
                    className="form-input"
                    min="15"
                    max="120"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="settings.maxAppointmentsPerDay" className="form-label">
                    Max Appointments Per Day
                  </label>
                  <input
                    type="number"
                    id="settings.maxAppointmentsPerDay"
                    name="settings.maxAppointmentsPerDay"
                    value={formData.settings.maxAppointmentsPerDay}
                    onChange={handleInputChange}
                    className="form-input"
                    min="1"
                    max="200"
                  />
                </div>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="settings.advanceBookingDays" className="form-label">
                    Advance Booking Days
                  </label>
                  <input
                    type="number"
                    id="settings.advanceBookingDays"
                    name="settings.advanceBookingDays"
                    value={formData.settings.advanceBookingDays}
                    onChange={handleInputChange}
                    className="form-input"
                    min="1"
                    max="365"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Online Booking</label>
                  <div className="checkbox-label">
                    <input
                      type="checkbox"
                      id="settings.allowOnlineBooking"
                      name="settings.allowOnlineBooking"
                      checked={formData.settings.allowOnlineBooking}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          allowOnlineBooking: e.target.checked
                        }
                      }))}
                    />
                    Allow online appointment booking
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
                  Creating Clinic...
                </>
              ) : (
                <>
                  <span className="btn-icon">🏥</span>
                  Create Clinic
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default AddNewClinic;