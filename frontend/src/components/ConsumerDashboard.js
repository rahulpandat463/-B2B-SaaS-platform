import React, { useState, useEffect } from 'react';
import api from '../services/api';

const ConsumerDashboard = ({ user }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [accessibleRecords, setAccessibleRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [actionLoading, setActionLoading] = useState({});

  useEffect(() => {
    loadMyData();
  }, []);

  const loadMyData = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');
      const [requestsRes, recordsRes] = await Promise.all([
        api.get('/consents/my-requests'),
        api.get('/records/accessible')
      ]);

      setMyRequests(requestsRes.data);
      setAccessibleRecords(recordsRes.data);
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

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    try {
      setLoading(true);
      const response = await api.get(`/records/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchResults(response.data);
      if (response.data.length === 0) {
        showSuccess('No records found matching your search.');
      }
    } catch (err) {
      setError('Search failed');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAccess = async (recordId) => {
    setActionLoading(prev => ({ ...prev, [recordId]: true }));
    try {
      await api.post('/consents/request', { record_id: recordId });
      showSuccess('Access request sent successfully! The owner will review your request.');
      loadMyData(); // Reload requests
    } catch (err) {
      setError('Failed to request access');
    } finally {
      setActionLoading(prev => ({ ...prev, [recordId]: false }));
    }
  };

  const handleViewRecord = async (recordId) => {
    setActionLoading(prev => ({ ...prev, [`view-${recordId}`]: true }));
    try {
      const response = await api.get(`/records/${recordId}`);
      alert(`Record Data:\n${JSON.stringify(response.data.data, null, 2)}`);
    } catch (err) {
      setError('Failed to view record');
    } finally {
      setActionLoading(prev => ({ ...prev, [`view-${recordId}`]: false }));
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h2>Data Consumer Dashboard</h2>

      {/* Success/Error Messages */}
      {error && <div style={{ color: 'red', padding: '10px', marginBottom: '20px', border: '1px solid red', backgroundColor: '#ffe6e6' }}>{error}</div>}
      {success && <div style={{ color: 'green', padding: '10px', marginBottom: '20px', border: '1px solid green', backgroundColor: '#e6ffe6' }}>{success}</div>}

      {/* Search Section */}
      <section style={{ marginBottom: '30px' }}>
        <h3>Search Data Records</h3>
        <form onSubmit={handleSearch} style={{ marginBottom: '20px' }}>
          <input
            type="text"
            placeholder="Search by keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ padding: '8px', marginRight: '10px', width: '300px', border: '1px solid #ccc', borderRadius: '4px' }}
          />
          <button type="submit" style={{ padding: '8px 16px', backgroundColor: '#2196F3', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Search</button>
        </form>

        {searchResults.length > 0 && (
          <div>
            <h4>Search Results:</h4>
            {searchResults.map(record => (
              <div key={record.id} style={{ border: '1px solid #ccc', padding: '15px', margin: '10px 0', borderRadius: '5px' }}>
                <p><strong>Owner:</strong> {record.owner_email}</p>
                <p><strong>Description:</strong> {record.description || 'No description'}</p>
                <button
                  onClick={() => handleRequestAccess(record.id)}
                  disabled={actionLoading[record.id]}
                  style={{
                    backgroundColor: actionLoading[record.id] ? '#ccc' : '#FF9800',
                    color: 'white',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '4px',
                    cursor: actionLoading[record.id] ? 'not-allowed' : 'pointer',
                    marginTop: '10px'
                  }}
                >
                  {actionLoading[record.id] ? 'Requesting...' : 'Request Access'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* My Requests Section */}
      <section style={{ marginBottom: '30px' }}>
        <h3>My Access Requests</h3>
        {myRequests.length === 0 ? (
          <p>No requests made yet</p>
        ) : (
          <div>
            {myRequests.map(request => (
              <div key={request.id} style={{ border: '1px solid #ccc', padding: '15px', margin: '10px 0', borderRadius: '5px' }}>
                <p><strong>Record Owner:</strong> {request.owner_email}</p>
                <p><strong>Status:</strong>
                  <span style={{
                    color: request.status === 'approved' ? 'green' : request.status === 'rejected' ? 'red' : 'orange',
                    fontWeight: 'bold',
                    marginLeft: '5px'
                  }}>
                    {request.status.toUpperCase()}
                  </span>
                </p>
                <p><strong>Requested:</strong> {new Date(request.requested_at).toLocaleString()}</p>
                {request.status === 'approved' && (
                  <button
                    onClick={() => handleViewRecord(request.record_id)}
                    disabled={actionLoading[`view-${request.record_id}`]}
                    style={{
                      backgroundColor: actionLoading[`view-${request.record_id}`] ? '#ccc' : '#4CAF50',
                      color: 'white',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '4px',
                      cursor: actionLoading[`view-${request.record_id}`] ? 'not-allowed' : 'pointer',
                      marginTop: '10px'
                    }}
                  >
                    {actionLoading[`view-${request.record_id}`] ? 'Loading...' : 'View Record'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Accessible Records Section */}
      <section style={{ marginBottom: '30px' }}>
        <h3>Accessible Records</h3>
        {accessibleRecords.length === 0 ? (
          <p>No accessible records</p>
        ) : (
          <div>
            {accessibleRecords.map(record => (
              <div key={record.id} style={{ border: '1px solid #ccc', padding: '15px', margin: '10px 0', borderRadius: '5px', backgroundColor: '#f9f9f9' }}>
                <p><strong>Owner:</strong> {record.owner_email}</p>
                <p><strong>Description:</strong> {record.description || 'No description'}</p>
                <button
                  onClick={() => handleViewRecord(record.id)}
                  disabled={actionLoading[`view-${record.id}`]}
                  style={{
                    backgroundColor: actionLoading[`view-${record.id}`] ? '#ccc' : '#2196F3',
                    color: 'white',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '4px',
                    cursor: actionLoading[`view-${record.id}`] ? 'not-allowed' : 'pointer',
                    marginTop: '10px'
                  }}
                >
                  {actionLoading[`view-${record.id}`] ? 'Loading...' : 'View Record'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default ConsumerDashboard;
