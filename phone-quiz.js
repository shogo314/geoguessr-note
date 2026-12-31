async function startPhoneQuiz() {
  const [shapes,[,prefectures,addresses]]=await Promise.all(['prefixes.json','phone.json'].map(async file=>{
    const response=await fetch(file)
    if (!response.ok) throw Error(response.status)
    return response.json()
  }))
  const questions={}
  const examples={}
  const options=[]
  for (const [codes,d,points] of shapes) {
    if (codes.length!==1) {
      draw('path',{d,style:'--color:url(#stripes)','fill-rule':'evenodd',class:'uncertain'})
      continue
    }
    const code=codes[0]
    const path=draw('path',{d,'data-region':code,'fill-rule':'evenodd',tabindex:0,role:'button',
      'aria-label':'区域 '+(options.length+1)})
    path.onclick=()=>choose(path)
    path.onkeydown=e=>{
      if (['Enter',' '].includes(e.key)) {
        e.preventDefault()
        choose(path)
      }
    }
    questions[code]=[code]
    const city=addresses.find(([,numbers])=>numbers.every(n=>n.slice(0,3)===code))
    examples[code]=city ? city[0]+'など' : ''
    options.push({code,path,points})
  }
  drawBoundaries(prefectures)
  function nextView() {
    zones.length=0
    for (const item of options) item.label?.remove()
    view(1)
  }
  function result(answer,pick) {
    for (const item of options) {
      if (item.code!==answer && item.code!==pick) continue
      item.label=draw('text',{'text-anchor':'middle','dominant-baseline':'central'})
      item.label.textContent=item.code
      zones.push({codes:[item.code],points:item.points,label:item.label})
    }
    view(1)
    const correct=answer+'　'+examples[answer]
    return answer===pick ? '正解！\n'+correct : '正解は '+correct+'\n選んだ地域は '+pick+'　'+examples[pick]
  }
  startGame(questions,svg,'地域',nextView,result)
}
get('reset').onclick=()=>view(1)
window.addEventListener('resize',()=>view(scale))
startPhoneQuiz().catch(()=>{get('name').textContent='読込エラー';get('feedback').textContent='地図を再読み込みしてください。'})
