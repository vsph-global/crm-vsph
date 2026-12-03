// Match the existing directory's invitation-first status precedence.
export function memberStatus(employee) {
  return employee.pendingInvitation ? 'invited' : employee.user_status ? 'active' : 'inactive';
}
export function memberCounts(employees) {
  const counts = {all:employees.length, active:0, invited:0, inactive:0};
  for (const employee of employees) counts[memberStatus(employee)]++;
  return counts;
}
export function filterMembers(employees, query = '', status = 'all') {
  const needle = query.trim().toLowerCase();
  return employees.filter(employee => (status === 'all' || memberStatus(employee) === status) &&
    (!needle || [employee.user_name, employee.user_email].some(value => String(value ?? '').toLowerCase().includes(needle))));
}
