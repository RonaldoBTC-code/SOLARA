import assert from 'node:assert/strict'
import test from 'node:test'
import { cities, formatLatitude, formatPlace, identifyLocation } from '../src/lib/solar-location.ts'

test('keeps the visitor coordinates while choosing the correct local photo', async (context) => {
  context.mock.method(globalThis, 'fetch', async () => Response.json({
    city: 'Guayaquil',
    countryCode: 'EC',
    countryName: 'Ecuador',
  }))
  const location = await identifyLocation(-2.15, -79.92, new AbortController().signal)
  assert.equal(formatPlace(location), 'Guayaquil, Ecuador')
  assert.equal(location.photo, cities.guayaquil.photo)
  assert.equal(location.latitude, -2.15)
  assert.equal(location.longitude, -79.92)
})

test('does not show the Ecuadorian photo for a city of the same name abroad', async (context) => {
  context.mock.method(globalThis, 'fetch', async () => Response.json({
    city: 'Cuenca',
    countryCode: 'ES',
    countryName: 'España',
    localityInfo: { administrative: [{ name: 'Cuenca', wikidataId: 'Q13224' }] },
  }))
  const location = await identifyLocation(40.07, -2.13, new AbortController().signal)
  assert.equal(formatPlace(location), 'Cuenca, España')
  assert.equal(location.photo, undefined)
  assert.equal(location.wikidataId, 'Q13224')
  assert.equal(formatLatitude(location.latitude), '40,1° N')
  assert.equal(formatLatitude(-2.89), '2,9° S')
})
