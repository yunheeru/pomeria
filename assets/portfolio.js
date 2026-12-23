(() => {
  'use strict'
  const fit = () => document.documentElement.style.setProperty('--vw', document.documentElement.clientWidth + 'px')
  fit()
  addEventListener('resize', fit)
  const topButton = document.getElementById('totop')
  if (topButton) {
    const sync = () => topButton.classList.toggle('show', scrollY > 500)
    sync()
    addEventListener('scroll', sync, {passive:true})
    topButton.addEventListener('click', () => scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}))
  }
  const reveal = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) {
        target.classList.add('in')
        reveal.unobserve(target)
      }
    }
  })
  document.querySelectorAll('.rv,.io').forEach(el => reveal.observe(el))
  const form = document.querySelector('form.fbox')
  if (form) {
    const toast = document.getElementById('toast')
    toast.setAttribute('role','status')
    let timer
    form.addEventListener('submit', event => {
      event.preventDefault()
      toast.textContent = '체험용 양식입니다. 입력한 내용은 전송되지 않았습니다.'
      toast.classList.add('show')
      clearTimeout(timer)
      timer = setTimeout(() => toast.classList.remove('show'), 3800)
    })
  }
})()
