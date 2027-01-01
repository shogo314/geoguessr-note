const city = document.querySelector('#city')
const districts = document.querySelector('#districts')
const svg = document.querySelector('#districtMap')
const viewport = svg.parentElement
const selected = document.querySelector('#selected')
const prefecture = Boolean(document.querySelector('.prefecture'))
const places = prefecture ? Object.values(areas).flat() : cities
const related = document.querySelector('#related')
let refreshLabels = () => {}
for (const name of places) city.add(new Option(name,name))

let scale = 1
function zoom(value, x=400, y=340) {
  scale = Math.min(prefecture?20:5,Math.max(1,value))
  svg.style.width = scale*100+'%'
  refreshLabels()
  viewport.scrollLeft = x/800*svg.clientWidth-viewport.clientWidth/2
  viewport.scrollTop = y/680*svg.clientHeight-viewport.clientHeight/2
}
document.querySelector('#whole').onclick = () => zoom(1)
function zoomBy(factor) {
  zoom(scale*factor,800*(viewport.scrollLeft+viewport.clientWidth/2)/svg.clientWidth,
    680*(viewport.scrollTop+viewport.clientHeight/2)/svg.clientHeight)
}
document.querySelector('#more').onclick = () => zoomBy(1.5)
document.querySelector('#less').onclick = () => zoomBy(1/1.5)

function element(tag, attrs) {
  const node = document.createElementNS(svg.namespaceURI,tag)
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value)
  return node
}

let request
async function showCity() {
  const [place,focus] = location.hash.slice(1).split('/')
  const name = places.find(c => encodeURIComponent(c)===place) || (prefecture ? '神奈川県' : '東京23区')
  city.value = name
  const practice = document.querySelector('#practice')
  practice.href = 'local-quiz.html?'+(prefecture?'pref':'ward')+'='+name
  practice.textContent = name+'で地図クイズ →'
  document.title = name+(prefecture?'の市区町村地図':'の区地図')+' | GeoNote'
  document.querySelector('#cityName').textContent = name
  document.querySelector('#total').textContent = ''
  svg.setAttribute('aria-label', name+(prefecture?'の市区町村境と名称':'の区境と区名'))
  showProfile()
  related.hidden = true
  refreshLabels = () => {}
  svg.replaceChildren()
  districts.replaceChildren()
  zoom(1)
  selected.textContent = '読み込み中…'
  request?.abort()
  request = new AbortController()
  let data
  try {
    const response = await fetch((prefecture?'prefectures/':'districts/')+name+'.json',{signal:request.signal})
    if (!response.ok) throw Error(response.status)
    data = await response.json()
  } catch(error) {
    if (error.name!=='AbortError') selected.textContent='地図を読み込めませんでした。再読み込みしてください。'
    return
  }
  selected.textContent = name
  if (prefecture) showPrefecture(name,Object.keys(data))
  document.querySelector('#total').textContent = Object.keys(data).length+(prefecture?'市区町村':'区')
  const labels = element('g',{'pointer-events':'none'})
  const options = []
  const insetTop = {'東京都':395,'沖縄県':446,'鹿児島県':446}[name]
  if (insetTop) {
    svg.append(element('line',{x1:18,x2:782,y1:insetTop,y2:insetTop,stroke:'#60998b','stroke-dasharray':'6 6'}))
  }
  for (const ward of Object.keys(data).sort((a,b)=>a.localeCompare(b,'ja'))) {
    const [x,y,d] = data[ward]
    const path = element('path',{d,'fill-rule':'evenodd'})
    const label = element('text',{x,y,'text-anchor':'middle','dominant-baseline':'central'})
    label.textContent = ward
    const button = document.createElement('button')
    button.textContent = ward
    button.setAttribute('aria-pressed','false')
    options.push({path,label,button,x,y,ward})
    function toggleWard() {
      const selecting = !path.classList.contains('chosen')
      for (const option of options) {
        const active = selecting && option.path===path
        option.path.classList.toggle('chosen',active)
        option.label.classList.toggle('chosen',active)
        option.button.setAttribute('aria-pressed',active)
      }
      if (prefecture && !selecting) showPrefecture(name,Object.keys(data))
      else showProfile(selecting ? name : null,ward)
      selected.textContent = selecting ? name+'　'+ward : name
      if (prefecture) {
        const target = ward.endsWith('区') && name==='東京都' ? '東京23区' : ward
        related.hidden = !selecting || !cities.includes(target)
        related.href = 'atlas.html#'+target
        related.textContent = target+'の区地図 →'
        refreshLabels()
      }
      return selecting
    }
    path.onclick = toggleWard
    button.onclick = () => {
      if (toggleWard()) {
        zoom(prefecture ? Math.max(scale,3) : scale,x,y)
        if (viewport.getBoundingClientRect().bottom < 120) viewport.scrollIntoView({block:'center'})
      }
    }
    districts.append(button)
    svg.append(path)
    labels.append(label)
  }
  svg.append(labels)
  if (prefecture) {
    // 拡大するほど多くの地名を表示し、選択中の名前を最優先にする。
    refreshLabels = () => {
      const size = Math.max(4,18/scale**0.6)
      labels.style.setProperty('--label-size',size+'px')
      const placed = []
      for (const item of [...options].sort((a,b)=>b.path.classList.contains('chosen')-a.path.classList.contains('chosen'))) {
        const {x,y,ward,label} = item
        const half = size*ward.length/2+1
        const center = Math.max(half,Math.min(800-half,x))
        label.setAttribute('x',center)
        const overlap = placed.some(p => Math.abs(p.x-center)<p.half+half && Math.abs(p.y-y)<size*1.4)
        label.style.display = overlap?'none':''
        if (!overlap) placed.push({x:center,y,half})
      }
    }
    refreshLabels()
  }
  const match = options.find(item => encodeURIComponent(item.ward)===focus)
  if (match) match.button.click()
}
city.onchange = () => { location.hash = city.value }
window.onhashchange = showCity
showCity()
