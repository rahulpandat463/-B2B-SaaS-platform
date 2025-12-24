import React, { useState, useEffect } from 'react';
import api from '../services/api';

const OwnerDashboard = ({ user }) => {
  const [record, setRecord] = useState(null);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [accessHistory, setAccessHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [actionLoading, setActionLoading] = useState({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // Load record separately to handle 404 gracefully
      let recordData = null;
      try {
        const recordRes = await api.get('/records/my');
        recordData = recordRes.data;
      } catch (err) {
        if (err.response?.status !== 404) {
          throw err; // Re-throw if not 404
        }
        // 404 means no record exists, which is fine
      }

      const [requestsRes, historyRes] = await Promise.all([
        api.get('/consents/pending'),
        api.get('/consents/history')
      ]);

      setRecord(recordData);
      setPendingRequests(requestsRes.data);
      setAccessHistory(historyRes.data);
    } catch (err) {
      setError('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (message) => {
    setSuccess(message);
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleCreateRecord = async (data) => {
    try {
      await api.post('/records', { data });
      showSuccess('Record created/updated successfully!');
      loadData(); // Reload data
    } catch (err) {
      console.error('Error creating record:', err); // Debug log
      setError('Failed to create record');
    }
  };

  const handleApproveRequest = async (consentId) => {
    setActionLoading(prev => ({ ...prev, [consentId]: true }));
    try {
      await api.post(`/consents/${consentId}/approve`);
      showSuccess('Access request approved successfully!');
      loadData(); // Reload data
    } catch (err) {
      setError('Failed to approve request');
    } finally {
      setActionLoading(prev => ({ ...prev, [consentId]: false }));
    }
  };

  const handleRejectRequest = async (consentId) => {
    setActionLoading(prev => ({ ...prev, [consentId]: true }));
    try {
      await api.post(`/consents/${consentId}/reject`);
      showSuccess('Access request rejected successfully!');
      loadData(); // Reload data
    } catch (err) {
      setError('Failed to reject request');
    } finally {
      setActionLoading(prev => ({ ...prev, [consentId]: false }));
    }
  };

  const handleRevokeAccess = async (consentId) => {
    setActionLoading(prev => ({ ...prev, [consentId]: true }));
    try {
      await api.post(`/consents/${consentId}/revoke`);
      showSuccess('Access revoked successfully!');
      loadData(); // Reload data
    } catch (err) {
      setError('Failed to revoke access');
    } finally {
      setActionLoading(prev => ({ ...prev, [consentId]: false }));
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="dashboard">
      <h2 className="dashboard-title">Data Owner Dashboard</h2>

      {/* Success/Error Messages */}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* My Record Section */}
      <section className="dashboard-section">
        <h3 className="section-title">My Data Record</h3>
        {record ? (
          <div className="record-card">
            <pre className="record-data">{JSON.stringify(record.data, null, 2)}</pre>
            <button className="btn btn-primary" onClick={() => {
              const newData = prompt('Enter new JSON data:');
              if (newData) {
                try {
                  handleCreateRecord(JSON.parse(newData));
                } catch (e) {
                  alert('Invalid JSON');
                }
              }
            }}>
              Update Record
            </button>
          </div>
        ) : (
          <div className="record-card">
            <p className="no-data">No record found. Create one:</p>
            <button className="btn btn-primary" onClick={() => {
              const data = prompt('Enter JSON data for your record:');
              if (data) {
                try {
                  handleCreateRecord(JSON.parse(data));
                } catch (e) {
                  alert('Invalid JSON');
                }
              }
            }}>
              Create Record
            </button>
          </div>
        )}
      </section>

      {/* Pending Requests Section */}
      <section className="dashboard-section">
        <h3 className="section-title">Pending Access Requests</h3>
        {pendingRequests.length === 0 ? (
          <p className="no-data">No pending requests</p>
        ) : (
          <div className="requests-grid">
            {pendingRequests.map(request => (
              <div key={request.id} className="request-card">
                <div className="card-content">
                  <p className="card-text"><strong>Consumer:</strong> {request.consumer_email}</p>
                  <p className="card-text"><strong>Requested:</strong> {new Date(request.requested_at).toLocaleString()}</p>
                </div>
                <div className="card-actions">
                  <button
                    className="btn btn-success"
                    onClick={() => handleApproveRequest(request.id)}
                    disabled={actionLoading[request.id]}
                  >
                    {actionLoading[request.id] ? 'Approving...' : 'Approve'}
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={() => handleRejectRequest(request.id)}
                    disabled={actionLoading[request.id]}
                  >
                    {actionLoading[request.id] ? 'Rejecting...' : 'Reject'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Access History Section */}
      <section className="dashboard-section">
        <h3 className="section-title">Access History</h3>
        {accessHistory.length === 0 ? (
          <p className="no-data">No access history</p>
        ) : (
          <div className="history-grid">
            {accessHistory.map(item => (
              <div key={item.id} className="history-card">
                <div className="card-content">
                  <p className="card-text"><strong>Consumer:</strong> {item.consumer_email}</p>
                  <p className="card-text"><strong>Status:</strong>
                    <span className={`status-badge status-${item.status}`}>
                      {item.status.toUpperCase()}
                    </span>
                  </p>
                  <p className="card-text"><strong>Approved:</strong> {item.approved_at ? new Date(item.approved_at).toLocaleString() : 'N/A'}</p>
                  {item.access_time && (
                    <p className="card-text"><strong>Last Accessed:</strong> {new Date(item.access_time).toLocaleString()}</p>
                  )}
                </div>
                {item.status === 'approved' && (
                  <div className="card-actions">
                    <button
                      className="btn btn-warning"
                      onClick={() => handleRevokeAccess(item.id)}
                      disabled={actionLoading[item.id]}
                    >
                      {actionLoading[item.id] ? 'Revoking...' : 'Revoke Access'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default OwnerDashboard;
