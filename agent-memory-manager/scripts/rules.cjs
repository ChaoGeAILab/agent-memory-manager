'use strict';
// The preview and the native service use the same state machine.
const AMM = (() => {
  const ALL='公共', VERSION='amm/1', BOOK='amm-manual/1';
  function check(ok, message='格式不正确'){if(!ok)throw Error(message)}
  function str(s,max=360){
    check(typeof s==='string' && s.trim().length && s.length<=max && !/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(s),'请填写单行文本，最多 '+max+' 个字符');
    return s.trim()
  }
  function field(x){
    check(x && typeof x==='object','无效规则');
    const scope=str(x.scope,24), topic=str(x.topic,32), text=str(x.text), source=str(x.source||text,600);
    check(![scope,topic,text,source].some(v=>/(?:sk-[\w-]{15,}|ghp_\w{12,}|-----BEGIN .*KEY|(?:密码|token|secret|api[_ -]?key|cookie|authorization)\s*[:=]\s*\S+)/i.test(v)),'可能包含密钥或登录信息，请先移除');
    return {scope,topic,text,source}
  }
  const fresh=()=>({format:VERSION,rev:0,seq:0,roles:[],items:[]});
  function validate(s){
    check(s?.format===VERSION && Array.isArray(s.items) && Array.isArray(s.roles) && Number.isSafeInteger(s.rev) && s.rev>=0 && Number.isSafeInteger(s.seq) && s.seq>=0,'不支持的记忆库版本');
    const seen=new Set(), active=new Map();
    for(const r of s.roles)check(str(r,24)===r && r!==ALL && s.roles.indexOf(r)===s.roles.lastIndexOf(r),'岗位列表异常');
    for(const i of s.items){
      const v=field(i);
      check(Object.keys(v).every(k=>i[k]===v[k]) && (i.scope===ALL||s.roles.includes(i.scope)),'岗位或字段异常');
      check(Number.isSafeInteger(i.id) && i.id>0 && i.id<=s.seq && !seen.has(i.id) && ['pending','active','archived'].includes(i.state) && typeof i.at==='string' && !isNaN(Date.parse(i.at)),'记录损坏');
      seen.add(i.id);
      if(i.state==='active'){
        const scopes=active.get(i.topic)||new Set();
        check(!scopes.has(i.scope)&&!scopes.has(ALL)&&!(i.scope===ALL&&scopes.size),'有效规则有冲突');
        scopes.add(i.scope);active.set(i.topic,scopes)
      }
    }
    return s
  }
  function conflicts(s,x){
    return s.items.filter(i=>i.state==='active' && i.topic===x.topic && (x.scope===ALL||i.scope===ALL||i.scope===x.scope))
  }
  const manual=(s,scope)=>{
    check(scope===ALL||s.roles.includes(scope),'没有这个岗位，请先选择已有岗位');
    return s.items.filter(i=>i.state==='active'&&(i.scope===ALL||i.scope===scope)).map(({scope,topic,text})=>({scope,topic,text}))
  };
  function book(s,scope){
    const rules=manual(s,scope);
    check(rules.length,'没有可导出的有效规则');
    return {format:BOOK,scope,rules}
  }
  function unpack(b){
    check(b?.format===BOOK&&Array.isArray(b.rules)&&b.rules.length>0&&b.rules.length<=500,'请选择导出的手册文件（1–500 条），备份文件不能当手册导入');
    const scope=str(b.scope,24);
    return b.rules.map(x=>{
      check(x && (x.scope===ALL||x.scope===scope),'手册混有其他岗位');
      return field({scope:x.scope,topic:x.topic,text:x.text,source:'导入手册 · '+scope})
    })
  }
  function topicOf(t){
    const tags=[
      ['交付频率',/隔天|每两天|每天|每周|每月|每隔|工作日|每日|周[一二三四五六日末]/],
      ['金额单位',/金额|人民币|美元|币种/],['摘要长度',/字以内|字左右|不超过.{0,5}字/],
      ['引用来源',/出处|原文|来源|链接/],['交付格式',/表格|格式|Excel|PDF|Markdown/i],
      ['语言偏好',/中文|英文|英语|日语/],['汇报顺序',/先说|先给|结论|开头/]
    ];
    return tags.find(([,re])=>re.test(t))?.[0]||t.replace(/^(以后|以后都|请|记住|今后|默认|一律|统一|每次|改成|改为|[\s，：、])+/,'').slice(0,15).trim()||'工作要求'
  }
  function extract(raw,scope){
    check(typeof raw==='string' && raw.length<=24000,'单次请选取 24000 字以内的片段');
    let skip=false,rows=[];
    for(let line of raw.split(/\r?\n/)){
      line=line.trim();
      if(/^(助手|助理|AI|Codex|assistant|system|工具|系统)\s*[:：]/i.test(line))skip=true;
      if(/^(用户|我|user)\s*[:：]/i.test(line)){skip=false;line=line.replace(/^[^:：]+[:：]/,'').trim()}
      if(skip)continue;
      for(let part of line.split(/(?:[。！？!?；;]+|[，,](?=今天|明天|临时|这次|以后|今后|本次))/)){
        const t=part.trim();
        if(!t||/这次|这回|本次|今天|明天|临时|仅限|试试|暂时|是否|要不要|能不能|可不可以|[吗呢]$/.test(t))continue;
        if(!/以后|今后|下次|每次|必须|一律|记住|统一|始终|务必|默认|改成|改为|不要再|长期|每[日天周月]|隔天|一直/.test(t))continue;
        rows.push(field({scope,topic:topicOf(t),text:t.replace(/^(?:以后|今后|请记住|记住)[，：\s]*/,'')||t,source:t}))
      }
    }
    check(rows.length,'没发现明确的长期要求。试试「以后报价都用人民币」，或直接手动写一条。');
    return rows
  }
  function change(old,a,now=new Date().toISOString()){
    const s=structuredClone(old);
    check(a.rev===s.rev,'记忆库已变化，请刷新后重试');
    let added=0,skipped=0;
    const role=r=>{if(r!==ALL&&!s.roles.includes(r))s.roles.push(r)};
    switch(a.op){
      case 'role':{
        const r=str(a.name,24);
        check(r!==ALL&&!s.roles.includes(r),'岗位已存在');role(r); break
      }
      case 'draft':case 'import':case 'extract':{
        const rows=a.op==='draft'?a.rows:a.op==='import'?unpack(a.book):extract(a.raw,a.scope);
        check(Array.isArray(rows)&&rows.length>0&&rows.length<=500,'请一次提交 1–500 条规则');
        for(const row of rows){
          const x=field(row);
          if(s.items.some(i=>i.state!=='archived'&&i.scope===x.scope&&i.topic===x.topic&&i.text===x.text)){skipped++;continue}
          role(x.scope);
          s.items.unshift({...x,id:++s.seq,state:'pending',at:now});added++
        }
        if(!added)return {s,added,skipped};
        break
      }
      case 'revise':{
        const item=s.items.find(i=>i.id===a.id&&i.state==='pending');
        check(item,'只能修改待确认的草稿');
        const x=field({scope:a.scope,topic:a.topic,text:a.text,source:item.source});
        role(x.scope);Object.assign(item,x);break
      }
      case 'archive':case 'approve':{
        const item=s.items.find(i=>i.id===a.id);
        check(item&&item.state!=='archived','记录已变化');
        if(a.op==='archive'){item.state='archived';break}
        check(item.state==='pending','请先生成草稿');
        const x=field({...item,topic:a.topic??item.topic,text:a.text??item.text,scope:a.scope??item.scope});
        const clash=conflicts(s,x);
        check(clash.every(i=>i.scope===x.scope),'公共与岗位规则重叠，请先核对适用范围，必要时单独停用旧规则');
        check(!clash.length||clash[0].id===a.replace,'先核对新旧规则，再确认替换');
        if(clash.length)clash[0].state='archived';
        role(x.scope);Object.assign(item,x,{state:'active',at:now});break
      }
      default:throw Error('未知操作')
    }
    s.rev++;return {s:validate(s),added,skipped}
  }
  return {ALL,fresh,validate,conflicts,manual,book,unpack,extract,change,check,field,topicOf}
})();
if(typeof module!=='undefined')module.exports=AMM;
