import type { InputHTMLAttributes, ReactNode } from 'react'
import { useState } from 'react'
import { inviteMessage } from '../format'
import type { Group, GroupStatus } from '../types'

const STATUS_LABEL: Record<GroupStatus, string> = {
  OPEN: 'Open to join',
  DRAWING: 'Drawing names',
  DRAWN: 'Names drawn',
  FAILED: 'Draw failed',
}

export function StatusBadge({ status }: { status: GroupStatus }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>
}

export function ErrorNote({ error }: { error: Error | null }) {
  return error && <p className="error-note" role="alert">{error.message}</p>
}

export function Loading({ children }: { children: ReactNode }) {
  return <p className="loading" role="status"><span className="spinner" aria-hidden="true" />{children}</p>
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  hint?: string
  error?: string
}

export function Field({ id, label, hint, error, ...input }: FieldProps) {
  const note = error ?? hint
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={id} aria-invalid={Boolean(error)} aria-describedby={note ? `${id}-note` : undefined} {...input} />
      {note && <p id={`${id}-note`} className={error ? 'field-error' : 'hint'}>{note}</p>}
    </div>
  )
}

/** The join code on a gift tag, with a message ready to paste into a class or hostel chat. */
export function InviteTag({ group }: { group: Group }) {
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle')
  const message = inviteMessage(group)

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message)
      setCopy('copied')
    } catch {
      setCopy('failed')
    }
  }

  return (
    <div className="invite">
      <div className="tag">
        <span className="tag-label">Join code</span>
        <strong className="join-code">{group.joinCode}</strong>
      </div>
      <button type="button" className="secondary" onClick={() => void copyMessage()}>
        {copy === 'copied' ? 'Invite message copied' : 'Copy invite message'}
      </button>
      {copy === 'failed' && (
        <label className="field">Copying was blocked. Select and copy this instead:
          <textarea readOnly rows={5} value={message} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </div>
  )
}
