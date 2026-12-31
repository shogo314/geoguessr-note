const get = id => document.getElementById(id)
const svg = get('phone')
const drawing = get('drawing')
const lookup = get('lookup')
const info = get('info')
const choices = get('choices')
const towns = get('towns')
const zones = []
let scale = 1
let center = [420,422.5]
let marker
let expanded
let previousView
let selectedZone
let drag

function draw(tag,attrs) {
  const node = document.createElementNS(svg.namespaceURI,tag)
  for (const [name,value] of Object.entries(attrs)) node.setAttribute(name,value)
  drawing.append(node)
  return node
}

function view(value,x=center[0],y=center[1]) {
  scale = Math.max(1,Math.min(85,value))
  const w=840/scale, h=845/scale
  const left=Math.max(0,Math.min(840-w,x-w/2))
  const top=Math.max(0,Math.min(845-h,y-h/2))
  center=[left+w/2,top+h/2]
  svg.setAttribute('viewBox',[left,top,w,h].join(' '))
  const size = Math.max(11,svg.clientWidth/64)*840/svg.clientWidth/scale
  const placed = []
  const controls = document.querySelector(".board .zoom").getBoundingClientRect()
  const unit = 840/svg.clientWidth/scale
  for (const {codes,points,label} of zones) {
    if (!label) continue
    if (codes.length>1 && scale<30) {
      label.style.display="none"
      continue
    }
    const width = size*label.textContent.length*.64
    const point = points.find(([a,b,area])=>Math.sqrt(area)*43>size*.38 && (a>left+width/2+(controls.width+20)*unit || b>top+size+(controls.height+20)*unit) && a>left+width/2 && a<left+w-width/2 && b>top+size && b<top+h-size &&
      placed.every(([u,v,r])=>Math.abs(b-v)>size*1.45 || Math.abs(a-u)>(r+width)/2+size*.4))
    label.style.display = point?'':'none'
    if (!point) continue
    const [a,b] = point
    placed.push([a,b,width])
    label.setAttribute('x',a)
    label.setAttribute('y',b)
    label.style.fontSize=size+'px'
    label.style.strokeWidth=size*.25
  }
}
get('plus').onclick = ()=>view(scale*1.6)
get('minus').onclick = ()=>view(scale/1.6)
function reset() {
  for (const zone of zones) zone.path.classList.remove('current','possible')
  choices.replaceChildren()
  towns.replaceChildren()
  info.textContent='地図を選ぶと市外局番と市区町村を確認できます。'
  marker?.remove()
  selectedZone=null
}
get('reset').onclick = ()=>{
  lookup.value=''
  if (expanded) switchMap(true)
  reset()
  view(1)
}
svg.onpointerdown = e=>{
  drag={x:e.clientX,y:e.clientY,start:center,moved:false}
}
svg.onpointermove = e=>{
  if (!drag || scale===1) return
  const dx=e.clientX-drag.x, dy=e.clientY-drag.y
  if (!drag.moved && Math.hypot(dx,dy)<5) return
  drag.moved=true
  svg.setPointerCapture(e.pointerId)
  const unit=840/svg.clientWidth/scale
  view(scale,drag.start[0]-dx*unit,drag.start[1]-dy*unit)
}
svg.onpointerup = svg.onpointercancel = ()=>{drag=null}
svg.onwheel = e=>{
  e.preventDefault()
  const factor=e.deltaY<0 ? 1.3 : 1/1.3
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  const ratio=scale/Math.min(85,Math.max(1,scale*factor))
  view(scale*factor,p.x+(center[0]-p.x)*ratio,p.y+(center[1]-p.y)*ratio)
}

function resultButton(name,action) {
  const button=document.createElement('button')
  button.textContent=name
  button.onclick=action
  choices.append(button)
}

function show(codes,rows,focus=false,place=null) {
  reset()
  selectedZone=codes
  info.textContent=codes.join(' ／ ')+'　'+rows.length+'市区町村'
  if (place) {
    const [x,y,area] = place[3]
    if (place[4]) {
      marker=draw('path',{d:place[4],class:'municipal-outline','pointer-events':'none'})
    } else {
      marker=draw('circle',{cx:x,cy:y,r:.5,fill:'#a23c17','pointer-events':'none'})
    }
    info.textContent=place[0]+'　'+codes.join(' ／ ')
    view(Math.min(65,Math.max(6,3/Math.sqrt(area))),x,y)
    if (codes.length===1 && !place[4]) return
  }
  const matches = []
  for(const zone of zones) {
    if (place || !zone.codes.some(code=>codes.includes(code))) continue
    const exact=zone.codes===codes || zone.codes.length===1
    zone.path.classList.add(exact?'current':'possible')
    matches.push(zone)
  }
  if (focus && !place && matches.length) {
    const target=matches.find(zone=>zone.codes===codes) ||
      matches.find(zone=>zone.codes.length===1) || matches[0]
    const [x,y,area]=target.points[0]
    view(Math.min(45,Math.max(4,5/Math.sqrt(area))),x,y)
  }
  for (const code of codes) {
    if (codes.length>1) resultButton(code,()=>{
      if (grouped && !expanded) return search(code)
      lookup.value=code
      show([code],addresses.filter(row=>row[1].includes(code)),true)
    })
  }
  for(const [name,numbers,groups] of rows) {
    const row=document.createElement('details')
    const title=document.createElement('summary')
    title.textContent=name+'　'+numbers.join('／')
    if (numbers.length===1 && !Object.keys(groups).length) {
      const item=document.createElement('p')
      item.textContent=title.textContent
      towns.append(item)
      continue
    }
    row.append(title)
    for (const [value,places] of Object.entries(groups)) {
      const line=document.createElement('p')
      line.textContent=value+'：'+places.join('、')
      row.append(line)
    }
    row.open=rows.length===1
    towns.append(row)
  }
}

let rows
let detailedShapes, prefixShapes, prefectures, addresses
let grouped = true
function prefixKey(codes) {
  return [...new Set(codes.map(code=>code.slice(0,3)))].sort().join('/')
}

function switchMap(usePrefixes,area=null) {
  expanded=area
  grouped=usePrefixes
  get('prefix').setAttribute('aria-pressed',grouped)
  get('detail').setAttribute('aria-pressed',!grouped)
  get('mode-note').textContent=grouped?'地域を押すと、その区域だけ局番別に表示します。':'市外局番を末尾まで表示します。'
  get('collapse').hidden=!expanded
  if (expanded) {
    get('mode-note').textContent=expanded+' の区域を局番別に表示中'
  }
  if (!addresses) return
  reset()
  drawing.replaceChildren()
  zones.length=0
  rows=addresses.map(([name,codes,groups,point,outline])=>{
    if (!grouped || prefixKey(codes)===expanded) return [name,codes,groups,point,outline]
    const prefixes=[...new Set(codes.map(code=>code.slice(0,3)))]
    return [name,prefixes,groups,point,outline]
  })
  let shapes=grouped ? prefixShapes : detailedShapes
  if (expanded) {
    const outside=prefixShapes.filter(([codes])=>prefixKey(codes)!==expanded)
    const inside=detailedShapes.filter(([codes])=>prefixKey(codes)===expanded)
    shapes=outside.concat(inside)
  }
  renderMap(shapes)
  view(scale)
}
get('prefix').onclick = ()=>{ lookup.value=''; switchMap(true) }
get('detail').onclick = ()=>{ lookup.value=''; switchMap(false) }

function collapse() {
  lookup.value=''
  switchMap(true)
  view(previousView.scale,...previousView.center)
}
get('collapse').onclick=collapse

function expand(codes) {
  if (!expanded) previousView={scale,center}
  const key=prefixKey(codes)
  const shape=prefixShapes.find(([numbers])=>prefixKey(numbers)===key)
  switchMap(true,key)
  const [x,y,area]=shape[2][0]
  view(Math.max(scale,Math.min(45,5/Math.sqrt(area))),x,y)
  const numbers=[...new Set(zones.filter(zone=>zone.local).flatMap(zone=>zone.codes))].sort()
  const localRows=addresses.filter(row=>row[1].some(code=>numbers.includes(code)))
  show(numbers,localRows)
  info.textContent=key+'　'+numbers.length+'局番・'+localRows.length+'市区町村'
  // 選択区域内の局番ごとの色と、候補が複数ある町域の斜線を保つ。
  for (const zone of zones) zone.path.classList.remove('current','possible')
}

function showMunicipality(row) {
  if (grouped && row[4]) {
    const key=prefixKey(row[1])
    if (key.includes('/')) switchMap(false)
    else expand([key])
  }
  const place=addresses.find(item=>item[0]===row[0])
  show(place[1],[place],true,place)
}

function search(value) {
  reset()
  lookup.value=value
  const term=value.normalize('NFKC').replace(/[\s-]/g,'')
  if (expanded && !expanded.split('/').includes(term.slice(0,3))) switchMap(true)
  if (!term || !rows) return
  if (grouped && /^\d{3,5}$/.test(term) && addresses.some(row=>row[1].some(n=>n.startsWith(term)))) {
    const prefix=term.slice(0,3)
    if (expanded!==prefix && prefixShapes.some(([codes])=>codes.length===1 && codes[0]===prefix)) expand([prefix])
    if (term.length===3 && expanded===prefix) return
  }
  const direct=rows.find(row=>row[0]===term)
  if (direct) return showMunicipality(direct)
  const numeric=/^\d+$/.test(term)
  const hits=rows.filter(([name,codes])=> numeric ? codes.some(c=>c.startsWith(term)) : name.includes(term))
  const codes=[...new Set(hits.flatMap(row=>row[1]).filter(c=>c.startsWith(term)))].sort()
  if (numeric && codes.includes(term)) {
    show([term],hits.filter(row=>row[1].includes(term)),true)
    return
  }
  if (!numeric && hits.length===1) {
    showMunicipality(hits[0])
    return
  }
  info.textContent=hits.length ? '候補を選んでください。':'該当する地域がありません。'
  if (numeric) {
    for (const code of codes) resultButton(code,()=>search(code))
  } else {
    for (const row of hits) resultButton(row[0],()=>search(row[0]))
  }
}
lookup.oninput=()=>search(lookup.value)
lookup.onkeydown=e=>{
  if (e.key==='Enter' && !e.isComposing) choices.firstElementChild?.click()
}

function renderMap(shapes) {
  const colors=['#b2dfd2','#f4d9ad','#bfdbf3','#d9cfef','#d1e6a7','#f1c7c5']
  for (const [codes,d,points,color] of shapes) {
    const path=draw('path',{d,style:codes.length>1?'--color:url(#stripes)':'--color:'+colors[color],'fill-rule':'evenodd'})
    path.onclick=()=>{
      lookup.value=''
      if (grouped && prefixKey(codes)!==expanded) return expand(codes)
      if (selectedZone===codes || (expanded && zones.filter(zone=>zone.local).length===1)) {
        return expanded ? collapse() : reset()
      }
      show(codes,rows.filter(row=>row[1].some(n=>codes.includes(n))))
    }
    zones.push({codes,path,points,local:prefixKey(codes)===expanded})
  }
  draw('path',{d:prefectures.join(''),class:'pref-lines'})
  draw('path',{d:'M36 345H259L350 254M608 700H785',class:'inset-lines'})
  zones.sort((a,b)=>b.local-a.local || a.codes.length-b.codes.length || b.points[0][2]-a.points[0][2])
  for(const zone of zones) {
    if (zone.codes.length===1 || zone.points[0][2]>.00012) {
      zone.label=draw('text',{'text-anchor':'middle','dominant-baseline':'central'})
      zone.label.textContent=zone.codes.join('/')
    }
  }
}

async function initPhone() {
  const [full,prefix]=await Promise.all(['phone.json','prefixes.json'].map(async file=>{
    const response=await fetch(file)
    if (!response.ok) throw Error(response.status)
    return response.json()
  }))
  ;[detailedShapes,prefectures,addresses]=full
  prefixShapes=prefix
  switchMap(grouped)
  window.addEventListener('resize',()=>view(scale))
  search(lookup.value)
}
initPhone().catch(()=>{info.textContent='地図を読み込めませんでした。再読み込みしてください。'})
