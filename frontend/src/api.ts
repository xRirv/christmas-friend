import { useMemo } from 'react'
import { useAuth } from 'react-oidc-context'
import type { Assignment, CreateGroupInput, DrawStatus, Group, GroupSummary, Me, Page } from './types'

export class ApiError extends Error {
  readonly status: number
  readonly fields: Record<string, string>

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

interface Problem {
  detail?: string
  errors?: Record<string, string>
}

async function toError(response: Response): Promise<ApiError> {
  if (response.status === 401) {
    return new ApiError(401, 'Your session has ended. Please sign in again.')
  }
  if (response.status === 429) {
    const seconds = response.headers.get('Retry-After')
    return new ApiError(429, `Too many tries. Wait ${seconds ? `${seconds} seconds` : 'a minute'} and try again.`)
  }
  const problem = (await response.json().catch(() => ({}))) as Problem
  return new ApiError(response.status, problem.detail ?? 'Something went wrong. Please try again.', problem.errors)
}

export function createApi(token: string | undefined) {
  async function send(method: string, path: string, body?: unknown): Promise<Response> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (token) headers.Authorization = `Bearer ${token}`
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    let response: Response
    try {
      response = await fetch(`/api/v1${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      throw new ApiError(0, 'Could not reach the server. Check your connection and try again.')
    }
    if (!response.ok) throw await toError(response)
    return response
  }
  async function json<T>(method: string, path: string, body?: unknown): Promise<T> {
    return (await send(method, path, body)).json() as Promise<T>
  }

  return {
    listGroups: (page: number) => json<Page<GroupSummary>>('GET', `/groups?page=${page}&size=20`),
    createGroup: (input: CreateGroupInput) => json<Group>('POST', '/groups', input),
    joinGroup: (joinCode: string, displayName: string) =>
      json<Group>('POST', '/groups/join', { joinCode, displayName }),
    getGroup: (id: string) => json<Group>('GET', `/groups/${id}`),
    getMe: (id: string) => json<Me>('GET', `/groups/${id}/me`),
    saveWishlist: (id: string, wishlist: string) => json<Me>('PUT', `/groups/${id}/me/wishlist`, { wishlist }),
    removeMember: async (id: string, memberId: string) => {
      await send('DELETE', `/groups/${id}/members/${memberId}`)
    },
    setOrganiser: async (id: string, memberId: string, organiser: boolean) => {
      await send(organiser ? 'PUT' : 'DELETE', `/groups/${id}/members/${memberId}/organiser`)
    },
    leaveGroup: async (id: string) => {
      await send('DELETE', `/groups/${id}/me`)
    },
    startDraw: (id: string) => json<DrawStatus>('POST', `/groups/${id}/draw`),
    getStatus: (id: string) => json<DrawStatus>('GET', `/groups/${id}/status`),
    getAssignment: (id: string) => json<Assignment>('GET', `/groups/${id}/assignment`),
  }
}

export function useApi() {
  const token = useAuth().user?.access_token
  return useMemo(() => createApi(token), [token])
}
