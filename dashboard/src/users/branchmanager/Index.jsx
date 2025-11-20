import React from "react";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();
  const items = [
    { label: "Branches", path: "/branches" },
    { label: "Appointments", path: "/appointments" },
    { label: "Patients", path: "/patients" },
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