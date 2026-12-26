import { expect, it } from 'vitest'
import { continueDraft, isSameContent, mergeChanges } from './draft-content'

const saved = { name: 'Toko 1', address: 'Blok A' }

it('treats an empty field and a missing one as the same', () => {
  expect(isSameContent({ name: 'Toko', address: '' }, { name: 'Toko' })).toBe(true)
  expect(isSameContent({ name: 'Toko' }, { name: 'Toko 2' })).toBe(false)
})

it('keeps what was typed and takes over what others changed in other fields', () => {
  expect(
    mergeChanges(
      saved,
      { name: 'Toko Pusat', address: 'Blok A' },
      { ...saved, address: 'Blok F' },
    ),
  ).toEqual({ values: { name: 'Toko Pusat', address: 'Blok F' }, conflicts: [] })
})

it('points out a field that two people changed, and keeps what was typed', () => {
  expect(
    mergeChanges(
      saved,
      { ...saved, name: 'Toko Pusat' },
      { ...saved, name: 'Toko Utama' },
    ),
  ).toEqual({ values: { name: 'Toko Pusat', address: 'Blok A' }, conflicts: ['name'] })
})

it('sees no conflict when both people typed the same', () => {
  const changed = { ...saved, name: 'Toko Pusat' }
  expect(mergeChanges(saved, changed, changed).conflicts).toEqual([])
})

it('starts from the saved data when there is no draft', () => {
  expect(continueDraft(saved, null)).toEqual({ values: saved, conflicts: [] })
})

it('never blames someone else for the start values of a new form', () => {
  const draft = {
    id: 'draft',
    content: { colors: '[{"id":"first","name":"Merah"}]' },
    original: { colors: '[{"id":"first"}]' },
    updatedAt: '2026-12-25T07:20:00Z',
    lastEditedBy: 'Rina',
    editingBy: null,
    isOwnSession: true,
    canEdit: true,
  }
  const startAgain = { colors: '[{"id":"second"}]' }
  expect(continueDraft(startAgain, draft).conflicts).toEqual(['colors'])
  expect(continueDraft(startAgain, draft, true)).toEqual({
    values: draft.content,
    conflicts: [],
  })
})

it('fills fields the draft does not know yet from the saved data', () => {
  const draft = {
    id: 'draft',
    content: { name: 'Toko Pusat' },
    original: { name: 'Toko 1' },
    updatedAt: '2026-12-25T07:20:00Z',
    lastEditedBy: 'Rina',
    editingBy: null,
    isOwnSession: true,
    canEdit: true,
  }
  expect(continueDraft(saved, draft).values).toEqual({
    name: 'Toko Pusat',
    address: 'Blok A',
  })
})
