const get = id => document.getElementById(id)
const svg = get('phone')
const drawing = get('drawing')
const zones = []
let scale = 1
let center = [420,422.5]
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
  if (!zones.length) return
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


function drawBoundaries(prefectures) {
  draw('path',{d:prefectures.join(''),class:'pref-lines'})
  draw('path',{d:'M36 345H259L350 254M608 700H785',class:'inset-lines'})
}
