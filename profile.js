const profile = document.querySelector('#profile')
let metadata
let currentProfile

function profileLink(text,url) {
  const link = document.createElement('a')
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.textContent = text+' ↗'
  return link
}

async function showProfile(place,area) {
  profile.replaceChildren()
  profile.hidden = !place
  currentProfile = place && place+'/'+area
  if (!place) return

  const parent = place==='東京23区' ? '東京都' : place
  const administrativeWard = parent.endsWith('市')
  const pref = administrativeWard ? Object.keys(readings).find(p=>readings[p][parent]) : parent
  const [kana,group] = readings[pref][administrativeWard ? parent : area]
  const location = [pref]
  if (administrativeWard) location.push(parent)
  else if (typeof group==='string') location.push(group)

  const details = document.createElement('div')
  const title = document.createElement('b')
  title.textContent = location.join('　')+'　'+area
  const reading = document.createElement('small')
  reading.textContent = administrativeWard ? group[area] : kana
  const links = document.createElement('div')
  details.append(title,reading,links)
  profile.append(details)

  try {
    metadata ??= fetch('municipalities.json').then(response=>response.json())
    const data = await metadata
    if (currentProfile!==place+'/'+area) return
    const [code,article] = data[parent+area]
    reading.textContent += '　行政区域コード '+code
    const owner = administrativeWard ? parent : area
    const image = data[pref+owner][2]
    addEmblem(owner,image,links)
    const page = article || area+' ('+parent+')'
    links.prepend(profileLink('Wikipedia','https://ja.wikipedia.org/wiki/'+encodeURIComponent(page)))
  } catch {
    metadata = undefined
    links.textContent='関連情報を読み込めませんでした。'
  }
}

function addEmblem(owner,image,links) {
  if (!image) return

  const file = image.split('/').at(-1)
  const title = owner+'の'+owner.slice(-1)+'章'
  const source = profileLink('画像・作者・ライセンス','https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file))
  const icon = document.createElement('img')
  icon.alt = title
  icon.referrerPolicy = 'no-referrer'
  icon.onerror = () => {icon.hidden=true}
  icon.src = 'https://upload.wikimedia.org/wikipedia/'+image
  const figure = document.createElement('figure')
  const caption = document.createElement('figcaption')
  caption.textContent = title
  figure.append(icon,caption)
  profile.prepend(figure)
  links.append(source)
}

function showPrefecture(name,municipalities) {
  showProfile()
  const [capital,image] = prefectureInfo[name]
  const region = Object.keys(areas).find(key=>areas[key].includes(name))
  const counts = ['市','区','町','村'].map(kind=>{
    const number = municipalities.filter(item=>item.endsWith(kind)).length
    return number ? number+kind : ''
  }).filter(Boolean)
  const details = document.createElement('div')
  const heading = document.createElement('b')
  heading.textContent = readings[name][''][0]+'　'+region
  const summary = document.createElement('small')
  summary.textContent = name.slice(-1)+'庁所在地：'+capital+'　'+counts.join('・')+(name==='北海道'?'（北方領土の6村を含む）':'')
  const links = document.createElement('div')
  links.append(profileLink('Wikipedia','https://ja.wikipedia.org/wiki/'+encodeURIComponent(name)))
  details.append(heading,summary,links)
  profile.append(details)
  profile.hidden = false
  addEmblem(name,image,links)
}
