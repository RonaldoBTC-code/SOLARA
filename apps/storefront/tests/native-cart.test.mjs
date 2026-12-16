import test from 'node:test'
import assert from 'node:assert/strict'
import { reconcile, restoreMarket, rememberSwitch } from '../src/lib/native-cart.ts'
import { cartVariants } from '../src/lib/shopify-checkout.ts'

function api() {
  const items = new Map()
  const request = async updates => {
    for (const [key, qty] of Object.entries(updates ?? {})) {
      const id = key.split(':')[0]
      if (qty) items.set(id, qty)
      else items.delete(id)
    }
    return { items: Array.from(items, ([id, quantity]) => ({ variant_id: Number(id), key: id + ':line', quantity })) }
  }
  return request
}
for (const market of ['EC','US','CA','ES','MX']) {
  test(market + ' restores native quantities, changes and removes each product', async () => {
    const request = api()
    for (const id of Object.keys(cartVariants(market))) {
      const line = { [id]: 1 }
      const pair = { [id]: 2 }
      assert.deepEqual(await reconcile(market, {}, line, request),line)
      assert.deepEqual(await reconcile(market, line, pair, request),pair)
      assert.deepEqual(await reconcile(market, undefined, undefined, request),pair)
      assert.deepEqual(await reconcile(market, pair, {}, request),{})
    }
  })
}
test('External edits and unknown lines are never overwritten', async () => {
  const request = api()
  await request({'71320249172156':1})
  await assert.rejects(reconcile('EC', {}, {'40580':1}, request),/cart-changed/)
  await request({'98765':1})
  await assert.rejects(reconcile('EC', {}, {}, request),/unsupported-line/)
  assert.equal((await request()).items.length,2)
})
test('Returning to Ecuador restores the two exact bundle variants', async t => {
  const storage = new Map()
  const stub = {getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
  for (const key of ['localStorage','sessionStorage']) {
    const original=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value:stub,configurable:true})
    t.after(()=>original ? Object.defineProperty(globalThis,key,original) : delete globalThis[key])
  }
  const request = api()
  await request({'71320249172156':1,'71320249204924':1})
  rememberSwitch('EC','US')
  await restoreMarket('US',()=>({}),request)
  const cj={'1500000631':2,'1500000632':2}
  await reconcile('US',{},cj,request)
  for(const country of ['CA','ES','MX']) assert.deepEqual(await restoreMarket(country,()=>({}),request),cj)
  rememberSwitch('MX','EC')
  assert.deepEqual(await restoreMarket('EC',()=>JSON.parse(storage.get('solara.preview-cart.v1')),request),
    {'combo:botella-mangas':1,'combo:gafas-sombrilla':1})
})
test('A reduced quantity does not silently pass as accepted', async () => {
  await assert.rejects(reconcile('US',{}, {'1500000631':2},async()=>({items:[]})),/quantity-adjusted/)
})
