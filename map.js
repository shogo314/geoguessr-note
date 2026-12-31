const map = document.querySelector('#map')
for (const svg of document.querySelectorAll('main svg')) {
  for (const [region, outline] of Object.entries(regions)) {
    const path = document.createElementNS(svg.namespaceURI, 'path')
    path.setAttribute('d', outline)
    svg.append(path)
    if (svg === map && !map.classList.contains("cities")) {
      path.dataset.region = region
      path.setAttribute('tabindex', '0')
      path.setAttribute('role', 'button')
      path.setAttribute('aria-label', region)
      path.onclick = () => choose(path)
      path.onkeydown = event => {
        if (['Enter',' '].includes(event.key)) {
          event.preventDefault()
          choose(path)
        }
      }
    }
  }
  const divider = document.createElementNS(svg.namespaceURI, 'polyline')
  divider.setAttribute('points','38,330 190,330 349,171 349,86')
  divider.setAttribute('style','fill:none;stroke:#72aba3;stroke-width:2;stroke-dasharray:6 6')
  svg.append(divider)
}

if (map) {
  const get = id => document.getElementById(id)
  let zoom = 1
  function resize(scale, x=370, y=310) {
    zoom = Math.max(1, Math.min(8, scale))
    const w = 740 / zoom
    const h = 620 / zoom
    const left = Math.max(0, Math.min(740-w, x-w/2))
    const top = Math.max(0, Math.min(620-h, y-h/2))
    map.setAttribute('viewBox', [left,top,w,h].join(' '))
  }
  function scaleBy(factor) {
    const box = map.viewBox.baseVal
    resize(zoom*factor,box.x+box.width/2,box.y+box.height/2)
  }
  get('plus').onclick = () => scaleBy(2)
  get('minus').onclick = () => scaleBy(.5)
  get('reset').onclick = () => resize(1)
  let drag
  map.style.touchAction = 'none'
  map.onpointerdown = e => {
    drag = {x:e.clientX,y:e.clientY,box:map.viewBox.baseVal, moved:false}
  }
  map.onpointermove = e => {
    if (!drag || zoom===1) return
    const dx = e.clientX-drag.x
    const dy = e.clientY-drag.y
    if (Math.hypot(dx,dy)<5 && !drag.moved) return
    drag.moved = true
    map.setPointerCapture(e.pointerId)
    const ratio = 740 / map.clientWidth / zoom
    const b = drag.box
    resize(zoom,b.x+b.width/2-dx*ratio,b.y+b.height/2-dy*ratio)
    drag.x=e.clientX
    drag.y=e.clientY
  }
  map.onpointerup = map.onpointercancel = () => {drag=null}
  const resetView = () => resize(1)
  if (map.classList.contains('cities')) {
    startWardQuiz(map, resetView)
  } else {
    startGame(questions, map, '地域', resetView)
  }
}
