function startGame(questions, container, unit, resetView = () => {}, formatResult = null) {
  const options = container.querySelectorAll('[data-region]')
  const get = id => document.getElementById(id)
  const deck = Object.keys(questions)
  let index = 0
  let score = 0
  let done = false
  let answers
  const hits = new Set()
  function update() {
    get('count').textContent = unit ? hits.size+' / '+answers.length+' '+unit : '全 '+deck.length+' 問'
    get('score').textContent = '正解 '+score+' 問'
  }
  function next() {
    if (index===deck.length) {
      index=0
      score=0
    }
    const pick = index+Math.floor(Math.random()*(deck.length-index))
    const name = deck[pick]
    deck[pick]=deck[index]
    deck[index++]=name
    answers=questions[name]
    done=false
    hits.clear()
    resetView()
    for(const option of options) option.classList.remove('hit','miss','answer')
    get('name').textContent=name
    get('round').textContent='第 '+index+' 問'
    get('feedback').textContent=''
    get('check').hidden=true
    update()
  }
  function finish(correct,pick) {
    done=true
    if(correct) score++
    for(const option of options) {
      const region=option.dataset.region
      if(answers.includes(region) && !hits.has(region)) option.classList.add('answer')
    }
    get('feedback').textContent=formatResult
      ? formatResult(answers[0],pick)
      : (correct?'正解！':'不正解。正解は')+'\n'+answers.join('、')
    get('check').hidden=false
    get('check').textContent=index===deck.length?'もう一度':'次の問題 →'
    update()
  }
  get('check').onclick=next
  container.addEventListener('choice', e=>{
    if(done) return
    const option=e.target
    const region=option.dataset.region
    if(hits.has(region)) return
    const correct=answers.includes(region)
    for(const target of options) {
      if(target.dataset.region===region) target.classList.add(correct?'hit':'miss')
    }
    if(correct) hits.add(region)
    if(!correct || hits.size===answers.length) {
      finish(correct,region)
      return
    }
    get('feedback').textContent=region+'　正解！'
    update()
  })
  next()
}
function choose(option) {
  option.dispatchEvent(new Event('choice',{bubbles:true}))
}

function setupMap(map, maxZoom=8) {
  const {width,height} = map.viewBox.baseVal
  const get = id => document.getElementById(id)
  let zoom = 1
  function resize(scale, x=width/2, y=height/2) {
    zoom = Math.max(1, Math.min(maxZoom, scale))
    const w = width / zoom
    const h = height / zoom
    const left = Math.max(0, Math.min(width-w, x-w/2))
    const top = Math.max(0, Math.min(height-h, y-h/2))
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
    const ratio = width / map.clientWidth / zoom
    const b = drag.box
    resize(zoom,b.x+b.width/2-dx*ratio,b.y+b.height/2-dy*ratio)
    drag.x=e.clientX
    drag.y=e.clientY
  }
  map.onpointerup = map.onpointercancel = () => {drag=null}
  return () => resize(1)
}
