import React, { useContext, useState, useEffect } from "react";
import { Context } from "../main";
import { Navigate, useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { api } from "../api/client";
import { 
  MdReceipt,
  MdDownload,
  MdPrint,
  MdEmail,
  MdAttachMoney,
  MdCalendarToday,
  MdPerson,
  MdMedicalServices
} from "react-icons/md";

const InvoiceDetails = () => {
  const { isAuthenticated, user } = useContext(Context);
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState({
    amount: "",
    paymentMethod: "Cash",
    transactionId: ""
  });

  const navigate = useNavigate();

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const fetchInvoice = async () => {
    try {
      setLoading(true);
      let path = `/invoice/${id}`;
      if (user?.role === "Patient") path = `/invoice/patient/invoices/${id}`;
      const response = await api.get(path);
      setInvoice(response.data.invoice);
    } catch (error) {
      console.error("Failed to fetch invoice:", error);
      toast.error("Failed to load invoice details");
    } finally {
      setLoading(false);
    }
  };

  const handleProcessPayment = async (e) => {
    e.preventDefault();
    
    if (!paymentData.amount || paymentData.amount <= 0) {
      toast.error("Please enter a valid payment amount");
      return;
    }

    setPaymentLoading(true);
    try {
      let path = `/invoice/${id}/payment`;
      if (user?.role === "Patient") path = `/invoice/patient/invoices/${id}/payment`;
      const response = await api.post(path, paymentData, { headers: { "Content-Type": "application/json" } });
      
      toast.success(response.data.message);
      setShowPaymentModal(false);
      setPaymentData({ amount: "", paymentMethod: "Cash", transactionId: "" });
      fetchInvoice(); // Refresh invoice data
      
    } catch (error) {
      console.error("Payment error:", error);
      const errorMessage = error.response?.data?.message || "Failed to process payment. Please try again.";
      toast.error(errorMessage);
    } finally {
      setPaymentLoading(false);
    }
  };

  const handlePrintInvoice = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    toast.info("PDF download feature coming soon");
  };

  const handleEmailInvoice = () => {
    if (invoice?.patientId?.email) {
      const subject = `Invoice ${invoice.invoiceNumber} - MediCare Clinic`;
      const body = `Dear ${invoice.patientId.firstName},\n\nPlease find your invoice attached.\n\nThank you.`;
      window.open(`mailto:${invoice.patientId.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
    } else {
      toast.error("Patient email not available");
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading invoice details...</p>
      </div>
    );
  }

  if (!invoice) {
    return <Navigate to="/invoices" />;
  }

  return (
    <section className="invoice-details-page">
      <div className="invoice-details-container">
        {/* Header */}
        <div className="invoice-details-header">
          <div className="header-content">
            <div className="header-icon">
              <MdReceipt />
            </div>
            <div>
              <h1>Invoice Details</h1>
              <p>Invoice #{invoice.invoiceNumber}</p>
            </div>
          </div>
          <div className="header-actions">
            <button className="btn-download" onClick={handleDownloadPDF}>
              <MdDownload />
              Download PDF
            </button>
            <button className="btn-print" onClick={handlePrintInvoice}>
              <MdPrint />
              Print
            </button>
            <button className="btn-email" onClick={handleEmailInvoice}>
              <MdEmail />
              Email
            </button>
            {invoice.dueAmount > 0 && (
              <button 
                className="btn-payment"
                onClick={() => setShowPaymentModal(true)}
              >
                <MdAttachMoney />
                Record Payment
              </button>
            )}
          </div>
        </div>

        {/* Invoice Summary */}
        <div className="invoice-summary">
          <div className="summary-card">
            <h3>Invoice Summary</h3>
            <div className="summary-grid">
              <div className="summary-item">
                <span className="label">Total Amount:</span>
                <span className="value">{formatCurrency(invoice.totalAmount)}</span>
              </div>
              <div className="summary-item">
                <span className="label">Paid Amount:</span>
                <span className="value">{formatCurrency(invoice.paidAmount)}</span>
              </div>
              <div className="summary-item">
                <span className="label">Due Amount:</span>
                <span className={`value ${invoice.dueAmount > 0 ? 'due' : 'paid'}`}>
                  {formatCurrency(invoice.dueAmount)}
                </span>
              </div>
              <div className="summary-item">
                <span className="label">Status:</span>
                <span className={`status-badge ${invoice.paymentStatus}`}>
                  {invoice.paymentStatus}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="invoice-content">
          {/* Patient and Clinic Information */}
          <div className="info-sections">
            <div className="info-section">
              <h3>Patient Information</h3>
              <div className="info-item">
                <MdPerson className="info-icon" />
                <div>
                  <strong>{invoice.patientId?.firstName} {invoice.patientId?.lastName}</strong>
                  <p>{invoice.patientId?.email}</p>
                  <p>Phone: {invoice.patientId?.phone}</p>
                  <p>NIC: {invoice.patientId?.nic}</p>
                </div>
              </div>
            </div>

            <div className="info-section">
              <h3>Medical Information</h3>
              <div className="info-item">
                <MdMedicalServices className="info-icon" />
                <div>
                  <strong>Dr. {invoice.doctorId?.firstName} {invoice.doctorId?.lastName}</strong>
                  <p>{invoice.doctorId?.specialization}</p>
                  <p>Department: {invoice.appointmentId?.department}</p>
                </div>
              </div>
            </div>

            <div className="info-section">
              <h3>Invoice Details</h3>
              <div className="info-item">
                <MdCalendarToday className="info-icon" />
                <div>
                  <p><strong>Issued:</strong> {formatDate(invoice.issuedDate)}</p>
                  <p><strong>Due Date:</strong> {invoice.dueDate ? formatDate(invoice.dueDate) : 'N/A'}</p>
                  <p><strong>Appointment:</strong> {invoice.appointmentId?.appointmentNumber}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Invoice Items */}
          <div className="invoice-items-section">
            <h3>Invoice Items</h3>
            <table className="items-table">
              <thead>
                <tr>
                  <th>Item Code</th>
                  <th>Description</th>
                  <th>Quantity</th>
                  <th>Unit Price</th>
                  <th>Amount</th>
                  <th>Category</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={index}>
                    <td>{item.itemCode}</td>
                    <td>{item.description}</td>
                    <td>{item.quantity}</td>
                    <td>{formatCurrency(item.unitPrice)}</td>
                    <td>{formatCurrency(item.amount)}</td>
                    <td>
                      <span className="category-tag">{item.category}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="invoice-totals">
            <div className="totals-grid">
              <div className="total-item">
                <span>Subtotal:</span>
                <span>{formatCurrency(invoice.subtotal)}</span>
              </div>
              {invoice.tax.amount > 0 && (
                <div className="total-item">
                  <span>Tax ({invoice.tax.rate}%):</span>
                  <span>{formatCurrency(invoice.tax.amount)}</span>
                </div>
              )}
              {invoice.discount > 0 && (
                <div className="total-item">
                  <span>Discount:</span>
                  <span>-{formatCurrency(invoice.discount)}</span>
                </div>
              )}
              <div className="total-item grand-total">
                <span>Total Amount:</span>
                <span>{formatCurrency(invoice.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Payment History */}
          {invoice.paymentDetails && (
            <div className="payment-history">
              <h3>Payment Information</h3>
              <div className="payment-details">
                <p><strong>Payment Method:</strong> {invoice.paymentMethod}</p>
                {invoice.paymentDetails.transactionId && (
                  <p><strong>Transaction ID:</strong> {invoice.paymentDetails.transactionId}</p>
                )}
                {invoice.paymentDetails.paymentDate && (
                  <p><strong>Payment Date:</strong> {formatDate(invoice.paymentDetails.paymentDate)}</p>
                )}
              </div>
            </div>
          )}

          {/* Insurance Information */}
          {invoice.insuranceDetails && (
            <div className="insurance-info">
              <h3>Insurance Information</h3>
              <div className="insurance-details">
                <p><strong>Provider:</strong> {invoice.insuranceDetails.provider}</p>
                <p><strong>Policy Number:</strong> {invoice.insuranceDetails.policyNumber}</p>
                <p><strong>Coverage:</strong> {invoice.insuranceDetails.coverage}%</p>
                <p><strong>Approved Amount:</strong> {formatCurrency(invoice.insuranceDetails.approvedAmount || 0)}</p>
              </div>
            </div>
          )}

          {/* Notes */}
          {invoice.notes && (
            <div className="invoice-notes">
              <h3>Notes</h3>
              <p>{invoice.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="modal-overlay">
          <div className="payment-modal">
            <div className="modal-header">
              <h3>Record Payment</h3>
              <button 
                className="close-btn"
                onClick={() => setShowPaymentModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleProcessPayment}>
              <div className="modal-content">
                <div className="form-group">
                  <label htmlFor="amount" className="form-label">
                    Payment Amount *
                  </label>
                  <input
                    type="number"
                    id="amount"
                    name="amount"
                    value={paymentData.amount}
                    onChange={(e) => setPaymentData(prev => ({
                      ...prev,
                      amount: e.target.value
                    }))}
                    className="form-input"
                    placeholder="Enter payment amount"
                    max={invoice.dueAmount}
                    step="0.01"
                  />
                  <small>Maximum: {formatCurrency(invoice.dueAmount)}</small>
                </div>

                <div className="form-group">
                  <label htmlFor="paymentMethod" className="form-label">
                    Payment Method
                  </label>
                  <select
                    id="paymentMethod"
                    name="paymentMethod"
                    value={paymentData.paymentMethod}
                    onChange={(e) => setPaymentData(prev => ({
                      ...prev,
                      paymentMethod: e.target.value
                    }))}
                    className="form-input"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Mobile Payment">Mobile Payment</option>
                    <option value="Insurance">Insurance</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="transactionId" className="form-label">
                    Transaction ID (Optional)
                  </label>
                  <input
                    type="text"
                    id="transactionId"
                    name="transactionId"
                    value={paymentData.transactionId}
                    onChange={(e) => setPaymentData(prev => ({
                      ...prev,
                      transactionId: e.target.value
                    }))}
                    className="form-input"
                    placeholder="Enter transaction ID"
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button 
                  type="button" 
                  className="cancel-btn"
                  onClick={() => setShowPaymentModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className={`submit-btn ${paymentLoading ? 'loading' : ''}`}
                  disabled={paymentLoading}
                >
                  {paymentLoading ? (
                    <>
                      <div className="spinner"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      <MdAttachMoney />
                      Record Payment
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};

export default InvoiceDetails;