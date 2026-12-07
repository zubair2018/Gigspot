import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext'
import { subscribeMyChats } from '../firebase/db'
import { isChatUnread } from '../shared/chat'
import { setUnreadCount } from '../shared/pageTitle'

const MessagesContext = createContext({ chats: [], unreadCount: 0, loading: false, error: '' })

// ONE live inbox listener for the whole app. Messages arrive in real time and every unread
// badge (menu, bottom bar, banner, browser tab title) updates from this single source.
export function MessagesProvider({ children }) {
  const { user } = useAuth()
  const [state, setState] = useState({ chats: [], loading: false, error: '' })

  useEffect(() => {
    if (!user) {
      setState({ chats: [], loading: false, error: '' })
      return undefined
    }

    setState(previous => ({ ...previous, loading: true, error: '' }))

    return subscribeMyChats(
      user.uid,
      chats => setState({ chats, loading: false, error: '' }),
      () => setState({ chats: [], loading: false, error: 'Unable to load conversations.' }),
    )
  }, [user])

  const unreadCount = useMemo(
    () => state.chats.filter(chat => isChatUnread(chat, user?.uid)).length,
    [state.chats, user],
  )

  // "(2) GigSpot" in the browser tab, so a pending message is visible even in another tab.
  useEffect(() => {
    setUnreadCount(unreadCount)
  }, [unreadCount])

  const value = useMemo(() => ({ ...state, unreadCount }), [state, unreadCount])

  return <MessagesContext.Provider value={value}>{children}</MessagesContext.Provider>
}

export function useMessages() {
  return useContext(MessagesContext)
}