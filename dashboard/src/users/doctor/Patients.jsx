import React, { useContext, useEffect, useState } from "react";
import { Context } from "../../main";
import { Navigate, useNavigate } from "react-router-dom";
import { api } from "../../api/client";
import { toast } from "react-toastify";

const Patients = () => {
  const { isAuthenticated, user } = useContext(Context);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const { data } = await api.get("/appointment/doctor/appointments");
        setAppointments(data.appointments || []);
      } catch (error) {
        toast.error("Failed to load patients");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const patients = React.useMemo(() => {
    const map = new Map();
    appointments.forEach((apt) => {
      const key = apt.patientInfo?.email || apt.patientInfo?._id || `${apt._id}`;
      const last = apt.date || apt.appointmentDate || apt.createdAt;
      const record = {
        name: `${apt.patientInfo?.firstName || ""} ${apt.patientInfo?.lastName || ""}`.trim(),
        email: apt.patientInfo?.email || "",
        phone: apt.patientInfo?.phone || "",
        lastAppointment: last,
        lastAppointmentId: apt._id,
      };
      if (!map.has(key)) map.set(key, record);
      else {
        const prev = map.get(key);
        const pd = new Date(prev.lastAppointment);
        const nd = new Date(last);
        if (nd > pd) map.set(key, record);
      }
    });
    return Array.from(map.values());
  }, [appointments]);

  if (!isAuthenticated) return <Navigate to="/login" />;
  if (user?.role !== "Doctor") return <Navigate to="/" />;

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Loading patients...</p>
      </div>
    );
  }

  return (
    <section className="doctor-patients-page">
      <div className="doctor-patients-container">
        <div className="header">
          <h1>My Patients</h1>
          <p>Patients with bookings with you</p>
        </div>
        <div className="patients-table-container">
          <table className="appointments-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Last Appointment</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={(p.email || p.phone || p.name)}>
                  <td>{p.name}</td>
                  <td>{p.email}</td>
                  <td>{p.phone}</td>
                  <td>{p.lastAppointment ? new Date(p.lastAppointment).toLocaleString() : "-"}</td>
                  <td>
                    <button
                      onClick={() => navigate(`/appointment/update/${p.lastAppointmentId}`)}
                      className="btn-primary"
                    >
                      Medical Record
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default Patients;