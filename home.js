function placeLinks(container,places,page) {
  for (const name of places) {
    const link = document.createElement('a')
    link.href = page+'.html#'+name
    link.textContent = name
    container.append(link)
  }
}
placeLinks(document.querySelector('#cities'),cities,'atlas')
for (const [area,names] of Object.entries(areas)) {
  const row = document.createElement('section')
  const heading = document.createElement('h3')
  heading.textContent = area
  const links = document.createElement('div')
  links.className = 'links'
  placeLinks(links,names,'prefecture')
  row.append(heading,links)
  document.querySelector('#areas').append(row)
}

async function preview(svg,source) {
  const data = await (await fetch(source)).json()
  for (const [i,[x,y,d]] of Object.values(data).entries()) {
    const path = document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('d',d)
    path.setAttribute('fill-rule','evenodd')
    path.style.fill = 'var(--shade'+(i%5)+')'
    svg.append(path)
  }
}
const covers = document.querySelectorAll('.cover svg')
preview(covers[0],'districts/東京23区.json')
preview(covers[1],'prefectures/神奈川県.json')
