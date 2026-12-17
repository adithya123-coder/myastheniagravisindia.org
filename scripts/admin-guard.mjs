export const APPROVED_ADMIN = 'myastheniagravisindia@gmail.com'
/** Throws unless this Firebase user is the verified, enabled, approved administrator. */
export function assertApprovedAdmin(user) {
  if (user?.email?.toLowerCase() !== APPROVED_ADMIN) throw new Error('Only the approved administrator can be granted access.')
  if (!user.emailVerified) throw new Error('Verify this email first (a password reset does this).')
  if (user.disabled) throw new Error('This account is disabled.')
}
