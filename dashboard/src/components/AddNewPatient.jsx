import React, { useContext, useState } from "react";
import { Context } from "../main";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import { 
  MdPersonAdd,
  MdEmail,
  MdPhone,
  MdCake,
  MdBadge,
  MdLock,
  MdLocalHospital,
  MdMale,
  MdFemale
} from "react-icons/md";
import "../styles/AddNewPatient.css";

const AddNewPatient = () => {
  const { isAuthenticated } = useContext(Context);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    nic: "",
    dob: "",
    gender: "",
    password: "",
    address: "",
    emergencyContact: "",
    bloodGroup: "",
    allergies: "",
    medicalHistory: ""
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const navigateTo = useNavigate();

  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.firstName.trim()) newErrors.firstName = "First name is required";
    else if (formData.firstName.length < 2) newErrors.firstName = "First name must be at least 2 characters";

    if (!formData.lastName.trim()) newErrors.lastName = "Last name is required";
    else if (formData.lastName.length < 2) newErrors.lastName = "Last name must be at least 2 characters";

    if (!formData.email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Please enter a valid email";

    if (!formData.phone.trim()) newErrors.phone = "Phone number is required";
    else if (!/^\d{10,11}$/.test(formData.phone)) newErrors.phone = "Phone number must be 10-11 digits";

    if (!formData.nic.trim()) newErrors.nic = "NIC is required";
    else if (!/^\d{13}$/.test(formData.nic)) newErrors.nic = "NIC must be exactly 13 digits";

    if (!formData.dob) newErrors.dob = "Date of birth is required";
    if (!formData.gender) newErrors.gender = "Gender is required";
    if (!formData.password) newErrors.password = "Password is required";
    else if (formData.password.length < 8) newErrors.password = "Password must be at least 8 characters";

    if (!formData.address.trim()) newErrors.address = "Address is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddNewPatient = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        "http://localhost:4000/api/v1/user/patient/register",
        formData,
        {
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        }
      );
      
      toast.success(response.data.message);
      navigateTo("/patients");
      
      // Reset form
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        nic: "",
        dob: "",
        gender: "",
        password: "",
        address: "",
        emergencyContact: "",
        bloodGroup: "",
        allergies: "",
        medicalHistory: ""
      });
      
    } catch (error) {
      console.error("Registration error:", error);
      const errorMessage = error.response?.data?.message || "Failed to register patient. Please try again.";
      toast.error(errorMessage);
      
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  return (
    <section className="clinic-patient-page">
      <div className="patient-container">
        <div className="patient-header">
          <div className="header-content">
            <div className="header-icon">
              <MdPersonAdd />
            </div>
            <div>
              <h1>Register New Patient</h1>
              <p>Create a new patient account for healthcare services</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleAddNewPatient} className="patient-form">
          <div className="form-sections">
            {/* Personal Information */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-icon">
                  <MdLocalHospital />
                </div>
                <h3>Personal Information</h3>
              </div>
              
              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="firstName" className="form-label">
                    <MdPersonAdd className="input-icon" />
                    First Name *
                  </label>
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className={`form-input ${errors.firstName ? 'error' : ''}`}
                    placeholder="Enter first name"
                  />
                  {errors.firstName && (
                    <span className="error-text">{errors.firstName}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="lastName" className="form-label">
                    <MdPersonAdd className="input-icon" />
                    Last Name *
                  </label>
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className={`form-input ${errors.lastName ? 'error' : ''}`}
                    placeholder="Enter last name"
                  />
                  {errors.lastName && (
                    <span className="error-text">{errors.lastName}</span>
                  )}
                </div>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="email" className="form-label">
                    <MdEmail className="input-icon" />
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`form-input ${errors.email ? 'error' : ''}`}
                    placeholder="patient@example.com"
                  />
                  {errors.email && (
                    <span className="error-text">{errors.email}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="phone" className="form-label">
                    <MdPhone className="input-icon" />
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className={`form-input ${errors.phone ? 'error' : ''}`}
                    placeholder="03XX-XXXXXXX"
                  />
                  {errors.phone && (
                    <span className="error-text">{errors.phone}</span>
                  )}
                </div>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="nic" className="form-label">
                    <MdBadge className="input-icon" />
                    CNIC Number *
                  </label>
                  <input
                    type="text"
                    id="nic"
                    name="nic"
                    value={formData.nic}
                    onChange={handleInputChange}
                    className={`form-input ${errors.nic ? 'error' : ''}`}
                    placeholder="XXXXX-XXXXXXX-X"
                    maxLength="15"
                  />
                  {errors.nic && (
                    <span className="error-text">{errors.nic}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="dob" className="form-label">
                    <MdCake className="input-icon" />
                    Date of Birth *
                  </label>
                  <input
                    type="date"
                    id="dob"
                    name="dob"
                    value={formData.dob}
                    onChange={handleInputChange}
                    className={`form-input ${errors.dob ? 'error' : ''}`}
                  />
                  {errors.dob && (
                    <span className="error-text">{errors.dob}</span>
                  )}
                </div>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="gender" className="form-label">
                    Gender *
                  </label>
                  <select
                    id="gender"
                    name="gender"
                    value={formData.gender}
                    onChange={handleInputChange}
                    className={`form-input ${errors.gender ? 'error' : ''}`}
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                  {errors.gender && (
                    <span className="error-text">{errors.gender}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="bloodGroup" className="form-label">
                    Blood Group
                  </label>
                  <select
                    id="bloodGroup"
                    name="bloodGroup"
                    value={formData.bloodGroup}
                    onChange={handleInputChange}
                    className="form-input"
                  >
                    <option value="">Select Blood Group</option>
                    {bloodGroups.map(group => (
                      <option key={group} value={group}>{group}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Account & Medical Information */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-icon">
                  <MdLock />
                </div>
                <h3>Account & Medical Information</h3>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="password" className="form-label">
                    <MdLock className="input-icon" />
                    Password *
                  </label>
                  <input
                    type="password"
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className={`form-input ${errors.password ? 'error' : ''}`}
                    placeholder="Minimum 8 characters"
                  />
                  {errors.password && (
                    <span className="error-text">{errors.password}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="emergencyContact" className="form-label">
                    <MdPhone className="input-icon" />
                    Emergency Contact
                  </label>
                  <input
                    type="tel"
                    id="emergencyContact"
                    name="emergencyContact"
                    value={formData.emergencyContact}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="Emergency phone number"
                  />
                </div>
              </div>

              <div className="form-group full-width">
                <label htmlFor="address" className="form-label">
                  Address *
                </label>
                <textarea
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  className={`form-input ${errors.address ? 'error' : ''}`}
                  placeholder="Enter complete address"
                  rows="3"
                />
                {errors.address && (
                  <span className="error-text">{errors.address}</span>
                )}
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="allergies" className="form-label">
                    Allergies
                  </label>
                  <input
                    type="text"
                    id="allergies"
                    name="allergies"
                    value={formData.allergies}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="List any allergies"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="medicalHistory" className="form-label">
                    Medical History
                  </label>
                  <input
                    type="text"
                    id="medicalHistory"
                    name="medicalHistory"
                    value={formData.medicalHistory}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="Previous medical conditions"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button 
              type="button" 
              className="cancel-btn"
              onClick={() => navigateTo('/patients')}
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
                  Registering Patient...
                </>
              ) : (
                <>
                  <span className="btn-icon">➕</span>
                  Register Patient
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default AddNewPatient;