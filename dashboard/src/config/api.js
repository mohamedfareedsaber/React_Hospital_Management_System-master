const API_BASE_URL = 'http://localhost:4000/api/v1';

export const API_ENDPOINTS = {
  // Auth
  LOGIN: `${API_BASE_URL}/user/login`,
  LOGOUT: `${API_BASE_URL}/user/logout`,
  PROFILE: `${API_BASE_URL}/user/profile/me`,
  
  // Users
  USERS: `${API_BASE_URL}/user`,
  DOCTORS: `${API_BASE_URL}/user/doctors`,
  PATIENTS: `${API_BASE_URL}/user/patients`,
  ADMINS: `${API_BASE_URL}/user/admins`,
  RECEPTIONISTS: `${API_BASE_URL}/user/receptionists`,
  
  // Management
  ADD_DOCTOR: `${API_BASE_URL}/user/doctor/addnew`,
  ADD_ADMIN: `${API_BASE_URL}/user/admin/addnew`,
  ADD_RECEPTIONIST: `${API_BASE_URL}/user/receptionist/addnew`,
  ADD_PATIENT: `${API_BASE_URL}/user/patient/register`,
  
  // Appointments
  APPOINTMENTS: `${API_BASE_URL}/appointment`,
  
  // Clinics & Branches
  CLINICS: `${API_BASE_URL}/clinic`,
  BRANCHES: `${API_BASE_URL}/branch`,
  
  // Invoices
  INVOICES: `${API_BASE_URL}/invoice`,
  
  // Messages
  MESSAGES: `${API_BASE_URL}/message`,
};

// Axios interceptor for better error handling
import axios from 'axios';

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login if unauthorized
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default API_BASE_URL;