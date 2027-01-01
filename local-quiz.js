const get = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
const wards = params.has('ward')
const key = wards ? 'ward' : 'pref'
const places = wards ? cities : Object.values(areas).flat()
const place = places.includes(params.get(key)) ? params.get(key) : (wards ? '東京23区' : '神奈川県')
const unit = wards ? '区' : '市区町村'
const map = get('map')
const resetView = setupMap(map,32)

document.title = place+'の'+unit+'を選ぶ | GeoNote'
document.querySelector('label').textContent = wards ? '都市' : '都道府県'
for (const name of places) get('place').add(new Option(name,name))
get('place').value = place
get('place').onchange = e => { location.search = key+'='+e.target.value }
get('study').href = (wards ? 'atlas' : 'prefecture')+'.html#'+place
get('study').textContent = place+'の地図帳 →'
get('prompt').textContent = 'この'+unit+'を地図から選んでください。'
map.setAttribute('aria-label',place+'の回答用地図')
if (!wards) get('note').textContent = '政令指定都市は市単位で出題します。破線の下は離島の位置・縮尺を調整した拡大図です。小島は一部省略しています。'

function draw(tag,attrs) {
  const node = document.createElementNS(map.namespaceURI,tag)
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value)
  map.append(node)
  return node
}

async function start() {
  let data
  try {
    const response = await fetch((wards?'districts/':'prefectures/')+place+'.json')
    if (!response.ok) throw Error(response.status)
    data = await response.json()
  } catch {
    get('name').textContent = '地図を読み込めませんでした'
    get('prompt').textContent = '再読み込みしてください。'
    return
  }
  const inset = {'東京都':395,'沖縄県':446,'鹿児島県':446}[place]
  if (inset) draw('line',{x1:18,x2:782,y1:inset,y2:inset,stroke:'#60998b','stroke-dasharray':'6 6'})
  const questions = {}
  let number = 0
  for (const [name,[,,d]] of Object.entries(data)) {
    questions[name] = [name]
    const path = draw('path',{d,'fill-rule':'evenodd','data-region':name,tabindex:0,role:'button','aria-label':'候補 '+(++number)})
    path.onclick = () => choose(path)
    path.onkeydown = e => {
      if (e.key==='Enter' || e.key===' ') {
        e.preventDefault()
        choose(path)
      }
    }
  }
  const marker = draw('circle',{r:16,fill:'none',stroke:'#8a4900','stroke-width':3,'pointer-events':'none'})
  startGame(questions,map,null,()=>{
    marker.style.display = 'none'
    resetView()
  },(answer,pick)=>{
    if (answer===pick) return '正解！'
    resetView()
    const [x,y] = data[answer]
    marker.setAttribute('cx',x)
    marker.setAttribute('cy',y)
    marker.style.display = ''
    return '不正解。選んだのは'+pick+'です。\n正解は黄色の'+answer+'です。'
  })
}
start()
