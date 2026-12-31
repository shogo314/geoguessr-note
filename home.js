function placeLinks(container,places,page) {
  for (const name of places) {
    const link = document.createElement('a')
    link.href = page+'.html#'+name
    link.textContent = name
    container.append(link)
  }
}
placeLinks(document.querySelector('#cities'),cities,'atlas')
for (const [area,names] of Object.entries(areas)) {
  const row = document.createElement('section')
  const heading = document.createElement('h3')
  heading.textContent = area
  const links = document.createElement('div')
  links.className = 'links'
  placeLinks(links,names,'prefecture')
  row.append(heading,links)
  document.querySelector('#areas').append(row)
}

async function preview(svg,source) {
  const data = await (await fetch(source)).json()
  for (const [i,[x,y,d]] of Object.values(data).entries()) {
    const path = document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('d',d)
    path.setAttribute('fill-rule','evenodd')
    path.style.fill = 'var(--shade'+(i%5)+')'
    svg.append(path)
  }
}
const covers = document.querySelectorAll('.cover svg')
preview(covers[0],'districts/東京23区.json')
preview(covers[1],'prefectures/神奈川県.json')

function normalizeName(value) {
  return value.normalize('NFKC').replace(/[ヶケ]/g,'が').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
    .replace(/\s/g,'')
}

const entries = []
function addPlace(name,kana,parents,href) {
  const keys = [name,kana].map(normalizeName)
  const address = [...parents,[name,kana]]
  entries.push({
    name,kana,href,
    context:parents.map(pair=>pair[0]).join('　'),
    keys,
    address:[0,1].map(i=>normalizeName(address.map(pair=>pair[i]).join('')))
  })
}
for (const pref of Object.values(areas).flat()) {
  const list = readings[pref]
  const parent = [pref,list[''][0]]
  addPlace(...parent,[],'prefecture.html#'+pref)
  for (const [name,[kana,group,groupKana]] of Object.entries(list)) {
    if (!name) continue
    const parents = [parent]
    if (typeof group==='string') parents.push([group,groupKana])
    const page = pref==='東京都' && name.endsWith('区') ? 'atlas.html#東京23区' : 'prefecture.html#'+pref
    addPlace(name,kana,parents,page+'/'+name)
    if (group && typeof group==='object') {
      for (const [ward,reading] of Object.entries(group)) {
        addPlace(ward,reading,[parent,[name,kana]],'atlas.html#'+name+'/'+ward)
      }
    }
  }
}

const query = document.querySelector('#query')
const results = document.querySelector('#results')
function searchPlaces() {
  const tokens = query.value.trim().split(/\s+/).map(normalizeName)
  document.querySelector('#matches').hidden = !tokens[0]
  results.replaceChildren()
  if (!tokens[0]) return
  // 親の地名だけで一致した区や町村は除き、複合地名の入力も受け付ける。
  const found = entries.filter(entry => {
    const matches = tokens.every(token => entry.address.some(value=>value.includes(token)))
    if (!matches) return false
    return entry.address.some((value,i) => tokens.some(token =>
      value.includes(token) && value.lastIndexOf(token)+token.length > value.length-entry.keys[i].length
    ))
  })
  const rank = entry => entry.keys.includes(tokens.at(-1)) ? 0 :
    entry.keys.some(key=>key.startsWith(tokens.at(-1))) ? 1 : 2
  found.sort((a,b)=>rank(a)-rank(b))
  document.querySelector('#summary').textContent = found.length ? found.length+'件' : '該当する地名がありません'
  for (const item of found) {
    const link = document.createElement('a')
    link.href = item.href
    const title = document.createElement('b')
    title.textContent = item.name
    const reading = document.createElement('small')
    reading.textContent = item.kana
    const context = document.createElement('span')
    context.textContent = item.context
    link.append(title,reading,context)
    results.append(link)
  }
  results.scrollTop = 0
}
query.oninput = searchPlaces
query.onkeydown = event => {
  if (event.isComposing) return
  if (event.key==='Enter') results.firstElementChild?.click()
  if (event.key==='ArrowDown') {
    event.preventDefault()
    results.firstElementChild?.focus()
  }
}
window.addEventListener('pageshow',searchPlaces)
