import React, { useState } from 'react';
import { recordsAPI } from '../services/api';
import '../styles/SearchRecords.css';

const STEP_ICONS = {
  input: '📝',
  tokenize: '🔐',
  search: '🔍',
  detokenize: '🔓',
};

const STEP_COLORS = {
  input: '#95a5a6',
  tokenize: '#e74c3c',
  search: '#3498db',
  detokenize: '#27ae60',
};

const SearchRecords = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState('ssn');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [detokenize, setDetokenize] = useState(false);
  const [pipeline, setPipeline] = useState([]);
  const [visibleSteps, setVisibleSteps] = useState([]);

  const handleSearch = async (e) => {
    e.preventDefault();

    if (!searchQuery.trim()) {
      setError('Please enter a search query');
      return;
    }

    setLoading(true);
    setError('');
    setHasSearched(true);
    setPipeline([]);
    setVisibleSteps([]);

    try {
      const response = await recordsAPI.searchRecords(searchQuery, searchField, detokenize);
      setResults(response.records);

      if (response.pipeline && response.pipeline.length > 0) {
        setPipeline(response.pipeline);
        response.pipeline.forEach((_, i) => {
          setTimeout(() => {
            setVisibleSteps(prev => [...prev, i]);
          }, i * 500);
        });
      }
    } catch (err) {
      setError('Failed to search records');
      console.error('Error searching records:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="search-records-container">
      <form onSubmit={handleSearch} className="search-form">
        <div className="search-controls">
          <div className="form-group">
            <label htmlFor="searchField">Search By:</label>
            <select
              id="searchField"
              value={searchField}
              onChange={(e) => setSearchField(e.target.value)}
            >
              <option value="name">Name</option>
              <option value="accountNumber">Account Number</option>
              <option value="ssn">SSN</option>
            </select>
          </div>

          <div className="form-group search-input-group">
            <label htmlFor="searchQuery">Search Query:</label>
            <input
              type="text"
              id="searchQuery"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Enter ${searchField === 'name' ? 'name' : searchField === 'ssn' ? 'SSN (e.g. 123-45-6789)' : 'account number'}...`}
            />
          </div>

          <button type="submit" className="search-button" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>

        <div className="detokenize-toggle">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={detokenize}
              onChange={(e) => setDetokenize(e.target.checked)}
            />
            <span>Detokenize results via Fortanix</span>
          </label>
          <span className="toggle-hint">
            {detokenize
              ? 'Results will be detokenized using your API key'
              : 'Results will show raw tokenized values from DB'}
          </span>
        </div>
      </form>

      {error && <div className="error-message">{error}</div>}

      {pipeline.length > 0 && (
        <div className="pipeline-container">
          <h4 className="pipeline-title">Processing Pipeline</h4>
          <div className="pipeline-flow">
            {pipeline.map((step, i) => (
              <React.Fragment key={i}>
                <div
                  className={`pipeline-step ${visibleSteps.includes(i) ? 'step-visible' : 'step-hidden'}`}
                  style={{ borderColor: STEP_COLORS[step.step] }}
                >
                  <div className="step-icon">{STEP_ICONS[step.step]}</div>
                  <div className="step-label" style={{ color: STEP_COLORS[step.step] }}>
                    {step.label}
                  </div>
                  <div className="step-value">{step.value}</div>
                </div>
                {i < pipeline.length - 1 && (
                  <div className={`pipeline-arrow ${visibleSteps.includes(i) ? 'arrow-visible' : 'arrow-hidden'}`}>
                    &#8594;
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {hasSearched && !loading && (
        <div className="search-results">
          <h3>Search Results ({results.length})</h3>

          {results.length === 0 ? (
            <div className="no-results">
              No records found for "{searchQuery}"
            </div>
          ) : (
            <div className="table-container">
              <table className="results-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Account Number</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>SSN</th>
                    <th>Passport Number</th>
                    <th>Service Request</th>
                    <th>Created At</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map(record => (
                    <tr key={record.id}>
                      <td>{record.id}</td>
                      <td>{record.name}</td>
                      <td>{record.accountNumber}</td>
                      <td>{record.phone}</td>
                      <td>{record.email}</td>
                      <td>
                        <span className={detokenize ? 'value-plain' : 'value-tokenized'}>
                          {record.ssn}
                          {!detokenize && <span className="token-badge">TOKEN</span>}
                        </span>
                      </td>
                      <td>{record.passportNumber}</td>
                      <td>
                        <span className="service-badge">
                          {record.serviceRequest.replace(/_/g, ' ').toUpperCase()}
                        </span>
                      </td>
                      <td>{new Date(record.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="viewer-note">
            <strong>Note:</strong>{' '}
            {detokenize
              ? 'SSN has been detokenized via Fortanix using your viewer API key.'
              : 'Enable "Detokenize results" to reveal plain SSN values via Fortanix.'}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchRecords;
