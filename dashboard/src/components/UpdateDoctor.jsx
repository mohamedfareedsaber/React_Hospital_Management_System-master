import React, { useContext, useState, useEffect } from "react";
import { Context } from "../main";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import { 
  MdMedicalServices,
  MdPerson,
  MdEmail,
  MdPhone,
  MdCake,
  MdBadge,
  MdUpdate
} from "react-icons/md";

const UpdateDoctor = () => {
  const { isAuthenticated, user } = useContext(Context);
  const { id } = useParams();
  const [doctor, setDoctor] = useState(null);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    nic: "",
    dob: "",
    gender: "",
    doctorDepartment: "",
    specialization: "",
    qualification: "",
    experience: "",
    consultationFee: "",
    workingHours: {
      start: "09:00",
      end: "17:00"
    },
    workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    isActive: true
  });
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [errors, setErrors] = useState({});

  const navigate = useNavigate();

  const departmentsArray = [
    "Pediatrics",
    "Orthopedics",
    "Cardiology",
    "Neurology",
    "Oncology",
    "Radiology",
    "Physical Therapy",
    "Dermatology",
    "ENT",
    "General Surgery",
    "Internal Medicine",
    "Emergency Medicine"
  ];

  useEffect(() => {
    fetchDoctor();
  }, [id]);

  const fetchDoctor = async () => {
    try {
      setFetchLoading(true);
      const response = await axios.get(
        `http://localhost:4000/api/v1/user/doctor/${id}`,
        { withCredentials: true }
      );
      const doctorData = response.data.doctor;
      setDoctor(doctorData);
      setFormData({
        firstName: doctorData.firstName,
        lastName: doctorData.lastName,
        email: doctorData.email,
        phone: doctorData.phone,
        nic: doctorData.nic,
        dob: doctorData.dob ? new Date(doctorData.dob).toISOString().split('T')[0] : "",
        gender: doctorData.gender,
        doctorDepartment: doctorData.doctorDepartment,
        specialization: doctorData.specialization || "",
        qualification: doctorData.qualification || "",
        experience: doctorData.experience || "",
        consultationFee: doctorData.consultationFee || "",
        workingHours: doctorData.workingHours || { start: "09:00", end: "17:00" },
        workingDays: doctorData.workingDays || ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        isActive: doctorData.isActive
      });
    } catch (error) {
      console.error("Failed to fetch doctor:", error);
      toast.error("Failed to load doctor details");
    } finally {
      setFetchLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    if (name.startsWith('workingHours.')) {
      const field = name.replace('workingHours.', '');
      setFormData(prev => ({
        ...prev,
        workingHours: {
          ...prev.workingHours,
          [field]: value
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

  const handleWorkingDaysChange = (day) => {
    setFormData(prev => ({
      ...prev,
      workingDays: prev.workingDays.includes(day)
        ? prev.workingDays.filter(d => d !== day)
        : [...prev.workingDays, day]
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.firstName.trim()) newErrors.firstName = "First name is required";
    if (!formData.lastName.trim()) newErrors.lastName = "Last name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    if (!formData.phone.trim()) newErrors.phone = "Phone number is required";
    if (!formData.nic.trim()) newErrors.nic = "NIC is required";
    if (!formData.doctorDepartment) newErrors.doctorDepartment = "Department is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleUpdateDoctor = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.put(
        `http://localhost:4000/api/v1/user/doctor/update/${id}`,
        formData,
        {
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        }
      );
      
      toast.success(response.data.message);
      navigate("/doctors");
      
    } catch (error) {
      console.error("Update error:", error);
      const errorMessage = error.response?.data?.message || "Failed to update doctor. Please try again.";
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
        <p>Loading doctor details...</p>
      </div>
    );
  }

  if (!doctor) {
    return <Navigate to="/doctors" />;
  }

  return (
    <section className="update-doctor-page">
      <div className="update-doctor-container">
        <div className="update-doctor-header">
          <div className="header-content">
            <div className="header-icon">
              <MdMedicalServices />
            </div>
            <div>
              <h1>Update Doctor Profile</h1>
              <p>Update doctor information and professional details</p>
              <div className="doctor-name">
                Dr. {doctor.firstName} {doctor.lastName}
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleUpdateDoctor} className="update-doctor-form">
          <div className="form-sections">
            {/* Personal Information */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-icon">
                  <MdPerson />
                </div>
                <h3>Personal Information</h3>
              </div>
              
              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="firstName" className="form-label">
                    <MdPerson className="input-icon" />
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
                    <MdPerson className="input-icon" />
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
                    placeholder="doctor@clinic.com"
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
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    id="dob"
                    name="dob"
                    value={formData.dob}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="gender" className="form-label">
                    Gender
                  </label>
                  <select
                    id="gender"
                    name="gender"
                    value={formData.gender}
                    onChange={handleInputChange}
                    className="form-input"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Account Status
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
                    Active Account
                  </div>
                </div>
              </div>
            </div>

            {/* Professional Information */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-icon">
                  <MdMedicalServices />
                </div>
                <h3>Professional Information</h3>
              </div>
              
              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="doctorDepartment" className="form-label">
                    Medical Department *
                  </label>
                  <select
                    id="doctorDepartment"
                    name="doctorDepartment"
                    value={formData.doctorDepartment}
                    onChange={handleInputChange}
                    className={`form-input ${errors.doctorDepartment ? 'error' : ''}`}
                  >
                    <option value="">Select Medical Department</option>
                    {departmentsArray.map((department, index) => (
                      <option key={index} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>
                  {errors.doctorDepartment && (
                    <span className="error-text">{errors.doctorDepartment}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="specialization" className="form-label">
                    Specialization
                  </label>
                  <input
                    type="text"
                    id="specialization"
                    name="specialization"
                    value={formData.specialization}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="e.g., Pediatric Surgery"
                  />
                </div>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="qualification" className="form-label">
                    Qualification
                  </label>
                  <input
                    type="text"
                    id="qualification"
                    name="qualification"
                    value={formData.qualification}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="e.g., MBBS, MD, etc."
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="experience" className="form-label">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    id="experience"
                    name="experience"
                    value={formData.experience}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="0"
                    min="0"
                    max="50"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="consultationFee" className="form-label">
                  Consultation Fee (₹)
                </label>
                <input
                  type="number"
                  id="consultationFee"
                  name="consultationFee"
                  value={formData.consultationFee}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="0"
                  min="0"
                />
              </div>
            </div>

            {/* Working Schedule */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-icon">
                  <MdUpdate />
                </div>
                <h3>Working Schedule</h3>
              </div>
              
              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="workingHours.start" className="form-label">
                    Start Time
                  </label>
                  <input
                    type="time"
                    id="workingHours.start"
                    name="workingHours.start"
                    value={formData.workingHours.start}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="workingHours.end" className="form-label">
                    End Time
                  </label>
                  <input
                    type="time"
                    id="workingHours.end"
                    name="workingHours.end"
                    value={formData.workingHours.end}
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
                        checked={formData.workingDays.includes(day)}
                        onChange={() => handleWorkingDaysChange(day)}
                      />
                      {day}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button 
              type="button" 
              className="cancel-btn"
              onClick={() => navigate('/doctors')}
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
                  Updating Doctor...
                </>
              ) : (
                <>
                  <MdUpdate className="btn-icon" />
                  Update Doctor Profile
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default UpdateDoctor;