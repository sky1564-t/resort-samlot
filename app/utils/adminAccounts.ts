// staff account type definition
export interface StaffAccount {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  is_superuser: boolean
  groups: number[]
  user_permissions: number[]
  telegram_connected: boolean
}

// staff role label mapping
export function staffRoleLabel(role: string) {
  const labels: Record<string, string> = {
    super_admin: 'Super administrator', manager: 'Manager',
    receptionist: 'Receptionist', housekeeping: 'Housekeeping', guest: 'Guest',
  }
  return labels[role] || role
}

// account error handling utility
export function accountError(error: unknown) {
  const data = (error as { data?: Record<string, unknown> })?.data
  if (typeof data?.detail === 'string') return data.detail
  for (const [field, messages] of Object.entries(data || {})) {
    if (Array.isArray(messages) && typeof messages[0] === 'string') return field.replaceAll('_', ' ') + ' — ' + messages[0]
  }
  return 'The request could not be completed.'
}
