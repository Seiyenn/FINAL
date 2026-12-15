import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getApplication } from '../api';
import ApplicationForm from '../components/ApplicationForm';

export default function EditApplication() {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        setApp(await getApplication(id));
      } catch (e) {
        setError(e.message);
      }
    }
    load();
  }, [id]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!app) return <p>Loading...</p>;
  if (app.current_status !== 'Pending') {
    return <p className="error" role="alert">This application is {app.current_status}, so it can no longer be edited.</p>;
  }

  return (
    <div>
      <div className="page-banner">
        <h1>Edit Application #{app.application_id}</h1>
        <p>{app.scholarship_name}</p>
      </div>
      <ApplicationForm application={app} />
    </div>
  );
}
