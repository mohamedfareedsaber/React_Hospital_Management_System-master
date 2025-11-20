// components/AppointmentDetails.js
import React, { useContext, useEffect, useState } from "react";
import { Context } from "../main";
import { useParams, useNavigate, Navigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { 
  MdArrowBack,
  MdCalendarToday,
  MdPerson,
  MdLocalHospital,
  MdPayment,
  MdAccessTime,
  MdEdit,
  MdPrint
} from "react-icons/md";
import "../styles/AppointmentDetails.css";

const AppointmentDetails = () => {
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useContext(Context);
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    fetchAppointmentDetails();
  }, [id]);

  const fetchAppointmentDetails = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(
        `http://localhost:4000/api/v1/appointment/${id}`,
        { withCredentials: true }
      );
      setAppointment(data.appointment);
    } catch (error) {
      console.error("Failed to fetch appointment details:", error);
      toast.error("Failed to fetch appointment details");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  if (loading) {
    return <div className="loading">Loading appointment details...</div>;
  }

  if (!appointment) {
    return <div className="error">Appointment not found</div>;
  }

  return (
    <section className="appointment-details-page">
      <div className="appointment-details-container">
        {/* Header */}
        <div className="details-header">
          <button className="back-btn" onClick={() => navigate("/appointments")}>
            <MdArrowBack />
            Back to Appointments
          </button>
          <div className="header-actions">
            <button className="print-btn" onClick={handlePrint}>
              <MdPrint />
              Print
            </button>
            <button 
              className="edit-btn"
              onClick={() => navigate(`/appointment/update/${appointment._id}`)}
            >
              <MdEdit />
              Edit
            </button>
          </div>
        </div>

        {/* Appointment Summary */}
        <div className="appointment-summary">
          <div className="summary-card">
            <div className="appointment-id">
              <h2>{appointment.appointmentNumber}</h2>
              <span className={`status-badge ${appointment.status.toLowerCase()}`}>
                {appointment.status}
              </span>
            </div>
            <div className="summary-details">
              <div className="detail">
                <MdCalendarToday />
                <span>
                  {new Date(appointment.appointmentDetails?.date).toLocaleDateString()} 
                  at {appointment.appointmentDetails?.time}
                </span>
              </div>
              <div className="detail">
                <MdLocalHospital />
                <span>{appointment.appointmentDetails?.department}</span>
              </div>
              <div className="detail">
                <MdPerson />
                <span>
                  Dr. {appointment.doctorInfo?.firstName} {appointment.doctorInfo?.lastName}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Information */}
        <div className="details-grid">
          {/* Patient Information */}
          <div className="detail-section">
            <h3>Patient Information</h3>
            <div className="detail-content">
              <div className="info-item">
                <label>Full Name:</label>
                <span>{appointment.patientInfo?.firstName} {appointment.patientInfo?.lastName}</span>
              </div>
              <div className="info-item">
                <label>Email:</label>
                <span>{appointment.patientInfo?.email}</span>
              </div>
              <div className="info-item">
                <label>Phone:</label>
                <span>{appointment.patientInfo?.phone}</span>
              </div>
              <div className="info-item">
                <label>NIC:</label>
                <span>{appointment.patientInfo?.nic}</span>
              </div>
              <div className="info-item">
                <label>Date of Birth:</label>
                <span>{new Date(appointment.patientInfo?.dob).toLocaleDateString()}</span>
              </div>
              <div className="info-item">
                <label>Gender:</label>
                <span>{appointment.patientInfo?.gender}</span>
              </div>
              <div className="info-item">
                <label>Address:</label>
                <span>{appointment.patientInfo?.address}</span>
              </div>
            </div>
          </div>

          {/* Appointment Details */}
          <div className="detail-section">
            <h3>Appointment Details</h3>
            <div className="detail-content">
              <div className="info-item">
                <label>Department:</label>
                <span>{appointment.appointmentDetails?.department}</span>
              </div>
              <div className="info-item">
                <label>Type:</label>
                <span>{appointment.appointmentDetails?.type}</span>
              </div>
              <div className="info-item">
                <label>Priority:</label>
                <span>{appointment.appointmentDetails?.priority}</span>
              </div>
              <div className="info-item">
                <label>Mode:</label>
                <span>{appointment.appointmentDetails?.mode}</span>
              </div>
              <div className="info-item">
                <label>Duration:</label>
                <span>{appointment.appointmentDetails?.duration} minutes</span>
              </div>
              <div className="info-item">
                <label>Branch:</label>
                <span>{appointment.clinicInfo?.branchName}</span>
              </div>
              {appointment.clinicInfo?.roomNumber && (
                <div className="info-item">
                  <label>Room:</label>
                  <span>{appointment.clinicInfo.roomNumber}</span>
                </div>
              )}
            </div>
          </div>

          {/* Medical Information */}
          <div className="detail-section">
            <h3>Medical Information</h3>
            <div className="detail-content">
              <div className="info-item">
                <label>Chief Complaint:</label>
                <span>{appointment.medicalInfo?.chiefComplaint || 'Not specified'}</span>
              </div>
              <div className="info-item">
                <label>Symptoms:</label>
                <span>{appointment.medicalInfo?.symptoms || 'Not specified'}</span>
              </div>
              <div className="info-item">
                <label>Allergies:</label>
                <span>
                  {appointment.medicalInfo?.allergies?.length > 0 
                    ? appointment.medicalInfo.allergies.join(', ')
                    : 'None'
                  }
                </span>
              </div>
              <div className="info-item">
                <label>Current Medications:</label>
                <span>
                  {appointment.medicalInfo?.currentMedications?.length > 0 
                    ? appointment.medicalInfo.currentMedications.join(', ')
                    : 'None'
                  }
                </span>
              </div>
            </div>
          </div>

          {/* Financial Information */}
          <div className="detail-section">
            <h3>Financial Information</h3>
            <div className="detail-content">
              <div className="info-item">
                <label>Consultation Fee:</label>
                <span>${appointment.financialInfo?.consultationFee || 0}</span>
              </div>
              <div className="info-item">
                <label>Payment Status:</label>
                <span className={`payment-status ${appointment.financialInfo?.paymentStatus?.toLowerCase()}`}>
                  {appointment.financialInfo?.paymentStatus}
                </span>
              </div>
              <div className="info-item">
                <label>Payment Method:</label>
                <span>{appointment.financialInfo?.paymentMethod}</span>
              </div>
              {appointment.financialInfo?.paidAmount > 0 && (
                <div className="info-item">
                  <label>Paid Amount:</label>
                  <span>${appointment.financialInfo.paidAmount}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Status History */}
        {appointment.statusHistory && appointment.statusHistory.length > 0 && (
          <div className="status-history">
            <h3>Status History</h3>
            <div className="timeline">
              {appointment.statusHistory.map((history, index) => (
                <div key={index} className="timeline-item">
                  <div className="timeline-marker"></div>
                  <div className="timeline-content">
                    <div className="timeline-status">{history.status}</div>
                    <div className="timeline-date">
                      {new Date(history.timestamp).toLocaleString()}
                    </div>
                    {history.notes && (
                      <div className="timeline-notes">{history.notes}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default AppointmentDetails;