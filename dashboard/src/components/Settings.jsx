import React, { useContext, useState } from "react";
import { Context } from "../main";
import { Navigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import { 
  MdSettings,
  MdSecurity,
  MdNotifications,
  MdLanguage,
  MdBackup,
  MdPalette,
  MdSave,
  MdCancel
} from "react-icons/md";
import "../styles/Settings.css";

const Settings = () => {
  const { isAuthenticated } = useContext(Context);
  const [activeTab, setActiveTab] = useState("general");
  const [loading, setLoading] = useState(false);
  
  // General Settings
  const [generalSettings, setGeneralSettings] = useState({
    clinicName: "MediCare Clinic",
    timezone: "UTC+5",
    dateFormat: "MM/DD/YYYY",
    language: "English",
    maxAppointmentsPerDay: 50,
    appointmentDuration: 30
  });

  // Security Settings
  const [securitySettings, setSecuritySettings] = useState({
    twoFactorAuth: false,
    sessionTimeout: 60,
    passwordExpiry: 90,
    loginAttempts: 5
  });

  // Notification Settings
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    appointmentReminders: true,
    newUserAlerts: true,
    systemUpdates: true
  });

  const handleGeneralChange = (field, value) => {
    setGeneralSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSecurityChange = (field, value) => {
    setSecuritySettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleNotificationChange = (field, value) => {
    setNotificationSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveSettings = async (section) => {
    setLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast.success(`${section} settings updated successfully!`);
    } catch (error) {
      toast.error("Failed to update settings");
    } finally {
      setLoading(false);
    }
  };

  const handleResetSettings = (section) => {
    if (window.confirm(`Are you sure you want to reset ${section} settings to default?`)) {
      // Reset logic would go here
      toast.info(`${section} settings reset to default`);
    }
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  return (
    <section className="settings-page">
      <div className="settings-container">
        {/* Header */}
        <div className="settings-header">
          <div className="header-content">
            <div className="header-icon">
              <MdSettings />
            </div>
            <div>
              <h1>System Settings</h1>
              <p>Manage your clinic system preferences and configurations</p>
            </div>
          </div>
        </div>

        <div className="settings-layout">
          {/* Sidebar Navigation */}
          <div className="settings-sidebar">
            <div 
              className={`sidebar-item ${activeTab === "general" ? "active" : ""}`}
              onClick={() => setActiveTab("general")}
            >
              <MdSettings className="sidebar-icon" />
              <span>General</span>
            </div>
            
            <div 
              className={`sidebar-item ${activeTab === "security" ? "active" : ""}`}
              onClick={() => setActiveTab("security")}
            >
              <MdSecurity className="sidebar-icon" />
              <span>Security</span>
            </div>
            
            <div 
              className={`sidebar-item ${activeTab === "notifications" ? "active" : ""}`}
              onClick={() => setActiveTab("notifications")}
            >
              <MdNotifications className="sidebar-icon" />
              <span>Notifications</span>
            </div>
            
            <div 
              className={`sidebar-item ${activeTab === "appearance" ? "active" : ""}`}
              onClick={() => setActiveTab("appearance")}
            >
              <MdPalette className="sidebar-icon" />
              <span>Appearance</span>
            </div>
            
            <div 
              className={`sidebar-item ${activeTab === "backup" ? "active" : ""}`}
              onClick={() => setActiveTab("backup")}
            >
              <MdBackup className="sidebar-icon" />
              <span>Backup & Restore</span>
            </div>
          </div>

          {/* Settings Content */}
          <div className="settings-content">
            {/* General Settings */}
            {activeTab === "general" && (
              <div className="settings-section">
                <h2>General Settings</h2>
                <p className="section-description">
                  Configure basic system preferences and clinic information
                </p>

                <div className="settings-grid">
                  <div className="setting-group">
                    <label className="setting-label">Clinic Name</label>
                    <input
                      type="text"
                      value={generalSettings.clinicName}
                      onChange={(e) => handleGeneralChange("clinicName", e.target.value)}
                      className="setting-input"
                    />
                  </div>

                  <div className="setting-group">
                    <label className="setting-label">Timezone</label>
                    <select
                      value={generalSettings.timezone}
                      onChange={(e) => handleGeneralChange("timezone", e.target.value)}
                      className="setting-input"
                    >
                      <option value="UTC+5">UTC+5 (Pakistan Standard Time)</option>
                      <option value="UTC+0">UTC+0 (GMT)</option>
                      <option value="UTC-5">UTC-5 (EST)</option>
                      <option value="UTC-8">UTC-8 (PST)</option>
                    </select>
                  </div>

                  <div className="setting-group">
                    <label className="setting-label">Date Format</label>
                    <select
                      value={generalSettings.dateFormat}
                      onChange={(e) => handleGeneralChange("dateFormat", e.target.value)}
                      className="setting-input"
                    >
                      <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    </select>
                  </div>

                  <div className="setting-group">
                    <label className="setting-label">Language</label>
                    <select
                      value={generalSettings.language}
                      onChange={(e) => handleGeneralChange("language", e.target.value)}
                      className="setting-input"
                    >
                      <option value="English">English</option>
                      <option value="Urdu">Urdu</option>
                      <option value="Arabic">Arabic</option>
                    </select>
                  </div>

                  <div className="setting-group">
                    <label className="setting-label">Max Appointments Per Day</label>
                    <input
                      type="number"
                      value={generalSettings.maxAppointmentsPerDay}
                      onChange={(e) => handleGeneralChange("maxAppointmentsPerDay", e.target.value)}
                      className="setting-input"
                      min="1"
                      max="100"
                    />
                  </div>

                  <div className="setting-group">
                    <label className="setting-label">Appointment Duration (minutes)</label>
                    <input
                      type="number"
                      value={generalSettings.appointmentDuration}
                      onChange={(e) => handleGeneralChange("appointmentDuration", e.target.value)}
                      className="setting-input"
                      min="15"
                      max="120"
                      step="5"
                    />
                  </div>
                </div>

                <div className="settings-actions">
                  <button 
                    className="btn-reset"
                    onClick={() => handleResetSettings("general")}
                  >
                    <MdCancel />
                    Reset to Default
                  </button>
                  <button 
                    className="btn-save"
                    onClick={() => handleSaveSettings("General")}
                    disabled={loading}
                  >
                    <MdSave />
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            )}

            {/* Security Settings */}
            {activeTab === "security" && (
              <div className="settings-section">
                <h2>Security Settings</h2>
                <p className="section-description">
                  Manage security preferences and access controls
                </p>

                <div className="settings-grid">
                  <div className="setting-group toggle-group">
                    <label className="setting-label">Two-Factor Authentication</label>
                    <div className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={securitySettings.twoFactorAuth}
                        onChange={(e) => handleSecurityChange("twoFactorAuth", e.target.checked)}
                        id="twoFactorAuth"
                      />
                      <label htmlFor="twoFactorAuth" className="toggle-slider"></label>
                    </div>
                  </div>

                  <div className="setting-group">
                    <label className="setting-label">Session Timeout (minutes)</label>
                    <input
                      type="number"
                      value={securitySettings.sessionTimeout}
                      onChange={(e) => handleSecurityChange("sessionTimeout", e.target.value)}
                      className="setting-input"
                      min="15"
                      max="480"
                    />
                  </div>

                  <div className="setting-group">
                    <label className="setting-label">Password Expiry (days)</label>
                    <input
                      type="number"
                      value={securitySettings.passwordExpiry}
                      onChange={(e) => handleSecurityChange("passwordExpiry", e.target.value)}
                      className="setting-input"
                      min="30"
                      max="365"
                    />
                  </div>

                  <div className="setting-group">
                    <label className="setting-label">Max Login Attempts</label>
                    <input
                      type="number"
                      value={securitySettings.loginAttempts}
                      onChange={(e) => handleSecurityChange("loginAttempts", e.target.value)}
                      className="setting-input"
                      min="3"
                      max="10"
                    />
                  </div>
                </div>

                <div className="settings-actions">
                  <button 
                    className="btn-reset"
                    onClick={() => handleResetSettings("security")}
                  >
                    <MdCancel />
                    Reset to Default
                  </button>
                  <button 
                    className="btn-save"
                    onClick={() => handleSaveSettings("Security")}
                    disabled={loading}
                  >
                    <MdSave />
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            )}

            {/* Notification Settings */}
            {activeTab === "notifications" && (
              <div className="settings-section">
                <h2>Notification Settings</h2>
                <p className="section-description">
                  Configure how you receive alerts and notifications
                </p>

                <div className="settings-grid">
                  <div className="setting-group toggle-group">
                    <label className="setting-label">Email Notifications</label>
                    <div className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={notificationSettings.emailNotifications}
                        onChange={(e) => handleNotificationChange("emailNotifications", e.target.checked)}
                        id="emailNotifications"
                      />
                      <label htmlFor="emailNotifications" className="toggle-slider"></label>
                    </div>
                  </div>

                  <div className="setting-group toggle-group">
                    <label className="setting-label">SMS Notifications</label>
                    <div className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={notificationSettings.smsNotifications}
                        onChange={(e) => handleNotificationChange("smsNotifications", e.target.checked)}
                        id="smsNotifications"
                      />
                      <label htmlFor="smsNotifications" className="toggle-slider"></label>
                    </div>
                  </div>

                  <div className="setting-group toggle-group">
                    <label className="setting-label">Appointment Reminders</label>
                    <div className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={notificationSettings.appointmentReminders}
                        onChange={(e) => handleNotificationChange("appointmentReminders", e.target.checked)}
                        id="appointmentReminders"
                      />
                      <label htmlFor="appointmentReminders" className="toggle-slider"></label>
                    </div>
                  </div>

                  <div className="setting-group toggle-group">
                    <label className="setting-label">New User Alerts</label>
                    <div className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={notificationSettings.newUserAlerts}
                        onChange={(e) => handleNotificationChange("newUserAlerts", e.target.checked)}
                        id="newUserAlerts"
                      />
                      <label htmlFor="newUserAlerts" className="toggle-slider"></label>
                    </div>
                  </div>

                  <div className="setting-group toggle-group">
                    <label className="setting-label">System Updates</label>
                    <div className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={notificationSettings.systemUpdates}
                        onChange={(e) => handleNotificationChange("systemUpdates", e.target.checked)}
                        id="systemUpdates"
                      />
                      <label htmlFor="systemUpdates" className="toggle-slider"></label>
                    </div>
                  </div>
                </div>

                <div className="settings-actions">
                  <button 
                    className="btn-reset"
                    onClick={() => handleResetSettings("notifications")}
                  >
                    <MdCancel />
                    Reset to Default
                  </button>
                  <button 
                    className="btn-save"
                    onClick={() => handleSaveSettings("Notification")}
                    disabled={loading}
                  >
                    <MdSave />
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            )}

            {/* Appearance Settings */}
            {activeTab === "appearance" && (
              <div className="settings-section">
                <h2>Appearance Settings</h2>
                <p className="section-description">
                  Customize the look and feel of your clinic system
                </p>

                <div className="settings-grid">
                  <div className="setting-group">
                    <label className="setting-label">Theme</label>
                    <select className="setting-input">
                      <option value="light">Light Theme</option>
                      <option value="dark">Dark Theme</option>
                      <option value="auto">Auto (System)</option>
                    </select>
                  </div>

                  <div className="setting-group">
                    <label className="setting-label">Primary Color</label>
                    <div className="color-picker">
                      <input type="color" defaultValue="#3498db" />
                    </div>
                  </div>

                  <div className="setting-group">
                    <label className="setting-label">Font Size</label>
                    <select className="setting-input">
                      <option value="small">Small</option>
                      <option value="medium">Medium</option>
                      <option value="large">Large</option>
                    </select>
                  </div>

                  <div className="setting-group toggle-group">
                    <label className="setting-label">Compact Mode</label>
                    <div className="toggle-switch">
                      <input type="checkbox" id="compactMode" />
                      <label htmlFor="compactMode" className="toggle-slider"></label>
                    </div>
                  </div>
                </div>

                <div className="settings-actions">
                  <button 
                    className="btn-reset"
                    onClick={() => handleResetSettings("appearance")}
                  >
                    <MdCancel />
                    Reset to Default
                  </button>
                  <button 
                    className="btn-save"
                    onClick={() => handleSaveSettings("Appearance")}
                    disabled={loading}
                  >
                    <MdSave />
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            )}

            {/* Backup & Restore Settings */}
            {activeTab === "backup" && (
              <div className="settings-section">
                <h2>Backup & Restore</h2>
                <p className="section-description">
                  Manage system backups and data restoration
                </p>

                <div className="backup-actions">
                  <div className="backup-card">
                    <MdBackup className="backup-icon" />
                    <h3>Create Backup</h3>
                    <p>Create a complete backup of your system data</p>
                    <button className="btn-backup">
                      Create Backup Now
                    </button>
                  </div>

                  <div className="backup-card">
                    <MdSettings className="backup-icon" />
                    <h3>Restore Data</h3>
                    <p>Restore system data from a previous backup</p>
                    <button className="btn-restore">
                      Restore from Backup
                    </button>
                  </div>
                </div>

                <div className="backup-schedule">
                  <h4>Automatic Backup Schedule</h4>
                  <div className="setting-group">
                    <label className="setting-label">Backup Frequency</label>
                    <select className="setting-input">
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Settings;