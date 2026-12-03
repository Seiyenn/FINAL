// Search box plus a status filter
export default function SearchBar({ search, onSearch, status, onStatus }) {
  return (
    <div className="toolbar">
      <input
        type="search"
        aria-label="Search applications"
        placeholder="Search scholarship, term or notes..."
        value={search}
        onChange={(e) => onSearch(e.target.value)}
      />
      <select aria-label="Filter by status" value={status} onChange={(e) => onStatus(e.target.value)}>
        <option value="">All Status</option>
        <option>Pending</option>
        <option>Under Review</option>
        <option>Approved</option>
        <option>Rejected</option>
      </select>
    </div>
  );
}
