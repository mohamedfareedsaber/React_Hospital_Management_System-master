import React, { useContext, useState } from "react";
import { Context } from "../main";
import { Navigate } from "react-router-dom";
import { toast } from "react-toastify";
import { 
  MdPerson,
  MdEmail,
  MdPhone,
  MdCake,
  MdBadge,
  MdEdit,
  MdSave,
  MdCancel
} from "react-icons/md";
//import "../styles/Profile.css";

const Profile = () => {
  const { isAuthenticated, admin } = useContext(Context);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: admin?.firstName || "",
    lastName: admin?.lastName || "",
    email: admin?.email || "",
    phone: admin?.phone || "",
    nic: admin?.nic || "",
    dob: admin?.dob ? new Date(admin.dob).toISOString().split('T')[0] : ""
  });
  const [errors, setErrors] = useState({});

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
    if (!formData.lastName.trim()) newErrors.lastName = "Last name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    if (!formData.phone.trim()) newErrors.phone = "Phone number is required";
    if (!formData.nic.trim()) newErrors.nic = "NIC is required";
    if (!formData.dob) newErrors.dob = "Date of birth is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setLoading(true);
    try {
      // Add your update profile API call here
      // await axios.put("/api/v1/user/profile", formData, { withCredentials: true });
      
      toast.success("Profile updated successfully");
      setIsEditing(false);
    } catch (error) {
      toast.error("Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      firstName: admin?.firstName || "",
      lastName: admin?.lastName || "",
      email: admin?.email || "",
      phone: admin?.phone || "",
      nic: admin?.nic || "",
      dob: admin?.dob ? new Date(admin.dob).toISOString().split('T')[0] : ""
    });
    setIsEditing(false);
    setErrors({});
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  return (
    <section className="profile-page">
      <div className="profile-container">
        {/* Header */}
        <div className="profile-header">
          <div className="header-content">
            <div className="header-icon">
              <MdPerson />
            </div>
            <div>
              <h1>My Profile</h1>
              <p>Manage your personal information and account settings</p>
            </div>
          </div>
          <div className="header-actions">
            {!isEditing ? (
              <button 
                className="edit-btn"
                onClick={() => setIsEditing(true)}
              >
                <MdEdit />
                Edit Profile
              </button>
            ) : (
              <div className="edit-actions">
                <button 
                  className="cancel-btn"
                  onClick={handleCancel}
                >
                  <MdCancel />
                  Cancel
                </button>
                <button 
                  className="save-btn"
                  onClick={handleSave}
                  disabled={loading}
                >
                  <MdSave />
                  {loading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="profile-content">
          {/* Personal Information */}
          <div className="profile-section">
            <h3>Personal Information</h3>
            <div className="profile-form">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    <MdPerson className="input-icon" />
                    First Name
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className={`form-input ${errors.firstName ? 'error' : ''}`}
                    disabled={!isEditing}
                  />
                  {errors.firstName && (
                    <span className="error-text">{errors.firstName}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <MdPerson className="input-icon" />
                    Last Name
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className={`form-input ${errors.lastName ? 'error' : ''}`}
                    disabled={!isEditing}
                  />
                  {errors.lastName && (
                    <span className="error-text">{errors.lastName}</span>
                  )}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    <MdEmail className="input-icon" />
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`form-input ${errors.email ? 'error' : ''}`}
                    disabled={!isEditing}
                  />
                  {errors.email && (
                    <span className="error-text">{errors.email}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <MdPhone className="input-icon" />
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className={`form-input ${errors.phone ? 'error' : ''}`}
                    disabled={!isEditing}
                  />
                  {errors.phone && (
                    <span className="error-text">{errors.phone}</span>
                  )}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    <MdBadge className="input-icon" />
                    CNIC Number
                  </label>
                  <input
                    type="text"
                    name="nic"
                    value={formData.nic}
                    onChange={handleInputChange}
                    className={`form-input ${errors.nic ? 'error' : ''}`}
                    disabled={!isEditing}
                  />
                  {errors.nic && (
                    <span className="error-text">{errors.nic}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <MdCake className="input-icon" />
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleInputChange}
                    className={`form-input ${errors.dob ? 'error' : ''}`}
                    disabled={!isEditing}
                  />
                  {errors.dob && (
                    <span className="error-text">{errors.dob}</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Account Information */}
          <div className="profile-section">
            <h3>Account Information</h3>
            <div className="account-info">
              <div className="info-item">
                <span className="label">Role:</span>
                <span className="value">Administrator</span>
              </div>
              <div className="info-item">
                <span className="label">Account Created:</span>
                <span className="value">
                  {admin?.createdAt ? new Date(admin.createdAt).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div className="info-item">
                <span className="label">Last Login:</span>
                <span className="value">
                  {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Profile;