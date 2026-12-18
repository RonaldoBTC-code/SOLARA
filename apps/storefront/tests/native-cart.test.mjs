import test from 'node:test'
import assert from 'node:assert/strict'
import { checkoutForMarket, reconcile, restoreMarket, rememberSwitch } from '../src/lib/native-cart.ts'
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
  for (const country of ['EC','US','CA','ES','MX']) {
    const path = country === 'EC' ? 'cart/71320249172156:1,71320249204924:1' : 'buy/71320391844028:2,71320391876796:2'
    const url = 'https://solaraec.myshopify.com/' + path
    const from = country === 'US' ? 'CA' : 'US'
    rememberSwitch(from,country)
    const target = new URL(checkoutForMarket(country,url),url)
    assert.equal(target.pathname,path.replace(/^cart|^buy/,'/buy'))
    assert.deepEqual([...target.searchParams.values()],[country,'shipping',country])
    assert.equal(checkoutForMarket(from,url),'/checkout')
  }
  rememberSwitch('EC','US')
  await restoreMarket('US',()=>({}),request)
  const cj={'1500000631':2,'1500000632':2}
  await reconcile('US',{},cj,request)
  for(const country of ['CA','ES','MX']) assert.deepEqual(await restoreMarket(country,()=>({}),request),cj)
  rememberSwitch('MX','EC')
  assert.deepEqual(await restoreMarket('EC',()=>JSON.parse(storage.get('solara.preview-cart.v1')),request),
    {'combo:botella-mangas':1,'combo:gafas-sombrilla':1})
})
test('Zero-quantity remnants of previous markets are harmless in both directions', async () => {
  for (const [country, next, old] of [['EC',{'combo:gafas-sombrilla':1},71320391844028],['US',{'1500000631':2},71320249204924]]) {
    const request = api()
    const echo = async updates => ({items:[...(await request(updates)).items,{variant_id:old,quantity:0,key:'old'}]})
    assert.deepEqual(await reconcile(country,{},next,echo),next)
    assert.deepEqual(await reconcile(country,next,{},echo),{})
  }
})
test('A reduced quantity does not silently pass as accepted', async () => {
  await assert.rejects(reconcile('US',{}, {'1500000631':2},async()=>({items:[]})),/quantity-adjusted/)
})
test('Recover the Ecuador destination once after foreign checkout, never replace concurrent lines', async t => {
  const calls=[]
  const line={variant_id:71319127425212,key:'disaar',quantity:1}
  let conflict=false
  const mocks={window:{location:{origin:'https://solaraec.myshopify.com'}},sessionStorage:{getItem:()=> 'EC'},fetch:async (url,opts)=>{
    calls.push(url)
    if (url.startsWith('/buy/')) {
      assert.equal(opts.redirect,'manual')
      assert.match(url,/^\/buy\/71319127425212:1\?context%2Faddress_country=EC.*continue_to=%2Fcart$/)
      return {}
    }
    return {ok:true,json:async()=>({items:calls.length===2?[{...line,quantity:0}]:calls.length===5||conflict&&calls.length===3?[line]:[]})}
  }}
  for(const [key,value] of Object.entries(mocks)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key])
  }
  assert.deepEqual(await reconcile('EC',{}, {'40580':1}),{'40580':1})
  assert.equal(calls.length,5)
  conflict=true
  calls.length=0
  await assert.rejects(reconcile('EC',{}, {'40580':1}),/cart-changed/)
  assert.equal(calls.length,3)
})
