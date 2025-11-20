import React, { useContext, useState, useRef, useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Context } from "../main";
import axios from "axios";
import { 
  MdPersonAdd,
  MdLocalHospital,
  MdBusiness,
  MdCameraAlt,
  MdDelete
} from "react-icons/md";
import "../styles/AddNewDoctor.css";

const AddNewDoctor = () => {
  const { isAuthenticated, user } = useContext(Context);
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    nic: "",
    dob: "",
    gender: "",
    password: "",
    doctorDepartment: "",
    specialization: "",
    qualification: "",
    experience: "",
    consultationFee: "",
    branchId: "",
    clinicId: ""
  });
  const [docAvatar, setDocAvatar] = useState(null);
  const [docAvatarPreview, setDocAvatarPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [branches, setBranches] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [filteredBranches, setFilteredBranches] = useState([]);

  const navigate = useNavigate();

  const departmentsArray = [
    "Cardiology",
    "Neurology",
    "Orthopedics",
    "Pediatrics",
    "Dermatology",
    "Ophthalmology",
    "Dentistry",
    "Psychiatry",
    "Radiology",
    "Emergency",
    "General Surgery",
    "Internal Medicine",
    "Gynecology",
    "Urology"
  ];

  // Fetch clinics and branches when component mounts
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (user?.role === "SuperAdmin") {
          // Fetch both clinics and branches for SuperAdmin
          const [clinicsResponse, branchesResponse] = await Promise.all([
            axios.get("http://localhost:4000/api/v1/clinic/getall", { withCredentials: true }),
            axios.get("http://localhost:4000/api/v1/branch/getall", { withCredentials: true })
          ]);
          
          setClinics(clinicsResponse.data.clinics || []);
          setBranches(branchesResponse.data.branches || []);
          
        } else if (user?.role === "Admin") {
          // Fetch only branches for Admin (they already have a clinic)
          const branchesResponse = await axios.get(
            "http://localhost:4000/api/v1/branch/getall",
            { withCredentials: true }
          );
          const allBranches = branchesResponse.data.branches || [];
          // Filter branches to only show those from the admin's clinic
          const adminBranches = allBranches.filter(branch => 
            branch.clinicId?._id === user.clinicId
          );
          setBranches(adminBranches);
        }
      } catch (error) {
        console.error("Failed to fetch data:", error);
        toast.error("Failed to load clinic data");
      }
    };

    if (isAuthenticated && (user?.role === "Admin" || user?.role === "SuperAdmin")) {
      fetchData();
    }
  }, [isAuthenticated, user]);

  // Set clinicId automatically for Admin users
  useEffect(() => {
    if (user?.role === "Admin" && user?.clinicId) {
      setFormData(prev => ({
        ...prev,
        clinicId: user.clinicId
      }));
    }
  }, [user]);

  // Filter branches based on selected clinic for SuperAdmin
  useEffect(() => {
    if (user?.role === "SuperAdmin" && formData.clinicId) {
      const filtered = branches.filter(branch => branch.clinicId?._id === formData.clinicId);
      setFilteredBranches(filtered);
      
      // Reset branch selection when clinic changes
      if (formData.branchId) {
        const selectedBranchStillValid = filtered.some(branch => branch._id === formData.branchId);
        if (!selectedBranchStillValid) {
          setFormData(prev => ({ ...prev, branchId: "" }));
        }
      }
    } else {
      setFilteredBranches(branches);
    }
  }, [formData.clinicId, branches, user?.role]);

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

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatar = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    console.log("File selected:", file.name, file.type, file.size);

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setErrors(prev => ({
        ...prev,
        docAvatar: "Please select a valid image (JPEG, PNG, WebP)"
      }));
      toast.error("Invalid file type. Please select JPEG, PNG, or WebP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors(prev => ({
        ...prev,
        docAvatar: "Image size should be less than 5MB"
      }));
      toast.error("File too large. Please select an image smaller than 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      setDocAvatarPreview(reader.result);
      setDocAvatar(file);
      setErrors(prev => ({
        ...prev,
        docAvatar: ""
      }));
      toast.success("Photo selected successfully!");
    };

    reader.onerror = () => {
      toast.error("Failed to read the file. Please try again.");
    };
  };

  const removeAvatar = () => {
    setDocAvatar(null);
    setDocAvatarPreview("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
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
    else {
      const dobDate = new Date(formData.dob);
      const today = new Date();
      const minAgeDate = new Date(today.getFullYear() - 25, today.getMonth(), today.getDate());
      if (dobDate > minAgeDate) newErrors.dob = "Doctor must be at least 25 years old";
    }

    if (!formData.gender) newErrors.gender = "Gender is required";
    if (!formData.password) newErrors.password = "Password is required";
    else if (formData.password.length < 8) newErrors.password = "Password must be at least 8 characters";

    if (!formData.doctorDepartment) newErrors.doctorDepartment = "Department is required";
    if (!docAvatar) newErrors.docAvatar = "Doctor photo is required";

    // Clinic validation
    if (!formData.clinicId) newErrors.clinicId = "Clinic is required";

    // Branch validation
    if (!formData.branchId) {
      newErrors.branchId = "Branch assignment is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddNewDoctor = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setLoading(true);
    try {
      // Prepare form data for file upload
      const formDataToSend = new FormData();
      
      // Append all text fields
      Object.keys(formData).forEach(key => {
        if (formData[key] !== "" && formData[key] !== null) {
          formDataToSend.append(key, formData[key]);
        }
      });
      
      // Append the avatar file
      if (docAvatar) {
        formDataToSend.append("docAvatar", docAvatar);
      }
      
      // Add working hours and days
      formDataToSend.append("workingHours", JSON.stringify({ start: "09:00", end: "17:00" }));
      formDataToSend.append("workingDays", JSON.stringify(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]));

      console.log("Sending form data:", {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        clinicId: formData.clinicId,
        branchId: formData.branchId,
        hasAvatar: !!docAvatar
      });

      const response = await axios.post(
        "http://localhost:4000/api/v1/user/doctor/addnew", 
        formDataToSend, 
        {
          withCredentials: true,
          headers: { 
            "Content-Type": "multipart/form-data",
          },
        }
      );
      
      toast.success(response.data.message || "Doctor registered successfully!");
      navigate("/doctors");
      
    } catch (error) {
      console.error("Registration error:", error);
      console.error("Error response:", error.response?.data);
      
      let errorMessage = "Failed to register doctor. Please try again.";
      
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.code === 'NETWORK_ERROR') {
        errorMessage = "Network error. Please check your connection.";
      } else if (error.response?.status === 413) {
        errorMessage = "File too large. Please select a smaller image.";
      } else if (error.response?.status === 400) {
        errorMessage = error.response.data.message || "Please check all required fields and try again.";
      }
      
      toast.error(errorMessage);
      
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  // Redirect if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Check if user has permission to add doctors
  if (user?.role !== "SuperAdmin" && user?.role !== "Admin") {
    return <Navigate to="/" replace />;
  }

  return (
    <section className="clinic-page">
      <div className="clinic-container">
        <div className="clinic-header">
          <div className="admin-header-content">
            <div className="admin-icon">
              <MdLocalHospital />
            </div>
            <div>
              <h1>Add New Doctor</h1>
              <p>Register a new medical professional to the system</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleAddNewDoctor} className="clinic-form">
          <div className="form-sections">
            {/* Personal Information Section */}
            <div className="form-section">
              <div className="section-header">
                <h3>Personal Information</h3>
                <p>Enter the doctor's personal details</p>
              </div>
              <div className="section-content">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="firstName" className="form-label">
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

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="email" className="form-label">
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

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="nic" className="form-label">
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

                <div className="form-row">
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
                    <label htmlFor="password" className="form-label">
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
                </div>
              </div>
            </div>

            {/* Professional Information Section */}
            <div className="form-section">
              <div className="section-header">
                <h3>Professional Information</h3>
                <p>Enter the doctor's professional details</p>
              </div>
              <div className="section-content">
                <div className="form-row">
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

                <div className="form-row">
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

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="consultationFee" className="form-label">
                      Consultation Fee (PKR)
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

                  {/* Clinic Selection for SuperAdmin users */}
                  {user?.role === "SuperAdmin" && (
                    <div className="form-group">
                      <label htmlFor="clinicId" className="form-label">
                        Clinic Assignment *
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
                  )}
                </div>

                <div className="form-row">
                  {/* Branch Selection for all users */}
                  <div className="form-group">
                    <label htmlFor="branchId" className="form-label">
                      Branch Assignment *
                    </label>
                    <select
                      id="branchId"
                      name="branchId"
                      value={formData.branchId}
                      onChange={handleInputChange}
                      className={`form-input ${errors.branchId ? 'error' : ''}`}
                      disabled={user?.role === "SuperAdmin" && !formData.clinicId}
                    >
                      <option value="">Select Branch</option>
                      {(user?.role === "SuperAdmin" ? filteredBranches : branches).map(branch => (
                        <option key={branch._id} value={branch._id}>
                          {branch.name} ({branch.code}) - {branch.clinicId?.name || 'Clinic'}
                        </option>
                      ))}
                    </select>
                    {user?.role === "SuperAdmin" && !formData.clinicId && (
                      <span className="info-text">Please select a clinic first</span>
                    )}
                    {errors.branchId && (
                      <span className="error-text">{errors.branchId}</span>
                    )}
                  </div>
                </div>

                {/* Photo Upload Section */}
                <div className="form-row">
                  <div className="form-group full-width">
                    <label className="form-label">
                      Professional Photo *
                    </label>
                    <div className="avatar-upload-section">
                      <div className="avatar-upload-area">
                        <div 
                          className={`avatar-preview-container ${docAvatarPreview ? 'has-image' : ''}`}
                          onClick={handleAvatarClick}
                        >
                          {docAvatarPreview ? (
                            <>
                              <img
                                src={docAvatarPreview}
                                alt="Doctor Preview"
                                className="avatar-image"
                              />
                              <div className="avatar-overlay">
                                <MdCameraAlt className="upload-icon" />
                                <span className="upload-text">Change Photo</span>
                              </div>
                            </>
                          ) : (
                            <div className="avatar-placeholder">
                              <MdCameraAlt className="placeholder-icon" />
                              <span className="placeholder-text">Click to upload photo</span>
                              <span className="placeholder-subtext">JPG, PNG, WebP • Max 5MB</span>
                            </div>
                          )}
                        </div>
                        
                        <input
                          ref={fileInputRef}
                          type="file"
                          id="avatar"
                          onChange={handleAvatar}
                          className="avatar-input"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          style={{ display: 'none' }}
                        />
                        
                        {docAvatar && (
                          <button
                            type="button"
                            className="remove-avatar-btn"
                            onClick={removeAvatar}
                          >
                            <MdDelete />
                            Remove Photo
                          </button>
                        )}
                      </div>
                      
                      <div className="avatar-status">
                        {docAvatar ? (
                          <div className="avatar-success">
                            ✓ Photo selected: {docAvatar.name}
                          </div>
                        ) : (
                          <div className="avatar-instructions">
                            <p>• Please upload a professional headshot</p>
                            <p>• JPG, PNG, or WebP format</p>
                            <p>• Maximum file size: 5MB</p>
                          </div>
                        )}
                      </div>
                    </div>
                    {errors.docAvatar && (
                      <span className="error-text">{errors.docAvatar}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button 
              type="button" 
              className="cancel-btn"
              onClick={() => navigate('/doctors')}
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
                  Registering Doctor...
                </>
              ) : (
                <>
                  <MdPersonAdd className="btn-icon" />
                  Register New Doctor
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default AddNewDoctor;