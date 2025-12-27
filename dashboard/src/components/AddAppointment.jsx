import React, { useContext, useEffect, useState } from "react";
import { Context } from "../main";
import { useNavigate, useLocation } from "react-router-dom";
import { api } from "../api/client";
import { toast } from "react-toastify";
import {
  MdArrowBack,
  MdCalendarToday,
  MdPerson,
  MdLocalHospital,
  MdPayment,
  MdMedicalServices,
  MdVideoCall,
  MdPhone,
  MdPersonPin,
  MdCheckCircle
} from "react-icons/md";
import "../styles/AddAppointment.css";

const AddAppointment = () => {
  const [formData, setFormData] = useState({
    patientId: "",
    patientInfo: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      nic: "",
      dob: "",
      gender: "",
      address: "",
      emergencyContact: {
        name: "",
        phone: "",
        relationship: ""
      }
    },
    doctorId: "",
    appointmentDetails: {
      date: "",
      time: "",
      duration: 30,
      department: "",
      type: "New",
      priority: "Medium",
      mode: "In-Person"
    },
    medicalInfo: {
      symptoms: "",
      chiefComplaint: "",
      medicalHistory: "",
      allergies: [],
      currentMedications: [],
      vitalSigns: {
        bloodPressure: "",
        heartRate: "",
        temperature: "",
        weight: "",
        height: ""
      }
    },
    clinicInfo: {
      branchId: "",
      roomNumber: ""
    },
    financialInfo: {
      consultationFee: 0,
      paymentStatus: "Pending",
      paymentMethod: "None",
      insuranceInfo: {
        provider: "",
        policyNumber: "",
        coverage: 0
      },
      discounts: []
    }
  });

  const [doctors, setDoctors] = useState([]);
  const [branches, setBranches] = useState([]);
  const [patients, setPatients] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [patientData, setPatientData] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [calculatedFee, setCalculatedFee] = useState(0);

  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useContext(Context);

  const searchParams = new URLSearchParams(location.search);
  const patientIdFromUrl = searchParams.get("patientId");

  // Simple deep clone function
  const deepClone = (obj) => {
    if (obj === null || typeof obj !== "object") return obj;
    if (obj instanceof Date) return new Date(obj.getTime());
    if (obj instanceof Array) return obj.map(item => deepClone(item));
    if (obj instanceof Object) {
      const clonedObj = {};
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          clonedObj[key] = deepClone(obj[key]);
        }
      }
      return clonedObj;
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    fetchDoctorsBranchesAndPatients();
    if (patientIdFromUrl) {
      fetchPatientData(patientIdFromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientIdFromUrl, isAuthenticated]);

  useEffect(() => {
    if (formData.doctorId && formData.appointmentDetails.date) {
      fetchAvailableSlots();
    } else {
      setAvailableSlots([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.doctorId, formData.appointmentDetails.date, formData.appointmentDetails.duration]);

  useEffect(() => {
    if (formData.doctorId && doctors.length > 0) {
      const selectedDoctor = doctors.find(
        (doc) => doc._id === formData.doctorId
      );
      if (selectedDoctor) {
        const fee = selectedDoctor.consultationFee || 0;
        setCalculatedFee(fee);
        setFormData((prev) => {
          const next = deepClone(prev);
          next.financialInfo.consultationFee = fee;
          return next;
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.doctorId, doctors]);

  const fetchDoctorsBranchesAndPatients = async () => {
    try {
      setLoading(true);
      
      // Use Promise.allSettled to handle individual failures gracefully
      const [doctorsRes, branchesRes, patientsRes] = await Promise.allSettled([
        api.get("/user/doctors"),
        api.get("/branch/all"),
        api.get("/user/patients")
      ]);

      // Handle doctors response
      if (doctorsRes.status === 'fulfilled') {
        setDoctors(doctorsRes.value.data.doctors || []);
      } else {
        console.error("Failed to fetch doctors:", doctorsRes.reason);
        toast.error("Failed to load doctors");
      }

      // Handle branches response
      if (branchesRes.status === 'fulfilled') {
        setBranches(branchesRes.value.data.branches || []);
      } else {
        console.error("Failed to fetch branches:", branchesRes.reason);
        toast.error("Failed to load branches");
        setBranches([]);
      }

      // Handle patients response
      if (patientsRes.status === 'fulfilled') {
        setPatients(patientsRes.value.data.patients || []);
      } else {
        console.error("Failed to fetch patients:", patientsRes.reason);
        toast.error("Failed to load patients");
      }

    } catch (error) {
      console.error("Unexpected error:", error);
      toast.error("Failed to load form data");
    } finally {
      setLoading(false);
    }
  };

  const fetchPatientData = async (patientId) => {
    try {
      // Try to find patient in already loaded patients list
      let patient = patients.find(p => p._id === patientId);

      // If not found locally, try fetching from API
      if (!patient) {
        try {
          const res = await api.get(`/user/${patientId}`);
          if (res.data && res.data.user) {
            patient = res.data.user;
          }
        } catch (e) {
          console.error("Failed to fetch patient:", e);
        }
      }

      if (!patient) {
        toast.error("Patient not found");
        return;
      }

      setPatientData(patient);
      setFormData(prev => ({
        ...deepClone(prev),
        patientId: patient._id,
        patientInfo: {
          firstName: patient.firstName || "",
          lastName: patient.lastName || "",
          email: patient.email || "",
          phone: patient.phone || "",
          nic: patient.nic || "",
          dob: patient.dob ? new Date(patient.dob).toISOString().split("T")[0] : "",
          gender: patient.gender || "",
          address: patient.address || "",
          emergencyContact: prev.patientInfo.emergencyContact
        }
      }));

      toast.success(`Patient ${patient.firstName} ${patient.lastName} loaded successfully!`);
    } catch (error) {
      console.error("Failed to fetch patient data:", error);
      toast.error("Failed to load patient data");
    }
  };

  const fetchAvailableSlots = async () => {
    if (!formData.doctorId || !formData.appointmentDetails.date) return;

    try {
      setLoadingSlots(true);
      const { data } = await api.get("/appointment/available-slots", {
        params: {
          doctorId: formData.doctorId,
          date: formData.appointmentDetails.date,
          duration: formData.appointmentDetails.duration
        }
      });
      setAvailableSlots(data.availableSlots || []);
    } catch (error) {
      console.error("Failed to fetch available slots:", error);
      setAvailableSlots([]);
      toast.error("Failed to fetch available slots");
    } finally {
      setLoadingSlots(false);
    }
  };

  // Simplified state update functions
  const handleInputChange = (path, value) => {
    setFormData(prev => {
      const next = deepClone(prev);
      const keys = path.split('.');
      let current = next;
      
      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) current[keys[i]] = {};
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = value;
      return next;
    });
  };

  const handleArrayChange = (path, value, index) => {
    setFormData(prev => {
      const next = deepClone(prev);
      const keys = path.split('.');
      let current = next;
      
      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }
      
      const arr = current[keys[keys.length - 1]];
      if (index !== undefined) {
        arr[index] = value;
      } else {
        arr.push(value);
      }
      
      return next;
    });
  };

  const handleRemoveArrayItem = (path, index) => {
    setFormData(prev => {
      const next = deepClone(prev);
      const keys = path.split('.');
      let current = next;
      
      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]].splice(index, 1);
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Basic validation
      if (!formData.patientInfo.firstName || !formData.patientInfo.lastName) {
        toast.error("Patient name is required");
        return;
      }

      if (!formData.doctorId || !formData.appointmentDetails.date || !formData.appointmentDetails.time) {
        toast.error("Please select doctor, date, and time");
        return;
      }

      const payload = deepClone(formData);
      const { data } = await api.post("/appointment/post", payload);
      toast.success(data.message);
      navigate("/appointments");
    } catch (error) {
      console.error("Failed to create appointment:", error);
      const msg = error?.response?.data?.message || error?.message || "Failed to create appointment";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    // Basic validation before proceeding
    if (currentStep === 1) {
      if (!formData.patientInfo.firstName || !formData.patientInfo.lastName || !formData.patientInfo.email) {
        toast.error("Please fill in required patient information");
        return;
      }
    } else if (currentStep === 2) {
      if (!formData.doctorId || !formData.appointmentDetails.date || !formData.appointmentDetails.time) {
        toast.error("Please select doctor, date, and time");
        return;
      }
    }
    setCurrentStep(prev => Math.min(prev + 1, 4));
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const getMinDate = () => {
    return new Date().toISOString().split("T")[0];
  };

  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 3);
    return maxDate.toISOString().split("T")[0];
  };

  if (!isAuthenticated) {
    return null;
  }

  const steps = [
    { number: 1, title: "Patient Info", icon: <MdPerson /> },
    { number: 2, title: "Appointment Details", icon: <MdCalendarToday /> },
    { number: 3, title: "Medical Information", icon: <MdMedicalServices /> },
    { number: 4, title: "Review & Confirm", icon: <MdPayment /> }
  ];

  const selectedDoctor = doctors.find(d => d._id === formData.doctorId);
  const selectedBranch = branches.find(b => b._id === formData.clinicInfo.branchId);

  // Filter doctors by selected branch
  const filteredDoctors = formData.clinicInfo.branchId 
    ? doctors.filter(doctor => 
        doctor.branchId === formData.clinicInfo.branchId || 
        !doctor.branchId // Include doctors without branch assignment
      )
    : doctors;

  return (
    <section className="add-appointment-page">
      <div className="add-appointment-container">
        {/* Header */}
        <div className="appointment-header">
          <button className="back-btn" onClick={() => navigate("/appointments")}>
            <MdArrowBack />
            Back to Appointments
          </button>
          <h1>Schedule New Appointment</h1>
          <p>
            {patientData
              ? `Creating appointment for ${patientData.firstName} ${patientData.lastName}`
              : "Fill in the details to schedule an appointment"}
          </p>
        </div>

        {/* Patient Selection */}
        {!patientData && (
          <div className="patient-selection-section">
            <h3>Select Patient</h3>
            <select
              value={formData.patientId}
              onChange={(e) => {
                const patientId = e.target.value;
                if (patientId) {
                  fetchPatientData(patientId);
                } else {
                  setPatientData(null);
                  setFormData(prev => ({
                    ...prev,
                    patientId: "",
                    patientInfo: {
                      firstName: "",
                      lastName: "",
                      email: "",
                      phone: "",
                      nic: "",
                      dob: "",
                      gender: "",
                      address: "",
                      emergencyContact: { name: "", phone: "", relationship: "" }
                    }
                  }));
                }
              }}
              className="patient-select"
            >
              <option value="">Select Existing Patient</option>
              {patients.map((patient) => (
                <option key={patient._id} value={patient._id}>
                  {patient.firstName} {patient.lastName} - {patient.email} - {patient.phone}
                </option>
              ))}
            </select>
            <p className="selection-note">Or fill in patient details manually below</p>
          </div>
        )}

        {/* Patient Info Banner */}
        {patientData && (
          <div className="patient-banner">
            <div className="patient-banner-content">
              <div className="patient-avatar">
                {patientData.firstName?.charAt(0)}
                {patientData.lastName?.charAt(0)}
              </div>
              <div className="patient-info">
                <h4>
                  {patientData.firstName} {patientData.lastName}
                </h4>
                <p>
                  Email: {patientData.email} | Phone: {patientData.phone} | NIC: {patientData.nic}
                </p>
              </div>
              <button
                className="change-patient-btn"
                onClick={() => {
                  setPatientData(null);
                  setFormData(prev => ({
                    ...prev,
                    patientId: "",
                    patientInfo: {
                      firstName: "",
                      lastName: "",
                      email: "",
                      phone: "",
                      nic: "",
                      dob: "",
                      gender: "",
                      address: "",
                      emergencyContact: { name: "", phone: "", relationship: "" }
                    }
                  }));
                }}
              >
                Change Patient
              </button>
            </div>
          </div>
        )}

        {/* Progress Steps */}
        <div className="progress-steps">
          {steps.map((step, index) => (
            <div
              key={step.number}
              className={`step ${currentStep >= step.number ? "active" : ""} ${
                currentStep > step.number ? "completed" : ""
              }`}
            >
              <div className="step-icon">{currentStep > step.number ? <MdCheckCircle /> : step.icon}</div>
              <div className="step-content">
                <span className="step-number">Step {step.number}</span>
                <span className="step-title">{step.title}</span>
              </div>
              {index < steps.length - 1 && <div className="step-connector"></div>}
            </div>
          ))}
        </div>

        {/* Appointment Form */}
        <form onSubmit={handleSubmit} className="appointment-form">
          {/* Step 1: Patient Information */}
          {currentStep === 1 && (
            <div className="form-step">
              <h3>Patient Information</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label>First Name *</label>
                  <input
                    type="text"
                    value={formData.patientInfo.firstName}
                    onChange={(e) => handleInputChange("patientInfo.firstName", e.target.value)}
                    required
                    disabled={!!patientData}
                  />
                </div>
                <div className="form-group">
                  <label>Last Name *</label>
                  <input
                    type="text"
                    value={formData.patientInfo.lastName}
                    onChange={(e) => handleInputChange("patientInfo.lastName", e.target.value)}
                    required
                    disabled={!!patientData}
                  />
                </div>
                <div className="form-group">
                  <label>Email *</label>
                  <input
                    type="email"
                    value={formData.patientInfo.email}
                    onChange={(e) => handleInputChange("patientInfo.email", e.target.value)}
                    required
                    disabled={!!patientData}
                  />
                </div>
                <div className="form-group">
                  <label>Phone *</label>
                  <input
                    type="tel"
                    value={formData.patientInfo.phone}
                    onChange={(e) => handleInputChange("patientInfo.phone", e.target.value)}
                    required
                    disabled={!!patientData}
                  />
                </div>
                <div className="form-group">
                  <label>NIC *</label>
                  <input
                    type="text"
                    value={formData.patientInfo.nic}
                    onChange={(e) => handleInputChange("patientInfo.nic", e.target.value)}
                    required
                    disabled={!!patientData}
                  />
                </div>
                <div className="form-group">
                  <label>Date of Birth *</label>
                  <input
                    type="date"
                    value={formData.patientInfo.dob}
                    onChange={(e) => handleInputChange("patientInfo.dob", e.target.value)}
                    required
                    disabled={!!patientData}
                    max={getMinDate()}
                  />
                </div>
                <div className="form-group">
                  <label>Gender *</label>
                  <select
                    value={formData.patientInfo.gender}
                    onChange={(e) => handleInputChange("patientInfo.gender", e.target.value)}
                    required
                    disabled={!!patientData}
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-group full-width">
                  <label>Address *</label>
                  <textarea
                    value={formData.patientInfo.address}
                    onChange={(e) => handleInputChange("patientInfo.address", e.target.value)}
                    rows="3"
                    required
                    disabled={!!patientData}
                  />
                </div>

                {/* Emergency Contact */}
                <div className="form-section full-width">
                  <h4>Emergency Contact (Optional)</h4>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Contact Name</label>
                      <input
                        type="text"
                        value={formData.patientInfo.emergencyContact.name}
                        onChange={(e) => handleInputChange("patientInfo.emergencyContact.name", e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label>Contact Phone</label>
                      <input
                        type="tel"
                        value={formData.patientInfo.emergencyContact.phone}
                        onChange={(e) => handleInputChange("patientInfo.emergencyContact.phone", e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label>Relationship</label>
                      <input
                        type="text"
                        value={formData.patientInfo.emergencyContact.relationship}
                        onChange={(e) => handleInputChange("patientInfo.emergencyContact.relationship", e.target.value)}
                        placeholder="e.g., Spouse, Parent"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Appointment Details */}
          {currentStep === 2 && (
            <div className="form-step">
              <h3>Appointment Details</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label>Department *</label>
                  <select
                    value={formData.appointmentDetails.department}
                    onChange={(e) => handleInputChange("appointmentDetails.department", e.target.value)}
                    required
                  >
                    <option value="">Select Department</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="Dermatology">Dermatology</option>
                    <option value="Neurology">Neurology</option>
                    <option value="Orthopedics">Orthopedics</option>
                    <option value="Pediatrics">Pediatrics</option>
                    <option value="General Medicine">General Medicine</option>
                    <option value="Dentistry">Dentistry</option>
                    <option value="Ophthalmology">Ophthalmology</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Branch *</label>
                  <select
                    value={formData.clinicInfo.branchId}
                    onChange={(e) => handleInputChange("clinicInfo.branchId", e.target.value)}
                    required
                  >
                    <option value="">Select Branch</option>
                    {branches.map((branch) => (
                      <option key={branch._id} value={branch._id}>
                        {branch.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Doctor *</label>
                  <select
                    value={formData.doctorId}
                    onChange={(e) => handleInputChange("doctorId", e.target.value)}
                    required
                  >
                    <option value="">Select Doctor</option>
                    {filteredDoctors.map((doctor) => (
                      <option key={doctor._id} value={doctor._id}>
                        Dr. {doctor.firstName} {doctor.lastName} - {doctor.specialization} (${doctor.consultationFee || 0})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Appointment Date *</label>
                  <input
                    type="date"
                    value={formData.appointmentDetails.date}
                    onChange={(e) => handleInputChange("appointmentDetails.date", e.target.value)}
                    min={getMinDate()}
                    max={getMaxDate()}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Appointment Time *</label>
                  <select
                    value={formData.appointmentDetails.time}
                    onChange={(e) => handleInputChange("appointmentDetails.time", e.target.value)}
                    required
                    disabled={!formData.doctorId || !formData.appointmentDetails.date || loadingSlots}
                  >
                    <option value="">Select Time</option>
                    {loadingSlots ? (
                      <option>Loading available slots...</option>
                    ) : availableSlots.length > 0 ? (
                      availableSlots.map((slot) => (
                        <option key={slot.time} value={slot.time}>
                          {slot.time} - {slot.end} ({slot.duration} min)
                        </option>
                      ))
                    ) : (
                      <option>No slots available</option>
                    )}
                  </select>
                </div>
                <div className="form-group">
                  <label>Duration (minutes)</label>
                  <select
                    value={formData.appointmentDetails.duration}
                    onChange={(e) => handleInputChange("appointmentDetails.duration", parseInt(e.target.value))}
                  >
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>60 minutes</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Appointment Type</label>
                  <select
                    value={formData.appointmentDetails.type}
                    onChange={(e) => handleInputChange("appointmentDetails.type", e.target.value)}
                  >
                    <option value="New">New Visit</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="Emergency">Emergency</option>
                    <option value="Routine Checkup">Routine Checkup</option>
                    <option value="Consultation">Consultation</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select
                    value={formData.appointmentDetails.priority}
                    onChange={(e) => handleInputChange("appointmentDetails.priority", e.target.value)}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Emergency">Emergency</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Appointment Mode</label>
                  <div className="mode-selector">
                    <label className="mode-option">
                      <input
                        type="radio"
                        name="mode"
                        value="In-Person"
                        checked={formData.appointmentDetails.mode === "In-Person"}
                        onChange={(e) => handleInputChange("appointmentDetails.mode", e.target.value)}
                      />
                      <MdPersonPin />
                      <span>In-Person</span>
                    </label>
                    <label className="mode-option">
                      <input
                        type="radio"
                        name="mode"
                        value="Video Call"
                        checked={formData.appointmentDetails.mode === "Video Call"}
                        onChange={(e) => handleInputChange("appointmentDetails.mode", e.target.value)}
                      />
                      <MdVideoCall />
                      <span>Video Call</span>
                    </label>
                    <label className="mode-option">
                      <input
                        type="radio"
                        name="mode"
                        value="Phone Call"
                        checked={formData.appointmentDetails.mode === "Phone Call"}
                        onChange={(e) => handleInputChange("appointmentDetails.mode", e.target.value)}
                      />
                      <MdPhone />
                      <span>Phone Call</span>
                    </label>
                  </div>
                </div>
                {formData.appointmentDetails.mode === "In-Person" && (
                  <div className="form-group">
                    <label>Room Number (Optional)</label>
                    <input
                      type="text"
                      value={formData.clinicInfo.roomNumber}
                      onChange={(e) => handleInputChange("clinicInfo.roomNumber", e.target.value)}
                      placeholder="e.g., Room 101"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 3: Medical Information */}
          {currentStep === 3 && (
            <div className="form-step">
              <h3>Medical Information</h3>
              <div className="form-grid">
                <div className="form-group full-width">
                  <label>Chief Complaint *</label>
                  <input
                    type="text"
                    value={formData.medicalInfo.chiefComplaint}
                    onChange={(e) => handleInputChange("medicalInfo.chiefComplaint", e.target.value)}
                    placeholder="Brief description of the main reason for visit"
                    required
                  />
                </div>
                <div className="form-group full-width">
                  <label>Symptoms</label>
                  <textarea
                    value={formData.medicalInfo.symptoms}
                    onChange={(e) => handleInputChange("medicalInfo.symptoms", e.target.value)}
                    rows="3"
                    placeholder="Describe symptoms in detail..."
                  />
                </div>
                <div className="form-group full-width">
                  <label>Medical History</label>
                  <textarea
                    value={formData.medicalInfo.medicalHistory}
                    onChange={(e) => handleInputChange("medicalInfo.medicalHistory", e.target.value)}
                    rows="2"
                    placeholder="Any relevant medical history..."
                  />
                </div>

                {/* Allergies */}
                <div className="form-group full-width">
                  <label>Allergies</label>
                  <div className="array-input">
                    {formData.medicalInfo.allergies.map((allergy, index) => (
                      <div key={index} className="array-item">
                        <input
                          type="text"
                          value={allergy}
                          onChange={(e) => handleArrayChange("medicalInfo.allergies", e.target.value, index)}
                          placeholder="Enter allergy"
                        />
                        <button
                          type="button"
                          className="remove-item"
                          onClick={() => handleRemoveArrayItem("medicalInfo.allergies", index)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button type="button" className="add-item" onClick={() => handleArrayChange("medicalInfo.allergies", "")}>
                      + Add Allergy
                    </button>
                  </div>
                </div>

                {/* Current Medications */}
                <div className="form-group full-width">
                  <label>Current Medications</label>
                  <div className="array-input">
                    {formData.medicalInfo.currentMedications.map((medication, index) => (
                      <div key={index} className="array-item">
                        <input
                          type="text"
                          value={medication}
                          onChange={(e) => handleArrayChange("medicalInfo.currentMedications", e.target.value, index)}
                          placeholder="Enter medication"
                        />
                        <button
                          type="button"
                          className="remove-item"
                          onClick={() => handleRemoveArrayItem("medicalInfo.currentMedications", index)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button type="button" className="add-item" onClick={() => handleArrayChange("medicalInfo.currentMedications", "")}>
                      + Add Medication
                    </button>
                  </div>
                </div>

                {/* Vital Signs */}
                <div className="form-section full-width">
                  <h4>Vital Signs (Optional)</h4>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Blood Pressure</label>
                      <input
                        type="text"
                        value={formData.medicalInfo.vitalSigns.bloodPressure}
                        onChange={(e) => handleInputChange("medicalInfo.vitalSigns.bloodPressure", e.target.value)}
                        placeholder="e.g., 120/80"
                      />
                    </div>
                    <div className="form-group">
                      <label>Heart Rate (bpm)</label>
                      <input
                        type="number"
                        value={formData.medicalInfo.vitalSigns.heartRate}
                        onChange={(e) => handleInputChange("medicalInfo.vitalSigns.heartRate", e.target.value)}
                        placeholder="e.g., 72"
                      />
                    </div>
                    <div className="form-group">
                      <label>Temperature (°C)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={formData.medicalInfo.vitalSigns.temperature}
                        onChange={(e) => handleInputChange("medicalInfo.vitalSigns.temperature", e.target.value)}
                        placeholder="e.g., 36.6"
                      />
                    </div>
                    <div className="form-group">
                      <label>Weight (kg)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={formData.medicalInfo.vitalSigns.weight}
                        onChange={(e) => handleInputChange("medicalInfo.vitalSigns.weight", e.target.value)}
                        placeholder="e.g., 70.5"
                      />
                    </div>
                    <div className="form-group">
                      <label>Height (cm)</label>
                      <input
                        type="number"
                        value={formData.medicalInfo.vitalSigns.height}
                        onChange={(e) => handleInputChange("medicalInfo.vitalSigns.height", e.target.value)}
                        placeholder="e.g., 175"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Review & Confirm */}
          {currentStep === 4 && (
            <div className="form-step">
              <h3>Review & Confirm</h3>
              <div className="review-section">
                <div className="review-card">
                  <h4>Patient Information</h4>
                  <div className="review-grid">
                    <div>
                      <strong>Name:</strong> {formData.patientInfo.firstName} {formData.patientInfo.lastName}
                    </div>
                    <div>
                      <strong>Email:</strong> {formData.patientInfo.email}
                    </div>
                    <div>
                      <strong>Phone:</strong> {formData.patientInfo.phone}
                    </div>
                    <div>
                      <strong>NIC:</strong> {formData.patientInfo.nic}
                    </div>
                    <div>
                      <strong>Gender:</strong> {formData.patientInfo.gender}
                    </div>
                    <div>
                      <strong>Date of Birth:</strong> {formData.patientInfo.dob}
                    </div>
                  </div>
                </div>

                <div className="review-card">
                  <h4>Appointment Details</h4>
                  <div className="review-grid">
                    <div>
                      <strong>Department:</strong> {formData.appointmentDetails.department}
                    </div>
                    <div>
                      <strong>Doctor:</strong> Dr. {selectedDoctor?.firstName || ""} {selectedDoctor?.lastName || ""}
                    </div>
                    <div>
                      <strong>Date:</strong> {formData.appointmentDetails.date}
                    </div>
                    <div>
                      <strong>Time:</strong> {formData.appointmentDetails.time}
                    </div>
                    <div>
                      <strong>Duration:</strong> {formData.appointmentDetails.duration} minutes
                    </div>
                    <div>
                      <strong>Type:</strong> {formData.appointmentDetails.type}
                    </div>
                    <div>
                      <strong>Priority:</strong> {formData.appointmentDetails.priority}
                    </div>
                    <div>
                      <strong>Mode:</strong> {formData.appointmentDetails.mode}
                    </div>
                  </div>
                </div>

                <div className="review-card">
                  <h4>Medical Information</h4>
                  <div className="review-grid">
                    <div>
                      <strong>Chief Complaint:</strong> {formData.medicalInfo.chiefComplaint || "Not specified"}
                    </div>
                    <div>
                      <strong>Symptoms:</strong> {formData.medicalInfo.symptoms || "Not specified"}
                    </div>
                    <div>
                      <strong>Allergies:</strong>{" "}
                      {formData.medicalInfo.allergies.length > 0 ? formData.medicalInfo.allergies.join(", ") : "None"}
                    </div>
                    <div>
                      <strong>Medications:</strong>{" "}
                      {formData.medicalInfo.currentMedications.length > 0
                        ? formData.medicalInfo.currentMedications.join(", ")
                        : "None"}
                    </div>
                  </div>
                </div>

                <div className="review-card">
                  <h4>Financial Information</h4>
                  <div className="review-grid">
                    <div>
                      <strong>Consultation Fee:</strong> ${calculatedFee}
                    </div>
                    <div>
                      <strong>Payment Status:</strong> {formData.financialInfo.paymentStatus}
                    </div>
                    <div>
                      <strong>Payment Method:</strong> {formData.financialInfo.paymentMethod}
                    </div>
                  </div>
                </div>
              </div>

              <div className="form-group checkbox-group full-width">
                <label className="checkbox-label">
                  <input type="checkbox" required />
                  <span className="checkmark"></span>
                  I confirm that all information provided is accurate and I agree to the terms of service.
                </label>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="form-navigation">
            <button type="button" className="btn-prev" onClick={prevStep} disabled={currentStep === 1}>
              Previous
            </button>

            {currentStep < 4 ? (
              <button type="button" className="btn-next" onClick={nextStep}>
                Next
              </button>
            ) : (
              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? "Scheduling..." : "Schedule Appointment"}
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
};

export default AddAppointment;