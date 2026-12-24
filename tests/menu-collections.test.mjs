import assert from 'node:assert/strict'
import test from 'node:test'
import { menuCollections, menuSale } from '../app/utils/menuCollections.ts'

// preserve bilingual names and availability while merging the two orchard categories
test('one product per id across both collections', () => {
  const fruit = { id: 10, category: 'orchard_retail', name: 'Fruit (ផ្លែឈើ)', availability: 'Seasonal', is_orderable: false, is_active: true }
  const [dining, orchard] = menuCollections([fruit, fruit, { ...fruit, id: 11, category: 'orchard_harvest' }, { ...fruit, id: 12, category: 'beverage' }])
  assert.deepEqual(orchard.products.map(item => item.id), [10, 11])
  assert.equal(orchard.products[0], fruit)
  assert.deepEqual(dining.products.map(item => item.id), [12])
})

// leave unknown categories and invalid records out of both storefronts
test('no fallback items', () => {
  const row = { id: 1, category: 'dining_set', is_active: true }
  assert.deepEqual(menuCollections([{ ...row, is_active: false }, { ...row, category: 'unknown' }, { ...row, id: 'offer-2' }]), menuCollections([]))
})

// require both the server and current orchard state to allow purchasing
test('orchard seasonal badges and purchase restrictions', () => {
  const item = { category: 'orchard_retail', availability: 'Available', is_active: true, is_orderable: true }
  for (const [season_status, label] of [
    ['in_season', 'In season'], ['coming_soon', 'Coming soon'], ['out_of_season', 'Out of season'],
  ]) {
    const sale = menuSale({ ...item, season_status })
    assert.equal(sale.label, label)
    assert.match(sale.km, /[\u1780-\u17ff]/u)
    assert.equal(sale.permitted, season_status === 'in_season')
  }
  const paused = menuSale({ ...item, season_status: 'in_season', availability: 'Seasonal', is_orderable: false })
  assert.equal(paused.label, 'Temporarily unavailable')
  assert.equal(paused.permitted, false)
  assert.equal(menuSale({ ...item, is_active: false }).permitted, false)
  assert.equal(menuSale({ ...item, season_status: 'unexpected' }).permitted, false)
  assert.equal(menuSale({ ...item, is_orderable: false }).permitted, false)
  assert.equal(menuSale({ ...item, availability: 'Seasonal' }).permitted, false)
  assert.equal(menuSale(item).label, 'Available')
  assert.equal(menuSale({ ...item, category: 'beverage' }).permitted, true)
})
