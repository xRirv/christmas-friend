import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { SubmitEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ApiError, useApi } from '../api'
import { Icon } from '../components/Icon'
import { ErrorNote, Field } from '../components/ui'

export function JoinPage() {
  const api = useApi()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [params] = useSearchParams()
  const join = useMutation({
    mutationFn: (input: { code: string; name: string }) => api.joinGroup(input.code, input.name),
    onSuccess: async (group) => {
      await queryClient.invalidateQueries({ queryKey: ['groups'] })
      await navigate(`/groups/${group.id}`)
    },
  })
  const fields = join.error instanceof ApiError ? join.error.fields : {}

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    join.mutate({ code: String(form.get('joinCode')).trim(), name: String(form.get('displayName')).trim() })
  }

  return (
    <main className="narrow">
      <Link className="back" to="/"><Icon name="back" size={16} />My groups</Link>
      <div>
        <h1>Join with a code</h1>
        <p className="lede">Your organiser has a six-character code for the group.</p>
      </div>
      <form className="card" onSubmit={submit}>
        <Field id="joinCode" label="Join code" className="code-input" required minLength={6} maxLength={6}
          autoComplete="off" autoCapitalize="characters" spellCheck={false} defaultValue={params.get('code') ?? ''}
          error={fields.joinCode && 'Check the code and try again.'} />
        <Field id="displayName" label="Your name" required minLength={2} maxLength={40} autoComplete="name"
          hint="Use a name your group will recognise." error={fields.displayName} />
        <ErrorNote error={join.error} />
        <button disabled={join.isPending}>{join.isPending ? 'Joining…' : 'Join group'}</button>
      </form>
    </main>
  )
}
