'use strict';

const editorKeywords=new Set('for in while if elif else def class not and or pass break continue return True False None self try except finally with as raise global'.split(' '));
const editorFunctions=new Set(('move_forward turn_left turn_right collect_gem toggle_switch '+
  'is_on_gem is_blocked is_blocked_left is_blocked_right is_on_closed_switch '+
  'range print len list min max int str float bool open enumerate set dict '+
  'Expert Character Block Stair Gem Switch Portal Coordinate').split(' '));
const emptyCalls=/^(move_forward|turn_left|turn_right|collect_gem|toggle_switch|is_\w+|Expert|Character|Block|Gem|Switch)$/;
const puzzleMethods='move_forward turn_left turn_right collect_gem toggle_switch is_on_gem is_blocked is_blocked_left is_blocked_right is_on_closed_switch turn_lock_up turn_lock_down'.split(' ');
const worldMethods=['place','all_coordinates'];
const editorMethodNames=new Set([...puzzleMethods,...worldMethods]);
const conditions=[...editorFunctions].filter(name=>name.startsWith('is_'));
const completionDictionary=[
  ...[...editorKeywords].filter(name=>name!=='self').map(name=>({name,text:name,gate:name})),
  ...[...editorFunctions].map(name=>({name,text:name+'()',gate:name,call:true,inside:!emptyCalls.test(name)})),
  ...puzzleMethods.map(name=>({name:'helper.'+name,text:'helper.'+name+'()',call:true})),
  ...worldMethods.map(name=>({name:'world.'+name,text:'world.'+name+'()',call:true,inside:name==='place'})),
  ...['world.column_count','world.row_count','NORTH','EAST','SOUTH','WEST',
    ...[...'abcdef'].map(letter=>'portal_'+letter+'.is_active')].map(name=>({name,text:name})),
  ...['if','elif','while'].flatMap(gate=>conditions.flatMap(name=>['','not '].map(not=>{
    const text=gate+' '+not+name+'():';
    return {name:text,text,gate,header:true};
  }))),
];

// 괄호나 문자열이 아직 닫히지 않은 상태에서도 커서가 코드 안에 있는지 알아봐요.
const pythonNonCode=/#.*|'''[\s\S]*?(?:'''|$)|"""[\s\S]*?(?:"""|$)|'(?:\\[\s\S]|[^'\\\n])*(?:'|(?=\n|$))|"(?:\\[\s\S]|[^"\\\n])*(?:"|(?=\n|$))/g;
let completionGates={};
function completionMatch(code,caret){
  const before=code.slice(0,caret);
  for(const match of before.matchAll(pythonNonCode)){
    if(match.index+match[0].length===caret)return null;
  }
  const current=before.slice(before.lastIndexOf('\n')+1);
  const header=current.match(/^\s*((?:if|elif|while)\s+(?:not\s+)?[A-Za-z0-9_]*)$/)?.[1];
  const word=before.match(/[A-Za-z_]\w*(?:\.\w*)*$/)?.[0];
  const prefix=header||word;
  if(!prefix||prefix.length<2)return null;
  const start=caret-prefix.length;
  if(!header&&/[\w.\p{ID_Continue}]/u.test(code[start-1]||''))return null;
  const tail=code.slice(caret),rest=tail.match(/^[\w.]*/)[0];
  return {prefix,start,end:caret+rest.length,header:!!header};
}

function completionsAt(code,caret,tools){
  const match=completionMatch(code,caret);
  if(!match)return [];
  const {prefix,header}=match;
  return completionDictionary.flatMap(item=>{
    if(!!item.header!==header||!item.name.startsWith(prefix))return [];
    if(item.name===prefix&&(!item.call||/^[ \t]*\(/.test(code.slice(match.end))))return [];
    const gate=completionGates[item.gate];
    return [{...item,...match,restricted:!!gate&&!tools.includes(gate)}];
  }).sort((a,b)=>Number(a.restricted)-Number(b.restricted)||a.name.length-b.name.length||a.name.localeCompare(b.name)).slice(0,7);
}

function completionReplacement(code,item){
  const {start,call,inside,header,text}=item;
  let end=item.end,value=text,offset=text.length;
  const tail=code.slice(end);
  if(call&&/^[ \t]*\(/.test(tail)){
    value=item.name;
    offset=value.length;
  }else if(call&&inside){
    offset--;
  }else if(header){
    end+=tail.match(/^(?:\([ \t]*\)?:?|:)/)?.[0].length||0;
  }
  return {code:code.slice(0,start)+value+code.slice(end),caret:start+offset};
}

let completionItems=[],activeCompletion=0,dismissedCompletion=null;

function hideCompletion(){
  $('#completion').hidden=true;
  $('#ta').removeAttribute('aria-activedescendant');
  completionItems=[];
}

function selectCompletion(index){
  activeCompletion=index;
  const menu=$('#completion');
  const options=menu.querySelectorAll('[role="option"]');
  options.forEach((option,i)=>option.setAttribute('aria-selected',String(i===index)));
  const option=options[index];
  const top=option.offsetTop,bottom=top+option.offsetHeight;
  if(top<menu.scrollTop)menu.scrollTop=top;
  if(bottom>menu.scrollTop+menu.clientHeight)menu.scrollTop=bottom-menu.clientHeight;
  $('#ta').setAttribute('aria-activedescendant','completion-'+index);
}

function positionEditorPopup(popup,anchor,editor,gap=0){
  const maxRight=Math.min(editor.right,document.documentElement.clientWidth);
  const left=Math.max(editor.left,Math.min(anchor.left,maxRight-popup.offsetWidth));
  const below=anchor.bottom+gap;
  const top=below+popup.offsetHeight<=window.innerHeight?below:anchor.top-popup.offsetHeight-gap;
  popup.style.left=left+'px';
  popup.style.top=Math.max(0,top)+'px';
}

function positionCompletion(){
  const menu=$('#completion');
  if(menu.hidden)return;
  const editor=$('#ed'),rect=editor.getBoundingClientRect(),ta=$('#ta');
  const before=ta.value.slice(0,ta.selectionStart).split('\n');
  const line=$('#hlp').children[before.length-1];
  if(!line){hideCompletion();return}
  let offset=before.at(-1).length,caret=line.getBoundingClientRect();
  const walker=document.createTreeWalker(line,NodeFilter.SHOW_TEXT);
  for(let node=walker.nextNode();node;node=walker.nextNode()){
    if(offset<=node.length){
      const range=new Range();
      range.setStart(node,offset);
      range.collapse(true);
      caret=range.getBoundingClientRect();
      break;
    }
    offset-=node.length;
  }
  if(caret.bottom<rect.top||caret.top>rect.bottom){hideCompletion();return}
  positionEditorPopup(menu,caret,rect);
}

function hideRestrictionTooltip(){
  $('#restriction-tooltip').hidden=true;
  $('#ta').removeAttribute('aria-describedby');
}

function showRestrictionTooltip(event){
  const {clientX:x,clientY:y}=event;
  const lines=$('#hlp').children;
  const first=lines[0]?.getBoundingClientRect();
  const line=first?.height?lines[Math.floor((y-first.top)/first.height)]:null;
  for(const token of line?.querySelectorAll('.restricted')||[]){
    const anchor=token.getBoundingClientRect();
    if(x<anchor.left||x>anchor.right||y<anchor.top-2||y>anchor.bottom+4)continue;
    const tooltip=$('#restriction-tooltip');
    tooltip.hidden=false;
    $('#ta').setAttribute('aria-describedby',tooltip.id);
    positionEditorPopup(tooltip,anchor,$('#ed').getBoundingClientRect(),5);
    return;
  }
  hideRestrictionTooltip();
}

function showCompletion(){
  const ta=$('#ta'),menu=$('#completion');
  if(running||document.activeElement!==ta||ta.selectionStart!==ta.selectionEnd){hideCompletion();return}
  if(dismissedCompletion?.code===ta.value&&dismissedCompletion.caret===ta.selectionStart)return;
  dismissedCompletion=null;
  completionItems=completionsAt(ta.value,ta.selectionStart,lessonTools(lv));
  if(!completionItems.length){hideCompletion();return}
  menu.replaceChildren();
  let limitedGroup=null;
  completionItems.forEach((item,index)=>{
    if(item.restricted&&!limitedGroup){
      limitedGroup=document.createElement('div');
      limitedGroup.className='completion-limited';
      limitedGroup.setAttribute('role','group');
      limitedGroup.setAttribute('aria-labelledby','completion-limited-label');
      const label=document.createElement('small');
      label.id='completion-limited-label';
      label.textContent='이 레슨에서 사용할 수 없는 코드';
      limitedGroup.append(label);
      menu.append(limitedGroup);
    }
    const option=document.createElement('div');
    option.id='completion-'+index;
    option.dataset.completion=index;
    option.setAttribute('role','option');
    const code=document.createElement('code');
    if(item.restricted)code.textContent=item.text;
    else code.innerHTML=colLine(item.text);
    option.append(code);
    (item.restricted?limitedGroup:menu).append(option);
  });
  menu.hidden=false;
  selectCompletion(0);
  positionCompletion();
}

function acceptCompletion(index){
  const item=completionItems[index];
  if(!item)return;
  const ta=$('#ta'),replacement=completionReplacement(ta.value,item);
  setTa(replacement.code,replacement.caret);
  ta.focus();
}

function completionKey(event){
  if(!completionItems.length||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return false;
  if(event.key==='Escape'){
    dismissedCompletion={code:event.target.value,caret:event.target.selectionStart};
    hideCompletion();
    return true;
  }
  if(event.key==='Tab'||event.key==='Enter'){
    acceptCompletion(activeCompletion);
    return true;
  }
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    selectCompletion((activeCompletion+(event.key==='ArrowDown'?1:-1)+completionItems.length)%completionItems.length);
    return true;
  }
  return false;
}

function bindCompletion(){
  const ta=$('#ta'),menu=$('#completion'),editor=$('#ed');
  ta.setAttribute('aria-autocomplete','list');
  ta.setAttribute('aria-controls','completion');
  ta.addEventListener('blur',hideCompletion);
  ta.addEventListener('click',showCompletion);
  ta.addEventListener('keyup',event=>{
    if(['ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(event.key)||ta.selectionStart!==ta.selectionEnd)showCompletion();
  });
  ta.addEventListener('compositionend',showCompletion);
  editor.addEventListener('pointermove',showRestrictionTooltip);
  editor.addEventListener('pointerleave',hideRestrictionTooltip);
  const reposition=()=>{hideRestrictionTooltip();positionCompletion()};
  editor.addEventListener('scroll',reposition);
  window.addEventListener('resize',reposition);
  menu.addEventListener('pointerdown',event=>event.preventDefault());
  menu.addEventListener('click',event=>{
    const option=event.target.closest('[data-completion]');
    if(option)acceptCompletion(+option.dataset.completion);
  });
}
