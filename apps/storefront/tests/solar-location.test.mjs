import assert from 'node:assert/strict'
import test from 'node:test'
import { cities, provinces, formatLatitude, formatPlace, identifyLocation, resolveLocationPhoto, searchWorldCities } from '../src/lib/solar-location.ts'

test('provides distinct provincial capitals including Galápagos local time', () => {
  const entries = Object.values(provinces)
  assert.equal(entries.length, 24)
  assert.equal(new Set(entries.map(({ name }) => name)).size, 24)
  assert.equal(new Set(entries.map(({ capital }) => capital.city)).size, 24)
  assert.equal(provinces.galapagos.capital.timezone, 'America/Galapagos')
  for (const { capital } of entries) {
    assert.equal(capital.country, 'Ecuador')
    assert.ok(Math.abs(capital.latitude) < 6 && capital.longitude < -74 && capital.longitude > -92)
    assert.ok(capital.photo || /^Q\d+$/.test(capital.wikidataId))
  }
})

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

test('distinguishes search results with the same name and keeps the city timezone', async (context) => {
  const fetchMock = context.mock.method(globalThis, 'fetch', async () => Response.json({ results: [
    { id: 1, name: 'Cuenca', country: 'España', country_code: 'ES', latitude: 40.07, longitude: -2.13, timezone: 'Europe/Madrid' },
    { id: 2, name: 'Cuenca', country: 'Ecuador', country_code: 'EC', latitude: -2.9, longitude: -79, timezone: 'America/Guayaquil' },
    { id: 3, name: 'City', latitude: 210, longitude: -7 },
  ] }))
  const results = await searchWorldCities(' Cuenca ', new AbortController().signal)
  assert.deepEqual(results.map(formatPlace), ['Cuenca, España', 'Cuenca, Ecuador'])
  assert.equal(results[0].timezone, 'Europe/Madrid')
  assert.equal(results[0].photo, undefined)
  assert.equal(results[1].photo, cities.cuenca.photo)
  assert.equal(new URL(fetchMock.mock.calls[0].arguments[0]).searchParams.get('name'), 'Cuenca')
})

test('labels representative country photos separately from the measured place', async () => {
  const signal = new AbortController().signal
  const city = { city: 'Tokio', country: 'Japón', countryCode: 'JP', latitude: 35.69, longitude: 139.69 }
  const exact = await resolveLocationPhoto(city, signal, false)
  const representative = await resolveLocationPhoto({ ...city, city: 'Osaka' }, signal, false)
  assert.ok(exact?.source?.startsWith('https://commons.wikimedia.org/'))
  assert.equal(exact.place, undefined)
  assert.equal(representative?.src, exact.src)
  assert.equal(representative.place, 'Tokio, Japón')
  assert.equal(formatPlace({ ...city, city: 'Japón' }), 'Japón')
})
