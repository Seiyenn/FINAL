// Coloured label for an application status (Pending, Under Review, Approved, Rejected)
export default function StatusBadge({ status }) {
  return <span className={`badge ${status.replace(' ', '-')}`}>{status}</span>;
}
