import { useSearchParams } from 'react-router-dom';
import ApplicationForm from '../components/ApplicationForm';

// Page for submitting a new application; shows the shared application form
export default function Apply() {
  const [params] = useSearchParams(); // /apply?scholarship=3 comes from a scholarship page
  return (
    <div>
      <div className="page-banner">
        <h1>Scholarship Application</h1>
        <p>Choose the scholarship and the term you are applying for.</p>
      </div>
      <ApplicationForm initialScholarship={params.get('scholarship') || ''} />
    </div>
  );
}
