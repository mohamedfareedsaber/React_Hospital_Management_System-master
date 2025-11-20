import React, { useContext, useEffect, useState } from "react";
import { Context } from "../main";
import { Navigate } from "react-router-dom";
import { api } from "../api/client";
import { toast } from "react-toastify";
import { 
  MdReceipt,
  MdAdd,
  MdSearch,
  MdDownload,
  MdPrint,
  MdEmail,
  MdAttachMoney
} from "react-icons/md";
//import "../styles/Invoices.css";

const Invoices = () => {
  const [invoices, setInvoices] = useState([]);
  const [filteredInvoices, setFilteredInvoices] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  
  const { isAuthenticated } = useContext(Context);

  useEffect(() => {
    fetchInvoices();
  }, []);

  useEffect(() => {
    let filtered = invoices;
    
    if (searchTerm) {
      filtered = filtered.filter(invoice =>
        invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.patientId?.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.patientId?.lastName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (statusFilter) {
      filtered = filtered.filter(invoice => invoice.paymentStatus === statusFilter);
    }
    
    setFilteredInvoices(filtered);
  }, [searchTerm, statusFilter, invoices]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      let path = "/invoice/getall";
      if (user?.role === "Patient") path = "/invoice/patient/invoices";
      const { data } = await api.get(path);
      setInvoices(data.invoices || []);
      setFilteredInvoices(data.invoices || []);
    } catch (error) {
      toast.error("Failed to fetch invoices");
      setInvoices([]);
      setFilteredInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { class: 'status-pending', text: 'Pending', color: '#f39c12' },
      paid: { class: 'status-paid', text: 'Paid', color: '#27ae60' },
      partial: { class: 'status-partial', text: 'Partial', color: '#3498db' },
      overdue: { class: 'status-overdue', text: 'Overdue', color: '#e74c3c' }
    };
    
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span 
        className={`status-badge ${config.class}`}
        style={{ backgroundColor: config.color }}
      >
        {config.text}
      </span>
    );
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
      month: 'short',
      day: 'numeric'
    });
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  return (
    <section className="clinic-invoices-page">
      <div className="invoices-container">
        {/* Header */}
        <div className="invoices-header">
          <div className="header-content">
            <div className="header-icon">
              <MdReceipt />
            </div>
            <div>
              <h1>Invoices Management</h1>
              <p>Manage patient invoices and payment tracking</p>
            </div>
          </div>
          <div className="header-stats">
            <div className="stat">
              <span className="number">{invoices.length}</span>
              <span className="label">Total Invoices</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="filters-section">
          <div className="search-box">
            <MdSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search invoices by number or patient name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="status-filter"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="overdue">Overdue</option>
          </select>

          {(["Admin", "SuperAdmin"].includes(user?.role)) && (
            <button className="add-invoice-btn">
              <MdAdd />
              New Invoice
            </button>
          )}
        </div>

        {/* Invoices Table */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading invoices...</p>
          </div>
        ) : (
          <div className="invoices-table-container">
            {filteredInvoices.length > 0 ? (
              <table className="invoices-table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Patient</th>
                    <th>Issue Date</th>
                    <th>Due Date</th>
                    <th>Amount</th>
                    <th>Paid</th>
                    <th>Due</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((invoice) => (
                    <tr key={invoice._id} className="invoice-row">
                      <td>
                        <strong>{invoice.invoiceNumber}</strong>
                      </td>
                      <td>
                        <div className="patient-info">
                          <div className="patient-avatar">
                            {invoice.patientId?.firstName?.charAt(0)}{invoice.patientId?.lastName?.charAt(0)}
                          </div>
                          <div>
                            <strong>{`${invoice.patientId?.firstName} ${invoice.patientId?.lastName}`}</strong>
                            <small>{invoice.patientId?.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        {formatDate(invoice.issuedDate)}
                      </td>
                      <td>
                        {invoice.dueDate ? formatDate(invoice.dueDate) : 'N/A'}
                      </td>
                      <td>
                        <strong>{formatCurrency(invoice.totalAmount)}</strong>
                      </td>
                      <td>
                        {formatCurrency(invoice.paidAmount)}
                      </td>
                      <td>
                        <strong className={invoice.dueAmount > 0 ? 'due-amount' : ''}>
                          {formatCurrency(invoice.dueAmount)}
                        </strong>
                      </td>
                      <td>
                        {getStatusBadge(invoice.paymentStatus)}
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button className="btn-view" title="View Invoice">
                            <MdReceipt />
                          </button>
                          <button className="btn-download" title="Download PDF">
                            <MdDownload />
                          </button>
                          <button className="btn-print" title="Print Invoice">
                            <MdPrint />
                          </button>
                          <button className="btn-email" title="Email Invoice">
                            <MdEmail />
                          </button>
                          {invoice.dueAmount > 0 && (
                            <button className="btn-payment" title="Record Payment">
                              <MdAttachMoney />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <MdReceipt className="empty-icon" />
                <h3>No Invoices Found</h3>
                <p>
                  {invoices.length === 0 
                    ? "No invoices have been created yet."
                    : "No invoices match your search criteria."
                  }
                </p>
              </div>
            )}
          </div>
        )}

        {/* Summary */}
        {filteredInvoices.length > 0 && (
          <div className="summary-section">
            <div className="financial-summary">
              <div className="summary-item">
                <span className="label">Total Amount:</span>
                <span className="value">
                  {formatCurrency(invoices.reduce((sum, inv) => sum + inv.totalAmount, 0))}
                </span>
              </div>
              <div className="summary-item">
                <span className="label">Total Paid:</span>
                <span className="value">
                  {formatCurrency(invoices.reduce((sum, inv) => sum + inv.paidAmount, 0))}
                </span>
              </div>
              <div className="summary-item">
                <span className="label">Total Due:</span>
                <span className="value due">
                  {formatCurrency(invoices.reduce((sum, inv) => sum + inv.dueAmount, 0))}
                </span>
              </div>
            </div>
            <p>
              Showing <strong>{filteredInvoices.length}</strong> of <strong>{invoices.length}</strong> invoices
              {statusFilter && ` with status: ${statusFilter}`}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default Invoices;