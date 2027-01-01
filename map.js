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
  const resetView = setupMap(map)
  if (map.classList.contains('cities')) {
    startWardQuiz(map, resetView)
  } else {
    startGame(questions, map, '地域', resetView)
  }
}
