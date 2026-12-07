const millis = value => value?.toMillis?.() || 0

// A conversation is unread for `uid` when the other person sent the latest message
// and `uid` has not opened the chat since.
export function isChatUnread(chat, uid) {
  if (!chat || !uid) return false
  if (!chat.lastMessage || !chat.lastMessageSender) return false
  if (chat.lastMessageSender === uid) return false
  return millis(chat.lastMessageAt) > millis(chat.lastRead?.[uid])
}

export function otherParticipant(chat, uid) {
  const otherUid = chat?.participants?.find(id => id !== uid) || ''
  return {
    uid: otherUid,
    name: chat?.participantNames?.[otherUid] || 'Gigspot member',
  }
}

export function chatPreview(chat, uid) {
  if (!chat?.lastMessage) return `re: ${chat?.entityTitle || 'conversation'}`
  return chat.lastMessageSender === uid ? `You: ${chat.lastMessage}` : chat.lastMessage
}

export function isAvailableToday(profile) {
  return millis(profile?.availableUntil) > Date.now()
}

// "Today" ends at midnight local time (the status expires by itself, so the board is never stale).
export function endOfToday() {
  const end = new Date()
  end.setHours(23, 59, 59, 0)
  return end
}