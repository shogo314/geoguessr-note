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
    get('count').textContent = hits.size+' / '+answers.length+' '+unit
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
