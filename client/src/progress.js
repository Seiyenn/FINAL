// Three stages for the student version (there are no document uploads here)
export const STEPS = 3;

export function progressOf(a) {
  if (a.current_status === 'Approved' || a.current_status === 'Rejected') return 3;
  if (a.current_status === 'Under Review') return 2;
  return 1;
}
