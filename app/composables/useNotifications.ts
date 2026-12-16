import type { PaginatedResponse } from './useApi'

export interface StaffNotification {
  id: number
  title: string
  message: string
  category: string
  link: string
  is_read: boolean
  created_at: string
  delivery_status: string | null
}

interface TelegramSettings {
  enabled: boolean
  linking_enabled: boolean
  account_label: string
  pending: { request_id: string; expires_at: string; account_label: string; account_suffix: string } | null
  connected: boolean
  categories: string[]
}

// share unread counts between the header and inbox within this app session.
export function useNotifications() {
  const { client } = useApi()
  const unread = useState<number | null>('admin-notifications-unread', () => null)

  const total = useState<number | null>('admin-notifications-total', () => null)

  async function list(query: Record<string, string | number>) {
    const data = await client<PaginatedResponse<StaffNotification> & { unread: number }>('/notifications/', { query })
    unread.value = data.unread
    if (!query.category && !query.is_read) total.value = data.count
    return data
  }

  return {
    unread,
    total,
    list,
    read: (id: number) => client(`/notifications/${id}/`, { method: 'PATCH', body: { is_read: true } }),
    readAll: () => client('/notifications/read-all/', { method: 'POST' }),
    settings: () => client<TelegramSettings>('/notifications/telegram/'),
    saveSettings: (body: Pick<TelegramSettings, 'connected' | 'categories'>) =>
      client<TelegramSettings>('/notifications/telegram/', { method: 'PUT', body }),
    startLink: () => client<{ url: string; expires_at: string }>('/notifications/telegram/link/', { method: 'POST' }),
    confirmLink: (request_id: string) => client<TelegramSettings>('/notifications/telegram/link/', { method: 'PUT', body: { request_id } }),
    cancelLink: () => client('/notifications/telegram/link/', { method: 'DELETE' }),
    test: () => client<{ detail: string }>('/notifications/telegram/test/', { method: 'POST' }),
  }
}
