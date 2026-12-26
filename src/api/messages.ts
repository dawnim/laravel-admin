import type { Attachment } from './attachments'
export interface Message {
  id: number
  sender_id: number
  body: string
  attachment?: Attachment
  read_at: number
  created_at: number
}
export interface Contact {
  peer_id: number
  name: string
  avatar: string
  unread: number
  last_message?: Message
}
