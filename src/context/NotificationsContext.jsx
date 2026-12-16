import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext'
import { subscribeNotifications } from '../firebase/trust'

const NotificationsContext = createContext({ unreadNotifications: 0 })

// ONE live listener for the unread-notification count. The desktop bell and the mobile bell both
// read from here, so showing two bells never doubles the database reads.
export function NotificationsProvider({ children }) {
  const { user } = useAuth()
  const [unreadNotifications, setUnread] = useState(0)

  useEffect(() => {
    if (!user) {
      setUnread(0)
      return undefined
    }

    return subscribeNotifications(
      user.uid,
      items => setUnread(items.filter(item => !item.read).length),
      () => setUnread(0),
    )
  }, [user])

  const value = useMemo(() => ({ unreadNotifications }), [unreadNotifications])

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}

export function useNotifications() {
  return useContext(NotificationsContext)
}