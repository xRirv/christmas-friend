export type GroupStatus = 'OPEN' | 'DRAWING' | 'DRAWN' | 'FAILED'

export interface GroupSummary {
  id: string
  name: string
  budgetInr: number
  exchangeDate: string
  status: GroupStatus
  isOwner: boolean
  memberCount: number
}

export interface Group extends GroupSummary {
  /** Only sent to the organiser. */
  joinCode?: string
  members: { id: string; displayName: string }[]
}

export interface Page<T> {
  content: T[]
  page: { size: number; number: number; totalElements: number; totalPages: number }
}

export interface Me {
  id: string
  displayName: string
  wishlist: string
}

export interface DrawStatus {
  status: GroupStatus
  failureReason?: string
}

export interface Assignment {
  receiverDisplayName: string
  receiverWishlist: string
  budgetInr: number
  exchangeDate: string
}

export interface CreateGroupInput {
  name: string
  budgetInr: number
  exchangeDate: string
  displayName: string
}
