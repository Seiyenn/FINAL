import ApplicationForm from './ApplicationForm';

export default function Apply() {
  return (
    <div>
      <div className="page-banner">
        <h1>New Application</h1>
        <p>Choose the student, the scholarship and the term.</p>
      </div>
      <ApplicationForm />
    </div>
  );
}
