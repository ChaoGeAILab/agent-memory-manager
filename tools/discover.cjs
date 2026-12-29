'use strict';
// Ask Codex for its own skill list. No prompt, login, thread or turn is started.
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),readline=require('node:readline');
function codexPath(){
  const dirs=(process.env.PATH||'').split(path.delimiter).map(d=>d.replace(/^"|"$/g,'')).filter(d=>path.isAbsolute(d));
  const choices=[process.env.CODEX_APP_RUNTIME_CLI_PATH,...dirs.map(d=>path.join(d,'codex.exe'))];
  return choices.find(p=>p&&path.isAbsolute(p)&&path.basename(p).toLowerCase()==='codex.exe'&&fs.statSync(p,{throwIfNoEntry:false})?.isFile())
}
function detect(dest){
  const cli=codexPath();
  if(!cli)return Promise.resolve({recognized:null,note:'找不到 codex.exe，请在目标 Codex 中输入 $agent-memory-manager 核对。'});
  return new Promise(resolve=>{
    const cwd=path.dirname(path.dirname(dest));
    const child=spawn(cli,['app-server','--stdio'],{cwd,stdio:['pipe','pipe','ignore'],windowsHide:true});
    let done=false;
    const finish=(recognized,note)=>{
      if(done)return;
      done=true;clearTimeout(timer);
      child.stdin.end();
      const close=setTimeout(()=>{if(child.exitCode===null)child.kill()},1500);
      close.unref();
      resolve({recognized,note})
    };
    const timer=setTimeout(()=>finish(null,'本机 Codex 未及时返回技能列表。请稍后重新验证。'),20000);
    const failed=()=>finish(null,'本机 Codex 未返回可核对的技能列表，请在目标 Codex 中手动核对。');
    child.on('error',failed);child.stdin.on('error',failed);child.on('close',failed);
    const send=x=>child.stdin.write(JSON.stringify(x)+'\n');
    const key=p=>path.resolve(p).replace(/^\\\\\?\\/,'').toLowerCase();
    readline.createInterface({input:child.stdout}).on('line',line=>{
      if(done)return;
      let res;try{res=JSON.parse(line)}catch{return}
      if(res.error)return failed();
      if(res.id===1){
        send({method:'initialized',params:{}});
        send({method:'skills/list',id:2,params:{cwds:[cwd],forceReload:true}})
      }else if(res.id===2){
        const rows=res.result?.data?.[0]?.skills;
        if(!Array.isArray(rows))return failed();
        const found=rows.filter(i=>i.name==='agent-memory-manager');
        const expected=key(path.join(dest,'SKILL.md'));
        const ok=found.length===1&&found[0].enabled===true&&typeof found[0].path==='string'&&key(found[0].path)===expected;
        finish(ok,ok?'本机 Codex 已列出并启用此目录的记忆管家。':'未识别到唯一且启用的同路径技能。请检查同名副本、禁用状态或 Codex 主目录。')
      }
    });
    send({method:'initialize',id:1,params:{clientInfo:{name:'amm_verify',title:'Memory manager check',version:'0.1.3'},capabilities:{experimentalApi:false}}})
  })
}
module.exports={detect};
