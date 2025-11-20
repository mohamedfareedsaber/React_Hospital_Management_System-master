import React from "react";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();
  const items = [
    { label: "Patients", path: "/patients" },
    { label: "Receptionists", path: "/receptionists" },
    { label: "Clinics", path: "/clinics" },
    { label: "Branches", path: "/branches" },
    { label: "Invoices", path: "/invoices" },
    { label: "Doctors", path: "/doctors" },
    { label: "Appointments", path: "/appointments" },
    { label: "Add Admin", path: "/admin/addnew" },
    { label: "Add Clinic", path: "/clinic/addnew" },
    { label: "Add Branch", path: "/branch/addnew" },
    { label: "Profile", path: "/profile" },
    { label: "Settings", path: "/settings" },
  ];
  return (
    <section className="user-area">
      <div className="user-area-grid">
        {items.map((i) => (
          <button
            key={i.path}
            className="user-area-item"
            onClick={() => navigate(i.path)}
          >
            {i.label}
          </button>
        ))}
      </div>
    </section>
  );
};

export default Index;