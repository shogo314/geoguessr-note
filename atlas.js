const city = document.querySelector('#city')
const districts = document.querySelector('#districts')
const svg = document.querySelector('#districtMap')
const viewport = svg.parentElement
const selected = document.querySelector('#selected')
const cities = [
  '札幌市','仙台市','さいたま市','千葉市','東京23区','横浜市','川崎市','相模原市',
  '新潟市','静岡市','浜松市','名古屋市','京都市','大阪市','堺市','神戸市','岡山市',
  '広島市','北九州市','福岡市','熊本市'
]
for (const name of cities) city.add(new Option(name,name))

let scale = 1
function zoom(value, x=400, y=340) {
  scale = Math.min(5,Math.max(1,value))
  svg.style.width = scale*100+'%'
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
  const name = cities.find(c => '#'+encodeURIComponent(c)===location.hash) || '東京23区'
  city.value = name
  document.title = name+'の区地図 | GeoNote'
  document.querySelector('#cityName').textContent = name
  document.querySelector('#total').textContent = ''
  svg.setAttribute('aria-label', name+'の区境と区名')
  svg.replaceChildren()
  districts.replaceChildren()
  zoom(1)
  selected.textContent = '読み込み中…'
  request?.abort()
  request = new AbortController()
  let data
  try {
    const response = await fetch('districts/'+name+'.json',{signal:request.signal})
    if (!response.ok) throw Error(response.status)
    data = await response.json()
  } catch(error) {
    if (error.name!=='AbortError') selected.textContent='地図を読み込めませんでした。再読み込みしてください。'
    return
  }
  selected.textContent = name
  document.querySelector('#total').textContent = Object.keys(data).length+'区'
  const labels = element('g',{'pointer-events':'none'})
  const options = []
  for (const ward of Object.keys(data).sort((a,b)=>a.localeCompare(b,'ja'))) {
    const [x,y,d] = data[ward]
    const path = element('path',{d,'fill-rule':'evenodd'})
    const label = element('text',{x,y,'text-anchor':'middle','dominant-baseline':'central'})
    label.textContent = ward
    const button = document.createElement('button')
    button.textContent = ward
    button.setAttribute('aria-pressed','false')
    options.push({path,label,button})
    function toggleWard() {
      const selecting = !path.classList.contains('chosen')
      for (const option of options) {
        const active = selecting && option.path===path
        option.path.classList.toggle('chosen',active)
        option.label.classList.toggle('chosen',active)
        option.button.setAttribute('aria-pressed',active)
      }
      selected.textContent = selecting ? name+'　'+ward : name
      return selecting
    }
    path.onclick = toggleWard
    button.onclick = () => {
      if (toggleWard()) zoom(scale,x,y)
    }
    districts.append(button)
    svg.append(path)
    labels.append(label)
  }
  svg.append(labels)
}
city.onchange = () => { location.hash = city.value }
window.onhashchange = showCity
showCity()
