import React, { useContext, useState, useRef, useEffect } from "react";
import { GiHamburgerMenu } from "react-icons/gi";
import { 
  MdHome,
  MdLogout,
  MdMessage,
  MdMedicalServices,
  MdPeople,
  MdGroups,
  MdPersonAdd,
  MdSettings,
  MdLocalHospital,
  MdBusiness,
  MdCalendarToday,
  MdReceipt,
  MdPerson,
  MdChevronLeft,
  MdChevronRight
} from "react-icons/md";
import { api } from "../api/client";
import { toast } from "react-toastify";
import { Context } from "../main";
import { useNavigate, useLocation } from "react-router-dom";
import "../styles/Sidebar.css";

const Sidebar = () => {
  const [show, setShow] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const sidebarRef = useRef(null);

  const { isAuthenticated, setIsAuthenticated, user } = useContext(Context);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
        setShow(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    try {
      let path = "/user/admin/logout";
      if (user?.role === "Patient") path = "/user/patient/logout";
      await api.get(path);
      toast.success("Logged out successfully");
      setIsAuthenticated(false);
      navigate("/login");
    } catch (error) {
      toast.error(error.response?.data?.message || "Logout failed");
    }
  };

  // Role-based menu items
  const getMenuItems = () => {
    const commonItems = [
      { path: "/me", icon: MdPerson, label: "My Area" },
      { path: "/", icon: MdHome, label: "Dashboard" },
      { path: "/appointments", icon: MdCalendarToday, label: "Appointments" },
    ];

    if (user?.role === "SuperAdmin") {
      return [
        ...commonItems,
        { path: "/doctors", icon: MdMedicalServices, label: "Doctors" },
        { path: "/patients", icon: MdPeople, label: "Patients" },
        { path: "/receptionists", icon: MdGroups, label: "Receptionists" },
        { path: "/clinics", icon: MdBusiness, label: "Clinics" },
        { path: "/branches", icon: MdBusiness, label: "Branches" },
        { path: "/invoices", icon: MdReceipt, label: "Invoices" },
        { path: "/messages", icon: MdMessage, label: "Messages" },
      ];
    }

    if (user?.role === "Admin") {
      return [
        ...commonItems,
        { path: "/doctors", icon: MdMedicalServices, label: "Doctors" },
        { path: "/patients", icon: MdPeople, label: "Patients" },
        { path: "/receptionists", icon: MdGroups, label: "Receptionists" },
        { path: "/invoices", icon: MdReceipt, label: "Invoices" },
        { path: "/messages", icon: MdMessage, label: "Messages" },
      ];
    }

    if (user?.role === "Doctor") {
      return [
        ...commonItems,
        { path: "/doctor/patients", icon: MdPeople, label: "My Patients" },
      ];
    }

    if (user?.role === "Receptionist") {
      return [
        ...commonItems,
      ];
    }

    return commonItems;
  };

  const getAdminMenuItems = () => {
    if (user?.role === "SuperAdmin") {
      return [
        { path: "/admin/addnew", icon: MdPersonAdd, label: "Add Admin" },
        { path: "/doctor/addnew", icon: MdPersonAdd, label: "Add Doctor" },
        { path: "/receptionist/addnew", icon: MdPersonAdd, label: "Add Receptionist" },
        { path: "/patient/addnew", icon: MdPersonAdd, label: "Add Patient" },
        { path: "/clinic/addnew", icon: MdBusiness, label: "Add Clinic" },
        { path: "/branch/addnew", icon: MdBusiness, label: "Add Branch" },
      ];
    } else if (user?.role === "Admin") {
      return [
        { path: "/doctor/addnew", icon: MdPersonAdd, label: "Add Doctor" },
        { path: "/receptionist/addnew", icon: MdPersonAdd, label: "Add Receptionist" },
        { path: "/patient/addnew", icon: MdPersonAdd, label: "Add Patient" },
      ];
    }
    return [];
  };

  const menuItems = getMenuItems();
  const adminMenuItems = getAdminMenuItems();

  const isActive = (path) => location.pathname === path;

  const navigateToPage = (path) => {
    navigate(path);
    setShow(false);
  };

  const getUserInitials = () => {
    if (!user?.firstName || !user?.lastName) return "U";
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  };

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <>
      {/* Mobile Hamburger */}
      <div className="mobile-hamburger">
        <GiHamburgerMenu
          className="hamburger-icon"
          onClick={() => setShow(!show)}
        />
      </div>

      {/* Sidebar */}
      <nav 
        ref={sidebarRef} 
        className={`clinic-sidebar ${show ? 'show' : ''} ${isCollapsed ? 'collapsed' : ''}`}
      >
        {/* Header */}
        <div className="sidebar-header">
          <div className="clinic-brand">
            <div className="brand-icon">
              <MdLocalHospital />
            </div>
            {!isCollapsed && (
              <div className="brand-text">
                <h2>MediCare</h2>
                <span>Clinic System</span>
              </div>
            )}
          </div>
          <button 
            className="collapse-btn"
            onClick={() => setIsCollapsed(!isCollapsed)}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? <MdChevronRight /> : <MdChevronLeft />}
          </button>
        </div>

        {/* Navigation Menu */}
        <div className="sidebar-menu">
          {/* Main Navigation */}
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            return (
              <div
                key={item.path}
                className={`menu-item ${isActive(item.path) ? 'active' : ''}`}
                onClick={() => navigateToPage(item.path)}
                title={isCollapsed ? item.label : ''}
              >
                <div className="menu-icon">
                  <IconComponent />
                </div>
                {!isCollapsed && <span className="menu-label">{item.label}</span>}
                {isCollapsed && isActive(item.path) && (
                  <div className="active-indicator"></div>
                )}
              </div>
            );
          })}

          {/* Admin Section Separator */}
          {adminMenuItems.length > 0 && !isCollapsed && (
            <div className="menu-separator">
              <span>Management</span>
            </div>
          )}

          {/* Admin Menu Items */}
          {adminMenuItems.map((item) => {
            const IconComponent = item.icon;
            return (
              <div
                key={item.path}
                className={`menu-item admin-item ${isActive(item.path) ? 'active' : ''}`}
                onClick={() => navigateToPage(item.path)}
                title={isCollapsed ? item.label : ''}
              >
                <div className="menu-icon">
                  <IconComponent />
                </div>
                {!isCollapsed && <span className="menu-label">{item.label}</span>}
                {isCollapsed && isActive(item.path) && (
                  <div className="active-indicator"></div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="sidebar-footer">
          <div className="footer-menu">
            <div 
              className="menu-item"
              onClick={() => navigateToPage("/profile")}
              title={isCollapsed ? "Profile" : ""}
            >
              <div className="menu-icon">
                <MdPerson />
              </div>
              {!isCollapsed && <span className="menu-label">Profile</span>}
            </div>
            
            <div 
              className="menu-item"
              onClick={() => navigateToPage("/settings")}
              title={isCollapsed ? "Settings" : ""}
            >
              <div className="menu-icon">
                <MdSettings />
              </div>
              {!isCollapsed && <span className="menu-label">Settings</span>}
            </div>
            
            <div 
              className="menu-item logout-item"
              onClick={handleLogout}
              title={isCollapsed ? "Logout" : ""}
            >
              <div className="menu-icon">
                <MdLogout />
              </div>
              {!isCollapsed && <span className="menu-label">Logout</span>}
            </div>
          </div>
          
          {!isCollapsed && (
            <div className="user-info">
              <div className="user-avatar">
                <div className="avatar-fallback">
                  {getUserInitials()}
                </div>
              </div>
              <div className="user-details">
                <span className="user-name">{user.firstName} {user.lastName}</span>
                <span className="user-role">{user.role}</span>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Overlay for mobile */}
      {show && <div className="sidebar-overlay" onClick={() => setShow(false)}></div>}
    </>
  );
};

export default Sidebar;