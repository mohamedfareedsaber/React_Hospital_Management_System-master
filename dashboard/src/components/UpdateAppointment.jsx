import React, { useContext, useState, useEffect } from "react";
import { Context } from "../main";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { api } from "../api/client";
import { 
  MdCalendarToday,
  MdPerson,
  MdEmail,
  MdPhone,
  MdLocationOn,
  MdMedicalServices,
  MdUpdate
} from "react-icons/md";

const UpdateAppointment = () => {
  const { isAuthenticated, user } = useContext(Context);
  const { id } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [formData, setFormData] = useState({
    status: "",
    notes: "",
    cancellationReason: "",
    medicalNotes: {
      diagnosis: "",
      prescription: "",
      testsRecommended: [],
      advice: ""
    },
    followUpDate: "",
    priority: ""
  });
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [errors, setErrors] = useState({});

  const navigate = useNavigate();

  useEffect(() => {
    fetchAppointment();
  }, [id]);

  const fetchAppointment = async () => {
    try {
      setFetchLoading(true);
      let path = `/appointment/${id}`;
      if (user?.role === "Doctor") path = `/appointment/doctor/appointments/${id}`;
      else if (user?.role === "Receptionist") path = `/appointment/receptionist/appointments/${id}`;
      else if (user?.role === "BranchManager") path = `/appointment/branch/appointments/${id}`;
      else if (user?.role === "Patient") path = `/appointment/patient/appointments/${id}`;
      const response = await api.get(path);
      setAppointment(response.data.appointment);
      setFormData({
        status: response.data.appointment.status,
        notes: response.data.appointment.notes || "",
        cancellationReason: response.data.appointment.cancellationReason?.reason || "",
        medicalNotes: response.data.appointment.medicalNotes || {
          diagnosis: "",
          prescription: "",
          testsRecommended: [],
          advice: ""
        },
        followUpDate: response.data.appointment.followUpDate || "",
        priority: response.data.appointment.priority
      });
    } catch (error) {
      console.error("Failed to fetch appointment:", error);
      toast.error("Failed to load appointment details");
    } finally {
      setFetchLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    if (name.startsWith('medicalNotes.')) {
      const field = name.replace('medicalNotes.', '');
      setFormData(prev => ({
        ...prev,
        medicalNotes: {
          ...prev.medicalNotes,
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

  const handleTestsChange = (e) => {
    const tests = e.target.value.split(',').map(test => test.trim()).filter(test => test);
    setFormData(prev => ({
      ...prev,
      medicalNotes: {
        ...prev.medicalNotes,
        testsRecommended: tests
      }
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.status) newErrors.status = "Status is required";
    if (formData.status === "Cancelled" && !formData.cancellationReason.trim()) {
      newErrors.cancellationReason = "Cancellation reason is required when cancelling appointment";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleUpdateAppointment = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setLoading(true);
    try {
      const updateData = { ...formData };
      
      // Prepare data for API
      if (formData.medicalNotes) {
        updateData.medicalNotes = formData.medicalNotes;
      }
      
      if (formData.status === "Cancelled") {
        updateData.cancellationReason = {
          reason: formData.cancellationReason,
          notes: formData.notes
        };
      }

      let path = `/appointment/update/${id}`;
      if (user?.role === "Doctor") path = `/appointment/doctor/appointments/${id}`;
      else if (user?.role === "Receptionist") path = `/appointment/receptionist/update/${id}`;
      else if (user?.role === "BranchManager") path = `/appointment/branch/update/${id}`;
      const response = await api.put(path, updateData, { headers: { "Content-Type": "application/json" } });
      
      toast.success(response.data.message);
      navigate("/appointments");
      
    } catch (error) {
      console.error("Update error:", error);
      const errorMessage = error.response?.data?.message || "Failed to update appointment. Please try again.";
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
        <p>Loading appointment details...</p>
      </div>
    );
  }

  if (!appointment) {
    return <Navigate to="/appointments" />;
  }

  return (
    <section className="update-appointment-page">
      <div className="update-appointment-container">
        <div className="update-appointment-header">
          <div className="header-content">
            <div className="header-icon">
              <MdCalendarToday />
            </div>
            <div>
              <h1>Update Appointment</h1>
              <p>Update appointment details and status</p>
              <div className="appointment-number">
                Appointment: {appointment.appointmentNumber}
              </div>
            </div>
          </div>
        </div>

        <div className="appointment-details">
          <div className="details-grid">
            <div className="detail-card">
              <h3>Patient Information</h3>
              <div className="detail-item">
                <MdPerson className="detail-icon" />
                <span>{appointment.firstName} {appointment.lastName}</span>
              </div>
              <div className="detail-item">
                <MdEmail className="detail-icon" />
                <span>{appointment.email}</span>
              </div>
              <div className="detail-item">
                <MdPhone className="detail-icon" />
                <span>{appointment.phone}</span>
              </div>
              <div className="detail-item">
                <span>NIC: {appointment.nic}</span>
              </div>
            </div>

            <div className="detail-card">
              <h3>Appointment Details</h3>
              <div className="detail-item">
                <MdCalendarToday className="detail-icon" />
                <span>
                  {new Date(appointment.appointment_date).toLocaleDateString()} at {appointment.appointment_time}
                </span>
              </div>
              <div className="detail-item">
                <MdMedicalServices className="detail-icon" />
                <span>Department: {appointment.department}</span>
              </div>
              <div className="detail-item">
                <span>Doctor: Dr. {appointment.doctor?.firstName} {appointment.doctor?.lastName}</span>
              </div>
              <div className="detail-item">
                <span>Type: {appointment.appointmentType}</span>
              </div>
            </div>

            <div className="detail-card">
              <h3>Current Status</h3>
              <div className={`status-badge current ${appointment.status}`}>
                {appointment.status}
              </div>
              {appointment.symptoms && (
                <div className="detail-item">
                  <span><strong>Symptoms:</strong> {appointment.symptoms}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleUpdateAppointment} className="update-appointment-form">
          <div className="form-sections">
            {/* Status Update */}
            <div className="form-section">
              <div className="section-header">
                <h3>Update Status</h3>
              </div>
              
              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="status" className="form-label">
                    Appointment Status *
                  </label>
                  <select
                    id="status"
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className={`form-input ${errors.status ? 'error' : ''}`}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                    <option value="NoShow">No Show</option>
                    <option value="Rescheduled">Rescheduled</option>
                  </select>
                  {errors.status && (
                    <span className="error-text">{errors.status}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="priority" className="form-label">
                    Priority Level
                  </label>
                  <select
                    id="priority"
                    name="priority"
                    value={formData.priority}
                    onChange={handleInputChange}
                    className="form-input"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Emergency">Emergency</option>
                  </select>
                </div>
              </div>

              {formData.status === "Cancelled" && (
                <div className="form-group">
                  <label htmlFor="cancellationReason" className="form-label">
                    Cancellation Reason *
                  </label>
                  <input
                    type="text"
                    id="cancellationReason"
                    name="cancellationReason"
                    value={formData.cancellationReason}
                    onChange={handleInputChange}
                    className={`form-input ${errors.cancellationReason ? 'error' : ''}`}
                    placeholder="Reason for cancellation"
                  />
                  {errors.cancellationReason && (
                    <span className="error-text">{errors.cancellationReason}</span>
                  )}
                </div>
              )}

              {formData.status === "Completed" && (
                <div className="form-group">
                  <label htmlFor="followUpDate" className="form-label">
                    Follow-up Date (if needed)
                  </label>
                  <input
                    type="date"
                    id="followUpDate"
                    name="followUpDate"
                    value={formData.followUpDate}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>
              )}
            </div>

            {/* Medical Notes - Only for doctors when completing appointment */}
            {(user?.role === "Doctor") && (
              <div className="form-section">
                <div className="section-header">
                  <h3>Medical Notes</h3>
                </div>
                
                <div className="form-group">
                  <label htmlFor="medicalNotes.diagnosis" className="form-label">
                    Diagnosis
                  </label>
                  <textarea
                    id="medicalNotes.diagnosis"
                    name="medicalNotes.diagnosis"
                    value={formData.medicalNotes.diagnosis}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="Enter diagnosis"
                    rows="3"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="medicalNotes.prescription" className="form-label">
                    Prescription
                  </label>
                  <textarea
                    id="medicalNotes.prescription"
                    name="medicalNotes.prescription"
                    value={formData.medicalNotes.prescription}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="Enter prescription details"
                    rows="3"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="testsRecommended" className="form-label">
                    Recommended Tests
                  </label>
                  <input
                    type="text"
                    id="testsRecommended"
                    name="testsRecommended"
                    onChange={handleTestsChange}
                    className="form-input"
                    placeholder="Enter tests separated by commas"
                  />
                  {formData.medicalNotes.testsRecommended.length > 0 && (
                    <div className="tests-list">
                      <strong>Tests:</strong> {formData.medicalNotes.testsRecommended.join(', ')}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="medicalNotes.advice" className="form-label">
                    Medical Advice
                  </label>
                  <textarea
                    id="medicalNotes.advice"
                    name="medicalNotes.advice"
                    value={formData.medicalNotes.advice}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="Enter medical advice for patient"
                    rows="3"
                  />
                </div>
              </div>
            )}

            {/* General Notes */}
            <div className="form-section">
              <div className="section-header">
                <h3>Additional Notes</h3>
              </div>
              
              <div className="form-group">
                <label htmlFor="notes" className="form-label">
                  Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Enter any additional notes..."
                  rows="4"
                />
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button 
              type="button" 
              className="cancel-btn"
              onClick={() => navigate('/appointments')}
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
                  Updating Appointment...
                </>
              ) : (
                <>
                  <MdUpdate className="btn-icon" />
                  Update Appointment
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default UpdateAppointment;