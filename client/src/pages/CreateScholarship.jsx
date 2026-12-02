import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { API, authFetch, canReview } from '../api';

const json = { 'Content-Type': 'application/json' };

const empty = {
  scholarship_name: '',
  description: '',
  eligibility_criteria: '',
  application_start_date: '',
  application_end_date: '',
};

// date from the API -> yyyy-mm-dd for the date inputs
const toInput = (d) => {
  const x = new Date(d);
  const m = String(x.getMonth() + 1).padStart(2, '0');
  const day = String(x.getDate()).padStart(2, '0');
  return `${x.getFullYear()}-${m}-${day}`;
};

export default function CreateScholarship() {
  const navigate = useNavigate();
  const { id } = useParams();
  const editing = !!id;

  const [form, setForm] = useState(empty);
  const [reqTypes, setReqTypes] = useState([]);
  const [chosen, setChosen] = useState({}); // requirement_id -> is_mandatory
  const [newReq, setNewReq] = useState({ requirement_name: '', description: '' });
  const [reqMessage, setReqMessage] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function loadRequirements() {
    return authFetch(`${API}/api/requirements`)
      .then((r) => r.json())
      .then(setReqTypes);
  }

  useEffect(() => {
    if (!canReview()) return;
    loadRequirements();

    if (editing) {
      fetch(`${API}/api/scholarships/${id}`)
        .then((r) => {
          if (!r.ok) throw new Error();
          return r.json();
        })
        .then((s) => {
          setForm({
            scholarship_name: s.scholarship_name,
            description: s.description || '',
            eligibility_criteria: s.eligibility_criteria,
            application_start_date: toInput(s.application_start_date),
            application_end_date: toInput(s.application_end_date),
          });
          const picked = {};
          s.requirements.forEach((r) => {
            picked[r.requirement_id] = !!r.is_mandatory;
          });
          setChosen(picked);
        })
        .catch(() => setMessage('Could not load the scholarship'));
    }
  }, [id]);

  function toggle(reqId) {
    const next = { ...chosen };
    if (reqId in next) delete next[reqId];
    else next[reqId] = true;
    setChosen(next);
  }

  function setMandatory(reqId, value) {
    setChosen({ ...chosen, [reqId]: value });
  }

  async function addRequirement() {
    setReqMessage('');
    if (!newReq.requirement_name.trim()) {
      return setReqMessage('Enter a requirement name');
    }
    const res = await authFetch(`${API}/api/requirements`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify(newReq),
    });
    const data = await res.json();
    if (!res.ok) return setReqMessage(data.error);
    await loadRequirements();
    setChosen((c) => ({ ...c, [data.requirement_id]: true }));
    setNewReq({ requirement_name: '', description: '' });
  }

  async function submit(e) {
    e.preventDefault();
    setMessage('');
    const requirements = Object.entries(chosen).map(([reqId, mandatory]) => ({
      requirement_id: Number(reqId),
      is_mandatory: mandatory,
    }));
    if (requirements.length === 0) {
      return setMessage('Choose at least one requirement');
    }

    setBusy(true);
    try {
      const res = await authFetch(
        editing ? `${API}/api/scholarships/${id}` : `${API}/api/scholarships`,
        {
          method: editing ? 'PUT' : 'POST',
          headers: json,
          body: JSON.stringify({ ...form, requirements }),
        }
      );
      const data = await res.json();
      if (res.ok) {
        navigate('/scholarships');
      } else {
        setMessage(data.error);
        setBusy(false);
      }
    } catch {
      setMessage('Cannot reach the backend. Is it running?');
      setBusy(false);
    }
  }

  if (!canReview()) return <p className="error">Staff and admin only.</p>;

  const count = Object.keys(chosen).length;

  return (
    <div>
      <div className="page-banner">
        <h1>{editing ? 'Edit Scholarship' : 'Add Scholarship'}</h1>
        <p>
          {editing
            ? 'Update the scholarship details and requirements.'
            : 'Create a new scholarship and choose what applicants must submit.'}
        </p>
      </div>

      <form className="card apply-form" onSubmit={submit}>
        <h2>Scholarship Details</h2>

        <label>Scholarship name *</label>
        <input
          placeholder="Enter scholarship name"
          value={form.scholarship_name}
          onChange={set('scholarship_name')}
          required
        />

        <label>Description</label>
        <textarea
          placeholder="Enter a short description"
          value={form.description}
          onChange={set('description')}
        />

        <label>Eligibility criteria *</label>
        <textarea
          placeholder="Who can apply?"
          value={form.eligibility_criteria}
          onChange={set('eligibility_criteria')}
          required
        />

        <div className="form-grid">
          <div>
            <label>Application start date *</label>
            <input
              type="date"
              value={form.application_start_date}
              onChange={set('application_start_date')}
              required
            />
          </div>
          <div>
            <label>Application end date *</label>
            <input
              type="date"
              value={form.application_end_date}
              onChange={set('application_end_date')}
              required
            />
          </div>
        </div>

        <h2 style={{ marginTop: 28 }}>Requirements ({count} selected)</h2>
        <p className="hint">Tick each document applicants must upload. Untick "Required" to make it optional.</p>
        {editing && (
          <p className="hint">
            Changing requirements also affects applications that were already submitted.
          </p>
        )}

        <div className="req-list">
          {reqTypes.map((r) => {
            const selected = r.requirement_id in chosen;
            return (
              <div className="req-item" key={r.requirement_id}>
                <label className="req-pick">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggle(r.requirement_id)}
                  />
                  <span>
                    <strong>{r.requirement_name}</strong>
                    {r.description && <span className="hint"> {r.description}</span>}
                  </span>
                </label>
                {selected && (
                  <label className="req-required">
                    <input
                      type="checkbox"
                      checked={chosen[r.requirement_id]}
                      onChange={(e) => setMandatory(r.requirement_id, e.target.checked)}
                    />
                    Required
                  </label>
                )}
              </div>
            );
          })}
          {reqTypes.length === 0 && <p className="hint">No requirements yet. Add one below.</p>}
        </div>

        <label>Add a new requirement</label>
        <div className="toolbar">
          <input
            placeholder="Requirement name"
            value={newReq.requirement_name}
            onChange={(e) => setNewReq({ ...newReq, requirement_name: e.target.value })}
          />
          <input
            placeholder="Description (optional)"
            value={newReq.description}
            onChange={(e) => setNewReq({ ...newReq, description: e.target.value })}
          />
          <button type="button" className="btn-outline" onClick={addRequirement}>
            Add
          </button>
        </div>
        {reqMessage && <p className="error">{reqMessage}</p>}

        {message && <p className="error">{message}</p>}

        <div className="actions">
          <button type="submit" disabled={busy}>
            {busy ? 'Saving...' : editing ? 'Save Changes' : 'Create Scholarship'}
          </button>
          <button type="button" className="btn-outline" onClick={() => navigate('/scholarships')}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}