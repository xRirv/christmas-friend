import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import { ApiError, useApi } from '../api'
import { Icon } from '../components/Icon'
import { ErrorNote, Field, InviteCard } from '../components/ui'
import { todayInIndia } from '../format'
import type { CreateGroupInput } from '../types'

type Errors = Partial<Record<keyof CreateGroupInput, string>>

function validate(input: CreateGroupInput): Errors {
  const errors: Errors = {}
  if (input.name.length < 3 || input.name.length > 60) errors.name = 'Use 3 to 60 characters.'
  if (!Number.isInteger(input.budgetInr) || input.budgetInr < 100 || input.budgetInr > 10000) {
    errors.budgetInr = 'Enter a whole amount from ₹100 to ₹10,000.'
  }
  if (!input.exchangeDate) errors.exchangeDate = 'Choose a date.'
  else if (input.exchangeDate < todayInIndia()) errors.exchangeDate = 'Choose today or a later date.'
  if (input.displayName.length < 2 || input.displayName.length > 40) errors.displayName = 'Use 2 to 40 characters.'
  return errors
}

export function CreateGroupPage() {
  const api = useApi()
  const queryClient = useQueryClient()
  const [errors, setErrors] = useState<Errors>({})
  const create = useMutation({
    mutationFn: api.createGroup,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['groups'] }),
    onError: (error) => setErrors(error instanceof ApiError ? error.fields : {}),
  })

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (key: string) => String(form.get(key) ?? '').trim()
    const input: CreateGroupInput = {
      name: text('name'),
      budgetInr: Number(text('budgetInr')),
      exchangeDate: text('exchangeDate'),
      displayName: text('displayName'),
    }
    const found = validate(input)
    setErrors(found)
    if (Object.keys(found).length === 0) create.mutate(input)
  }

  if (create.data) {
    return (
      <main className="narrow">
        <div className="card success">
          <span className="success-mark"><Icon name="check" size={24} /></span>
          <h1>{create.data.name} is ready</h1>
          <p className="lede">Share the code with everyone who’s taking part. You’re already in.</p>
          <InviteCard group={create.data} />
          <Link className="button" to={`/groups/${create.data.id}`}>Go to the group<Icon name="arrow" /></Link>
        </div>
      </main>
    )
  }

  return (
    <main className="narrow">
      <Link className="back" to="/"><Icon name="back" size={16} />My groups</Link>
      <div>
        <h1>Create a group</h1>
        <p className="lede">Set the basics. You’ll get a code to share.</p>
      </div>
      <form className="card" onSubmit={submit} noValidate>
        <Field id="name" label="Group name" placeholder="CSE-B 2027" maxLength={60} error={errors.name} />
        <div className="field-pair">
          <Field id="budgetInr" label="Gift budget (₹)" type="number" inputMode="numeric" min={100} max={10000}
            defaultValue={500} error={errors.budgetInr} />
          <Field id="exchangeDate" label="Exchange date" type="date" min={todayInIndia()} error={errors.exchangeDate} />
        </div>
        <Field id="displayName" label="Your name" maxLength={40} autoComplete="name" hint="Shown to the group."
          error={errors.displayName} />
        <ErrorNote error={create.error} />
        <button disabled={create.isPending}>{create.isPending ? 'Creating…' : 'Create group'}</button>
      </form>
    </main>
  )
}
