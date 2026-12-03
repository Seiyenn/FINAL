import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { API, readJson } from '../api';
import ApplicationForm from './ApplicationForm';

export default function EditApplication() {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');

  // load the saved values so the form opens pre-filled
  useEffect(() => {
    fetch(`${API}/api/applications/${id}`)
      .then(async (r) => {
        const data = await readJson(r);
        if (!r.ok) throw new Error(data.error || 'Could not load the application');
        return data;
      })
      .then(setApp)
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!app) return <p>Loading...</p>;

  return (
    <div>
      <div className="page-banner">
        <h1>Edit Application #{app.application_id}</h1>
        <p>{app.student_name} ({app.student_number})</p>
      </div>
      <ApplicationForm application={app} />
    </div>
  );
}
