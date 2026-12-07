export const roles = ['reader', 'editor', 'owner'];
export const actions = ['read', 'propose', 'edit', 'publish', 'delete'];
export const roleActionTable = Object.fromEntries(
  roles.map(role => [
    role,
    Object.fromEntries(actions.map(action => [
      action,
      role === 'owner' || action === 'read' || (role === 'editor' && ['propose', 'edit'].includes(action))
    ]))
  ])
);

export function can(role, action) {
  return roleActionTable[role]?.[action] === true;
}
