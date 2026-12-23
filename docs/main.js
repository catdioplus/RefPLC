(() => {
  "use strict";
  const $ = (query, root = document) => root.querySelector(query);
  const $$ = (query, root = document) => [...root.querySelectorAll(query)];
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const asset = path => window.REFPLC_ASSETS?.[path] || path;
  const picture = (group, name) => asset('assets/' + group + '/' + name + '.webp');
  const pressed = (element, active) => element.setAttribute('aria-pressed', String(active));
  const creative = document.documentElement.dataset.edition==='creative';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const switchGroup = (selector, key, change) => {
    const root = $(selector);
    for (const button of $$('button', root)) {
      button.addEventListener('click', () => {
        for (const item of $$('button', root)) pressed(item, item === button);
        change(button.dataset[key]);
      });
    }
  };

  // A single resource entry for each destination. Blank fields keep the defaults in the HTML.
  function publicURL(value) {
    if(!value || !String(value).trim())return '';
    try {
      const url=new URL(String(value).trim());
      return ['https:','http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
    } catch { return '' }
  }
  const paper=publicURL(window.REFPLC_PAPER_URL);
  if(paper && !creative) {
    const link=$('.resources [data-paper]');
    link.href=paper;link.rel='noopener noreferrer';
    link.title=paper.startsWith('https://openreview.net/')?'View paper on OpenReview':'View paper';
  }
  const dataset=publicURL(window.REFPLC_DATASET_URL);
  if(dataset) $$('.availability').forEach(label=>label.remove());
  if(dataset) for(const link of $$('.dataset-link')){
    for(const attr of ['aria-disabled','aria-label','title','role'])link.removeAttribute(attr);
    Object.assign(link,{href:dataset,target:'_blank',rel:'noopener noreferrer'});
    $('.clock',link)?.remove();
  }
  const menu = $('.menu'), nav = $('#nav');
  function toggleNav(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    $('use', menu).setAttribute('href', open ? '#i-close' : '#i-menu');
  }
  menu.addEventListener('click', () => toggleNav(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && nav.classList.contains('open')) toggleNav(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { toggleNav(false); menu.focus(); }
  });
  const links = $$('a',nav), sections = links.map(a => $(a.hash));
  const selectSection = () => {
    let active = -1;
    for (const [n, section] of sections.entries()) if (section.getBoundingClientRect().top <= 145) active = n;
    if ($('#citation').getBoundingClientRect().top < innerHeight * .45) active = -1;
    links.forEach((a,i) => {
      if (i === active && !a.hasAttribute('aria-current')) a.setAttribute('aria-current','location');
      if (i !== active && a.hasAttribute('aria-current')) a.removeAttribute('aria-current');
    });
  };
  addEventListener('scroll', selectSection, {passive: true});
  addEventListener('resize', selectSection);
  selectSection();

  // A native range keeps touch, mouse and keyboard control synchronized.
  function setupWipe(stage, value, labels=['Input','RefPLC']) {
    const range = $('.wipe',stage);
    const update = () => {
      const v = Number(range.value);
      stage.style.setProperty('--at', v + '%');
      stage.style.setProperty('--split', v / 100);
      $('.left-label',stage).style.visibility = v < 18 ? 'hidden' : 'visible';
      $('.right-label',stage).style.visibility = v > 79 ? 'hidden' : 'visible';
      range.setAttribute('aria-valuetext', Math.round(v)+'% '+labels[0]+', '+Math.round(100-v)+'% '+labels[1]);
    };
    range.addEventListener('input', update);
    range.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        range.value = +range.value + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 10 : 2);
        update();
      }
    });
    range.value = value; update();
    return range;
  }
  const main = $('#compare');
  const slider = setupWipe(main, 45);
  const reel = $('#reel');
  // Only the alternate layout uses a dynamic figure index.
  const source={
    mask:['J.7',37],songbird:['3b',5],numerals:['J.5',36],
    group:['4',7],cafe:['J.2',35],glasses:['J.6',36],egret:['J.8',38],portrait:['J.8',38],heron:['6',10]
  };
  const cite=(id,index)=>{
    if(!creative)return;
    const [fig,page]=index, a=$(id);a.hash='page='+page;
    a.textContent='Fig. '+fig;
    a.setAttribute('aria-label','View Figure '+fig+' on page '+page+' of the paper');
  };
  const scenes = [
    ['mask','Masked portrait','The eyes, mask boundary and strands of hair.',45,'50% 3%'],
    ['songbird','Songbird','The detail of the wing feathers and the outline of the bird.',39,'50% 31%'],
    ['numerals','Numerals','Fine strokes and interior gaps in the hanging numerals.',47,'50% 48%'],
    ['heron','Bird','The contour of the eye and the fine feathers along the neck.',20,'50% 0%'],
    ['portrait','Portrait','The iris, the edge of the eyelid and the original expression.',20,'50% 49%']
  ];
  const details={
    mask:'the eyes and the mask edge',
    songbird:'fine feathers along the wing', numerals:'strokes and gaps in the numerals',
    heron:'the eye and neck feathers', portrait:'the iris and eyelid contours'
  };
  const thumbButton = (label,src,selected) => {
    const button = document.createElement('button');
    button.type = 'button'; button.title = label; button.setAttribute('aria-label', label);
    pressed(button,selected);
    const img = new Image(); img.alt = ''; img.src = src; img.draggable = false;
    button.append(img);
    return button;
  };
  let sceneIndex = 0, request = 0;
  const setSceneInfo = i => {
    const [key,name,,split,focus] = scenes[i];
    main.style.setProperty('--focus',focus);
    main.dataset.scene=key;
    // Keep the paper's inset and its source region visible in square comparisons.
    const full = !creative && (key==='heron' || key==='portrait');
    main.toggleAttribute('data-full',full);
    if(full) main.style.setProperty('--backdrop','url("'+$('.after',main).src+'")');
    else main.style.removeProperty('--backdrop');
    cite('#hero-source',source[key]);
    slider.value=split; slider.dispatchEvent(new Event('input'));
    $('#frame-title').textContent=name;
    if(!creative){
      $('#scene-tip').textContent=' '+details[key];
      $('#scene-number').textContent=String(i+1).padStart(2,'0');
      $('.ref-inset').setAttribute('aria-label','Enlarge reference image for '+name);
    }
    main.dispatchEvent(new CustomEvent('scene',{detail:{key,name,i,count:scenes.length}}));
    $$('#reel button').forEach((b,j) => pressed(b,i===j));
  };
  async function chooseScene(i) {
    const [key,name] = scenes[i], token = ++request;
    const urls = ['lq','ours','ref'].map(s => picture('paper',key+'-'+s));
    main.setAttribute('aria-busy','true');
    try {
      const imgs = urls.map(url => {const img = new Image();img.src=url;return img;});
      await Promise.all(imgs.map(im => im.decode()));
      if (token !== request) return;
      ['.before','.after','.ref-inset img'].forEach((sel,j) => {
        const im = $(sel,$('.showcase'));
        im.src = urls[j]; im.alt = ['Low-quality input','RefPLC output','Unaligned reference'][j] + ' · ' + name;
      });
      sceneIndex=i; setSceneInfo(i);
    } catch (error) {
      if (token === request) $('#frame-title').textContent='Select an example to retry';
    } finally {
      if (token === request) main.removeAttribute('aria-busy');
    }
  }
  scenes.forEach(([key,label],i)=>{
    const button = thumbButton(label,picture('paper',key+'-ours'),i===0);
    button.style.setProperty('--focus',scenes[i][4]);button.dataset.name=key;
    button.addEventListener('click',()=>chooseScene(i));
    reel.append(button);
  });
  setSceneInfo(0);
  if(!creative){
    $('#previous-scene').addEventListener('click',()=>chooseScene((sceneIndex+scenes.length-1)%scenes.length));
    $('#next-scene').addEventListener('click',()=>chooseScene((sceneIndex+1)%scenes.length));
  }
  $('.ref-inset').addEventListener('click',()=>{
    const [key,name] = scenes[sceneIndex];
    showImage(picture('paper',key+'-ref'),name+' · Reference',creative?'Unaligned reference from Figure '+source[key][0]+'.':'Reference image for the '+name.toLowerCase()+' scene.');
  });
  $('.open-stage').addEventListener('click',()=>{
    const [key,name,hint] = scenes[sceneIndex];
    if(creative && main.dataset.mode==='result'){
      showImage(picture('paper',key+'-ours'),name+' · 4× restoration',hint+' Figure '+source[key][0]+'.');
      return;
    }
    showImage(picture('paper',key+'-ours'),name+' · 4× restoration',
      hint+(creative?' Figure '+source[key][0]+' · ':' ')+'Drag the divider to compare.',
      picture('paper',key+'-lq'));
  });

  // Original PDF panels. The reference uses its own coordinates.
  const examples={
    single:[
      ['group','Group portrait',4/3,'The restored faces follow the arrangement in the input, even with a different group pose in the reference.'],
      ['cafe','Café portrait',1.5,'The inset shows the knit pattern along the hat and the contours around the eyes.'],
      ['numerals','Suspended numerals',1.5,'Thin strokes and open spaces distinguish the overlapping numerals.'],
      ['glasses','Sunglasses',576/329,'The close-up shows the glasses, cheek and fine facial hair.'],
      ['mask','Masked portrait',.75,'The restored image follows the target pose along the hair, mask and clothing.']
    ],
    external:[
      ['heron','Bird',1,'The restored neck contour and the fine texture of the plumage follow the target pose.'],
      ['portrait','Portrait',1,'The enlarged eye makes the recovered iris and eyelid contours visible.'],
      ['egret','Egret',1,'The egret’s curved neck and the outline of its beak follow the target view.']
    ]
  };
  if(!creative){
    examples.single.push(['wall','Wall lettering',567/850,'The close-up shows how RefPLC recovers the edges of dark letters against a textured wall.']);
    examples.external.push(['face','Smiling portrait',1,'RefPLC restores the eye contour and eyebrow while retaining the expression in the input.']);
  }
  function galleryImage(key,kind){
    const group=kind==='gt'||key==='wall'||key==='face'?'selected':'paper';
    return picture(group,key+'-'+kind);
  }
  const gallery = $('#gallery-views'), strip = $('#gallery-strip'), zoomBtn = $('#sync-zoom');
  const views = $$('[data-panel]', gallery);
  let gallerySet='single', galleryIndex=0;
  function setMagnify(on) {
    gallery.classList.toggle('active',on); pressed(zoomBtn,on);
    $('#zoom-tip').hidden=!on;
    gallery.style.setProperty('--x','50%');gallery.style.setProperty('--y','50%');
  }
  function loadGalleryPanel(button,key,title){
    const label=title+' · '+button.firstElementChild.textContent;
    const img=$('img',button);
    img.alt=label;button.setAttribute('aria-label','Enlarge '+label);
    img.src=galleryImage(key,button.dataset.panel);
  }
  function showExample(i) {
    galleryIndex=i;
    const [key,title,ratio,story]=examples[gallerySet][i];
    gallery.style.setProperty('--ratio',ratio);
    cite('#gallery-source',source[key]);
    gallery.dataset.portrait=ratio<1;gallery.dataset.square=ratio===1;
    setMagnify(false);
    views.forEach(button=>loadGalleryPanel(button,key,title));
    const headline=document.createElement('strong');headline.textContent=title+'. ';
    $('#gallery-story').replaceChildren(headline,story);
    $$('button',strip).forEach((el,j)=>pressed(el,j===i));
  }
  function galleryCategory(set){
    gallerySet=set; strip.replaceChildren();
    examples[set].forEach(([key,title],i)=>{
      const b=thumbButton(title,galleryImage(key,'ours'),i===0);
      $('img',b).loading='lazy';
      b.dataset.name=key;b.style.setProperty('--focus',key==='mask'?'50% 3%':'50% 45%');
      b.addEventListener('click',()=>showExample(i));
      strip.append(b);
    });
    showExample(0);
  }
  switchGroup('#gallery-options','set',galleryCategory);
  galleryCategory(gallerySet);
  if(!creative){
    // The target and GT share coordinates. The unaligned reference must keep its own view.
    switchGroup('#middle-switch','view',mode=>{
      const middle=$('#middle-image');
      middle.dataset.panel=mode;
      middle.firstElementChild.textContent=mode==='ref'?'Reference':'Ground truth';
      const [key,title]=examples[gallerySet][galleryIndex];
      loadGalleryPanel(middle,key,title);
      $('#zoom-tip').textContent=mode==='ref'
        ?'Move or tap on the input or RefPLC to inspect the same detail in both.'
        :'Move or tap on any image to inspect the same detail in all three.';
    });
    $('#gallery-compare').addEventListener('click',()=>{
      const [key,title]=examples[gallerySet][galleryIndex];
      showImage(galleryImage(key,'ours'),title+' · Ground truth and RefPLC',
        'Drag the divider to compare the original target with the RefPLC restoration.',
        galleryImage(key,'gt'),['GT','RefPLC']);
    });
  }
  zoomBtn.addEventListener('click',()=>setMagnify(!gallery.classList.contains('active')));
  for(const b of views) {
    function follow(e) {
      if(!gallery.classList.contains('active')||b.dataset.panel==='ref') return;
      const box=$('.viewport',b).getBoundingClientRect();
      gallery.style.setProperty('--x',clamp((e.clientX-box.left)/box.width,0,1)*100+'%');
      gallery.style.setProperty('--y',clamp((e.clientY-box.top)/box.height,0,1)*100+'%');
    }
    b.addEventListener('keydown',e=>{
      if(!gallery.classList.contains('active') || b.dataset.panel==='ref'||!e.key.startsWith('Arrow'))return;
      e.preventDefault();
      const x=parseFloat(gallery.style.getPropertyValue('--x')),y=parseFloat(gallery.style.getPropertyValue('--y'));
      gallery.style.setProperty('--x',clamp(x+(e.key==='ArrowRight'?8:e.key==='ArrowLeft'?-8:0),0,100)+'%');
      gallery.style.setProperty('--y',clamp(y+(e.key==='ArrowDown'?8:e.key==='ArrowUp'?-8:0),0,100)+'%');
    });
    b.addEventListener('pointermove',follow);
    b.addEventListener('pointerdown',follow);
    b.addEventListener('click',e=>{
      if (e.detail && gallery.classList.contains('active') && b.dataset.panel!=='ref') return;
      const img=$('img',b);
      showImage(img.src,img.alt,examples[gallerySet][galleryIndex][3]);
    });
  }

  // Keyboard navigation across adjacent scenes without leaving the thumbnail rail.
  for (const rail of [reel,strip]) {
    rail.addEventListener('keydown', event=>{
      if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
      const buttons=$$('button',rail);
      const i=buttons.indexOf(event.target);
      if(i<0)return;
      event.preventDefault();
      const next=buttons[(i+(event.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length];
      next.focus({preventScroll:true});next.click();
    });
  }

  // Crop scores are from J.9 through J.11. The adjacent 90-target table uses full images.
  const cases={
    map:{title:'Map boundaries and paper texture',short:'Map',scores:['33.079','29.501','28.172','27.348'],gain:'5.731',source:['J.10',40]},
    gong:{title:'Bronze rim and surface texture',short:'Gong',scores:['29.130','28.243','27.887','26.828'],gain:'2.302',source:['J.11',41]},
    glasses:{title:'Eyeglass rim and beard',short:'Glasses',scores:['30.80','30.75','30.22','29.76'],gain:'1.04',source:['J.9',39]}
  };
  let subject='map';
  function studyImage(name,label,cls,text) {
    const btn=document.createElement('button');
    btn.type='button';btn.className=cls;btn.setAttribute('aria-label','Enlarge '+label);
    const im=new Image();im.loading='lazy';im.alt=label;im.src=picture('study',subject+'-'+name);btn.append(im);
    btn.addEventListener('click',()=>showImage(im.src,label,cases[subject].title+' · '+text));
    return btn;
  }
  // Unmodified heatmaps from the RefPLC rows of J.9–J.11. All four tiles use the
  // same published color bar. The numeric scores remain crop PSNR and full-image PSNR.
  const heatviews={
    mse:{label:'Pixel error',mode:'Error to GT',unit:'MSE (8-bit RGB levels²)',
      ticks:['0','100','400','900','1600+'],caption:'Darker pixels are closer to the ground truth.'},
    mae:{label:'Output change',mode:'Change from Null',unit:'MAE (8-bit RGB levels)',
      ticks:['0','8','16','24','32+'],caption:'Brighter pixels differ more from the output without a reference.'}
  };
  const heatRoot=$('#heatmaps'),tiles=$('#heat-tiles');
  const heatTiers=['Top','Medium','Distant','Null'];
  let heatKind='mse';
  function tileSource(tier){
    return picture('study',subject+'-'+heatKind+'-'+tier.toLowerCase());
  }
  function renderHeat(){
    const single=subject==='glasses';
    if(single)heatKind='mse';
    const view=heatviews[heatKind],item=cases[subject];
    heatRoot.dataset.kind=heatKind;
    heatRoot.dataset.subject=subject;
    $('#heat-mode').hidden=single;
    $('#heat-fixed').hidden=!single;
    $$('#heat-mode button').forEach(b=>pressed(b,b.dataset.heat===heatKind));
    $('#heat-example').value=subject;
    cite('#heat-source',item.source);
    $('#heat-label').textContent=view.label;
    $('#heat-explain').textContent=view.caption;
    $('#heat-unit').textContent=view.unit;
    $('#heat-scale').src=picture('study',(single?'glasses-':'')+heatKind+'-scale');
    $('#heat-ticks').replaceChildren(...view.ticks.map(t=>{
      const mark=document.createElement('span');mark.textContent=t;return mark
    }));
    const compare=$('#heat-compare');
    compare.title='Compare maps against Top · '+view.mode;
    compare.setAttribute('aria-label',compare.title);
    tiles.replaceChildren();
    for(const label of heatTiers){
      const key=label.toLowerCase(),btn=document.createElement('button');
      const title=item.short+' · '+label+' · '+view.mode;
      btn.type='button';btn.className='heat-tile';btn.dataset.condition=key;
      btn.setAttribute('aria-label','Enlarge '+title);
      const name=document.createElement('span');name.className='heat-name';name.textContent=label;
      const square=document.createElement('span');square.className='heat-square';
      const im=new Image();im.alt=title;im.loading='lazy';im.draggable=false;im.src=tileSource(key);
      square.append(im);btn.append(name,square);
      const detail=heatKind==='mae'&&key==='null'?'The Null output is the baseline, so its change is zero everywhere.':view.caption;
      btn.addEventListener('click',()=>showImage(im.src,title,(creative?'Fig. '+item.source[0]+' · ':'')+view.unit+' · '+detail));
      tiles.append(btn);
    }
  }
  $('#heat-example').addEventListener('change',ev=>{
    const start=heatRoot.getBoundingClientRect().top;
    $('#cases [data-case="'+ev.target.value+'"]').click();
    // Keep the lower picker under the pointer when the crop panel changes shape.
    window.scrollBy({top:heatRoot.getBoundingClientRect().top-start,behavior:'instant'});
  });
  switchGroup('#heat-mode','heat',value=>{heatKind=value;renderHeat()});
  $('#heat-compare').addEventListener('click',()=>{
    const view=heatviews[heatKind],item=cases[subject];
    // Null's change from itself is identically zero. Use two references for this view.
    const selected=heatTiers.find(n=>n.toLowerCase()===heatRoot.dataset.selected);
    const left=selected&&selected!=='Top'?selected:heatKind==='mae'?'Distant':'Null';
    showImage(tileSource('Top'),item.short+' · '+view.mode,
      (creative?'Fig. '+item.source[0]+' · ':'')+view.unit+' · '+view.caption,
      tileSource(left),[left,'Top'],true);
  });
  // Trace the same location in all four maps and the aligned output crops.
  const study=$('#study');
  const tracked='.heat-square, .study-column:not(:first-child) .local, #pair-output, #pair-gt';
  study.addEventListener('pointermove',event=>{
    const square=event.target.closest(tracked);
    if(!square||event.pointerType==='touch'){study.classList.remove('tracking');return}
    const box=square.getBoundingClientRect();
    study.style.setProperty('--trace-x',clamp((event.clientX-box.left)*100/box.width,0,100)+'%');
    study.style.setProperty('--trace-y',clamp((event.clientY-box.top)*100/box.height,0,100)+'%');
    study.classList.add('tracking');
  },{passive:true});
  for(const ev of ['pointerleave','pointerdown','pointercancel'])study.addEventListener(ev,()=>study.classList.remove('tracking'),{passive:true});
  function renderCase(){
    const item=cases[subject];
    const holder=$('#study-image');holder.replaceChildren();holder.dataset.subject=subject;
    ['Ground truth','Top','Medium','Distant','Null'].forEach((name,i)=>{
      const label=item.short+' · '+name, tier=name.toLowerCase();
      const col=document.createElement('div');col.className='study-column'+(i===1?' feature':'');
      col.dataset.tier=tier;
      const title=document.createElement('h3');title.textContent=name;col.append(title);
      if(i===4){
        const none=document.createElement('div');none.className='sample viewport no-ref';none.textContent='No reference';col.append(none);
      }else col.append(studyImage(i?'ref-'+tier:'target',label+(i?' reference':' target'),'sample',creative?'Figure '+item.source[0]:item.title));
      const v=i?item.scores[i-1]+' dB':'Ground truth crop';
      col.append(studyImage(i?'crop-'+tier:'gt',label+' · '+(i?'RefPLC crop':'Crop'),'local',i?'Crop PSNR '+v:v));
      const text=document.createElement('div');text.className='score';text.textContent=v;
      col.append(text);holder.append(col);
    });
    cite('#crop-source',item.source);
    $('#crop-number').innerHTML='+'+item.gain+' <small>dB</small>';
    $('#crop-desc').textContent=item.short+' crop · Top vs. Null';
    $('#crop-heading').textContent=item.title;
    $('#crop-copy').textContent='With a Top reference, crop PSNR rises from '+item.scores[3]+' to '+item.scores[0]+' dB.';
    renderHeat();
    holder.dispatchEvent(new CustomEvent('studychange',{detail:{subject,...item}}));
  }
  switchGroup('#cases','case',key=>{subject=key;renderCase()});
  renderCase();
  $('#crop-compare').addEventListener('click',()=>{
    const item=cases[subject];
    showImage(picture('study',subject+'-crop-top'),item.short+' · Crop PSNR',
      'Null   '+item.scores[3]+' dB   ·   Top   '+item.scores[0]+' dB   ·   Gain   +'+item.gain+' dB',
      picture('study',subject+'-crop-null'),['Null','Top']);
  });
  const descriptions={
    overview:[$('#diagram-heading').textContent,$('#diagram-copy').textContent],
    rolt:['Restoration-Oriented Latent Transport','A frozen VAE encodes the reference and its blurred version. Coarse-to-fine matches carry their difference onto the target grid. A learned gate and an RMS cap bound the update added to the input latent.'],
    scvm:['State-Conditioned Velocity Modulation','At the same sampling state, a shared decoder runs with reference evidence and with zero evidence. Their difference isolates the reference contribution. A spatial gain weights the bounded correction before it enters the RGB velocity.']
  };
  const stepLabels={rolt:['Detail','Alignment','Update'],scvm:['Fusion','Response','Gain']};
  const moveStage=(n)=>{
    $('#method-figure').style.setProperty('--slice',(-100*n)+'%');
    $$('.step-nav button').forEach((button,i)=>pressed(button,i===n));
  };
  switchGroup('.step-nav','step',n=>moveStage(Number(n)));
  switchGroup('#architecture-nav','diagram',key=>{
    const [title,copy]=descriptions[key];
    $('#diagram-heading').textContent=title;$('#diagram-copy').textContent=copy;
    const img=$('#method-figure img');
    img.src=asset('assets/method/'+(key==='overview'?'flow':key)+'.svg');img.alt=title;
    if(creative){
      $('#diagram-source').hash='page='+(key==='overview'?4:5);
      $('#diagram-source span').textContent='Figure '+({overview:'2',rolt:'3a',scvm:'3b'})[key];
    }
    $('.architecture').dataset.stage=key;
    if(stepLabels[key])$$('.step-nav button').forEach((b,i)=>b.textContent=stepLabels[key][i]);
    moveStage(0);
    $('#method-figure').dataset.id=key;
    $('#method-figure').setAttribute('aria-label','Enlarge '+key+' diagram');
  });
  const stateNames=['Ground truth','SCVM off','SCVM on'];
  for(const [item,name,k,gain] of [['tiger','Tiger',6,'1.016'],['wing','Damselfly',16,'0.528']]){
    const row=document.createElement('div');row.className='state-row';
    const heading=document.createElement('p');heading.innerHTML='<strong>'+name+'</strong><span>k = '+k+'</span><b>+'+gain+' dB</b>';
    row.append(heading);
    ['gt','off','on'].forEach((tag,i)=>{
      const img=new Image();img.loading='lazy';img.src=picture('method',item+'-'+tag);img.alt=name+' · '+stateNames[i];
      const btn=document.createElement('button');btn.type='button';btn.append(img,stateNames[i]);
      btn.addEventListener('click',()=>showImage(img.src,img.alt,(creative?'Figure K.1 · ':'')+'Evaluation '+k+' · Crop gain with SCVM +'+gain+' dB'));
      row.append(btn);
    });
    $('#states').append(row);
  }
  const diagram=$('#method-figure');
  let diagramSwipe=null;
  diagram.addEventListener('touchstart',e=>{diagramSwipe=e.touches.length===1?e.touches[0]:null},{passive:true});
  diagram.addEventListener('touchend',e=>{
    if(!diagramSwipe||diagram.dataset.id==='overview'||!matchMedia('(max-width:780px)').matches)return;
    const d=e.changedTouches[0].clientX-diagramSwipe.clientX,y=e.changedTouches[0].clientY-diagramSwipe.clientY;
    diagramSwipe=null;
    if(Math.abs(d)>30 && Math.abs(d)>Math.abs(y)*1.2){
      if(e.cancelable)e.preventDefault();
      const index=Number($('.step-nav button[aria-pressed=true]').dataset.step);
      moveStage(clamp(index+Math.sign(-d),0,2))
    }
  },{passive:false});
  $$('.figure').forEach(b=>b.addEventListener('click',()=>{
    const im=$('img',b);
    showImage(im.src,im.alt,'Zoom in to inspect the details. Drag the enlarged figure to move it.');
  }));
  // Five first-place columns, with all nine rows and the displayed precision of Table 1.
  const scores=[
    ['FLUX.1 Kontext',67.42,6.031,4.140,60.56,66.56],
    ['BAGEL',57.28,9.141,2.659,44.15,42.58],
    ['Qwen-Image-Edit-2511',63.74,6.799,4.273,61.01,65.70],
    ['Nano Banana Pro',67.02,5.669,4.392,64.45,70.30],
    ['OmniGen2',66.12,6.895,4.335,60.37,68.69],
    ['PiD',63.87,6.089,4.151,61.90,66.71],
    ['SSMTF',54.06,9.313,2.425,48.97,40.74],
    ['Ada-RefSR',60.94,6.218,3.539,53.18,54.95],
    ['RefPLC',67.89,5.325,4.401,65.67,70.53]
  ];
  function showRankings(){
    const menu=$('#metric'), column=1+Number(menu.value), sign=column===2?-1:1;
    const data=scores.map(row=>[row[0],row[column]]).sort((a,b)=>sign*(b[1]-a[1]));
    const maximum=Math.max(...data.map(d=>d[1]));
    const name=menu.selectedOptions[0].textContent.slice(0,-2);
    $('#metric-note').textContent=(sign===-1?'Lower ':'Higher ')+name+' is better.';
    const order=$('#rank-order');order.replaceChildren();
    data.forEach(([method,val])=>{
      const row=document.createElement('li');
      const label=document.createElement('span');label.textContent=method;
      const track=document.createElement('span');track.className='track';
      const bar=document.createElement('i');bar.style.width=(100*val/maximum)+'%';track.append(bar);
      const value=document.createElement('b');value.textContent=val.toFixed([2,3,3,2,2][column-1]);
      row.append(label,track,value);order.append(row);
    });
  }
  $('#metric').addEventListener('change',showRankings);showRankings();
  switchGroup('#result-switch','tab',tab=>{
    $$('[data-result]').forEach(el=>{el.hidden=el.dataset.result!==tab;});
  });
  $('#more-button').addEventListener('click',e=>{
    const rows=$('#more-metrics');rows.hidden=!rows.hidden;
    e.currentTarget.textContent=rows.hidden?'Show all 11 metrics':'Show fewer metrics';
    e.currentTarget.setAttribute('aria-expanded',String(!rows.hidden));
  });
  let copyTimer;
  $('#copy').addEventListener('click',async()=>{
    const code=$('#bibtex'),state=$('#copy span');
    try{
      await navigator.clipboard.writeText(code.textContent.trim());state.textContent='Copied';
    }catch{
      const selection=window.getSelection(),range=document.createRange();
      range.selectNodeContents(code);selection.removeAllRanges();selection.addRange(range);
      if(document.execCommand('copy')) {selection.removeAllRanges();state.textContent='Copied';}
      else state.textContent='Text selected';
    }
    clearTimeout(copyTimer);copyTimer=setTimeout(()=>{state.textContent='Copy BibTeX';},2600);
  });

  // The viewer also works on file:// and needs no server or third-party library.
  const dialog=$('#viewer'),body=$('#view-body'), fit=$('#fit');
  let size=1, panX=0, panY=0, ratio=1, moving=null, openToken=0;
  // Expand into unused screen space before panning the magnified image.
  let fitW=1,fitH=1,maxW=1,maxH=1, pinch=null;
  function drawZoom(){
    const w=Math.min(maxW,fitW*size),h=Math.min(maxH,fitH*size);
    body.style.width=w+'px';body.style.height=h+'px';
    panX=clamp(panX,w-fitW*size,0);panY=clamp(panY,h-fitH*size,0);
    for (const img of $$('img',body)){
      img.style.width=fitW+'px';img.style.height=fitH+'px';
      img.style.transform='translate('+panX+'px,'+panY+'px) scale('+size+')';
    }
    body.classList.toggle('zoomed',size>1);
    $('#decrease').disabled=size<=1;$('#increase').disabled=size>=6;
    fit.textContent=size===1?'Fit':Math.round(size*100)+'%';
  }
  function resizeView(){
    if(!dialog.open)return;
    body.style.width='96%';body.style.height='100%';body.style.alignSelf='center';
    maxW=body.clientWidth;maxH=body.clientHeight;
    fitW=Math.min(maxW,maxH*ratio);fitH=fitW/ratio;
    panX=(Math.min(maxW,fitW*size)-fitW*size)/2;
    panY=(Math.min(maxH,fitH*size)-fitH*size)/2;
    drawZoom();
  }
  function scaleTo(next,x=body.clientWidth/2,y=body.clientHeight/2){
    next=clamp(next,1,6);
    const dx=(Math.min(maxW,fitW*next)-body.clientWidth)/2;
    const dy=(Math.min(maxH,fitH*next)-body.clientHeight)/2;
    panX=x+dx-(x-panX)*next/size;panY=y+dy-(y-panY)*next/size;
    size=next;drawZoom();
  }
  function touchDistance(e){
    const [a,b]=e.touches;
    return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
  }
  body.addEventListener('touchstart',e=>{
    if(e.touches.length!==2)return;
    e.preventDefault();moving=null;pinch={distance:touchDistance(e),size};
  },{passive:false});
  body.addEventListener('touchmove',e=>{
    if(!pinch||e.touches.length!==2)return;
    e.preventDefault();const [a,b]=e.touches,box=body.getBoundingClientRect();
    scaleTo(pinch.size*touchDistance(e)/pinch.distance,(a.clientX+b.clientX)/2-box.left,(a.clientY+b.clientY)/2-box.top);
  },{passive:false});
  for(const name of ['touchend','touchcancel'])body.addEventListener(name,()=>{pinch=null});
  function hideViewer(){dialog.close()}
  $('#close').addEventListener('click',hideViewer);
  $('#decrease').addEventListener('click',()=>scaleTo(size/1.5));
  $('#increase').addEventListener('click',()=>scaleTo(size*1.5));
  fit.addEventListener('click',()=>scaleTo(1));
  dialog.addEventListener('close',()=>{openToken++; body.replaceChildren();moving=null;body.classList.remove('moving');pinch=null});
  dialog.addEventListener('keydown',e=>{
    if(e.key==='+'||e.key==='=')scaleTo(size*1.5);
    if(e.key==='-')scaleTo(size/1.5);
    if(e.key==='0')scaleTo(1);
    if(size>1&&!e.target.matches('input')&&e.key.startsWith('Arrow')){
      e.preventDefault();panX+=e.key==='ArrowRight'?-48:e.key==='ArrowLeft'?48:0;
      panY+=e.key==='ArrowDown'?-48:e.key==='ArrowUp'?48:0;drawZoom();
    }
  });
  addEventListener('resize',resizeView);
  body.addEventListener('wheel',e=>{
    e.preventDefault();const box=body.getBoundingClientRect();
    scaleTo(size*Math.exp(-e.deltaY*.0025),e.clientX-box.left,e.clientY-box.top);
  },{passive:false});
  body.addEventListener('pointerdown',e=>{
    if(size===1||e.button!==0||pinch||!e.isPrimary) return;
    e.preventDefault();
    body.setPointerCapture(e.pointerId);
    moving={id:e.pointerId,x:e.clientX,y:e.clientY,startX:panX,startY:panY,split:e.target.matches('.wipe')};
    if (!moving.split) body.classList.add('moving');
  });
  body.addEventListener('pointermove',e=>{
    if(!moving||e.pointerId!==moving.id)return;
    if (moving.split) {
      const box=body.getBoundingClientRect(),r=$('.wipe',body);
      r.value=100*(e.clientX-box.left)/box.width;r.dispatchEvent(new Event('input'));return;
    }
    panX=moving.startX+e.clientX-moving.x;panY=moving.startY+e.clientY-moving.y;drawZoom();
  });
  body.addEventListener('lostpointercapture',()=>{moving=null;body.classList.remove('moving')});
  async function showImage(src,title,description,other,labels,isHeatComparison=false){
    const token=++openToken;size=1;panX=panY=0;
    $('#view-title').textContent=title;$('#view-bottom').textContent=description;
    body.replaceChildren();dialog.showModal();
    const img=new Image();img.alt=title;img.src=src;img.className='media';img.draggable=false;
    try{await img.decode()}catch{if(token===openToken)$('#view-bottom').textContent='Image unavailable';return;}
    if(token!==openToken)return;
    ratio=img.naturalWidth/img.naturalHeight;
    if(other){
      const stage=document.createElement('div');stage.className='comparison';
      if(!labels && main.hasAttribute('data-full')) stage.setAttribute('data-full','');
      const mask=document.createElement('div');mask.className='mask';
      const lq=new Image();lq.alt=labels?.[0]||'Input';lq.src=other;lq.draggable=false;mask.append(lq);
      stage.append(img,mask);
      $$('.img-label,.seam,.wipe',main).forEach(el=>stage.append(el.cloneNode(true)));
      if(labels) {
        $('.left-label',stage).textContent=labels[0];$('.right-label',stage).textContent=labels[1];
        $('.wipe',stage).setAttribute('aria-label','Compare '+labels[0]+' and '+labels[1]);
        lq.alt=labels[0];img.alt=labels[1];
      }
      const fullSlider=$('.wipe',stage);fullSlider.disabled=false;fullSlider.removeAttribute('tabindex');fullSlider.removeAttribute('aria-hidden');
      setupWipe(stage,labels?50:slider.value,labels);body.append(stage);
      if(isHeatComparison){
        // Change just the left condition, preserving magnification and divider position.
        const control=document.createElement('div'),group=document.createElement('div');
        control.className='heat-dialog-tools';group.className='switch';
        group.setAttribute('role','group');group.setAttribute('aria-label','Left heatmap');
        const right=document.createElement('span');right.textContent='vs. Top';
        control.append(group,right);
        for(const tier of heatTiers.slice(1)){
          const b=document.createElement('button');b.type='button';b.textContent=tier;
          b.dataset.left=tier;pressed(b,tier===labels[0]);
          b.addEventListener('click',()=>{
            labels[0]=tier;
            for(const item of $$('button',group))pressed(item,b===item);
            lq.src=tileSource(tier);lq.alt=tier;
            $('.left-label',stage).textContent=tier;
            fullSlider.setAttribute('aria-label','Compare '+tier+' and Top');
            fullSlider.dispatchEvent(new Event('input'));
          });
          group.append(b);
        }
        $('#view-bottom').prepend(control);
      }
    }else body.append(img);
    resizeView();
  }
})();

// A procedural field of fine points surrounds the comparison. It never draws on the examples.
(() => {
  const canvas=document.getElementById('wave');
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let w,h,dpr;
  function render(){
    let seed=414;
    const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const gauss=()=>rand()+rand()+rand()+rand()-2;
    w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(devicePixelRatio,2);
    const small=w<981;
    if(!w||!h)return;
    canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);
    ctx.scale(dpr,dpr);
    ctx.globalCompositeOperation='lighter';
    function haze(x,y,width,height,rgb,alpha){
      ctx.save();ctx.translate(x*w,y*h);ctx.scale(width*w,height*h);
      const g=ctx.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'rgba('+rgb+','+alpha+')');
      g.addColorStop(1,'rgba('+rgb+',0)');
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    haze(.82,.165,.43,.39,'124,73,222',.2);
    haze(1,.72,.32,.48,'205,56,125',.18);
    haze(.05,.21,.27,.34,'204,63,102',.11);
    haze(.19,.97,.45,.24,'137,43,91',.18);
    const mix=(a,b,c)=>a+(b-a)*c;
    function color(t) {
      const a=[253,83,139],b=[255,157,120],c=[152,95,252];
      const u=.5+.5*Math.sin(7*t+1.9);
      return 'rgb('+a.map((v,i)=>Math.floor(mix(mix(v,b[i],u*.7),c[i],Math.pow(Math.sin(Math.PI*t),2)))).join(',')+')';
    }
    function ribbon(edge) {
      const steps=Math.floor(w/3.5);
      for(let col=0;col<steps;col++){
        let t=col/steps,x=t*w;
        let strength=(edge? .94:.74)*(small?.80:1);
        const spread=small?68:123;
        const base=edge?
          h*(small?.83:.88)+spread*(.42*Math.sin(t*8+.28)-.58*Math.cos(4*t+1.5)):
          h*(small?.17:.105)-spread*(.34*Math.sin(7*t-.95)-.4*Math.cos(5*t-.7));
        if(!edge)strength*=small?.48*Math.pow(Math.abs(t-.5)*2,2):.23+.77*Math.min(1,Math.max(.02,(t-.18)*4));
        if(edge&&t>.4&&t<.97)strength*=.38;
        if(edge&&small)strength*=.66;
        const c=color(t+(edge?0:.26));
        ctx.fillStyle=c;
        for(let row=0;row<56;row++) {
          const j=(row/55-.5)*2;
          const bend=spread*(j*(.61+.45*Math.sin(9*t+2))+Math.sin(t*14+1.9*j)*.35+Math.cos(t*9+1.1*j)*.17);
          const y=base+bend;
          if(y<0||y>=h)continue;
          const shadow=Math.min(1,Math.abs(t-.21)*3.4+Math.abs(y/h-.4)*1.65);
          const fade=(1-j*j)*shadow*Math.min(1,y/32,(h-y)/32);
          const size=rand()*1.15+.42;
          ctx.globalAlpha=fade*strength*(.1+.64*rand());
          ctx.fillRect(x+gauss()*.39,y+gauss()*.39,size,size);
          if(rand()<.35){
            ctx.globalAlpha=fade*strength*(.12+.58*rand());
            const dim=.5+Math.pow(rand(),3)*2.4;
            ctx.fillRect(x+gauss()*17,y+gauss()*68,dim,dim);
          }
        }
      }
    }
    ribbon(1);ribbon(0);
    ctx.globalAlpha=1;
  }
  let timer;
  render();
  addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(render,120)},{passive:true});
  const hero=canvas.parentElement;
  hero.addEventListener('pointermove',e=>{
    if (reduce.matches||e.pointerType!=='mouse')return;
    const rect=hero.getBoundingClientRect();
    canvas.style.transform='translate3d('+((e.clientX/w-.5)*10)+'px,'+(((e.clientY-rect.top)/h-.5)*15)+'px,0)';
  },{passive:true});
  hero.addEventListener('pointerleave',()=>{canvas.style.transform='none'});
})();
