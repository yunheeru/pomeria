(() => {
  'use strict'
  const $=sel=>document.querySelector(sel), all=sel=>[...document.querySelectorAll(sel)]
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  if(!document.body.classList.contains('skin-pomeria'))return
  const header=$('#hd'),menu=$('#burger'),nav=$('#mnav')
  const bar=$('.dbar')
  const updateBar=()=>document.body.style.setProperty('--pm-bar',(bar?.offsetHeight||0)+'px')
  updateBar()
  if(bar)new ResizeObserver(updateBar).observe(bar)
  const dots=all('.pm-dots a').filter(a=>document.getElementById(a.hash.slice(1))),areas=dots.map(a=>document.getElementById(a.hash.slice(1)))
  const active=()=>{
    header.classList.toggle('solid',scrollY>34)
    if(!dots.length)return
    let index=0
    areas.forEach((s,i)=>{if(s.getBoundingClientRect().top<=innerHeight*.47)index=i})
    dots.forEach((a,i)=>i===index?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
  }
  active()
  addEventListener('scroll',active,{passive:true});addEventListener('resize',active)
  menu.setAttribute('aria-controls','mnav')
  menu.setAttribute('aria-expanded','false')
  function closeNav(){
    nav.classList.remove('open')
    menu.setAttribute('aria-expanded','false')
    menu.focus({preventScroll:true})
  }
  menu.addEventListener('click',()=>{
    nav.classList.add('open')
    menu.setAttribute('aria-expanded','true')
    nav.querySelector('button').focus({preventScroll:true})
  })
  $('#mclose').addEventListener('click',closeNav)
  addEventListener('keydown',e=>{
    if(!nav.classList.contains('open'))return
    if(e.key==='Escape'){e.preventDefault();closeNav()}
    if(e.key==='Tab'){
      const items=all('#mnav button,#mnav a')
      if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus()}
      if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus()}
    }
  })
  addEventListener('pageshow',()=>{if(nav.classList.contains('open'))closeNav();active()})
  matchMedia('(max-width:980px)').addEventListener('change',()=>{if(nav.classList.contains('open'))closeNav()})
  const root=document.documentElement
  addEventListener('keydown',e=>{
    if(e.key==='Tab')root.classList.add('keys')
  },true)
  addEventListener('pointerdown',()=>root.classList.remove('keys'),true)
  addEventListener('wheel',()=>root.classList.remove('keys'),{passive:true})
  document.addEventListener('focusin',e=>{
    if(!root.classList.contains('keys')||!e.target.closest('main')||e.target.id==='main')return
    const b=e.target.getBoundingClientRect()
    if(b.top<header.getBoundingClientRect().bottom+10||b.bottom>innerHeight-10)e.target.scrollIntoView({block:'center',behavior:'instant'})
  })
  const hero=$('.pm-hero'),bloom=$('.pm-bloom'),play=$('.pm-play')
  if(hero&&bloom&&play){
    const frames=all('.pm-bloom .pm-frame'),current=$('.pm-counter [data-current]')
    const interval=Math.max(3,Number(bloom.dataset.delay)||5)*1000
    const duration=({fast:400,slow:1600})[bloom.dataset.speed]||900
    // 편집기의 전환 효과를 기본으로 씁니다. 다음 두 줄 중 원하는 한 줄의 //를 지우면 효과가 바뀝니다.
    let effect=bloom.dataset.fx || 'fade'
    // effect = 'reveal'  // 이동 방향에 맞춰 사진을 한쪽 가장자리부터 펼칩니다.
    // effect = 'focus'   // 살짝 확대된 사진이 부드럽게 선명해집니다.
    let index=0,timer,visible=true,paused=reduced.matches,drag=null,motion=[],swipe=null
    const blocked=()=>document.hidden||nav.classList.contains('open')
    const canNavigate=()=>{
      const b=hero.getBoundingClientRect()
      return !blocked()&&b.top<=innerHeight*.2&&b.bottom>innerHeight*.52
    }
    function schedule(){
      clearTimeout(timer)
      if(!paused&&visible&&!blocked()&&!drag&&!swipe)timer=setTimeout(()=>show(1),interval)
    }
    function setPaused(value){
      paused=value
      play.classList.toggle('is-paused',paused)
      play.setAttribute('aria-label',paused?'자동 재생 시작':'자동 재생 일시정지')
      schedule()
    }
    function reset(){
      for(const a of motion)a.cancel()
      motion=[]
      for(const f of frames){
        f.classList.remove('is-outgoing')
        f.style.removeProperty('transform')
        f.style.removeProperty('z-index')
      }
    }
    function reveal(prior,target,sign){
      const options={duration,easing:'cubic-bezier(.4,0,.2,1)'}
      const begin={opacity:0},end={opacity:1}
      switch(effect){
        case 'slide':
          begin.opacity=1
          begin.transform='translateX('+sign*100+'%)'
          end.transform='translateX(0)'
          motion.push(prior.animate([{transform:'translateX(0)'},{transform:'translateX('+(-sign*100)+'%)'}],options))
          break
        case 'zoom':case 'zoomout':
          begin.transform=effect==='zoom'?'scale(.96)':'scale(1.08)'
          end.transform='scale(1)'
          break
        case 'reveal':
          begin.opacity=1
          begin.clipPath=sign>0?'inset(0 0 0 100%)':'inset(0 100% 0 0)'
          end.clipPath='inset(0 0 0 0)'
          break
        case 'focus':
          begin.filter='blur(9px)'
          begin.transform='scale(1.055)'
          end.filter='blur(0px)'
          end.transform='scale(1)'
          break
      }
      prior.classList.add('is-outgoing')
      const anim=target.animate([begin,end],options)
      motion.push(anim)
      anim.onfinish=()=>{if(motion.includes(anim))prior.classList.remove('is-outgoing')}
    }
    function select(next){
      index=next
      frames.forEach((frame,i)=>frame.setAttribute('aria-hidden',String(i!==index)))
      current.textContent=String(index+1).padStart(2,'0')
    }
    function available(sign){
      let next=index
      for(let n=0;n<frames.length-1;n++){
        next=(next+sign+frames.length)%frames.length
        const img=frames[next].querySelector('img')
        if(img.complete&&img.naturalWidth)return next
      }
      return index
    }
    function show(sign,next=available(sign)){
      if(drag||next===index){schedule();return}
      const prior=frames[index],target=frames[next]
      reset()
      select(next)
      if(!reduced.matches&&target.animate)reveal(prior,target,sign)
      schedule()
    }
    for(const frame of frames){
      const img=frame.querySelector('img')
      img.loading='eager';img.draggable=false
      if(img.decode)void img.decode().catch(()=>{})
    }
    all('.pm-controls [data-hero]').forEach(btn=>btn.onclick=()=>show(Number(btn.dataset.hero)))
    play.onclick=()=>setPaused(!paused)
    document.addEventListener('keydown',e=>{
      if(!canNavigate()||drag||e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
      if(e.target.closest('input,textarea,select,[contenteditable="true"],[role="slider"],[role="tablist"],dialog,#hd,#mnav,.dbar'))return
      if(e.target.closest('main')&&!hero.contains(e.target)&&e.target!==$('#main'))return
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
      if((e.key==='Home'||e.key==='End')&&!hero.contains(e.target))return
      e.preventDefault()
      if(e.repeat)return
      if(e.key==='Home')show(-1,0)
      else if(e.key==='End')show(1,frames.length-1)
      else show(e.key==='ArrowLeft'?-1:1)
    })
    // Horizontal trackpad and shift-wheel loop. Let a vertical wheel leave at either end.
    let wheelTime=0,wheelSum=0,lockUntil=0
    hero.addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey||e.defaultPrevented||drag||!canNavigate())return
      const horizontal=e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)
      const box=hero.getBoundingClientRect()
      if(!horizontal&&(innerWidth<=980||box.height>innerHeight+10||Math.abs(box.top-(bar?.offsetHeight||0))>10))return
      const delta=(horizontal?(e.deltaX||e.deltaY):e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
      if(!delta)return
      const now=performance.now(),gap=now-wheelTime
      wheelTime=now
      const sign=Math.sign(delta)
      if(now<lockUntil&&gap<150){e.preventDefault();return}
      if(!horizontal&&(index+sign<0||index+sign>=frames.length)){wheelSum=0;return}
      e.preventDefault()
      if(gap>155||Math.sign(wheelSum)!==sign)wheelSum=0
      wheelSum+=delta
      if(Math.abs(wheelSum)<30)return
      wheelSum=0
      lockUntil=now+Math.max(450,duration*.83)
      show(sign)
    },{passive:false})
    const interactive='a,button,summary,input,select,textarea,[contenteditable="true"]'
    hero.addEventListener('pointerdown',e=>{
      if(drag||e.pointerType==='touch'||!e.isPrimary||e.button!==0||e.target.closest(interactive))return
      reset()
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,sign:0,dx:0}
      hero.setPointerCapture(e.pointerId)
      schedule()
    })
    hero.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y
      if(!drag.sign&&(Math.abs(dx)<6||Math.abs(dx)<Math.abs(dy)))return
      const sign=dx<0?1:-1
      if(sign!==drag.sign){
        reset()
        drag.sign=sign;drag.next=available(sign)
        hero.classList.add('pm-grabbing')
      }
      if(drag.next===index)return
      const w=bloom.clientWidth
      drag.dx=Math.max(-w,Math.min(w,dx))
      if(reduced.matches)return
      const target=frames[drag.next]
      target.classList.add('is-outgoing')
      frames[index].style.transform='translateX('+drag.dx+'px)'
      target.style.transform='translateX('+(drag.dx+sign*w)+'px)'
    })
    function drop(e){
      if(!drag||e.pointerId!==drag.id)return
      const {dx,next,sign}=drag
      drag=null
      hero.classList.remove('pm-grabbing')
      if(hero.hasPointerCapture(e.pointerId))hero.releasePointerCapture(e.pointerId)
      const w=bloom.clientWidth
      const commit=e.type==='pointerup'&&Math.abs(dx)>Math.min(76,w*.075)
      if(!dx||next===index||!w){reset();schedule();return}
      const prior=frames[index],target=frames[next]
      reset()
      if(commit)select(next)
      if(!reduced.matches&&target.animate){
        const exit=commit?prior:target
        exit.classList.add('is-outgoing')
        const opts={duration:commit?410:230,easing:'cubic-bezier(.22,1,.36,1)'}
        const slide=(f,from,to)=>f.animate([{transform:'translateX('+from+'px)'},{transform:'translateX('+to+'px)'}],opts)
        motion=[slide(prior,dx,commit?-sign*w:0),slide(target,dx+sign*w,commit?0:sign*w)]
        const anim=motion[1]
        anim.onfinish=()=>{if(motion.includes(anim))exit.classList.remove('is-outgoing')}
      }
      schedule()
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])hero.addEventListener(type,drop)
    hero.addEventListener('touchstart',e=>{
      swipe=e.touches.length===1&&!e.target.closest(interactive)?e.touches[0]:null
      schedule()
    },{passive:true})
    hero.addEventListener('touchend',e=>{
      if(!swipe)return
      const dx=swipe.clientX-e.changedTouches[0].clientX,dy=swipe.clientY-e.changedTouches[0].clientY
      swipe=null
      if(Math.abs(dx)>Math.max(42,Math.abs(dy)*1.5))show(Math.sign(dx))
      else schedule()
    },{passive:true})
    hero.addEventListener('touchcancel',()=>{swipe=null;schedule()},{passive:true})
    if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
      visible=entry.intersectionRatio>=.15
      schedule()
    },{threshold:.15}).observe(hero)
    document.addEventListener('visibilitychange',schedule)
    new MutationObserver(schedule).observe(nav,{attributes:true,attributeFilter:['class']})
    reduced.addEventListener('change',e=>{if(e.matches){reset();setPaused(true)}})
    setPaused(paused)
  }

  const chart=$('.pm-chart'),legend=$('#pm-legend')
  if(chart){
    const donut=legend.textContent
    const buttons=all('.pm-switch [data-mode]')
    let visible=!('IntersectionObserver' in window),motions=[]
    function rewind(){
      for(const motion of motions){
        motion.pause()
        motion.currentTime=0
      }
    }
    function plot(shape){
      for(const motion of motions)motion.cancel()
      motions=[]
      chart.dataset.shape=shape
      legend.textContent=shape==='donut'?donut:'막대의 가로축은 0%부터 120%까지입니다. 자극지수는 별도 지표입니다.'
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===shape)))
      if(reduced.matches||!chart.animate)return
      const bars=shape==='bars'
      for(const el of chart.querySelectorAll(bars?'.pm-bar b':'.pm-arc,.pm-extra')){
        motions.push(bars
          ?el.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:720,easing:'cubic-bezier(.25,.9,.25,1)'})
          :el.animate([{strokeDasharray:'0 100'},{strokeDasharray:el.getAttribute('stroke-dasharray')}],{duration:820,easing:'ease-out'}))
      }
      if(!visible)rewind()
    }
    buttons.forEach(b=>b.onclick=()=>plot(b.dataset.mode))
    plot(chart.dataset.shape)
    reduced.addEventListener('change',()=>plot(chart.dataset.shape))
    if(!visible){
      // Wait for a clear view on entry. Re-arm only after the chart has left the viewport.
      const observer=new IntersectionObserver(entries=>{
        for(const entry of entries){
          if(!entry.isIntersecting||entry.intersectionRatio===0){
            if(visible)rewind()
            visible=false
          }else if(!visible&&entry.intersectionRatio>=.25){
            visible=true
            for(const motion of motions)motion.play()
          }
        }
      },{threshold:[0,.25]})
      observer.observe(chart)
    }
  }
  const reel=$('.pm-reel')
  if(reel){
    const slides=all('.pm-phase'),steps=all('[data-step]'),track=$('.pm-strip'),panel=$('.pm-texture')
    const copyPanels=all("[data-phase-copy]")
    const count=slides.length
    const toggle=$('.pm-texture-play'),output=$('.pm-slidenav output')
    let pos=0,start,ready=false,busy=0,lastInput=0,timer,wrap
    let paused=reduced.matches,visible=!('IntersectionObserver' in window)
    function schedule(){
      clearTimeout(timer)
      if(toggle&&!paused&&visible&&!start&&!document.hidden&&!nav.classList.contains('open')){
        timer=setTimeout(()=>go(pos+1),4000)
      }
    }
    function setPaused(value){
      paused=value
      toggle?.classList.toggle('is-paused',paused)
      toggle?.setAttribute('aria-label',paused?'제형 자동 재생 시작':'제형 자동 재생 일시정지')
      output.setAttribute('aria-live',paused?'polite':'off')
      schedule()
    }
    function settle(){
      if(wrap)wrap.style.removeProperty('transform')
      wrap=null
      gsap.set(track,{xPercent:-100*pos})
    }
    function go(i,immediate=false){
      const next=(i+count)%count
      if(copyPanels.length){
        pos=next
        copyPanels.forEach((el,j)=>el.hidden=j!==pos)
      }else if(window.gsap){
        gsap.killTweensOf(track)
        if(wrap)settle()
        // 끝에서 처음으로 넘어갈 때 중간 사진을 거꾸로 통과하지 않도록 한 칸만 이동합니다.
        let target=next
        if(!immediate&&!reduced.matches&&count>1&&(i===count||i===-1)){
          target=i
          wrap=slides[next]
          wrap.style.transform='translateX('+100*(i-next)+'%)'
        }
        pos=next
        if(immediate||reduced.matches)settle()
        else gsap.to(track,{xPercent:-100*target,duration:.72,ease:'power3.inOut',onComplete:settle})
      }else{
        pos=next
        track.style.transform='translateX('+(-100*pos)+'%)'
      }
      steps.forEach((s,j)=>{
        s.setAttribute('aria-pressed',String(j===pos))
        if(!copyPanels.length)slides[j].setAttribute('aria-hidden',String(j!==pos))
      })
      output.textContent=String(pos+1).padStart(2,'0')+' / '+String(count).padStart(2,'0')
      schedule()
    }
    if(toggle){
      toggle.onclick=()=>setPaused(!paused)
      if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
        visible=entry.intersectionRatio>=.35
        schedule()
      },{threshold:.35}).observe(reel)
      document.addEventListener('visibilitychange',schedule)
      new MutationObserver(schedule).observe(nav,{attributes:true,attributeFilter:['class']})
      reduced.addEventListener('change',e=>{if(e.matches){setPaused(true);go(pos,true)}})
      setPaused(paused)
    }
    const desktop=matchMedia('(min-width:1101px) and (min-height:680px)')
    if(window.ScrollTrigger&&window.gsap&&dots.length){
      gsap.registerPlugin(ScrollTrigger)
      ScrollTrigger.create({
        id:'gel-phases',trigger:panel,start:'top 25%',end:'bottom 75%',
        onToggle:state=>{ready=state.isActive},
        onEnter:()=>{if(desktop.matches)go(0,true)},
        onEnterBack:()=>{if(desktop.matches)go(count-1,true)}
      })
      addEventListener('wheel',e=>{
        if(!ready||!desktop.matches||e.ctrlKey||reduced.matches||nav.classList.contains('open'))return
        const b=panel.getBoundingClientRect()
        if(Math.abs(b.top-(bar?.offsetHeight||0))>9||b.height>innerHeight+10)return
        const v=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
        const now=performance.now(),next=pos+Math.sign(v),elapsed=now-lastInput
        lastInput=now
        if(now<busy||elapsed<130||Math.abs(v)<4){e.preventDefault();return}
        if(next<0||next>=count){lastInput=0;return}
        e.preventDefault();go(next);busy=now+740
      },{passive:false})
    }
    all('[data-move]').forEach(b=>b.onclick=()=>go(pos+Number(b.dataset.move)))
    steps.forEach((b,i)=>b.onclick=()=>go(i))
    panel.addEventListener('keydown',e=>{
      if(!['ArrowRight','ArrowLeft'].includes(e.key))return
      e.preventDefault()
      go(pos+(e.key==='ArrowRight'?1:-1))
      if(copyPanels.length&&steps.includes(e.target))steps[pos].focus({preventScroll:true})
    })
    reel.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;schedule()},{passive:true})
    reel.addEventListener('touchend',e=>{
      if(!start)return
      const dx=start.clientX-e.changedTouches[0].clientX,dy=start.clientY-e.changedTouches[0].clientY
      if(Math.abs(dx)>Math.max(38,Math.abs(dy)*1.4))go(pos+Math.sign(dx))
      start=null
      schedule()
    },{passive:true})
    reel.addEventListener('touchcancel',()=>{start=null;schedule()},{passive:true})
    go(0,true)
  }
  const daily=all('[data-ritual]'),views=all('[data-routine-image]')
  const caption=$('.pm-daily-caption')
  daily.forEach((btn,i)=>{
    btn.onclick=()=>{
      if(btn.getAttribute('aria-pressed')==='true')return
      daily.forEach((item,k)=>{
        item.setAttribute('aria-pressed',String(i===k))
        views[k].hidden=i!==k
      })
      const view=views[i]
      if(caption)caption.textContent=btn.querySelector('.pm-explain').textContent
      if(!reduced.matches&&view.animate){
        view.getAnimations().forEach(a=>a.cancel())
        view.animate([{opacity:.25,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:380,easing:'ease-out'})
      }
    }
    btn.onkeydown=e=>{
      const next=({ArrowRight:i+1,ArrowLeft:i-1,ArrowUp:i-1,ArrowDown:i+1,Home:0,End:daily.length-1})[e.key]
      if(next===undefined||e.ctrlKey||e.metaKey||e.altKey)return
      e.preventDefault()
      const target=daily[(next+daily.length)%daily.length]
      target.focus({preventScroll:true})
      target.click()
    }
  })
  const tabs=all('.pm-tabs button')
  tabs.forEach((btn,i)=>{
    btn.onclick=()=>tabs.forEach(t=>{
      t.setAttribute('aria-selected',String(t===btn));t.tabIndex=t===btn?0:-1
      document.getElementById(t.getAttribute('aria-controls')).hidden=t!==btn
    })
    btn.onkeydown=e=>{
      const n=({ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1})[e.key]
      if(n===undefined)return
      e.preventDefault()
      const next=tabs[(n+tabs.length)%tabs.length];next.focus();next.click()
    }
  })
  const productSide=$('.pm-info .pm-productside'),productInfo=$('.pm-info .pm-copy')
  if(productSide&&productInfo){
    const twoColumns=matchMedia('(min-width:721px)')
    // 화면 크기를 바꿔도 전성분만 펼친 기준은 유지합니다.
    function sizeProductSide(){
      if(!twoColumns.matches){
        productSide.style.removeProperty('--pm-info-height')
        return
      }
      const {width,height}=productInfo.getBoundingClientRect()
      if(!width)return
      const details=[...productInfo.querySelectorAll('details')]
      const initial=details.every((box,i)=>box.open===(i===0))
      let baseline=height
      if(!initial||productInfo.getAnimations({subtree:true}).length||$('#pm-status')?.textContent){
        // 실제 펼침 상태와 키보드 포커스는 건드리지 않고 같은 너비에서 측정합니다.
        const reference=productInfo.cloneNode(true)
        reference.inert=true
        reference.style.cssText='position:absolute;visibility:hidden;inset:0 auto auto 0;width:'+width+'px'
        reference.querySelectorAll('details').forEach((box,i)=>box.open=i===0)
        reference.querySelectorAll('.hp-bal,hp-dot.brk').forEach(el=>el.classList.remove('hp-bal','brk'))
        const status=reference.querySelector('#pm-status')
        if(status)status.textContent=''
        productInfo.after(reference)
        baseline=reference.getBoundingClientRect().height
        reference.remove()
      }
      productSide.style.setProperty('--pm-info-height',baseline+'px')
    }
    sizeProductSide()
    document.fonts.ready.then(sizeProductSide)
    // 공통 템플릿의 반응형 줄바꿈 처리가 끝난 뒤 새 너비를 반영합니다.
    let resizeTimer
    addEventListener('resize',()=>{
      clearTimeout(resizeTimer)
      resizeTimer=setTimeout(sizeProductSide,200)
    })
  }
  all('.pm-info details, .pm-questions details').forEach(box=>{
    const summary=box.querySelector('summary'),answer=box.querySelector('.pm-answer')
    let animation,target=box.open
    summary.addEventListener('click',e=>{
      if(reduced.matches||!answer.animate){target=!box.open;return}
      e.preventDefault()
      const from=box.open?answer.getBoundingClientRect().height:0
      const a=box.open?getComputedStyle(answer).opacity:0
      target=animation?!target:!box.open;animation?.cancel();box.open=true
      const end=target?answer.scrollHeight:0
      animation=answer.animate([{height:from+'px',opacity:a},{height:end+'px',opacity:target?1:0}],{duration:360,easing:'cubic-bezier(.22,1,.36,1)'})
      animation.onfinish=()=>{box.open=target;animation=null}
    })
  })
  // 원료명을 검색해도 복사하는 전성분은 원래 순서를 유지한다.
  const query=$('#pm-query')
  if(query){
    const list=$('#pm-inci'),hits=$('#pm-hits'),box=$('#ingredients')
    const raw=list.textContent
    const names=raw.split(/(,\s+)/)
    const initial=new URLSearchParams(location.search).get('ingredient')
    const aliases={'히알루론산':'하이알루','히알루':'하이알루','뮤신':'참마','식물성뮤신':'참마','저분자콜라겐':'콜라겐'}
    function findIngredients(){
      const value=query.value.replace(/\s/g,'').toLowerCase()
      const term=Object.hasOwn(aliases,value)?aliases[value]:value
      let matches=0
      const contents=document.createDocumentFragment()
      names.forEach((name,i)=>{
        if(i%2===0&&term&&name.toLowerCase().replace(/\s/g,'').includes(term)){
          const match=document.createElement('mark')
          match.textContent=name
          contents.append(match)
          matches++
        }else contents.append(name)
      })
      list.replaceChildren(contents)
      hits.textContent=!term?'전체 '+Math.ceil(names.length/2)+'개':matches?'일치하는 성분 '+matches+'개':'일치하는 성분이 없습니다.'
    }
    if(initial)query.value=initial.slice(0,64)
    query.addEventListener('input',findIngredients)
    findIngredients()
    const jump=$('.pm-dossier a[href="#ingredients"]')
    if(jump)jump.addEventListener('click',()=>{
      box.open=true
      query.focus({preventScroll:true})
    })
  }
  const topic=$('#pm-contact select')
  if(topic){
    const message=$('#pm-contact textarea')
    const initial=message.placeholder
    const hints={
      '제품 성분':'예) 식물성 뮤신은 전성분에 어떤 이름으로 표시되나요?',
      '사용 방법':'예) 아침에 앰플을 바른 뒤 화장이 밀리면 양을 어떻게 바꿀까요?',
      '개봉과 보관':'예) 개봉한 뒤 냉장고에 보관해야 하나요?'
    }
    const hint=()=>{message.placeholder=hints[topic.value]||initial}
    topic.addEventListener('change',hint)
    hint()
  }

  const copy=$('#pm-copy')
  if(copy)copy.onclick=async()=>{
    const str=$('#pm-inci').textContent
    try{
      await navigator.clipboard.writeText(str)
      $('#pm-status').textContent='전성분을 복사했습니다.'
    }catch{
      const sel=getSelection(),range=document.createRange()
      range.selectNodeContents($('#pm-inci'));sel.removeAllRanges();sel.addRange(range)
      let ok=false
      try{ok=document.execCommand('copy')}catch{}
      $('#pm-status').textContent=ok?'전성분을 복사했습니다.':'선택한 내용을 복사해 주세요.'
      if(ok)sel.removeAllRanges()
    }
  }
})()