import React, { useContext, useState, useEffect } from "react";
import { Context } from "../main";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import { 
  MdReceipt,
  MdAdd,
  MdRemove,
  MdAttachMoney,
  MdMedicalServices
} from "react-icons/md";

const CreateInvoice = () => {
  const { isAuthenticated, user } = useContext(Context);
  const [appointments, setAppointments] = useState([]);
  const [formData, setFormData] = useState({
    appointmentId: "",
    items: [
      {
        itemCode: "CONS-001",
        description: "Consultation Fee",
        quantity: 1,
        unitPrice: 0,
        amount: 0,
        taxRate: 0,
        category: "Consultation"
      }
    ],
    discount: 0,
    discountType: "Fixed",
    discountReason: "",
    paymentMethod: "Cash",
    insuranceDetails: {
      provider: "",
      policyNumber: "",
      coverage: 0,
      approvedAmount: 0
    },
    notes: ""
  });
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const navigate = useNavigate();

  const itemCategories = [
    "Consultation",
    "Medication", 
    "Test",
    "Procedure",
    "Other"
  ];

  const paymentMethods = [
    "Cash",
    "Card",
    "Bank Transfer", 
    "Mobile Payment",
    "Insurance",
    "Credit"
  ];

  useEffect(() => {
    fetchAppointments();
  }, []);

  useEffect(() => {
    if (formData.appointmentId) {
      fetchAppointmentDetails();
    }
  }, [formData.appointmentId]);

  const fetchAppointments = async () => {
    try {
      const response = await axios.get(
        "http://localhost:4000/api/v1/appointment/getall",
        { withCredentials: true }
      );
      // Filter appointments that don't have invoices and are completed
      const completedAppointments = response.data.appointments.filter(
        apt => apt.status === "Completed" && !apt.invoiceId
      );
      setAppointments(completedAppointments);
    } catch (error) {
      console.error("Failed to fetch appointments:", error);
    }
  };

  const fetchAppointmentDetails = async () => {
    try {
      const response = await axios.get(
        `http://localhost:4000/api/v1/appointment/${formData.appointmentId}`,
        { withCredentials: true }
      );
      setSelectedAppointment(response.data.appointment);
      
      // Set consultation fee as first item
      const consultationFee = response.data.appointment.consultationFee || 0;
      setFormData(prev => ({
        ...prev,
        items: prev.items.map((item, index) => 
          index === 0 ? { ...item, unitPrice: consultationFee, amount: consultationFee } : item
        )
      }));
    } catch (error) {
      console.error("Failed to fetch appointment details:", error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    if (name.startsWith('insuranceDetails.')) {
      const field = name.replace('insuranceDetails.', '');
      setFormData(prev => ({
        ...prev,
        insuranceDetails: {
          ...prev.insuranceDetails,
          [field]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...formData.items];
    updatedItems[index] = {
      ...updatedItems[index],
      [field]: value
    };

    // Calculate amount if unitPrice or quantity changes
    if (field === 'unitPrice' || field === 'quantity') {
      const unitPrice = field === 'unitPrice' ? parseFloat(value) : parseFloat(updatedItems[index].unitPrice);
      const quantity = field === 'quantity' ? parseInt(value) : parseInt(updatedItems[index].quantity);
      updatedItems[index].amount = unitPrice * quantity;
    }

    setFormData(prev => ({
      ...prev,
      items: updatedItems
    }));
  };

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [
        ...prev.items,
        {
          itemCode: `ITEM-${prev.items.length + 1}`,
          description: "",
          quantity: 1,
          unitPrice: 0,
          amount: 0,
          taxRate: 0,
          category: "Other"
        }
      ]
    }));
  };

  const removeItem = (index) => {
    if (formData.items.length > 1) {
      setFormData(prev => ({
        ...prev,
        items: prev.items.filter((_, i) => i !== index)
      }));
    }
  };

  const calculateTotals = () => {
    const subtotal = formData.items.reduce((sum, item) => sum + (item.amount || 0), 0);
    const taxAmount = formData.items.reduce((sum, item) => 
      sum + (item.amount * (item.taxRate || 0) / 100), 0
    );
    
    let discountAmount = formData.discount;
    if (formData.discountType === "Percentage") {
      discountAmount = (subtotal + taxAmount) * formData.discount / 100;
    }

    const totalAmount = subtotal + taxAmount - discountAmount;

    return { subtotal, taxAmount, discountAmount, totalAmount };
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.appointmentId) newErrors.appointmentId = "Appointment is required";
    
    formData.items.forEach((item, index) => {
      if (!item.description.trim()) {
        newErrors[`items[${index}].description`] = "Item description is required";
      }
      if (!item.unitPrice || item.unitPrice <= 0) {
        newErrors[`items[${index}].unitPrice`] = "Valid unit price is required";
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        "http://localhost:4000/api/v1/invoice/create",
        formData,
        {
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        }
      );
      
      toast.success(response.data.message);
      navigate("/invoices");
      
    } catch (error) {
      console.error("Creation error:", error);
      const errorMessage = error.response?.data?.message || "Failed to create invoice. Please try again.";
      toast.error(errorMessage);
      
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  const { subtotal, taxAmount, discountAmount, totalAmount } = calculateTotals();

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  return (
    <section className="create-invoice-page">
      <div className="create-invoice-container">
        <div className="create-invoice-header">
          <div className="header-content">
            <div className="header-icon">
              <MdReceipt />
            </div>
            <div>
              <h1>Create New Invoice</h1>
              <p>Generate invoice for completed appointment</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleCreateInvoice} className="create-invoice-form">
          <div className="form-sections">
            {/* Appointment Selection */}
            <div className="form-section">
              <div className="section-header">
                <h3>Appointment Information</h3>
              </div>
              
              <div className="form-group">
                <label htmlFor="appointmentId" className="form-label">
                  Select Appointment *
                </label>
                <select
                  id="appointmentId"
                  name="appointmentId"
                  value={formData.appointmentId}
                  onChange={handleInputChange}
                  className={`form-input ${errors.appointmentId ? 'error' : ''}`}
                >
                  <option value="">Select Appointment</option>
                  {appointments.map(appointment => (
                    <option key={appointment._id} value={appointment._id}>
                      {appointment.appointmentNumber} - {appointment.firstName} {appointment.lastName} - {new Date(appointment.appointment_date).toLocaleDateString()}
                    </option>
                  ))}
                </select>
                {errors.appointmentId && (
                  <span className="error-text">{errors.appointmentId}</span>
                )}
              </div>

              {selectedAppointment && (
                <div className="appointment-details">
                  <h4>Appointment Details</h4>
                  <div className="details-grid">
                    <div className="detail-item">
                      <strong>Patient:</strong> {selectedAppointment.firstName} {selectedAppointment.lastName}
                    </div>
                    <div className="detail-item">
                      <strong>Doctor:</strong> Dr. {selectedAppointment.doctor?.firstName} {selectedAppointment.doctor?.lastName}
                    </div>
                    <div className="detail-item">
                      <strong>Department:</strong> {selectedAppointment.department}
                    </div>
                    <div className="detail-item">
                      <strong>Date:</strong> {new Date(selectedAppointment.appointment_date).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Invoice Items */}
            <div className="form-section">
              <div className="section-header">
                <div className="section-header-actions">
                  <h3>Invoice Items</h3>
                  <button type="button" className="add-item-btn" onClick={addItem}>
                    <MdAdd />
                    Add Item
                  </button>
                </div>
              </div>
              
              {formData.items.map((item, index) => (
                <div key={index} className="invoice-item" style={{border: '1px solid #e0e0e0', padding: '15px', marginBottom: '15px', borderRadius: '8px'}}>
                  <div className="item-header">
                    <h4>Item {index + 1}</h4>
                    {formData.items.length > 1 && (
                      <button 
                        type="button" 
                        className="remove-item-btn"
                        onClick={() => removeItem(index)}
                        style={{background: '#e74c3c', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer'}}
                      >
                        <MdRemove />
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="form-group-row">
                    <div className="form-group">
                      <label className="form-label">Item Code</label>
                      <input
                        type="text"
                        value={item.itemCode}
                        onChange={(e) => handleItemChange(index, 'itemCode', e.target.value)}
                        className="form-input"
                        placeholder="Item code"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <select
                        value={item.category}
                        onChange={(e) => handleItemChange(index, 'category', e.target.value)}
                        className="form-input"
                      >
                        {itemCategories.map(category => (
                          <option key={category} value={category}>{category}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Description *</label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                      className={`form-input ${errors[`items[${index}].description`] ? 'error' : ''}`}
                      placeholder="Item description"
                    />
                    {errors[`items[${index}].description`] && (
                      <span className="error-text">{errors[`items[${index}].description`]}</span>
                    )}
                  </div>

                  <div className="form-group-row">
                    <div className="form-group">
                      <label className="form-label">Quantity</label>
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value))}
                        className="form-input"
                        min="1"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Unit Price *</label>
                      <input
                        type="number"
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(index, 'unitPrice', parseFloat(e.target.value))}
                        className={`form-input ${errors[`items[${index}].unitPrice`] ? 'error' : ''}`}
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                      />
                      {errors[`items[${index}].unitPrice`] && (
                        <span className="error-text">{errors[`items[${index}].unitPrice`]}</span>
                      )}
                    </div>

                    <div className="form-group">
                      <label className="form-label">Tax Rate (%)</label>
                      <input
                        type="number"
                        value={item.taxRate}
                        onChange={(e) => handleItemChange(index, 'taxRate', parseFloat(e.target.value))}
                        className="form-input"
                        placeholder="0"
                        min="0"
                        max="100"
                        step="0.1"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Amount</label>
                      <input
                        type="number"
                        value={item.amount}
                        className="form-input"
                        disabled
                        style={{background: '#f8f9fa'}}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Discount and Payment */}
            <div className="form-section">
              <div className="section-header">
                <h3>Discount & Payment</h3>
              </div>
              
              <div className="form-group-row">
                <div className="form-group">
                  <label htmlFor="discountType" className="form-label">
                    Discount Type
                  </label>
                  <select
                    id="discountType"
                    name="discountType"
                    value={formData.discountType}
                    onChange={handleInputChange}
                    className="form-input"
                  >
                    <option value="Fixed">Fixed Amount</option>
                    <option value="Percentage">Percentage</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="discount" className="form-label">
                    Discount {formData.discountType === "Percentage" ? "(%)" : "Amount"}
                  </label>
                  <input
                    type="number"
                    id="discount"
                    name="discount"
                    value={formData.discount}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="0"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="discountReason" className="form-label">
                  Discount Reason (Optional)
                </label>
                <input
                  type="text"
                  id="discountReason"
                  name="discountReason"
                  value={formData.discountReason}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Reason for discount"
                />
              </div>

              <div className="form-group">
                <label htmlFor="paymentMethod" className="form-label">
                  Payment Method
                </label>
                <select
                  id="paymentMethod"
                  name="paymentMethod"
                  value={formData.paymentMethod}
                  onChange={handleInputChange}
                  className="form-input"
                >
                  {paymentMethods.map(method => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Insurance Information */}
            {formData.paymentMethod === "Insurance" && (
              <div className="form-section">
                <div className="section-header">
                  <h3>Insurance Information</h3>
                </div>
                
                <div className="form-group-row">
                  <div className="form-group">
                    <label htmlFor="insuranceDetails.provider" className="form-label">
                      Insurance Provider
                    </label>
                    <input
                      type="text"
                      id="insuranceDetails.provider"
                      name="insuranceDetails.provider"
                      value={formData.insuranceDetails.provider}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="Insurance company name"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="insuranceDetails.policyNumber" className="form-label">
                      Policy Number
                    </label>
                    <input
                      type="text"
                      id="insuranceDetails.policyNumber"
                      name="insuranceDetails.policyNumber"
                      value={formData.insuranceDetails.policyNumber}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="Policy number"
                    />
                  </div>
                </div>

                <div className="form-group-row">
                  <div className="form-group">
                    <label htmlFor="insuranceDetails.coverage" className="form-label">
                      Coverage (%)
                    </label>
                    <input
                      type="number"
                      id="insuranceDetails.coverage"
                      name="insuranceDetails.coverage"
                      value={formData.insuranceDetails.coverage}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="0"
                      min="0"
                      max="100"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="insuranceDetails.approvedAmount" className="form-label">
                      Approved Amount
                    </label>
                    <input
                      type="number"
                      id="insuranceDetails.approvedAmount"
                      name="insuranceDetails.approvedAmount"
                      value={formData.insuranceDetails.approvedAmount}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Notes */}
            <div className="form-section">
              <div className="section-header">
                <h3>Additional Information</h3>
              </div>
              
              <div className="form-group">
                <label htmlFor="notes" className="form-label">
                  Notes (Optional)
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Any additional notes..."
                  rows="3"
                />
              </div>
            </div>

            {/* Invoice Summary */}
            <div className="form-section">
              <div className="section-header">
                <h3>Invoice Summary</h3>
              </div>
              
              <div className="invoice-summary-card">
                <div className="summary-row">
                  <span>Subtotal:</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="summary-row">
                  <span>Tax:</span>
                  <span>${taxAmount.toFixed(2)}</span>
                </div>
                <div className="summary-row">
                  <span>Discount:</span>
                  <span>-${discountAmount.toFixed(2)}</span>
                </div>
                <div className="summary-row grand-total">
                  <span>Total Amount:</span>
                  <span>${totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button 
              type="button" 
              className="cancel-btn"
              onClick={() => navigate('/invoices')}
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
                  Creating Invoice...
                </>
              ) : (
                <>
                  <MdReceipt className="btn-icon" />
                  Create Invoice
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default CreateInvoice;