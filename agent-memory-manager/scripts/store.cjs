'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createHash,randomUUID}=require('node:crypto');
const R=require('./rules.cjs'),{check}=R;
const hash=t=>createHash('sha256').update(t).digest('hex');
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const data=()=>path.resolve(process.env.AMM_HOME||path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'AppData','Local'),'AgentMemoryManager','v1'));
const enc=s=>{const body=JSON.stringify(s);return JSON.stringify({format:'amm-backup/1',sha256:hash(body),body})};
function decode(t){
  const x=JSON.parse(t);
  check(x.format==='amm-backup/1' && typeof x.body==='string' && hash(x.body)===x.sha256,'快照校验失败，请换一份完整备份');
  return R.validate(JSON.parse(x.body))
}
function atomic(file,text){
  const tmp=file+'.'+randomUUID()+'.tmp';
  try{
    fs.writeFileSync(tmp,text,{flag:'wx',flush:true});
    check(read(tmp)===text,'回读校验失败，原文件未覆盖');
    fs.renameSync(tmp,file)
  }finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
}
const validName=/^v\d+-\d{13}-[a-f0-9]{8}\.json$/;
function store(root=data()){
  check(path.isAbsolute(root),'请提供绝对路径');
  const file=path.join(root,'memory.json'), dir=path.join(root,'versions'), cfg=path.join(root,'mirror.json');
  const index=()=>fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>validName.test(f)).map(name=>{
    const [v,t]=name.split('-');return {name,rev:+v.slice(1),at:new Date(+t).toISOString()}
  }).sort((a,b)=>b.rev-a.rev||b.at.localeCompare(a.at)):[];
  function load(){
    if(fs.existsSync(file))return decode(read(file));
    check(!index().length,'主文件缺失，已停止写入。请从 versions 中选一个完好的版本恢复到空库');
    return R.fresh()
  }
  function mirror(){
    if(!fs.existsSync(cfg))return '';
    const dst=JSON.parse(read(cfg)).dir;
    check(typeof dst==='string'&&path.isAbsolute(dst),'备份位置无效');
    return dst
  }
  function lock(fn){
    fs.mkdirSync(root,{recursive:true});
    const name=path.join(root,'writing.lock');
    try{fs.writeFileSync(name,String(process.pid),{flag:'wx'})}catch{throw Error('暂时无法锁定记忆库，请检查权限或另一写入任务')}
    try{return fn()}finally{fs.unlinkSync(name)}
  }
  function copy(s,dst){
    const text=enc(s),name='v'+s.rev+'-'+Date.now()+'-'+randomUUID().slice(0,8)+'.json';
    fs.mkdirSync(dst,{recursive:true});
    const f=path.join(dst,name);atomic(f,text);decode(read(f));return name
  }
  function info(){
    const s=load(), list=index(), target=mirror();
    let mirrorOK=false;
    if(target && list[0] && list[0].rev===s.rev){
      try{mirrorOK=read(path.join(target,list[0].name))===enc(s)}catch{}
    }
    return {s,list,location:root,mirror:target,mirrorOK}
  }
  function version(name){
    check(typeof name==='string' && validName.test(name) && index().some(x=>x.name===name),'版本不存在');
    return decode(read(path.join(dir,name)))
  }
  function commit(a){
    return lock(()=>{
      const old=load();check(a.rev===old.rev,'记忆库已变化，请刷新后重试');
      let result;
      if(a.op==='restore'){
        const next=version(a.name);
        check(a.confirm===hash(enc(next)),'请重新预览版本');
        result={s:{...next,rev:old.rev+1,seq:Math.max(next.seq,old.seq)}}
      }else if(a.op==='snapshot')result={s:old};
      else result=R.change(old,a);
      const {s,added,skipped}=result;
      if(s.rev===old.rev && a.op!=='snapshot')return {...info(),added,skipped};
      // Retain a verified before-image even if a prior post-save failed.
      const prev=index()[0];
      if(old.rev && (!prev||prev.rev!==old.rev||read(path.join(dir,prev.name))!==enc(old)))copy(old,dir);
      const target=mirror();
      atomic(file,enc(s));
      let warning;
      try{
        const name=copy(s,dir);
        if(target){
          check(fs.existsSync(target),'备份目录不可用');
          const to=path.join(target,name);
          atomic(to,enc(s));check(read(to)===enc(s),'副本不一致')
        }
      }catch{warning='工作库已保存，但备份未完成。请检查磁盘和目录，随后点击「立即备份」。'}
      return {...info(),added,skipped,warning}
    })
  }
  function configure(dst){
    lock(()=>{
      load();
      if(dst==='off'){if(fs.existsSync(cfg))fs.unlinkSync(cfg);return}
      check(typeof dst==='string' && path.isAbsolute(dst) && !/^[\\\/]{2}/.test(dst) && fs.statSync(dst).isDirectory(),'请指定已有的本机备份目录');
      const sub=path.join(fs.realpathSync(dst),'AMM-backup');
      check(!sub.toLowerCase().startsWith(root.toLowerCase()+path.sep)&&sub.toLowerCase()!==root.toLowerCase(),'请选择工作库以外的目录');
      fs.mkdirSync(sub,{recursive:true});
      check(!fs.lstatSync(sub).isSymbolicLink(),'备份目录不能是链接');
      atomic(cfg,JSON.stringify({dir:sub}))
    });
    return commit({op:'snapshot',rev:load().rev})
  }
  function recover(p){
    const source=decode(read(p));
    return lock(()=>{
      check(!fs.existsSync(file)&&index().length===0&&!fs.existsSync(cfg),'只允许恢复到全新空库，请指定新的 AMM_HOME');
      atomic(file,enc(source));copy(source,dir);return info()
    })
  }
  function preview(name){
    const s=version(name);return {s,confirm:hash(enc(s))}
  }
  return {info,load,commit,configure,preview,recover,root}
}
module.exports={store,data,enc,decode,hash};
