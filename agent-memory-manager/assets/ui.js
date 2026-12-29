'use strict';
(()=>{
const $=s=>document.querySelector(s),pop=$('#popup'),R=AMM,ALL=R.ALL;
const isDemo=window.AMM_PREVIEW===true;
const key=location.hash.slice(1);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const btn=(a,t,c='',v='')=>'<button type="button" class="'+c+'" data-a="'+a+'" data-v="'+esc(v)+'">'+t+'</button>';
const tag=(v,c='tag')=>'<span class="'+c+'">'+esc(v)+'</span>';
const dt=v=>new Date(v).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const status={pending:'待确认',active:'已生效',archived:'已归档'};
let page=3,filter='pending',role='',q='',selected=0,bookRole=ALL,view,cache,history,clock,busy=false;
function startDemo(){
  cache=R.fresh();history=[];
  const t=Date.now();
  function step(a,mins){
    const at=new Date(t-mins*60000).toISOString();
    cache=R.change(cache,{...a,rev:cache.rev},at).s;
    history.unshift({s:structuredClone(cache),at,name:'demo'+cache.rev,rev:cache.rev})
  }
  const row=(scope,topic,text,source)=>({scope,topic,text,source});
  const initial=[
    row(ALL,'汇报顺序','先给出结论，再补充关键数据。','以后做汇报，开头先告诉我结论，再讲数据。'),
    row('运营','交付频率','每天上午发送一份店铺销售简报。','销售简报以后每天上午发我一份。'),
    row('采购','金额单位','报价以人民币列出，单独标明运费。','以后报价都用人民币，运费分开写。'),
    row('运营','对比周期','计算周增长时，对比上周相同的日期。','记住，每周都要和上周同一天比。')
  ];
  step({op:'draft',rows:initial},2900);
  initial.forEach((x,i)=>step({op:'approve',id:i+1},2800-i*300));
  step({op:'draft',rows:[row(ALL,'引用来源','引用外部数据时，附上来源链接。','以后用外部数据都要附链接。')]},180);
  step({op:'draft',rows:[row('采购','报价有效期','在供应商报价旁标明有效期。','今后帮我比价，把每家的报价有效期也写上。')]},90);
  step({op:'draft',rows:[row('运营','交付频率','每周一上午发送一次店铺销售简报。','以后店铺的销售简报改成每周一上午发，平时就不用每天发了。')]},12)
}
function demo(a){
  if(a.op==='book')return R.book(cache,a.scope);
  if(a.op==='preview')return {s:history.find(i=>i.name===a.name).s,confirm:'demo'};
  let result={};
  if(a.op!=='info'){
    if(a.op==='restore')cache={...structuredClone(history.find(i=>i.name===a.name).s),rev:cache.rev+1,seq:cache.seq};
    else if(a.op!=='snapshot'){result=R.change(cache,a);cache=result.s}
    if(a.op==='snapshot'||cache.rev!==history[0].rev)history.unshift({s:structuredClone(cache),at:new Date().toISOString(),name:'demo'+history.length+'x',rev:cache.rev})
  }
  return {...result,s:cache,list:history.map(({s,...entry})=>entry),location:'仅在本页临时保存，刷新即可重置'}
}
async function api(action){
  const a={rev:view?.s.rev,...action};
  if(isDemo)return demo(a);
  const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-AMM':key},body:JSON.stringify(a)});
  const x=await r.json();if(!r.ok)throw Error(x.error);return x
}
function toast(msg){
  clearTimeout(clock);$('#toast').textContent=msg;$('#toast').hidden=false;
  clock=setTimeout(()=>$('#toast').hidden=true,4300)
}
function dialog(title,body,buttons=''){
  pop.innerHTML='<div class="row"><h2>'+esc(title)+'</h2>'+btn('close','关闭','plain')+'</div>'+body+'<div class="error" role="alert"></div>'+(buttons?'<div class="actions bottom">'+buttons+'</div>':'');
  if(!pop.open)pop.showModal()
}
function art(){
  const dots=Array.from({length:43},(_,i)=>'<circle cx="'+(i*79%550)+'" cy="'+(i*i*31%209)+'" r="'+(i%6===0?1.6:.85)+'" fill="#ddff88" opacity="'+(i%4*.17+.1)+'"/>').join('');
  const layer=(y,i)=>'<g transform="translate(0,'+y+')"><path d="M214 77v9q0 5 7 8l107 45q11 4 22 0l107-45q7-3 7-8v-9" fill="url(#edge)" stroke="#94cd57" stroke-width=".8"/><use href="#slab" fill="url(#face)" stroke="'+(i===2?'#e0ffa4':'#a0dc72')+'" stroke-width="1.4"/><use href="#slab" transform="translate(47,11) scale(.86)" fill="none" stroke="#aee272" stroke-width=".6" opacity=".68"/><path d="M237 94l27 12m7 3 10 4" stroke="#dfff84" stroke-width="2.3" stroke-linecap="round"/></g>';
  return '<svg class="art" viewBox="0 0 560 210" aria-hidden="true"><defs><pattern id="grid" patternUnits="userSpaceOnUse" width="72" height="30"><path fill="none" stroke="#86be96" stroke-width=".55" opacity=".25" d="M0 15 36 0l36 15-36 15z"/></pattern><radialGradient id="a"><stop stop-color="#b1f63f" stop-opacity=".38"/><stop offset="1" stop-color="#88cc69" stop-opacity="0"/></radialGradient><linearGradient id="face" x2="1" y2=".5"><stop stop-color="#88bd77" stop-opacity=".9"/><stop offset=".6" stop-color="#244943" stop-opacity=".9"/><stop offset="1" stop-color="#78a84e" stop-opacity=".8"/></linearGradient><linearGradient id="edge"><stop stop-color="#739856"/><stop offset=".48" stop-color="#112820"/><stop offset=".52" stop-color="#66893f"/><stop offset="1" stop-color="#0f2928"/></linearGradient><path id="slab" d="M221 71l107-44q11-4 22 0l107 44q15 6 0 12l-107 45q-11 4-22 0L221 83q-15-6 0-12Z"/></defs><path fill="url(#grid)" d="M50 0h510v210H50z"/><ellipse fill="url(#a)" cx="332" cy="118" rx="223" ry="108"/><path stroke="#b6e770" opacity=".6" fill="none" d="m86 139 79-33 133 55m245-22-73-30-94 40m-245 32 121-50M468 63l74-31"/><g fill="#cbff65"><circle cx="86" cy="139" r="3"/><circle cx="543" cy="139" r="3"/><circle cx="131" cy="181" r="3"/></g>'+dots+layer(57,0)+layer(25,1)+layer(-7,2)+'<path fill="#dcff7e" d="m311 69 28-12 28 12-28 12zm0 7 28 12 28-12v4l-28 12-28-12z"/></svg>'
}
function scoped(value,any=false){
  return (any?'<option value="">全部岗位</option>':'')+[ALL,...view.s.roles].map(r=>'<option value="'+esc(r)+'" '+(r===value?'selected':'')+'>'+esc(r===ALL?'公共规则':r)+'</option>').join('')
}
const empty=(title,p,b='')=>'<div class="empty"><h3>'+esc(title)+'</h3><p>'+esc(p)+'</p>'+b+'</div>';
let decision=null, unsavedText='', unsavedScope='';
function home(warning){
  const s=view.s, waiting=s.items.filter(i=>i.state==='pending');
  const x=waiting.find(i=>i.id===selected)||waiting[0];
  selected=x?.id||0;
  const all=s.items.filter(i=>i.state==='active');
  const label=r=>r===ALL?'所有岗位':'只给「'+esc(r)+'」用';
  const line=(head,body,cl='')=>'<div class="remember '+cl+'"><small>'+head+'</small><div>'+esc(body)+'</div></div>';
  const ask=(title,detail,body)=>'<section class="focus"><div class="intro">'+art()+'<h1>'+title+'</h1><p>'+detail+'</p></div><div class="question">'+body+'</div></section>';
  const openList=btn('list','查看全部记录 →','plain');
  const secondary='<div class="row extras"><small>想查之前说过的话，或改一条已经记住的要求？</small>'+openList+'</div>';
  let content;
  if(decision){
    const {scope,topic,kept}=decision;
    const now=R.manual(s,scope).find(i=>i.topic===topic);
    const text=now?line('下次让 Codex 读手册时，它能看到',now.text,'yes'):'<p>这条要求没有写进手册。想再看看，可以在「全部记录」里找到。</p>';
    const command='请用 $agent-memory-manager 读取「'+scope+'」手册，再按里面的要求工作。';
    const detail=now?'<div class="nextUse"><h3>换个新对话，怎么让它接着用？</h3><p>在装好记忆管家的 Codex 里，发这句话就行。</p><div class="prompt"><span id="example">'+esc(command)+'</span>'+btn('copy','复制指令')+'</div></div>':'';
    content=ask(kept?(now?'已保留原来的要求':'这条不记了'):'已记进「'+esc(scope)+'」手册',
      isDemo?'这是一次模拟，没改你的 Codex，也没设置定时任务。':'这里只保存工作要求，不会替你开通或修改定时任务。',
      text+detail+'<div class="row finish">'+btn('seeRole','查看这本手册',waiting.length?'':'primary',scope)+(waiting.length?btn('next','看下一条（还剩 '+waiting.length+' 条） →','primary'):btn('next','完成','plain'))+'</div>')
  }else if(x){
    const old=R.conflicts(s,x),mixed=old.some(i=>i.scope!==x.scope);
    const sample=isDemo&&x.id===7&&x.scope==='运营'&&x.topic==='交付频率'&&x.text==='每周一上午发送一次店铺销售简报。'&&old.length===1&&old[0].id===2;
    const headline=sample?'销售简报，以后多久发一次？':mixed?'这两条要求会互相影响':old.length?'「'+esc(x.topic)+'」要改吗？':'这条要求，以后都要记住吗？';
    const desc=sample?'这是一个例子。选「改成每周一发」，看看手册里会留下哪句话。':old.length?'选好后，以后只有你选的那条会出现在手册里。':'点「记住这条」才会保存到手册。只用这一次的要求，选「不记这条」。';
    const source='<div class="words"><div class="row"><small>'+(x.source.startsWith('导入手册')?'这条来自':isDemo&&x.id<=7?'假设你对 Codex 说':'当时的原话')+'</small>'+tag(labelText(x.scope))+'</div><p>'+esc(x.source)+'</p></div>';
    const prior=old.map(i=>line('以前的要求'+(mixed?' · '+esc(i.scope):''),i.text)).join('');
    const compare='<div class="compare '+(old.length?'pair':'')+'">'+prior+line(old.length?'这次的新要求':'准备记住的内容',x.text,'yes')+'</div>';
    const explain=mixed?'<p class="error">有一条适用于所有岗位。请修改这条的名称或适用范围，避免覆盖其他岗位的要求。</p>':'';
    const choose=old.length===1&&!mixed?'<div class="twoways">'+btn('leave',sample?'还是每天发':'按原来的做')+btn('take',sample?'改成每周一发':'用新要求','primary')+'</div>':'<div class="actions choose">'+(mixed?btn('edit','修改这条要求','primary'):btn('take',sample?'改成每周一发':old.length?'用新要求':'记住这条','primary'))+btn('leave',sample?'还是每天发':old.length?'按原来的做':'不记这条')+(!mixed?btn('edit','修改','plain') :'')+'</div>';
    content=ask(headline,desc,source+compare+explain+choose+'<div class="row guideFoot"><small>'+(sample?'这里只记住要求，不会真的发简报。':label(x.scope)+' · 确认后才会写进手册')+'</small><div class="actions">'+(old.length===1&&!mixed?btn('edit','修改','plain'):'')+(waiting.length>1?btn('later','先看别的（另有 '+(waiting.length-1)+' 条）','plain'):'')+'</div></div>')
  }else if(!all.length){
    content=ask('你想让 AI 记住什么？','把常说的要求存下来，换个对话也能接着用。',
      '<label class="first">写一句你平时会对 AI 说的话<textarea id="one" maxlength="360" placeholder="比如，以后做汇报，先说结论，再摆数据。"></textarea></label><label>给谁用？<select id="oneScope">'+scoped(ALL).replace('公共规则','所有岗位')+'</select></label><div class="row finish">'+btn('first','下一步，看看会记住什么 →','primary')+btn('role','＋ 新建岗位','plain')+'</div>')
  }else{
    content=ask('已记住 '+all.length+' 条工作要求','目前没有需要你确认的内容。',
      '<h3>想让 Codex 在新对话里用上这些要求？</h3><p class="hint">选一个岗位，查看它能读到的内容，复制手册下方的指令发给 Codex。</p><div class="actions finish">'+[ALL,...s.roles].map(r=>btn('seeRole',esc(r===ALL?'公共要求':r+'手册'),'',r)).join('')+'</div>')
  }
  return '<div class="simple">'+warning+content+secondary+'</div>'
}
function labelText(scope){return scope===ALL?'所有岗位':'仅限'+scope+'岗位'}
async function decide(x,keep){
  const queue=view.s.items.filter(i=>i.state==='pending');
  const upcoming=queue[(queue.findIndex(i=>i.id===x.id)+1)%queue.length];
  const next=await api(keep?{op:'archive',id:x.id}:{op:'approve',id:x.id,replace:R.conflicts(view.s,x)[0]?.id});
  view=next;decision={scope:x.scope,topic:x.topic,kept:keep};bookRole=x.scope;selected=upcoming.id;draw()
}
const modules=[
  [4,'提炼记忆','贴几句你说过的话，找出长期要求。'],
  [3,'确认与纠错','确认哪些要求要记住，改过的听哪条。'],
  [1,'岗位手册','选一个岗位，看它能读到哪些要求。'],
  [2,'备份与恢复','改错了，选一个以前的版本恢复。'],
  [5,'记忆迁移','换电脑或账号，把工作要求带过去。']
];
function menu(active){
  return modules.map(([id,title,note],n)=>'<button type="button" data-a="nav" data-v="'+id+'" aria-label="'+title+'" aria-describedby="note'+id+'"'+(active===id?' class="selected" aria-current="page"':'')+'><strong><i>0'+(n+1)+'</i>'+title+'</strong><small id="note'+id+'">'+note+'</small></button>').join('')
}
function collect(){
  return '<section class="panel intake"><div class="row"><h2>从你说过的话里整理要求</h2>'+btn('sample','填入示例')+'</div><p class="hint">贴几句你对 AI 说过的话。这里会按关键词挑出长期要求，等你确认后才记住。</p><label>你说过的话<textarea id="raw" maxlength="24000" placeholder="比如，以后帮我写报告，开头先说结论。今天这份先不用写。">'+esc(unsavedText)+'</textarea></label><small>只贴自己的话，去掉密码和私人信息。</small>'+formScope(unsavedScope||bookRole).replace('id="scope"','id="intakeScope"')+'<div class="actions finish">'+btn('extract','提炼成草稿','primary')+btn('manual','手动添加')+'</div><p class="hint">草稿就是还没确认的要求。下一页可以改，也可以不记。</p></section><section class="panel group intake"><h3>对话太长，不想自己复制？</h3><p class="hint">安装后，在原来的 Codex 对话里发一条指令，让它结合上下文整理。</p>'+btn('guide','怎么让 Codex 帮我整理？')+'</section>'
}
function transfer(){
  return '<div class="cards transport"><section class="panel"><small class="lime">第一步 · 原电脑</small><h2>把手册存成文件</h2><p>先选岗位，再点「导出手册」。把下载的文件带到新电脑。</p><label>要带走哪本手册？<select id="exportRole">'+scoped(bookRole)+'</select></label><p class="hint">'+(bookRole===ALL?'只导出所有岗位共用的要求。':'包含这个岗位的专用要求和公共要求。')+'共 '+R.manual(view.s,bookRole).length+' 条。</p>'+(R.manual(view.s,bookRole).length?btn('save','导出手册 ↓','primary'):btn('nav','先去确认要求','',3))+'</section><section class="panel"><small class="lime">第二步 · 新电脑或新账号</small><h2>把文件里的要求加进来</h2><p>装好记忆管家，点「导入手册」，选择刚才下载的 JSON 文件。</p><p class="hint">先预览，再逐条确认。没确认的内容不会写入手册。</p>'+btn('load','导入手册')+'</section></div><p class="hint">这里只搬走已确认的工作要求。聊天原文、项目文件、账号登录和定时任务都不会跟着搬走。</p>'
}
function draw(){
  const {s,list,warning,mirror,mirrorOK}=view;
  if(!s.roles.includes(bookRole))bookRole=ALL;
  if(!s.roles.includes(role)&&role!==ALL)role='';
  $('#nav').innerHTML=menu(page===0?3:page);
  $('#mode').innerHTML=isDemo?tag('体验版')+btn('reset','重置示例','plain'):tag('本机运行','dot')+btn('refresh','刷新','plain');
  $('#info').innerHTML=isDemo?'示例数据 · 不连接本机记忆库':('版本 '+s.rev+'  ·  '+(list[0]?.rev===s.rev?'已保存本地版本':'暂无当前版本备份'));
  if(page===3){
    $('#app').innerHTML=home(warning||mirror&&!mirrorOK?'<p class="error">'+esc(warning||'外部备份未确认，请检查目录。')+'</p>':'');return
  }
  if(page===4||page===5){
    $('#app').innerHTML=(warning||mirror&&!mirrorOK?'<p class="error">'+esc(warning||'外部备份未确认，请检查目录。')+'</p>':'')+(page===4?collect():transfer());return
  }
  const title=['全部记录','各岗位记住了什么？','备份与恢复'][page];
  const desc=['搜一句原话，看看它后来有没有被采用。','手册就是给 AI 的工作要求清单。每本都包含公共要求和这个岗位自己的要求。','每次改动都会自动存一份。想额外留一份当前记录，点「立即备份」。'][page];
  const call=[btn('new','＋ 从原话里添加','primary')+btn('manual','手动添加'),btn('role','＋  新建岗位','primary')+btn('load','导入手册'),btn('snapshot','立即备份','primary')][page];
  $('#app').innerHTML='<section class="hero">'+art()+'<h1>'+esc(title)+'</h1><p>'+desc+'</p><div class="actions">'+call+'</div></section>'+
  (warning||mirror&&!mirrorOK?'<p class="error">'+esc(warning||'外部备份未确认，请检查目录。')+'</p>':'')+
  (page===0?'<div class="row"><div class="filters">'+Object.entries(status).map(([k,t])=>btn('filter',t+'<b>'+s.items.filter(i=>i.state===k).length+'</b><small>'+({pending:'还没写进手册',active:'现在用的要求',archived:'留着查，不再用'})[k]+'</small>',k===filter?'selected':'',k)).join('')+'</div><div class="search"><input id="q" aria-label="搜索" placeholder="搜索原话或规则" value="'+esc(q)+'"><select id="role" aria-label="筛选岗位">'+scoped(role,true)+'</select></div></div><div id="list"></div>':page===1?books():vault());
  if(page===0)entries()
}
function entries(){
  const found=view.s.items.filter(i=>i.state===filter&&(!role||i.scope===role)&&[i.topic,i.source,i.scope,i.text].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
  const x=found.find(i=>i.id===selected)||found[0];
  if(!x){
    $('#list').innerHTML='<div class="panel group">'+(q||role?empty('没有符合条件的记忆','试试换个关键词或岗位。',btn('clear','清空筛选')):filter==='pending'?empty('暂时没有待确认的规则','粘贴用户原话，或者在 Codex 里请记忆管家整理本次对话。',btn('new','试着提炼一条','primary')):empty('暂无记录','确认或归档后，记忆会在这里出现。'))+'</div>';return
  }
  const pos=$('.pane')?.scrollTop||0;
  selected=x.id;
  const clash=i=>filter==='pending'?R.conflicts(view.s,i):[],before=clash(x);
  const mismatch=before.some(i=>i.scope!==x.scope);
  const left=found.map(i=>btn('select','<div class="row"><strong>'+esc(i.topic)+'</strong>'+(clash(i).length?tag('新旧对照','warn'):'')+'</div><div class="summary">'+esc(i.text)+'</div><div class="row"><small>'+esc(i.scope)+'</small><small>'+dt(i.at)+'</small></div>','item '+(i===x?'picked':''),i.id)).join('');
  const btns=filter==='pending'?btn('edit','修改草稿')+btn('archive',before.length?'保留旧规则':'忽略','plain')+(mismatch?'':btn('approve',before.length?'确认替换':'确认写入','primary')):filter==='active'?btn('edit','提出修改')+btn('archive','停用规则','plain'):btn('edit','重新起草');
  $('#list').innerHTML='<div class="split"><div class="pane">'+left+'</div><article class="panel"><div class="row"><h2>'+esc(x.topic)+'</h2>'+tag(x.scope===ALL?'公共 · 全部岗位':x.scope+' · 专用')+'</div><div class="group"><div class="caption">'+(x.source.startsWith('导入手册')?'来源':'原始记录')+'　·　'+dt(x.at)+'</div><div class="quote">'+esc(x.source)+'</div></div>'+
    before.map(i=>'<div class="group rule old"><div class="caption">当前规则　·　'+esc(i.scope)+'</div>'+esc(i.text)+'</div>').join('')+
    '<div class="group rule"><div class="caption">'+(filter==='pending'?'建议写入':status[filter])+'</div>'+esc(x.text)+'</div>'+
    (mismatch?'<p class="error">公共规则与专用规则重叠，请修改草稿主题或适用范围，不会自动覆盖。</p>':'')+
    '<div class="row bottom"><small>'+(filter==='pending'?'确认前不会生效':status[filter])+'</small><div class="actions">'+btns+'</div></div></article></div>';
  $('.pane').scrollTop=pos
}
function books(){
  const rules=R.manual(view.s,bookRole);
  return '<div class="split"><div class="pane"><div class="roleHint">岗位就是 AI 分工，例如运营、采购。点下面的名字换一本手册。</div>'+[ALL,...view.s.roles].map(r=>btn('book','<div class="row"><strong>'+esc(r===ALL?'公共规则':r)+'</strong><small>'+R.manual(view.s,r).length+' 条</small></div>','item '+(bookRole===r?'picked':''),r)).join('')+'</div>'+
    '<section class="panel"><div class="row"><h2>'+esc(bookRole)+'手册</h2>'+(rules.length?btn('save','导出手册 ↓'):'')+'</div><p class="hint">'+(bookRole===ALL?'这里的要求会出现在每个岗位的手册里。':'标有「公共」的要求大家共用，其他要求只给这个岗位。')+(rules.length?'导出后会得到一份可带走的文件。':'')+'</p><div class="book">'+
    (rules.length?rules.map(i=>'<div class="listrow"><div class="row"><h3>'+esc(i.topic)+'</h3>'+tag(i.scope)+'</div><p>'+esc(i.text)+'</p></div>').join(''):empty('这本手册还是空的','确认草稿后才能在这里查看。',btn('new','提炼记忆')))+'</div><div class="bottom"><div class="caption">开新对话时，复制下面这句话发给 Codex，让它先看这本手册</div><code>请用 $agent-memory-manager 读取「'+esc(bookRole)+'」手册，按其中的有效规则开始本次工作。</code></div></section></div>'
}
function vault(){
  const {list,location,mirror,mirrorOK,s}=view;
  return '<div class="cards"><section class="panel"><h3>自动保存　'+tag(isDemo?'本次体验':mirror&&mirrorOK?'副本已验证':'本机版本')+'</h3><p>每个版本都保留了当时的要求、草稿和修改记录。</p><small>'+esc(location)+'</small><br><small>'+esc(isDemo?'演示不会写入磁盘。':mirror?'额外副本 · '+mirror:'未配置第二份备份。同盘版本无法防止整块硬盘损坏。')+'</small></section>'+
    '<section class="panel"><h3>硬盘坏了，记忆还在吗？</h3><p>如果只存在同一块硬盘上，硬盘坏了，备份也可能丢失。</p><small>请另选一块物理硬盘存副本。两个盘符可能仍在同一块硬盘上。</small><div class="group">'+btn('help','如何备份到另一块硬盘？')+'</div></section></div>'+
    '<section class="panel"><div class="row"><h2>历史版本</h2><small>共 '+list.length+' 份　·　当前 v'+s.rev+'</small></div><p class="hint">按时间选一份，点「查看版本」先看差别。确认恢复后，所有岗位的记忆都会回到当时，电脑里的其他文件不受影响。</p><div class="book">'+(list.length?list.map(x=>'<div class="row listrow"><h3>v'+x.rev+'　<small>'+new Date(x.at).toLocaleString('zh-CN',{hour12:false})+'</small></h3>'+btn('preview','查看版本','',x.name)+'</div>').join(''):empty('暂无历史版本','每次修改都会自动保存。'))+'</div></section>'
}
function formScope(scope){
  return '<label>这条要求给谁用？<select id="scope">'+scoped(scope)+'</select></label><small>选「公共规则」，所有岗位都能用。只给一个岗位用，就选它的名字。没有这个岗位？去「岗位手册」新建。</small>'
}
const current=()=>view.s.items.find(i=>i.id===selected);
function edit(x){
  dialog(x?'调整工作要求':'添加一条记忆',formScope(x?.scope||role||bookRole)+'<label>给要求起个名字 · 同名时会对照新旧内容<input id="topic" placeholder="例如：交付频率" maxlength="32" value="'+esc(x?.topic)+'"></label><label>规则内容<textarea maxlength="360" id="rule" placeholder="例如：每周一给我一份简报。">'+esc(x?.text)+'</textarea></label>',btn(x?'update':'add','保存为草稿','primary'))
}
function pending(){page=3;decision=null;filter='pending';selected=0;role='';q=''}
async function mutate(a,msg,reset=false){
  view=await api(a);
  if(reset)pending();
  if(pop.open)pop.close();
  draw();toast(view.warning||(view.added!=null&&['import','draft','extract'].includes(a.op)?'新增 '+view.added+' 条待确认，跳过 '+view.skipped+' 条重复项':msg))
}
let restore,imported;
function showImport(b){
  const rows=R.unpack(b);imported=b;
  dialog('导入前核对','<p class="hint">共 '+rows.length+' 条，将先存为草稿。请检查是否有授权、执行命令等不合适的内容。</p><div class="book">'+rows.map(i=>'<div class="listrow">'+tag(i.scope)+'　'+esc(i.topic)+'<p>'+esc(i.text)+'</p></div>').join('')+'</div>',btn('doImport','导入为草稿','primary'))
}
async function handle(a,v){
  const x=current();
  switch(a){
    case 'close':pop.close();return;
    case 'list':page=0;filter=view.s.items.some(i=>i.state==='active')?'active':view.s.items.some(i=>i.state==='pending')?'pending':'archived';q='';role='';selected=0;decision=null;break;
    case 'first':{
      const text=$('#one').value.trim();R.check(text,'请先写一句希望 AI 记住的要求');
      return mutate({op:'draft',rows:[{scope:$('#oneScope').value,text,topic:R.topicOf(text)}]},'',true)
    }
    case 'later':{
      const rows=view.s.items.filter(i=>i.state==='pending');
      selected=rows[(rows.findIndex(i=>i.id===selected)+1)%rows.length].id;break
    }
    case 'seeRole':bookRole=v;page=1;decision=null;break;
    case 'leave':return decide(x,true);
    case 'take':return decide(x,false);
    case 'next':decision=null;break;
    case 'refresh':decision=null;view=await api({op:'info'});break;
    case 'reset':unsavedText='';unsavedScope='';startDemo();pending();bookRole=ALL;view=await api({op:'info'});break;
    case 'nav':
      if(page===4&&$('#raw')){unsavedText=$('#raw').value;unsavedScope=$('#intakeScope').value}
      decision=null;page=Number(v);selected=0;$('#toast').hidden=true;break;
    case 'filter':filter=v;selected=0;break;
    case 'clear':q='';role='';break;
    case 'select':selected=+v;entries();return;
    case 'guide':return dialog('让 Codex 整理当前对话','<p class="hint">'+(isDemo?'此页只供试用。安装 Skill 后，':'')+'在需要整理的那条 Codex 对话里发送下面这句话，把「运营」换成自己的岗位。</p><p class="rule group" id="guideExample">请用 $agent-memory-manager 整理本次对话，把我明确提出的长期要求存成「运营」岗位的草稿，跳过临时安排和隐私信息。</p><p class="hint">整理完成后，在本机管理台点「刷新」，核对原话和规则，再确认写入。下次工作时请它读取对应岗位的手册。</p>',btn('copy','复制指令','primary'));
    case 'copy':{
      const node=pop.open?$('#popup #guideExample'):$('#app #example');try{await navigator.clipboard.writeText(node.textContent);if(pop.open)pop.close();toast('指令已复制')}catch{const range=document.createRange();range.selectNodeContents(node);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);if(pop.open)$('#popup .error').textContent='已选中文字，请按 Ctrl+C 复制。';else toast('已选中文字，请按 Ctrl+C 复制。')}return
    }
    case 'book':bookRole=v;break;
    case 'new':return dialog('从原话提炼记忆','<p class="hint">贴几句你说过的话，不要填密码。先找出长期要求，你确认后才记进手册。</p>'+formScope(page===1?bookRole:role||ALL)+'<label>用户原话<textarea id="raw" maxlength="24000" placeholder="以后报价都用人民币。今天先不用发报告。"></textarea></label>'+btn('sample','填入示例','plain'),btn('extract','提炼成草稿','primary'));
    case 'sample':$('#raw').value='以后给我的摘要控制在 100 字以内。今天不用交。';return;
    case 'extract':await mutate({op:'extract',scope:$('#intakeScope')?.value||$('#scope').value,raw:$('#raw').value},'',true);unsavedText='';unsavedScope='';return;
    case 'manual':if(page===4){bookRole=$('#intakeScope').value;role=''}return edit();
    case 'edit':return edit(x);
    case 'add':case 'update':{
      const r={scope:$('#scope').value,topic:$('#topic').value.trim(),text:$('#rule').value.trim()};
      if(a==='update'&&x.state==='pending')return mutate({op:'revise',id:x.id,...r},'草稿已更新');
      return mutate({op:'draft',rows:[r]},'',true)
    }
    case 'role':return dialog('新建岗位','<p class="hint">给一种工作单独建一本手册。比如给采购写的比价要求，就不会出现在运营的手册里。</p><label>岗位名称<input id="name" maxlength="24" placeholder="例如：运营"></label>',btn('addRole','创建岗位','primary'));
    case 'addRole':{
      const input=$('#one')?.value;const name=$('#name').value.trim();await mutate({op:'role',name},'已新建岗位');bookRole=name;if(page===3&&$('#oneScope')){$('#oneScope').value=name;$('#one').value=input||'';return}break
    }
    case 'archive':return dialog(x.state==='active'?'停用这条规则？':'归档这条草稿？','<p class="group">'+esc(x.text)+'</p><p class="hint">归档后不再进入工作手册，可以在已归档中找回。</p>',btn('doArchive','确认归档','primary'));
    case 'doArchive':return mutate({op:'archive',id:x.id},'已归档');
    case 'approve':return mutate({op:'approve',id:x.id,replace:R.conflicts(view.s,x)[0]?.id},'已写入手册');
    case 'save':{
      const b=await api({op:'book',scope:bookRole});
      const url=URL.createObjectURL(new Blob([JSON.stringify(b,null,2)],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download='AMM-'+bookRole.replace(/[^\p{L}\p{N}-]/gu,'_')+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);toast('已生成手册，只包含生效的规则');return
    }
    case 'load':return dialog('导入手册','<p class="hint">选取本工具导出的 JSON 手册，查看后再决定是否导入。只导入可信文件。</p><input type="file" id="file" accept=".json">',btn('parse','预览内容','primary'));
    case 'parse':{
      const f=$('#file').files[0];R.check(f&&f.size<=1400000,'请选取 1.4 MB 以内的手册');
      return showImport(JSON.parse((await f.text()).replace(/^\uFEFF/,'')))
    }
    case 'doImport':return mutate({op:'import',book:imported},'',true);
    case 'snapshot':return mutate({op:'snapshot'},isDemo?'已保存演示版本':'已创建本地版本');
    case 'help':return dialog('防止硬盘损坏','<p class="group">先准备另一块物理硬盘上的文件夹，然后对安装了本技能的 Codex 说</p><p class="rule group">请用记忆管家，把额外备份设到我指定的文件夹，立即备份并确认可以回读。</p><p class="hint">提供你的实际目录。每次保存时会额外写一份，包含原话片段，需妥善保管。磁盘分区不同不一定是两块硬盘。</p>');
    case 'preview':{
      const data=await api({op:'preview',name:v});restore={op:'restore',name:v,confirm:data.confirm};
      const next=data.s.items.filter(i=>i.state==='active'),now=view.s.items.filter(i=>i.state==='active');
      const missing=(aa,bb)=>aa.filter(i=>!bb.some(j=>i.topic===j.topic&&i.scope===j.scope&&i.text===j.text));
      const lines=(title,rows)=>rows.map(i=>'<div class="listrow">'+tag(title,title==='将停用'?'warn':'tag')+'　'+esc(i.scope)+' · '+esc(i.topic)+'<p>'+esc(i.text)+'</p></div>').join('');
      dialog('恢复到 v'+data.s.rev+'？','<p class="hint">恢复整个记忆库，包括岗位、草稿和归档。当前版本会保留，不改变电脑上的项目文件或聊天记录。</p><div class="rule group">生效规则 '+now.length+' → '+next.length+'　·　全部记录 '+view.s.items.length+' → '+data.s.items.length+'</div><div class="book">'+(lines('将停用',missing(now,next))+lines('将恢复',missing(next,now))||'<p class="hint">生效规则没有变化。</p>')+'</div>',btn('doRestore','确认恢复整个版本','primary')+btn('close','取消'));return
    }
    case 'doRestore':return mutate(restore,'已恢复，并保存为新版本',true)
  }
  draw()
}
function error(e){
  const msg=e instanceof SyntaxError?'文件格式错误，请核对手册。':e.message;
  if(pop.open)$('#popup .error').textContent=msg;else toast(msg)
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b||busy)return;
  busy=true;
  try{await handle(b.dataset.a,b.dataset.v)}catch(e){error(e)}finally{busy=false}
});
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;entries()}});
document.addEventListener('change',e=>{if(e.target.id==='exportRole'){bookRole=e.target.value;draw()}else if(e.target.id==='role'){role=e.target.value;entries()}});
if(isDemo)startDemo();
api({op:'info'}).then(x=>{view=x;if(!x.s.items.length)page=4;draw()}).catch(e=>{$('#app').textContent='无法读取记忆库。'+e.message});
})();
