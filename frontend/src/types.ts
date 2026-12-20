export type GroupStatus = 'OPEN' | 'DRAWING' | 'DRAWN' | 'FAILED'

export interface GroupMember {
  id: string
  displayName: string
  isOrganiser: boolean
}

export interface GroupSummary {
  id: string
  name: string
  budgetInr: number
  exchangeDate: string
  status: GroupStatus
  /** True when the signed-in person is an organiser of this group. */
  isOwner: boolean
  memberCount: number
}

export interface Group extends GroupSummary {
  /** Only sent to organisers. */
  joinCode?: string
  members: GroupMember[]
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
