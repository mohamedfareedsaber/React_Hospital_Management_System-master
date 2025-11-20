import React, { useContext, useState, useEffect } from "react";
import { Context } from "../main";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import { 
  MdPersonAdd,
  MdBusiness,
  MdLocalHospital,
  MdGroups,
  MdPerson
} from "react-icons/md";
import "../styles/AddNewAdmin.css";

const AddNewAdmin = () => {
  const { isAuthenticated, user } = useContext(Context);
  const [branches, setBranches] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [selectedRole, setSelectedRole] = useState("Admin");

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    nic: "",
    dob: "",
    gender: "",
    password: "",
    role: "Admin",
    clinicId: "",
    branchId: "",
    doctorDepartment: "",
    specialization: "",
    qualification: "",
    experience: "",
    consultationFee: ""
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const navigateTo = useNavigate();

  // Fetch clinics for SuperAdmin
  useEffect(() => {
    const fetchClinics = async () => {
      if (user?.role === "SuperAdmin") {
        try {
          const response = await axios.get(
            "http://localhost:4000/api/v1/clinic/getall",
            { withCredentials: true }
          );
          setClinics(response.data.clinics || []);
        } catch (error) {
          console.error("Error fetching clinics:", error);
          setClinics([]);
        }
      }
    };

    fetchClinics();
  }, [user?.role]);

  // Fetch all branches and filter based on clinic selection
  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const response = await axios.get(
          "http://localhost:4000/api/v1/branch/getall",
          { withCredentials: true }
        );
        
        let filteredBranches = response.data.branches || [];
        
        // Filter branches based on user role and clinic selection
        if (user?.role === "Admin") {
          // Admin can only see branches from their clinic
          filteredBranches = filteredBranches.filter(branch => 
            branch.clinicId?._id === user.clinicId
          );
        } else if (user?.role === "SuperAdmin" && formData.clinicId) {
          // SuperAdmin can filter by selected clinic
          filteredBranches = filteredBranches.filter(branch => 
            branch.clinicId?._id === formData.clinicId
          );
        }
        
        setBranches(filteredBranches);
      } catch (error) {
        console.error("Error fetching branches:", error);
        setBranches([]);
      }
    };

    fetchBranches();
  }, [formData.clinicId, user?.clinicId, user?.role]);

  // Reset branch when clinic changes for SuperAdmin
  useEffect(() => {
    if (user?.role === "SuperAdmin" && formData.clinicId && formData.branchId) {
      const selectedBranchStillValid = branches.some(branch => branch._id === formData.branchId);
      if (!selectedBranchStillValid) {
        setFormData(prev => ({ ...prev, branchId: "" }));
      }
    }
  }, [branches, formData.clinicId, formData.branchId, user?.role]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    if (name === "role") {
      setSelectedRole(value);
      // Reset clinic and branch when role changes
      setFormData(prev => ({
        ...prev,
        role: value,
        branchId: "",
        doctorDepartment: "",
        specialization: "",
        qualification: "",
        experience: "",
        consultationFee: ""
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

  const getRoleOptions = () => {
    if (user?.role === "SuperAdmin") {
      return [
        { value: "Admin", label: "Clinic Administrator", icon: MdPerson },
        { value: "BranchManager", label: "Branch Manager", icon: MdBusiness },
        { value: "Doctor", label: "Doctor", icon: MdLocalHospital },
        { value: "Receptionist", label: "Receptionist", icon: MdGroups }
      ];
    } else if (user?.role === "Admin") {
      return [
        { value: "BranchManager", label: "Branch Manager", icon: MdBusiness },
        { value: "Doctor", label: "Doctor", icon: MdLocalHospital },
        { value: "Receptionist", label: "Receptionist", icon: MdGroups }
      ];
    }
    return [];
  };

  const validateForm = () => {
    const newErrors = {};

    // Basic personal info validation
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

    // Role-specific validations
    if (user?.role === "SuperAdmin" && ["Admin", "Doctor", "Receptionist", "BranchManager"].includes(formData.role) && !formData.clinicId) {
      newErrors.clinicId = "Clinic is required";
    }

    if (["BranchManager", "Receptionist"].includes(formData.role) && !formData.branchId) {
      newErrors.branchId = "Branch is required";
    }

    if (formData.role === "Doctor") {
      if (!formData.doctorDepartment) newErrors.doctorDepartment = "Department is required";
      if (!formData.qualification) newErrors.qualification = "Qualification is required";
      if (!formData.experience) newErrors.experience = "Experience is required";
      if (!formData.consultationFee) newErrors.consultationFee = "Consultation fee is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getEndpoint = (role) => {
    switch (role) {
      case "BranchManager":
        return "http://localhost:4000/api/v1/user/branch-manager/addnew";
      case "Doctor":
        return "http://localhost:4000/api/v1/user/doctor/addnew";
      case "Receptionist":
        return "http://localhost:4000/api/v1/user/receptionist/addnew";
      case "Admin":
      default:
        return "http://localhost:4000/api/v1/user/admin/addnew";
    }
  };

  const handleAddNewUser = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setLoading(true);
    try {
      const submitData = { ...formData };
      
      // Auto-fill clinicId for Admin users (non-SuperAdmin)
      if (user?.role === "Admin") {
        submitData.clinicId = user.clinicId;
      }

      // For Doctor role, add working hours and days
      if (submitData.role === "Doctor") {
        submitData.workingHours = JSON.stringify({ start: "09:00", end: "17:00" });
        submitData.workingDays = JSON.stringify(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
      }

      const endpoint = getEndpoint(submitData.role);

      const response = await axios.post(
        endpoint,
        submitData,
        {
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        }
      );
      
      toast.success(response.data.message);
      navigateTo("/dashboard");
      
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
        role: "Admin",
        clinicId: "",
        branchId: "",
        doctorDepartment: "",
        specialization: "",
        qualification: "",
        experience: "",
        consultationFee: ""
      });
      setSelectedRole("Admin");
      
    } catch (error) {
      console.error("Registration error:", error);
      const errorMessage = error.response?.data?.message || "Failed to register user. Please try again.";
      toast.error(errorMessage);
      
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  const getRoleDisplayName = (role) => {
    const roleNames = {
      "Admin": "Administrator",
      "BranchManager": "Branch Manager",
      "Doctor": "Doctor",
      "Receptionist": "Receptionist"
    };
    return roleNames[role] || role;
  };

  // Check if branch selection should be enabled
  const isBranchSelectionEnabled = () => {
    if (user?.role === "Admin") return true; // Admin always has branches from their clinic
    if (user?.role === "SuperAdmin") return !!formData.clinicId; // SuperAdmin needs clinic selected first
    return false;
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  return (
    <section className="clinic-admin-page">
      <div className="clinic-admin-container">
        <div className="clinic-admin-header">
          <div className="admin-header-content">
            <div className="admin-icon">
              <MdPersonAdd />
            </div>
            <div>
              <h1>Add New User</h1>
              <p>Create a new account for clinic management</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleAddNewUser} className="clinic-admin-form">
          <div className="form-grid">
            <div className="form-section">
              <div className="section-header">
                <h3>User Details</h3>
                <p>Enter the personal information for the new user</p>
              </div>

              {/* Role Selection */}
              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="role" className="form-label">
                    Role *
                  </label>
                  <select
                    id="role"
                    name="role"
                    value={formData.role}
                    onChange={handleInputChange}
                    className={`form-input ${errors.role ? 'error' : ''}`}
                  >
                    <option value="">Select Role</option>
                    {getRoleOptions().map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {errors.role && (
                    <span className="error-text">{errors.role}</span>
                  )}
                </div>
              </div>
              
              {/* Clinic Selection for SuperAdmin */}
              {(user?.role === "SuperAdmin" && ["Admin", "Doctor", "Receptionist", "BranchManager"].includes(selectedRole)) && (
                <div className="form-group-row">
                  <div className="form-group full-width">
                    <label htmlFor="clinicId" className="form-label">
                      Clinic *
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
                </div>
              )}

              {/* Branch Selection for Branch Manager and Receptionist */}
              {["BranchManager", "Receptionist"].includes(selectedRole) && (
                <div className="form-group-row">
                  <div className="form-group full-width">
                    <label htmlFor="branchId" className="form-label">
                      Branch *
                    </label>
                    <select
                      id="branchId"
                      name="branchId"
                      value={formData.branchId}
                      onChange={handleInputChange}
                      className={`form-input ${errors.branchId ? 'error' : ''}`}
                      disabled={!isBranchSelectionEnabled()}
                    >
                      <option value="">Select Branch</option>
                      {branches.map(branch => (
                        <option key={branch._id} value={branch._id}>
                          {branch.name} ({branch.code}) - {branch.clinicId?.name || 'Clinic'}
                        </option>
                      ))}
                    </select>
                    {errors.branchId && (
                      <span className="error-text">{errors.branchId}</span>
                    )}
                    {!isBranchSelectionEnabled() && user?.role === "SuperAdmin" && (
                      <span className="info-text">Please select a clinic first</span>
                    )}
                    {branches.length === 0 && isBranchSelectionEnabled() && (
                      <span className="error-text">No branches available</span>
                    )}
                  </div>
                </div>
              )}

              {/* Doctor Specific Fields */}
              {selectedRole === "Doctor" && (
                <>
                  <div className="form-group-row">
                    <div className="form-group">
                      <label htmlFor="doctorDepartment" className="form-label">
                        Department *
                      </label>
                      <select
                        id="doctorDepartment"
                        name="doctorDepartment"
                        value={formData.doctorDepartment}
                        onChange={handleInputChange}
                        className={`form-input ${errors.doctorDepartment ? 'error' : ''}`}
                      >
                        <option value="">Select Department</option>
                        <option value="Cardiology">Cardiology</option>
                        <option value="Neurology">Neurology</option>
                        <option value="Orthopedics">Orthopedics</option>
                        <option value="Pediatrics">Pediatrics</option>
                        <option value="Dermatology">Dermatology</option>
                        <option value="Ophthalmology">Ophthalmology</option>
                        <option value="Dentistry">Dentistry</option>
                        <option value="Psychiatry">Psychiatry</option>
                        <option value="Radiology">Radiology</option>
                        <option value="Emergency">Emergency</option>
                        <option value="General Surgery">General Surgery</option>
                        <option value="Internal Medicine">Internal Medicine</option>
                        <option value="Gynecology">Gynecology</option>
                        <option value="Urology">Urology</option>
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
                        placeholder="e.g., Heart Surgeon"
                      />
                    </div>
                  </div>

                  <div className="form-group-row">
                    <div className="form-group">
                      <label htmlFor="qualification" className="form-label">
                        Qualification *
                      </label>
                      <input
                        type="text"
                        id="qualification"
                        name="qualification"
                        value={formData.qualification}
                        onChange={handleInputChange}
                        className={`form-input ${errors.qualification ? 'error' : ''}`}
                        placeholder="e.g., MBBS, MD, etc."
                      />
                      {errors.qualification && (
                        <span className="error-text">{errors.qualification}</span>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="experience" className="form-label">
                        Experience (Years) *
                      </label>
                      <input
                        type="number"
                        id="experience"
                        name="experience"
                        value={formData.experience}
                        onChange={handleInputChange}
                        className={`form-input ${errors.experience ? 'error' : ''}`}
                        placeholder="Years of experience"
                        min="0"
                        max="50"
                      />
                      {errors.experience && (
                        <span className="error-text">{errors.experience}</span>
                      )}
                    </div>
                  </div>

                  <div className="form-group-row">
                    <div className="form-group">
                      <label htmlFor="consultationFee" className="form-label">
                        Consultation Fee (PKR) *
                      </label>
                      <input
                        type="number"
                        id="consultationFee"
                        name="consultationFee"
                        value={formData.consultationFee}
                        onChange={handleInputChange}
                        className={`form-input ${errors.consultationFee ? 'error' : ''}`}
                        placeholder="Fee in PKR"
                        min="0"
                      />
                      {errors.consultationFee && (
                        <span className="error-text">{errors.consultationFee}</span>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Basic Personal Information */}
              <div className="form-group-row">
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

              <div className="form-group-row">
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
                    placeholder="user@clinic.com"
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

              <div className="form-group-row">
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

          <div className="form-actions">
            <button 
              type="button" 
              className="cancel-btn"
              onClick={() => navigateTo('/dashboard')}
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
                  Creating User...
                </>
              ) : (
                <>
                  <MdPersonAdd className="btn-icon" />
                  Create {getRoleDisplayName(selectedRole)}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default AddNewAdmin;