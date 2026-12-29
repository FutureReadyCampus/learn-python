'use strict';
/* ───────── 상태 ───────── */
const embeddedInLearn=window.parent!==window&&location.pathname==='/python-quest-assets/index.html';
// Learn의 로컬 stage 미리보기에서는 이 문서를 닫을 때 진도와 코드를 함께 버려요.
const stagePreview = embeddedInLearn && location.hostname === '127.0.0.1'
  && document.cookie.split('; ').includes('learn-python-stage=1');
const previewData = new Map();
const store = stagePreview ? {
  get(key, fallback) { return previewData.get(key) ?? fallback },
  set(key, value) { previewData.set(key, value) }
} : {get(k,d){try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
let li=0,lv=LEVELS[0],view,running=false,ctl={abort:false},nid=1,unlocked=0;
let caseIndex=0,caseResults=[],pendingReplay=null;
function readSolved(){
  try{return new Set(JSON.parse(store.get('bp-solved','[]')))}catch{return new Set()}
}
let solved=readSolved(),codeStore={};
try{codeStore=JSON.parse(store.get('bp-code','{}'))}catch(e){}
unlocked=Math.min(LEVELS.length-1,+store.get('bp-unlocked3',0)||0);
const firstUnsolved=()=>LEVELS.findIndex(level=>!solved.has(level.id));
const resumeIndex=firstUnsolved();
li=resumeIndex<0?unlocked:resumeIndex;
let ADMIN=store.get('bp-admin','0')=='1';
const linkedLesson=new URLSearchParams(location.search).get('lesson');
let showLinkedLesson=false;
const U=()=>(stagePreview||ADMIN)?LEVELS.length-1:unlocked;       // 관리자 모드에서는 모든 잠금이 없어요
const exData={};window.exOn=false;                   // 유닛 설명 데이터와 설명 화면 여부 (js/explain.js)
const F=(n,...a)=>fx[n]?fx[n](...a):wait(90);   // WebGL이 없으면 연출 없이 잠깐 쉬어요
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const starter=()=>lv.starter||`# ${lv.name}\n# 아래에 파이썬 코드를 써 보세요\n\n`;

/* ───────── 블록 (Tour) ─────────
   블록은 lessons/blocks.json 의 정의대로 만들어지고, 실행할 때는 파이썬 코드로 바꿔서 코드 코스와 같은 실행기로 돌려요.
   노드: {id, t(종류), v:[칩 값들], body?, orelse?} */
const opts=(t,i,level)=>(level.conds&&['if','ifelse','while'].includes(t))?level.conds:BK[t].chips[i];
const nodeText=n=>BK[n.t].tpl.replace(/\{(\d)\}/g,(m,i)=>n.v[i]);
function lines(list,ind,out){for(const n of list){const b=BK[n.t],pad='    '.repeat(ind);out.push({id:n.id,s:pad+nodeText(n)});
  if(b.body){if(n.body.length)lines(n.body,ind+1,out);else out.push({id:n.id,s:pad+'    pass'})}
  if(b.orelse){out.push({id:n.id,s:pad+'else:'});if(n.orelse.length)lines(n.orelse,ind+1,out);else out.push({id:n.id,s:pad+'    pass'})}}return out}
const pyText=()=>$('#ta').value.trim()||'# (비어 있음)';
/* 파이썬 코드 → 블록 (시작 코드와 정답 보기에 써요). 긴 틀부터 맞춰 봐요 */
const TPLS=Object.entries(BK).map(([t,b])=>({t,re:new RegExp('^'+b.tpl.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\\\{(\d)\\\}/g,'(.+?)')+'$')})).sort((a,b)=>BK[b.t].tpl.length-BK[a.t].tpl.length);
function lineToNode(s,level){
  for(const{t,re}of TPLS){
    const m=s.match(re);
    if(!m)continue;
    const v=m.slice(1);
    if(v.every((value,i)=>opts(t,i,level).includes(value))){
      const node={id:'n'+nid++,t,v};
      if(BK[t].body)node.body=[];
      return node;
    }
  }
  return null}
function parseBlocks(text,level=lv){
  const rows=text.split('\n').filter(l=>l.trim()&&!l.trim().startsWith('#')&&l.trim()!='pass').map(l=>({ind:(l.match(/^ */)[0].length/4)|0,s:l.trim()}));
  let i=0;
  const block=ind=>{const out=[];
    while(i<rows.length&&rows[i].ind==ind){const r=rows[i++];
      if(r.s=='else:'){const prev=out[out.length-1];if(prev.t=='if')prev.t='ifelse';prev.orelse=i<rows.length&&rows[i].ind>ind?block(ind+1):[];continue}
      const n=lineToNode(r.s,level);if(!n)throw new Error('블록으로 바꿀 수 없는 줄: '+r.s);
      if(n.body&&i<rows.length&&rows[i].ind>ind)n.body=block(ind+1);
      out.push(n)}
    return out};
  return block(0)}

const col=s=>esc(s).replace(/\b(for|in|while|if|else|not|pass)\b/g,'<span class=k>$1</span>').replace(/\b(range)\b/g,'<span class=f>$1</span>').replace(/\b(\d+)\b/g,'<span class=n>$1</span>').replace(/(# .*)$/,'<span class=c>$1</span>');

/* 코드 편집기 (입문편·활용편): 글자 뒤에 색칠한 층을 깔고 투명한 textarea를 겹쳐요 */
const editorTokens=new RegExp(pythonNonCode.source+'|[\\p{ID_Start}_][\\p{ID_Continue}]*|\\d+','gu');
function colLine(line,restricted=[]){
  let html='',end=0;
  for(const {0:token,index} of line.matchAll(editorTokens)){
    html+=esc(line.slice(end,index));
    end=index+token.length;
    const style=token.startsWith('#')?'c':editorKeywords.has(token)?'k':editorFunctions.has(token)||editorMethodNames.has(token)?'f':/^\d+$/.test(token)?'n':'';
    const limited=restricted.some(([start,stop])=>index===start&&end===stop);
    const classes=[style,limited?'restricted':''].filter(Boolean).join(' ');
    html+=classes?'<span class="'+classes+'">'+esc(token)+'</span>':esc(token);
  }
  return html+esc(line.slice(end));
}
let codeTimer;
addEventListener('pagehide',()=>{if(codeTimer)store.set('bp-code',JSON.stringify(codeStore))});
function edUpdate(){
  clearPendingReplay();
  hideCompletion();
  hideRestrictionTooltip();
  const ta=$('#ta'),v=ta.value,ls=v.split('\n'),ed=$('#ed'),lh=parseFloat(getComputedStyle(ta).lineHeight)||21;
  const info=pyEditor?JSON.parse(pyEditor(JSON.stringify(lessonTools(lv)),v)):null;
  $('#hlp').innerHTML=ls.map((l,i)=>`<div class="cl" data-id="L${i+1}">${colLine(l,info?.restricted[i+1])||'&#8203;'}</div>`).join('');
  $('#gut').innerHTML=ls.map((_,i)=>`<div>${i+1}</div>`).join('');
  ta.style.height=Math.max((ls.length+2)*lh+20,ed.clientHeight)+'px';
  ta.style.width=`max(100%, calc(${Math.max(...ls.map(l=>l.length))}ch + 40px))`;
  codeStore[lv.id]=v;clearTimeout(codeTimer);codeTimer=setTimeout(()=>store.set('bp-code',JSON.stringify(codeStore)),400);
  const c=info&&info.count>=0?info.count:null;
  $('#cnt').textContent=c===null?'명령 -':`명령 ${c} / ${lv.max||'∞'}`;$('#cnt').classList.toggle('full',c!==null&&!!lv.max&&c>=lv.max);
}
function setMode(){
  $('#editor').classList.add('codemode');
  $('#snippets').hidden=lv.course.mode!='blocks';
  $('#ta').value=codeStore[lv.id]??starter();edUpdate();
}
function setTa(val,pos){const ta=$('#ta');ta.value=val;ta.setSelectionRange(pos,pos);edUpdate()}
const conditionLabels={
  'is_blocked()':'앞이 막혔으면',
  'not is_blocked()':'앞이 막히지 않았으면',
  'is_on_gem()':'보석 위에 서 있으면',
  'is_on_closed_switch()':'아직 켜지지 않은 스위치 위라면',
};
function insertSnippet(k,source){
  const ta=$('#ta'),v=ta.value,s=ta.selectionStart,e=ta.selectionEnd;
  const lineStart=v.lastIndexOf('\n',s-1)+1,line=v.slice(lineStart,s),indent=line.match(/^ */)[0];
  const prefix=line.trim()?'\n'+indent:'',body=!!BK[k].body;
  let text=prefix+source+(body?'\n'+indent+'    ':'\n'+indent);
  const pos=s+text.length;
  if(BK[k].orelse)text+='\n'+indent+'else:\n'+indent+'    pass';
  setTa(v.slice(0,s)+text+v.slice(e),pos);ta.focus();
}
$('#pal').addEventListener('click',e=>{const b=e.target.closest('[data-snip]');if(b&&!running)insertSnippet(b.dataset.snip,b.querySelector('code').textContent)});
function indentSel(d){
  const ta=$('#ta'),v=ta.value,s=ta.selectionStart,e=ta.selectionEnd,ls=v.lastIndexOf('\n',s-1)+1;let le=v.indexOf('\n',e);if(le<0)le=v.length;
  if(d>0&&s==e){const n=4-((s-ls)%4);setTa(v.slice(0,s)+' '.repeat(n)+v.slice(s),s+n);return}
  const first=v.slice(ls,le).split('\n')[0],rm=d<0?Math.min(4,first.match(/^ */)[0].length):0;
  const blk=v.slice(ls,le).split('\n').map(l=>d>0?'    '+l:l.replace(/^ {1,4}/,'')).join('\n'),delta=blk.length-(le-ls);
  ta.value=v.slice(0,ls)+blk+v.slice(le);ta.setSelectionRange(Math.max(ls,s+(d>0?4:-rm)),e+delta);edUpdate();
}
bindCompletion();
$('#ta').addEventListener('input',e=>{edUpdate();if(!e.isComposing)showCompletion()});
$('#ta').addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(completionKey(e)){e.preventDefault();return}
  const ta=e.target,v=ta.value,s=ta.selectionStart,en=ta.selectionEnd;
  if(e.key=='Tab'){e.preventDefault();indentSel(e.shiftKey?-1:1);return}
  if(e.key=='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run();return}
  if(e.key=='Enter'){e.preventDefault();const ls=v.lastIndexOf('\n',s-1)+1,line=v.slice(ls,s),ind=line.match(/^ */)[0]+(line.trimEnd().endsWith(':')?'    ':'');setTa(v.slice(0,s)+'\n'+ind+v.slice(en),s+1+ind.length);return}
  if(e.key=='Backspace'&&s==en){const ls=v.lastIndexOf('\n',s-1)+1,pre=v.slice(ls,s);if(pre&&!pre.trim()){e.preventDefault();const k=pre.length%4||4;setTa(v.slice(0,s-k)+v.slice(s),s-k)}}
});
function codeErr(e,notify=true){const m=tx(e.msg||e.message),ln=e.line||e.ln;if(notify)toast(m,'bad');outLine(m,true);if(ln){const el=$(`.cl[data-id="L${ln}"]`);el&&el.classList.add('err')}}
function refresh(){edUpdate()}
/* 왼쪽 목록: 코스별로 묶은 레슨 */
const KIND_KO={challenge:'도전',bonus:'보너스'};
/* 왼쪽 목록: 코스 → 유닛(접고 펴는 묶음) → 소개 + 레슨 (Swift Playgrounds의 챕터 목록처럼) */
const openUnits=new Set();let lastUnit=null;
const FOLDER='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 4.5v8h13v-7h-6l-1.5-1.5h-5.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const CHEV='<svg class="chev" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 2l4 3-4 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const PAGE='<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 3h10M2 6h10M2 9h7M2 12h9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
/* 유닛 안의 페이지 순서: 소개(맨 앞·중간)도 레슨과 같은 번호 줄에 넣어요 */
function pagesOf(u){const out=[];LEVELS.forEach((L,x)=>{if(L.unit!=u)return;(window.introsBefore?introsBefore(L.id):[]).forEach(it=>out.push({t:'intro',key:it.key}));out.push({t:'lesson',x});(window.introsAfter?introsAfter(L.id):[]).forEach(it=>out.push({t:'intro',key:it.key}))});return out}
const pageNoOf=(u,pred)=>pagesOf(u).findIndex(pred)+1;
// 각 유닛의 첫 레슨과 그 유닛에서 완료한 레슨 다음까지 열어요.
function unitLimit(first,end){
  let limit=first;
  for(let x=first;x<end;x++)if(solved.has(LEVELS[x].id)){
    let next=x+1;while(next<end&&LEVELS[next].kind!='core')next++;
    limit=Math.max(limit,Math.min(next,end-1));
  }
  return limit;
}
// 오래된 저장 기록이 있어도 현재 목록에 있는 퍼즐만 완주 판정에 포함해요.
const solvedCount=levels=>levels.filter(level=>solved.has(level.id)).length;
const firstBoardStep='/chapter/1/lesson/1/step/1';
const boardBase=location.pathname.startsWith('/python-quest-assets/')
  ? '/problem-solving-with-python' : 'https://learn.futurereadycampus.com/problem-solving-with-python';
const boardHref=boardBase+firstBoardStep+'?jungle=1';
for(const link of document.querySelectorAll('.board-link'))link.href=boardHref;

function nextLessonIndex(index){
  if(index+1<LEVELS.length)return index+1;
  const missing=firstUnsolved();
  return missing<0?index:missing;
}

/* follow=true 는 다른 페이지로 갈 때만: 그때만 현재 항목이 보이게 사이드바를 움직여요 (유닛을 펴고 접을 때는 스크롤을 그대로 둬요) */
function renderChips(follow=false){
  const count=solvedCount(LEVELS);
  $('#progress').hidden=stagePreview;
  $('#progress').textContent=`전체 ${count}/${LEVELS.length}문제 완료`;
  $('.sh .board-link').hidden=count!==LEVELS.length;
  const box=$('#sl'),keep=box.scrollTop;
  const curUnit=window.exOn&&exIntro?exIntro.unit:lv.unit;
  if(curUnit!==lastUnit){openUnits.add(curUnit);lastUnit=curUnit}           // 지금 유닛은 저절로 펼쳐요
  const cur=LEVELS[li].course,lockSvg='<svg width="12" height="12" viewBox="0 0 16 16"><path d="M4.5 7V5.5a3.5 3.5 0 0 1 7 0V7M3.5 7h9v6.5h-9z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  box.innerHTML=COURSES.map((s,k)=>{
    const total=s.to-s.from+1,n=solvedCount(LEVELS.slice(s.from,s.to+1));
    let un=0;
    let h=`<div class="sg${s==cur?' on':''}"><span><em>COURSE ${k+1} · ${s.en.toUpperCase()}</em>${s.name}</span>${stagePreview?'':'<span>코드 · '+n+'/'+total+'</span>'}</div>`;
    for(let i=s.from;i<=s.to;){
      const u=LEVELS[i].unit;let j=i;while(j<=s.to&&LEVELS[j].unit==u)j++;
      const open=openUnits.has(u),done=LEVELS.slice(i,j).filter(L=>solved.has(L.id)).length;
      un++;h+=`<button class="uh${open?' open':''}${u==curUnit?' cur':''}" data-uh="${u}" aria-expanded="${open}">${CHEV}${FOLDER}<b><em class="un">Unit ${un}</em>${UNITS[u]||u}</b>${stagePreview?'':'<small>'+done+'/'+(j-i)+'</small>'}</button>`;
      if(open){
        h+='<div class="ub">';let pg=0;
        const unitUnlocked=unitLimit(i,j);
        for(let x=i;x<j;x++){const L=LEVELS[x],lock=x>U()&&x>unitUnlocked;
          // 이 레슨 앞의 소개 (유닛 맨 앞 소개와, 퍼즐이 많은 유닛의 중간 소개)
          (window.introsBefore?introsBefore(L.id):[]).forEach(it=>{h+=`<button class="si intro${window.exOn&&exKey==it.key?' on':''}${store.get('bp-seen-'+it.key,'')=='1'?' seen':''}" data-u="${it.key}"><i>${++pg}</i><span>${it.title=='소개'?'소개':'소개 · '+esc(it.title)}</span></button>`});
          h+=`<button class="si${x==li&&!window.exOn?' on':''}${solved.has(L.id)?' done':''}${lock?' lock':''}" data-i="${x}" ${lock?'disabled':''}><i>${++pg}</i>${lock?`<span class="si-lock">${lockSvg}</span>`:''}<span>${L.tag?`<b class="tg">${esc(L.tag)}</b> - `:''}${tx(L.name)}${KIND_KO[L.kind]?`<em class="kd">${KIND_KO[L.kind]}</em>`:''}</span></button>`;
          (window.introsAfter?introsAfter(L.id):[]).forEach(it=>{h+=`<button class="si intro outro${window.exOn&&exKey==it.key?' on':''}${store.get('bp-seen-'+it.key,'')=='1'?' seen':''}" data-u="${it.key}"><i>${++pg}</i><span>${esc(it.title)}</span></button>`});}
        h+='</div>';
      }
      i=j;
    }
    return h}).join('');
  box.scrollTop=keep;
  if(follow){const on=$('#sl .si.on');if(on){const r=on.getBoundingClientRect(),b=box.getBoundingClientRect(),to=box.scrollTop+(r.top-b.top)-(b.height/2-r.height/2);box.scrollTo({top:Math.max(0,to),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}}
}
function renderGoal(){
  {const pgs=pagesOf(lv.unit);$('#g-n').textContent=`${lv.course.en} · Unit ${UNIT_NO[lv.unit]} ${UNITS[lv.unit]||lv.unit} · ${pageNoOf(lv.unit,p=>p.t=='lesson'&&LEVELS[p.x]===lv)} / ${pgs.length}`}
  $('#g-t').textContent=titleOf(lv);
  $('#hint-toggle').setAttribute('aria-expanded','false');$('#hint').hidden=true;$('#li-guide').scrollTop=0;$('#hint').textContent=tx(lv.hint||'');$('#hint-toggle').hidden=!lv.hint;updHud();
  // 코드 칸 위의 레슨 설명 (Swift Playgrounds의 퍼즐 화면처럼: 목표 → 설명 → 할 일)
  $('#li-goal').textContent=tx(lv.goal);$('#li-desc').textContent=tx(lv.desc||'');
  $('#li-warning').hidden=!lv.warning;$('#li-warning-text').textContent=tx(lv.warning||'');
  $('#li-steps').innerHTML=(lv.steps||[]).map(s=>`<li>${colLine(tx(s))}</li>`).join('');
  requestAnimationFrame(updateGuideMore);
}
function updHud(){
  if(!view)return;const w=view.spec.win||{};
  const g=w.collect!=null?w.collect:view.gemTotal,s=w.switches!=null?w.switches:view.sws.size,gl=Math.min(view.collected,g),sl=view.on.size;
  $('#g-p').innerHTML=(g?`<span class="pill${gl>=g?' ok':''}"><i></i>${tx('보석')} ${gl}/${g}</span> `:'')+(s?`<span class="pill s${sl>=s?' ok':''}"><i></i>${tx('스위치')} ${sl}/${s}</span>`:'');
  $('#g-p').hidden=!g&&!s;$('#goal').hidden=!g&&!s&&lv.maps.length<2;
  $('#li-counts').textContent=[g?`${tx('보석')} ${g}개`:null,s?`${tx('스위치')} ${s}개`:null].filter(Boolean).join(' · ');
}
function updateGuideMore(){const el=$('#li-guide');$('#guide-up').hidden=el.scrollTop<=1;$('#guide-more').hidden=el.scrollHeight-el.clientHeight-el.scrollTop<=1}
$('#li-guide').addEventListener('scroll',updateGuideMore);
$('#portal-guide').addEventListener('toggle',event=>{
  if(event.target.open)event.target.scrollIntoView({block:'nearest'});
  updateGuideMore();
});
new ResizeObserver(updateGuideMore).observe($('#li-guide'));
$('#hint-toggle').addEventListener('click',()=>{const open=$('#hint-toggle').getAttribute('aria-expanded')!=='true';$('#hint-toggle').setAttribute('aria-expanded',String(open));$('#hint').hidden=!open;if(open)$('#li-guide').scrollTop=$('#li-guide').scrollHeight;requestAnimationFrame(updateGuideMore)});
const snippetGroups=['move','turn','gem','sw','cond','loop','var','fn','obj'];
const snippetKinds=Object.keys(BK);
function solutionSnippets(level){
  const snippets=new Map();
  function collect(nodes){
    for(const node of nodes){
      const {t}=node;
      // 숫자와 좌표는 상용구의 기본값을 써서 풀이에 쓰인 값이 드러나지 않게 해요.
      const v=node.v.map((value,i)=>/^-?\d+$/.test(value)?opts(t,i,level)[0]:value);
      const source=nodeText({t,v});
      const label=t==='if'?(conditionLabels[v[0]]||BK[t].k):BK[t].k;
      snippets.set(JSON.stringify([t,source]),{t,source,label});
      if(node.body)collect(node.body);
      if(node.orelse)collect(node.orelse);
    }
  }
  collect(parseBlocks(level.solution,level));
  return [...snippets.values()].sort((a,b)=>
    snippetGroups.indexOf(BK[a.t].c)-snippetGroups.indexOf(BK[b.t].c)||
    snippetKinds.indexOf(a.t)-snippetKinds.indexOf(b.t)||
    a.source.localeCompare(b.source));
}
function renderPal(){
  if(lv.course.mode!='blocks'){$('#pal').innerHTML='';return}
  $('#pal').innerHTML=solutionSnippets(lv).map(({t,source,label})=>
    `<button type="button" class="blk pb ${BK[t].c}" data-snip="${t}"><code>${esc(source)}</code><small>${esc(tx(label))}</small></button>`).join('');
}
let tt;function toast(m,k=''){const t=$('#toast');t.textContent=m;t.className='show '+k;clearTimeout(tt);tt=setTimeout(()=>t.className='',2200)}
function hl(id){$$('.now').forEach(e=>e.classList.remove('now'));if(!id)return;$$(`[data-id="${id}"]`).forEach(e=>{if(e.classList.contains('blk')||e.classList.contains('ln')||e.classList.contains('cl'))e.classList.add('now')});
  const l=$('.ln.now,.cl.now');l&&l.scrollIntoView({block:'nearest'})}
const hlLine=ln=>hl('L'+ln);
/* 실행 제어: 일시정지(paused 는 scene.js)와 한 줄씩 실행 */
let stepMode=false,gate=null;
function ctlUI(){
  $('#pz').hidden=!running;$('#pz').textContent=paused?'▶ 재생':'❚❚ 일시정지';
  $('#stp').textContent='한 줄씩 '+(stepMode?'●':'○');$('#stp').setAttribute('aria-pressed',stepMode);$('#stp').classList.toggle('on',stepMode);
  $('#nx').hidden=$('#auto').hidden=!gate;
  document.body.classList.toggle('paused',paused);document.body.classList.toggle('stepping',stepMode&&running);
}
function ctlReset(){paused=false;if(gate){const g=gate;gate=null;g()}ctlUI()}      // 멈춘 약속(promise)이 남지 않게 풀어 줘요
function abortRun(){ctl.abort=true;ctlReset()}
const nextLine=()=>{if(gate){const g=gate;gate=null;ctlUI();g()}};
// 한 줄 실행이 끝나면 그 줄에 표시하고 '다음 줄'을 기다려요
async function boundary(ln){
  if(!stepMode||ctl.abort)return;
  hlLine(ln);await new Promise(r=>{gate=r;ctlUI()});
  if(ctl.abort)throw new Stop();
}
function runUI(){ctlUI();document.body.classList.toggle('running',running);const b=$('#run');b.classList.toggle('stop',running);
  if(running)hideCompletion();
  b.innerHTML=running?'<svg width="14" height="14" viewBox="0 0 14 14"><rect x="2" y="2" width="10" height="10" rx="2" fill="currentColor"/></svg>정지':'<svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z" fill="currentColor"/></svg>'+(lv.maps.length>1?'전체 실행':'실행');
  caseUI();
}

const closeMore=()=>{$('#moremenu').hidden=true;$('#morebtn').setAttribute('aria-expanded','false')};
$('#morebtn').onclick=e=>{e.stopPropagation();const o=$('#moremenu').hidden;$('#moremenu').hidden=!o;$('#morebtn').setAttribute('aria-expanded',String(o))};
addEventListener('pointerdown',e=>{if(!e.target.closest('#more'))closeMore()});addEventListener('keydown',e=>{if(e.key=='Escape')closeMore()});
$('#moremenu').addEventListener('click',closeMore);
$('#clr').onclick=()=>{if(running)return;$('#ta').value=starter();edUpdate()};

/* ───────── 실행: 파이썬 실행기가 돌려준 기록(actions)을 3D로 재생해요 ───────── */
function caseUI(){
  const multiple=lv.maps.length>1;
  $('#case-picker').hidden=$('#run-case').hidden=!multiple;
  const single=$('#run-case');
  single.disabled=running;
  single.textContent=`${caseIndex+1}번만 실행`;
  $$('#case-options button').forEach((button,i)=>{
    const result=caseResults[i]||'';
    const suffix=result==='pass'?' 통과':result==='fail'?' 실패':'';
    button.setAttribute('aria-label',`${i+1}번 케이스${suffix}`);
    button.title=`${i+1}번 케이스${suffix}`;
    button.setAttribute('aria-pressed',String(i===caseIndex));
    button.dataset.result=result;
    button.textContent=result==='pass'?'✓':result==='fail'?'×':String(i+1);
    button.disabled=running;
  });
}
function clearPendingReplay(){pendingReplay=null;$('#run-continue').hidden=true}
function resetWorld(index=caseIndex){
  clearPendingReplay();
  caseIndex=index;
  const spec=lv.maps[index];
  view=new View(spec);F('reset',spec);updHud();caseUI();
  const names=Object.keys(spec.portals).sort().map(key=>'portal_'+key);
  const guide=$('#portal-guide');
  guide.hidden=!names.length;
  if(names.length){
    $('#portal-names').textContent='보드에 표시된 이름을 코드에 써요. '+names.join(', ');
    $('#portal-off').textContent=names[0]+'.is_active = False';
    $('#portal-on').textContent=names[0]+'.is_active = True';
  }
  requestAnimationFrame(updateGuideMore);
}
function showCaseFailure(message){
  if(lv.maps.length<2)return;
  const status=$('#case-failure');
  status.textContent=`${caseIndex+1}번 케이스 실패: ${tx(message)}`;
  status.hidden=false;
}
let pyRun=null,pyReplay=null,pyEditor=null;
async function initPy(){
  try{
    const pd=await loadPyodide({indexURL:'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/'});
    pd.runPython(await (await fetch('py/puzzle.py',{cache:'no-cache'})).text());
    pyRun=pd.globals.get('run_json');pyReplay=pd.globals.get('replay_json');pyEditor=pd.globals.get('editor_info_json');
    const gates=pd.globals.get('editor_gates_json');
    completionGates=JSON.parse(gates());
    gates.destroy();
    edUpdate();
    showCompletion();
  }catch(e){console.error(e);toast('Python 실행기를 불러오지 못했어요. 인터넷 연결을 확인해 주세요','bad')}
}
/* 기록 하나를 재생한다. 화면은 규칙을 모르고 기록대로만 움직여요 */
async function playRec(r,quick){
  hlLine(r.ln);
  if(r.t=='print'){outLine(r.s);return}
  const a=r.a||0;
  if(r.t=='bump'||((r.t=='gem'||r.t=='sw')&&!r.ok)){
    if(!quick){
      if(r.t=='bump')await F('bump',r.d,a);
      else await F('miss',a);
    }
    return;
  }
  if(r.t=='move'){await F('move',r.from,r.to,a);if(r.tele)await F('tele',r.to,r.tele,a)}
  else if(r.t=='turn')await F('turn',-r.s,a);
  else if(r.t=='gem')await F('collect',r.at,a);
  else if(r.t=='sw')await F('toggle',r.at,r.on);
  else if(r.t=='portal')await F('portal',r.k,r.on);
  else if(r.t=='lock')await F('lock',r.plats);
  else if(r.t=='place')await F('place',r);
  else if(r.t=='state')return;
  else if(r.t=='file'){outLine(`${r.name} 파일에 저장했어요: ${r.s}`);return}                                // 상태 기록은 퍼즐 화면에서 쓰지 않아요
  view.apply(r);
  if(r.t=='spawn')await F('spawn',r,view);
  updHud();
}
async function replay(res,checkpoint){
  // 같은 줄의 기록을 한 묶음으로 보고, 같은 종류가 또 나오면 반복의 다음 차례로 봐요
  // ponytail: 한 줄에 같은 동작이 여러 번 나오는 경우(예: move(); move())는 따로 나뉘어요
  let g=null;
  const nums=new Map;  // 칸마다 실패 번호를 쌓아요
  async function showFailure(number,output){
    const failure=res.failures[number-1],k=String(failure.at);
    const list=[...(nums.get(k)||[]),number];nums.set(k,list);
    markFail(failure.ln);
    const message=`#${number}  ${failure.ln}번째 줄: ${failure.msg}`;
    if(output)output.textContent=message;
    else outLine(message,true);
    await F('failmark',failure.at,number===1,list);
  }
  if(checkpoint)await showFailure(1,checkpoint.output);
  for(let i=checkpoint?.next??0;i<res.actions.length;i++){
    const r=res.actions[i];
    if(ctl.abort)throw new Stop();
    if(r.t!='state'){
      if(g&&(r.ln!=g.ln||g.ts.has(r.t))){await boundary(g.ln);g=null}
      if(!g)g={ln:r.ln,ts:new Set};g.ts.add(r.t);
    }
    // try 안에서 처리한 실패는 번호 없이 재생하고, 기록된 실패는 4번째부터 연출을 줄여요.
    const number=r.failure;
    await playRec(r,number>3);
    if(ctl.abort)throw new Stop();
    if(number===1)return i+1;
    if(number)await showFailure(number);
  }
  if(g)await boundary(g.ln);
  if(res.error)throw Object.assign(new Fail(res.error.msg),{ln:res.error.line});
}
/* 실패한 줄: 줄과 줄 번호를 붉게 표시해요 (다음 실행이나 코드를 고칠 때까지) */
function markFail(ln){const el=$(`.cl[data-id="L${ln}"]`),g=$('#gut').children[ln-1];el&&el.classList.add('fail');g&&g.classList.add('fail')}
function outClear(){$$('.cl.err,.cl.fail,#gut .fail').forEach(e=>e.classList.remove('err','fail'));const o=$('#out');o.innerHTML='';o.hidden=true}
function outLine(s,bad){const o=$('#out'),d=document.createElement('div');d.textContent=s;if(bad)d.className='e';o.appendChild(d);o.hidden=false;o.scrollTop=1e6;return d}
function startRunRecord(code, selectedCase) {
  const version = document.querySelector('meta[name="learn-python-source"]')?.content;
  if (stagePreview || !embeddedInLearn || !version || !code.trim()) return null;
  const attempt = {
    id: crypto.randomUUID(),
    lesson_id: lv.id,
    source_revision: version,
    code,
    case_index: selectedCase,
  };
  postRunRecord(attempt);
  return attempt;
}

function postRunRecord(attempt) {
  parent.postMessage({type: 'learn-python-quest-run', attempt}, location.origin);
}

function finishRunRecord(attempt, result) {
  if (!attempt || (!result.static && !result.n)) return;
  const selectedCase = attempt.case_index;
  const passed = selectedCase === null ? result.ok :
    result.runs.length > 0 && result.runs[0].done && !result.conditions.length;
  const summarizeError = error => error ? {message: error.msg.slice(0, 1000), line: error.line} : null;
  postRunRecord({
    ...attempt,
    result: {
      passed,
      static_error: summarizeError(result.static),
      conditions: result.conditions.map(message => message.slice(0, 1000)),
      cases: result.runs.map((run, index) => ({
        index: selectedCase ?? index,
        passed: run.done,
        error: summarizeError(run.error),
        goal_message: run.goal_msg?.slice(0, 1000) ?? null,
        action_failure: run.failures?.[0]?.msg.slice(0, 1000) ?? null,
      })),
    },
  });
}

async function run(selectedCase=null,resume=null){
  if(running){abortRun();return}
  if(!pyReplay){toast('Python을 불러오는 중이에요. 잠시 후 다시 눌러 주세요','warn');return}
  clearPendingReplay();
  const code=$('#ta').value;
  let res=resume?.res;
  if(resume)$('#case-failure').hidden=true;
  else{
    outClear();
    $('#case-failure').hidden=true;
    const raw=rawOf(lv);
    const attempt = startRunRecord(code, selectedCase);
    res=JSON.parse(selectedCase===null?pyReplay(raw,code):pyReplay(raw,code,selectedCase));
    finishRunRecord(attempt, res);
    if(res.static){codeErr(res.static);return}
    if(!res.n){toast('코드를 먼저 입력해 보세요','warn');return}
    $('#win').hidden=true;caseResults=[];
  }
  ctl={abort:false};ctlReset();running=true;runUI();
  let err=null;
  try{
    for(let i=resume?.runIndex??0;i<res.runs.length;i++){
      const r=res.runs[i],checkpoint=i===resume?.runIndex?resume.checkpoint:null;
      if(!checkpoint){
        resetWorld(selectedCase??i);
        if(i>0)await wait(400);
      }
      if(ctl.abort)throw new Stop();
      const pausedAt=await replay(r,checkpoint);
      if(ctl.abort)throw new Stop();
      if(pausedAt){
        const {msg:message,ln}=r.failures[0];
        markFail(ln);
        const output=outLine(message,true);
        caseResults[caseIndex]='fail';
        if(lv.maps.length>1)showCaseFailure(message);else toast(message,'bad');
        if($('#ta').value===code){
          pendingReplay={res,runIndex:i,checkpoint:{next:pausedAt,output}};
          $('#run-continue').hidden=false;
        }
        return;
      }
      caseResults[caseIndex]=r.done?'pass':'fail';
      caseUI();
      if(!r.done){
        const message=r.goal_msg||'아직 목표를 다 못 채웠어요.';
        outLine(message,true);
        if(lv.maps.length>1)showCaseFailure(message);else toast(message,'warn');
        return;
      }
    }
    if(res.ok)await win();
  }catch(e){
    if(ctl.abort||e instanceof Stop)resetWorld();
    else if(e instanceof Fail){
      caseResults[caseIndex]='fail';codeErr(e,lv.maps.length===1);showCaseFailure(e.message);
    }
    else{err=e;resetWorld()}
  }finally{
    if(!ctl.abort && !pendingReplay && res.conditions.length){
      outLine('아직 충족하지 못한 풀이 조건이 있어요.',true);
      for(const message of res.conditions)outLine(message,true);
    }
    running=false;ctlReset();hl(null);runUI();
  }
  if(err)throw err;
}
async function win(){
  // 여러 탭에서 푼 문제도 같은 완료 목록에 모아요.
  const id=lv.id;
  function record(){
    for(const saved of readSolved())solved.add(saved);
    solved.add(id);
    store.set('bp-solved',JSON.stringify([...solved]));
  }
  if(navigator.locks)await navigator.locks.request('bp-solved',record);
  else record();
  // 도전·보너스 레슨은 건너뛸 수 있어요: 다음 '핵심' 레슨까지 열어요
  let j=li+1;while(j<LEVELS.length&&LEVELS[j].kind!='core')j++;j=Math.min(j,LEVELS.length-1);
  if(li<=unlocked&&j>unlocked){unlocked=j;store.set('bp-unlocked3',unlocked)}
  renderChips();
  if(fx.win)await fx.win();
  const complete=solvedCount(LEVELS)===LEVELS.length;
  const last=li===LEVELS.length-1;
  const end=li===lv.course.to;
  const courseDone=end&&LEVELS.slice(lv.course.from,lv.course.to+1).every(level=>solved.has(level.id));
  $('#w-t').textContent=complete?'Python Quest 완주!':courseDone?`${lv.course.name} 완료!`:'성공!';
  const message=[tx(lv.concept)];
  if(complete)message.push('모든 퍼즐을 풀었어요. 다음 단계에서는 문제를 작은 단계로 나누고, 코드로 결과를 확인해요.');
  else if(last)message.push('아직 풀지 않은 퍼즐을 이어서 풀어 봐요.');
  else if(courseDone)message.push(lv.course.done);
  $('#w-c').textContent=message.join('\n\n');
  $('#w-term').innerHTML=lv.term?`<b>새 용어</b>${esc(lv.term)}`:'';$('#w-term').hidden=!lv.term;
  $('#w-code').innerHTML=col(pyText());
  const hasOutro=window.introsAfter&&introsAfter(lv.id).some(x=>store.get('bp-seen-'+x.key,'')!='1');
  $('#win .board-link').hidden=!complete;
  $('#next').hidden=complete;
  $('#next').textContent=last?'남은 퍼즐 풀기':hasOutro?'정리 보기':end?`${LEVELS[li+1].course.name}으로`:'다음 레슨';$('#win').hidden=false;
}
addEventListener('storage',event=>{
  if(!stagePreview&&event.key==='bp-solved'){solved=readSolved();renderChips()}
});
$('#run').onclick=()=>run();
$('#run-case').onclick=()=>run(caseIndex);
$('#run-continue').onclick=()=>{if(pendingReplay)run(caseIndex,pendingReplay)};
$('#case-options').addEventListener('click',e=>{
  const button=e.target.closest('[data-case-index]');
  if(!button||running||+button.dataset.caseIndex===caseIndex)return;
  outClear();resetWorld(+button.dataset.caseIndex);
});
$('#again').onclick=()=>{$('#win').hidden=true;resetWorld()};
$('#next').onclick=()=>{$('#win').hidden=true;
  const o=window.introsAfter?introsAfter(lv.id).find(x=>store.get('bp-seen-'+x.key,'')!='1'):null;
  if(o&&li<LEVELS.length-1){openExplain(o.key);return}                                              // 유닛의 마지막 퍼즐을 풀었으면 정리 페이지 먼저
  const n=nextLessonIndex(li);load(n);window.maybeIntro&&maybeIntro(LEVELS[n])};   // 새 유닛에 들어가면 소개부터
$('#sol').onclick=()=>{
  if(running)return;
  $('#ta').value=lv.solution;edUpdate();
  setTimeout(run,450);
};
$('#rst').onclick=()=>{if(running)abortRun();else resetWorld()};
$('#pz').onclick=()=>{paused=!paused;ctlUI()};
$('#stp').onclick=()=>{stepMode=!stepMode;if(!stepMode)nextLine();ctlUI()};
$('#nx').onclick=nextLine;$('#auto').onclick=()=>{stepMode=false;nextLine();ctlUI()};
addEventListener('keydown',e=>{
  if(!gate)return;
  if(e.key=='F10'||(!/^(TEXTAREA|INPUT|BUTTON|SELECT)$/.test(e.target.tagName)&&(e.key==' '||e.key=='ArrowRight'))){e.preventDefault();nextLine()}
});
const speedSelect=$('#spd');
spd=Number(speedSelect.value);
speedSelect.onchange=()=>{spd=Number(speedSelect.value)};
$('#sl').addEventListener('click',e=>{
  if(running)return;
  const t=e.target,uh=t.closest('[data-uh]');
  if(uh){const u=uh.dataset.uh;openUnits.has(u)?openUnits.delete(u):openUnits.add(u);renderChips();return}
  const u=t.closest('[data-u]');if(u){openExplain(u.dataset.u);return}
  const b=t.closest('[data-i]');if(b)load(+b.dataset.i)});
$('#sbt').onclick=$('#xv-sbt').onclick=()=>$('#app').classList.toggle('sbhide');
function load(i){
  if(running)return;
  window.leaveExplain&&leaveExplain();
  if(RND&&started&&i!==li){pickRandom();applyTheme(false);toast(`테마: ${TH.name} · ${CHARS[CH].name}`)}
  if(started)codeStore[lv.id]=$('#ta').value;
  li=i;lv=LEVELS[i];
  caseResults=[];
  $('#case-failure').hidden=true;
  $('#case-options').innerHTML=lv.maps.length>1?lv.maps.map((_,index)=>`<button class="gh" type="button" data-case-index="${index}">${index+1}</button>`).join(''):'';
  $('#win').hidden=true;outClear();
  $('#portal-guide').open=false;
  resetWorld(0);runUI();
  setMode();renderChips(true);renderGoal();renderPal();refresh();
  if(embeddedInLearn)parent.postMessage({type:'learn-puzzle-lesson',id:lv.id,initial:!started},location.origin);
}
function skinUI(){
  $('#o-wx').innerHTML=WXOPT.map(([k,n])=>`<button class="opt${k==WX?' on':''}" data-wx="${k}">${n}</button>`).join('');$('#rnd').checked=RND;
  $('#o-theme').innerHTML=Object.entries(THEMES).map(([k,t])=>`<button class="opt${k==themeId?' on':''}" data-th="${k}">${t.name}</button>`).join('');
  $('#o-char').innerHTML=TH.chars.map(k=>[k,CHARS[k]]).map(([k,c])=>`<button class="opt${k==CH?' on':''}" data-ch="${k}">${c.name}</button>`).join('');
}
/* 배경 그림: 두 겹을 번갈아 보여 주며 부드럽게 바뀐다 */
let bgL=[],bgN=0,bgCur='';
function setBgImg(u,pos='center'){
  if(u==bgCur)return;bgCur=u;
  if(!bgL.length)for(let i=0;i<2;i++){const d=document.createElement('div');d.className='bgimg';stage.insertBefore(d,stage.firstChild);bgL.push(d)}
  const a=bgL[bgN^=1],b=bgL[bgN^1];
  a.style.backgroundImage=u?`url(${u})`:'none';a.style.backgroundPosition=pos;a.style.opacity=1;b.style.opacity=0;
}
function applyTheme(re=true){
  if(running)abortRun();
  TH=THEMES[themeId];stage.style.setProperty('--stage',TH.bg);setBgImg(TH.bgimg,TH.bgpos);
  {const ui={...UI0,...(TH.ui||{})};for(const k in ui)document.documentElement.style.setProperty(k,ui[k])}
  fx.theme&&fx.theme();fx.char&&fx.char(CH);fx.weather&&fx.weather(curWx());
  if(re&&view){if(fx.build){fx.build(view.spec);fx.restore(view)}renderGoal();renderPal()}
  skinUI();
}
function saveSkin(){store.set('bp-skin',themeId+','+CH)}
function pickRandom(){const ks=Object.keys(THEMES).filter(k=>k!=themeId);themeId=ks[Math.random()*ks.length|0];const cs=THEMES[themeId].chars;CH=cs[Math.random()*cs.length|0];saveSkin()}
$('#skin').onclick=()=>{$('#skinp').hidden=!$('#skinp').hidden};
$('#skinp').addEventListener('click',e=>{
  const t=e.target.closest('[data-th],[data-ch],[data-wx],#shuf');if(!t)return;
  if(t.id=='shuf')pickRandom();
  else if(t.dataset.wx){WX=t.dataset.wx;store.set('bp-wx',WX)}
  else{if(t.dataset.th){themeId=t.dataset.th;CH=THEMES[themeId].char}else CH=t.dataset.ch;saveSkin()}
  applyTheme();
});
$('#rnd').onchange=e=>{RND=e.target.checked;store.set('bp-rand',RND?'1':'0')};
/* 관리자 모드: 비밀번호를 맞추면 모든 잠금이 풀려요 (화면 안에 들어 있는 간이 비밀번호라 보안용은 아니에요) */
function saveAdm(){store.set('bp-admin',ADMIN?'1':'0')}
function admUI(){$('#adm').classList.toggle('on',ADMIN)}
function tryPw(){
  if($('#pw').value=='1234'){ADMIN=true;saveAdm();$('#admp').hidden=true;renderChips();admUI();toast('관리자 모드: 모든 잠금이 풀렸어요')}
  else{$('#pwmsg').textContent='비밀번호가 맞지 않아요';$('#pw').select()}
}
$('#adm').onclick=()=>{
  if(ADMIN){ADMIN=false;saveAdm();renderChips();admUI();toast('관리자 모드를 껐어요');return}
  const p=$('#admp');p.hidden=!p.hidden;$('#pw').value='';$('#pwmsg').textContent='';if(!p.hidden)$('#pw').focus();
};
$('#pwok').onclick=tryPw;$('#pw').addEventListener('keydown',e=>{if(e.key=='Enter')tryPw()});
/* 점검용: 브라우저 콘솔에서 __bp.checkAll() 로 모든 레슨의 정답을 실행기에 돌려 볼 수 있어요 */
window.__bp={LEVELS,py:()=>pyRun,rawOf,parseBlocks,lines,
  async checkAll(){const bad=[];for(const L of LEVELS){const blocks=L.course.mode=='blocks',code=blocks?lines(parseBlocks(L.solution,L),0,[]).map(l=>l.s).join('\n')+'\n':L.solution;
    const r=JSON.parse(pyRun(rawOf(L),code));if(!r.ok)bad.push(L.id)}return bad}};
const linkedIndex=linkedLesson?LEVELS.findIndex(level=>level.id===linkedLesson):-1;
if(linkedIndex>=0){
  const unit=LEVELS[linkedIndex].unit;
  const first=LEVELS.findIndex(level=>level.unit===unit);
  let end=first+1;
  while(end<LEVELS.length&&LEVELS[end].unit===unit)end++;
  showLinkedLesson=linkedIndex<=U()||linkedIndex<=unitLimit(first,end);
  li=showLinkedLesson?linkedIndex:first;
}
runUI();admUI();applyTheme(false);load(li);started=true;initPy();
if(linkedLesson&&!showLinkedLesson)toast(linkedIndex<0?'이 주소의 레슨을 찾지 못했어요.':'이 레슨은 아직 잠겨 있어요. 이 유닛의 첫 레슨부터 열었어요.');
