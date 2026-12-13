// Three stages for the student version (there are no document uploads here)
export const STEPS = 3;

// Returns which step (1 to 3) an application has reached, from its status:
// 1 = submitted (Pending), 2 = Under Review, 3 = decided (Approved or Rejected)
export function progressOf(a) {
  if (a.current_status === 'Approved' || a.current_status === 'Rejected') return 3;
  if (a.current_status === 'Under Review') return 2;
  return 1;
}
