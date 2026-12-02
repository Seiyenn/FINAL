import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { API, authFetch, canReview, canApply } from '../api';

// must match the transitions in the backend
const NEXT = {
  Pending: ['Under Review'],
  'Under Review': ['Approved', 'Rejected'],
};

// uploaded names start with a timestamp, so hide it when displaying
const shortName = (n) => n.replace(/^\d{10,}-/, '');

export default function ApplicationDetail() {
  const { id } = useParams();
  const reviewer = canReview(); // staff + admin: verify, reject, change status
  const uploader = canApply();  // student + admin: upload, replace
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [remarks, setRemarks] = useState('');
  const [requirements, setRequirements] = useState([]);
  const [requirementId, setRequirementId] = useState('');
  const [file, setFile] = useState(null);

  function load() {
    authFetch(`${API}/api/applications/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((data) => {
        setApp(data);
        setStatus((NEXT[data.current_status] || [''])[0]);
      })
      .catch(() => setError('Application not found'));
  }

  useEffect(() => {
    load();
    authFetch(`${API}/api/applications/${id}/requirements`)
      .then((r) => r.json())
      .then(setRequirements);
  }, [id]);

  async function verifyDocument(docId) {
    const res = await authFetch(`${API}/api/documents/${docId}/verify`, { method: 'PUT' });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || 'Could not verify the document');
    }
    load();
  }

  async function rejectDocument(docId, name) {
    const reason = window.prompt(
      `Why is "${name}" being rejected? The student will see this reason.`
    );
    if (reason === null) return;
    if (!reason.trim()) {
      alert('Please enter a reason.');
      return;
    }
    const res = await authFetch(`${API}/api/documents/${docId}/reject`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || 'Could not reject the document');
    }
    load();
  }

  async function openDocument(docId) {
    // open the tab right away so the browser does not block it as a popup
    const tab = window.open('', '_blank');
    try {
      const res = await authFetch(`${API}/api/documents/${docId}/file`);
      if (!res.ok) throw new Error();
      const url = URL.createObjectURL(await res.blob());
      if (tab) tab.location.href = url;
      else window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      if (tab) tab.close();
      alert('Could not open the file.');
    }
  }

  async function changeStatus(e) {
    e.preventDefault();

    try {
      const res = await authFetch(`${API}/api/applications/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, remarks }),
      });

      const data = await res.json();

      if (res.ok) {
        setRemarks('');
        alert('Application status updated successfully.');
        load();
      } else {
        // Display the actual error returned by the backend.
        alert(data.error || 'Unable to update application status.');
      }
    } catch (err) {
      alert('Unable to connect to the server. Please try again.');
    }
  }

  async function uploadDocument(e) {
    e.preventDefault();
    const formEl = e.target;
    const form = new FormData();
    form.append('requirement_id', requirementId);
    form.append('file', file);
    const res = await authFetch(`${API}/api/applications/${id}/documents`, {
      method: 'POST',
      body: form,
    });
    if (res.ok) {
      setFile(null);
      setRequirementId('');
      formEl.reset();
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || 'Upload failed');
    }
  }

  async function replaceDocument(docId, chosen, input) {
    if (!chosen) return;
    if (!window.confirm(`Replace this document with "${chosen.name}"? It will go back to Pending.`)) {
      input.value = '';
      return;
    }
    const form = new FormData();
    form.append('file', chosen);
    const res = await authFetch(`${API}/api/documents/${docId}/replace`, {
      method: 'PUT',
      body: form,
    });
    input.value = '';
    if (res.ok) {
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || 'Could not replace the file');
    }
  }

  if (error) return <p className="error">{error}</p>;
  if (!app) return <p>Loading...</p>;

  const nextOptions = NEXT[app.current_status] || [];

  // requirements that have no uploaded document yet
  const missing = requirements.filter(
    (r) => !app.documents.some((d) => d.requirement_name === r.requirement_name)
  );

  return (
    <div>
      <h1>Application #{app.application_id}</h1>
      <p>
        {app.student_name} ({app.student_number}) applied for{' '}
        <strong>{app.scholarship_name}</strong>, {app.academic_year} {app.semester}
      </p>
      <p>
        Current status:{' '}
        <span className={`badge ${app.current_status.replace(' ', '-')}`}>
          {app.current_status}
        </span>
      </p>
      {app.notes && <p><strong>Notes:</strong> {app.notes}</p>}

      <div className="card">
        <h2>Documents</h2>
        <table>
          <thead>
            <tr>
              <th>Requirement</th>
              <th>File</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {app.documents.map((d) => {
              const verified = d.verification_status === 'Verified';
              return (
                <tr key={d.document_id}>
                  <td>{d.requirement_name}</td>
                  <td>
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        openDocument(d.document_id);
                      }}
                    >
                      {shortName(d.file_name)}
                    </a>
                  </td>
                  <td>
                    <span className={`badge ${d.verification_status}`}>
                      {d.verification_status}
                    </span>
                    {d.rejection_reason && (
                      <div className="reason">Reason: {d.rejection_reason}</div>
                    )}
                  </td>
                  <td>
                    <div className="cell-actions">
                      {reviewer && d.verification_status === 'Pending' && (
                        <>
                          <button className="btn-sm" onClick={() => verifyDocument(d.document_id)}>
                            Verify
                          </button>
                          <button
                            className="btn-sm btn-danger"
                            onClick={() => rejectDocument(d.document_id, d.requirement_name)}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {uploader && !verified && (
                        <label className="btn btn-sm btn-outline file-btn">
                          Replace file
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            hidden
                            onChange={(e) =>
                              replaceDocument(d.document_id, e.target.files[0], e.target)
                            }
                          />
                        </label>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {app.documents.length === 0 && (
              <tr><td colSpan="4" className="empty">No documents uploaded.</td></tr>
            )}
          </tbody>
        </table>
        {uploader && (
          <p className="hint">
            Wrong or rejected file? Use Replace file. Verified documents cannot be replaced.
          </p>
        )}
      </div>

      {uploader && missing.length > 0 && (
        <div className="card">
          <h2>Upload a missing document</h2>
          <form onSubmit={uploadDocument}>
            <div className="toolbar">
              <select value={requirementId} onChange={(e) => setRequirementId(e.target.value)} required>
                <option value="">Select requirement</option>
                {missing.map((r) => (
                  <option key={r.requirement_id} value={r.requirement_id}>
                    {r.requirement_name}
                  </option>
                ))}
              </select>
              <input type="file" onChange={(e) => setFile(e.target.files[0])} required />
              <button type="submit">Upload</button>
            </div>
          </form>
        </div>
      )}

      {reviewer && (
        <div className="card">
          <h2>Change status</h2>
          {nextOptions.length > 0 ? (
            <form onSubmit={changeStatus}>
              <div className="toolbar">
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  {nextOptions.map((s) => <option key={s}>{s}</option>)}
                </select>
                <input
                  placeholder={status === 'Rejected' ? 'Remarks (required when rejecting)' : 'Remarks'}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  required={status === 'Rejected'}
                />
                <button type="submit">Update</button>
              </div>
            </form>
          ) : (
            <p className="hint">
              This application is {app.current_status} and its status can no longer be changed.
            </p>
          )}
        </div>
      )}

      <div className="card">
        <h2>Status history</h2>
        <ol>
          {app.history.map((h) => (
            <li key={h.history_no}>
              {h.status}: {h.remarks} (by {h.updated_by},{' '}
              {new Date(h.status_date).toLocaleString()})
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}