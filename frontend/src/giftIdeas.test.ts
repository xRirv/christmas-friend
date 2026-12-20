import { expect, test } from 'vitest'
import { giftIdeas } from './giftIdeas'

test('mixes ideas from everything the wishlist mentions', () => {
  const result = giftIdeas('Filter coffee, a good fountain pen', 500)
  expect(result.basedOn).toEqual(['coffee and tea', 'writing'])
  expect(result.ideas).toEqual(['Tea sampler box', 'Brush pen set', 'Bag of freshly roasted coffee', 'Fountain pen'])
})

test('stays within the budget', () => {
  expect(giftIdeas('books', 300).ideas).toEqual(['Paperback novel', 'Set of metal bookmarks'])
})

test('leaves out things they say they do not want', () => {
  const result = giftIdeas('I love books. No chocolate please, allergic to nuts', 1000)
  expect(result.basedOn).toEqual(['reading'])
})

test('does not match parts of other words', () => {
  expect(giftIdeas('something smart from a party', 500).basedOn).toEqual([])
})

test('falls back to general ideas, still skipping unwanted ones', () => {
  expect(giftIdeas('', 500)).toEqual({ basedOn: [], ideas: ['Indoor plant', 'Scented candle', 'Ceramic mug', 'Dotted notebook'] })
  expect(giftIdeas('no plants', 500).ideas).not.toContain('Indoor plant')
})

test('suggests nothing rather than something over budget', () => {
  expect(giftIdeas('', 100).ideas).toEqual([])
})
