const natural = 'https://www.naturalkingdom.com.br/product-page/suplemento-mineral-para-bovinos-fosbovi-proteico-energ%C3%A9tico-'
const stores = [
 ['AB Araújo','https://www.abaraujo.com/fosbovi-energetico-25m-30kg','Tortuga Fosbovi 25M'],
 ['Natural Kingdom',natural+'25m-30kg-tortuga','Tortuga Fosbovi 25M'],
 ['Natural Kingdom',natural+'25-e-30kg-tortuga','Tortuga Fosbovi 25']
]
const normalize = value => value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\b(?:proteinas?|proteica)\b/g,'proteico').replace(/\benergetica\b/g,'energetico')
const match = (query,product) => {
 const terms = normalize(query).match(/[a-z0-9]+/g) ?? []
 const words = new Set(normalize(product).match(/[a-z0-9]+/g))
 return terms.filter(term=>!['de','do','da','para','e','em','com'].includes(term)).every(term=>words.has(term))
}
function bagWeight(title) {
 const weights = [...title.matchAll(/\b(\d+(?:[.,]\d+)?)\s*kg\b/gi)]
 return weights.length===1 && !/\b(?:kit|combo|pacote com)\b|\b\d+\s*[x×]\s*\d+/i.test(title)
  ? Number(weights[0][1].replace(',','.')) || null : null
}
const validPrice = price => Number.isFinite(price) && price>0
const httpsLink = value => {
 try { const url=new URL(value); return url.protocol==='https:' && !url.username && !url.password ? url.href : null }
 catch { return null }
}
async function fromStore([seller,url]) {
 const response = await fetch(url,{signal:AbortSignal.timeout(9000)})
 if(!response.ok) throw Error('Loja indisponível')
 const html = await response.text()
 for(const [,script] of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  let item
  try { item=JSON.parse(script) } catch { continue }
  if(item?.['@type']!=='Product' || typeof item.name!=='string') continue
  const offer = item.offers
  if(offer?.priceCurrency!=='BRL' || !/\/InStock\s*$/.test(offer.availability??'')) continue
  if(offer.priceValidUntil && Date.parse(offer.priceValidUntil+'T23:59:59-03:00')<Date.now()) continue
  const price = Number(offer.price)
  if(validPrice(price)) return {title:item.name,seller,url,price,bag:bagWeight(item.name),source:'Loja',checkedAt:new Date().toISOString()}
 }
 return null
}
async function fromShopping(query,key) {
 const url = new URL('https://serpapi.com/search.json')
 url.search = new URLSearchParams({engine:'google_shopping',q:query,gl:'br',hl:'pt',api_key:key})
 const response = await fetch(url,{signal:AbortSignal.timeout(10000)})
 if(!response.ok) throw Error('Shopping indisponível')
 const result = await response.json()
 if(result.error) throw Error('Shopping indisponível')
 const checkedAt = new Date().toISOString()
 return (result.shopping_results??[]).slice(0,15).flatMap(item=>{
  const url = httpsLink(item.product_link ?? item.link)
  const price = item.extracted_price
  if(!url || typeof item.title!=='string' || !validPrice(price) || !/R\$/.test(item.price??'')) return []
  return [{title:item.title.slice(0,250),seller:String(item.source??'Loja anunciada').slice(0,100),url,price,bag:bagWeight(item.title),source:'Google Shopping',checkedAt}]
 })
}
const cache = new Map()
export async function searchOffers(query) {
 const term = normalize(query).trim().replace(/\s+/g,' ')
 const previous = cache.get(term)
 if(previous && previous.expires>Date.now()) return previous.result
 const shoppingKey = process.env.SERPAPI_KEY
 const selected = stores.filter(([, , family])=>match(term,family+' 30kg 30 kg suplemento proteico energetico bovino bovinos gado corte tortuga '+family.replace('25M','25 M')))
 const result = Promise.allSettled([
  ...selected.map(fromStore),
  ...(shoppingKey ? [fromShopping(term,shoppingKey)] : [])
 ]).then(reads=>{
  const entries = reads.flatMap(read=>read.status==='fulfilled' && read.value ? read.value : [])
  const offers = [...new Map(entries.map(offer=>[offer.url,offer])).values()]
  const failed = reads.some(read=>read.status==='rejected')
  if(failed) cache.delete(term)
  return {offers,shoppingEnabled:!!shoppingKey,failed}
 })
 if(cache.size>=50) cache.delete(cache.keys().next().value)
 cache.set(term,{expires:Date.now()+5*60*1000,result})
 return result
}
