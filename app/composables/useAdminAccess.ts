export function useAdminAccess() {
  return useState<{ admin_pages: string[]; can_manage_stays: boolean } | null>('admin-access', () => null)
}
