'use strict';
// Distribution contains code only. Never copy a working database or an entire source tree.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const slug='agent-memory-manager';
const files=['LICENSE','SKILL.md','agents/openai.yaml','scripts/memory.cjs','scripts/rules.cjs','scripts/store.cjs','assets/index.html','assets/style.css','assets/ui.js','open.cmd'];
const src=path.join(__dirname,slug);
function check(ok,msg){if(!ok)throw Error(msg)}
function verify(root){
  check(!fs.lstatSync(root).isSymbolicLink(),'不接受链接目录');
  for(const f of files){
    const candidate=path.join(root,f);
    check(fs.lstatSync(candidate).isFile()&&fs.readFileSync(candidate).equals(fs.readFileSync(path.join(src,f))),'文件缺失或与当前发行包不同，未覆盖现有安装 · '+f)
  }
  check(fs.readFileSync(path.join(root,'SKILL.md'),'utf8').includes('name: '+slug),'缺少 Skill 标识');
  for(const f of files.filter(f=>f.endsWith('.js')||f.endsWith('.cjs')))execFileSync(process.execPath,['--check',path.join(root,f)],{windowsHide:true,stdio:'pipe'})
}
function run(op,home=os.homedir(),codexHome=process.env.CODEX_HOME||path.join(home,'.codex')){
  check(process.platform==='win32'&&parseInt(process.versions.node,10)>=22,'需要 Windows 和 Node.js 22 或更高版本');
  check(['--check','--install','--verify'].includes(op),'使用 --check、--install 或 --verify');
  check(path.isAbsolute(codexHome),'CODEX_HOME 应为绝对路径，请先检查。');
  const parent=path.resolve(codexHome,'skills'),dest=path.join(parent,slug);
  const previous=path.resolve(home,'.agents','skills',slug);
  verify(src);
  const exists=fs.existsSync(dest);
  const legacy=previous.toLowerCase()!==dest.toLowerCase()&&fs.existsSync(previous);
  const report={platform:process.platform,node:process.versions.node,destination:dest,exists,previous:legacy?previous:undefined};
  if(op==='--check')return report;
  check(!legacy,'检测到旧位置的同名技能，请检查后再移出搜索目录。未改动已有文件。');
  if(exists)verify(dest);
  if(op==='--verify'){
    check(exists,'尚未安装');
    const r=JSON.parse(execFileSync(process.execPath,[path.join(dest,'scripts/memory.cjs'),'status'],{windowsHide:true,encoding:'utf8'}));
    return {...report,filesVerified:true,library:r.location,revision:r.revision}
  }
  if(!exists){
    fs.mkdirSync(parent,{recursive:true});
    const stage=path.join(parent,'.amm-'+crypto.randomUUID());
    fs.mkdirSync(stage);
    for(const f of files){
      const file=path.join(stage,f);
      fs.mkdirSync(path.dirname(file),{recursive:true});
      fs.copyFileSync(path.join(src,f),file,fs.constants.COPYFILE_EXCL)
    }
    verify(stage);check(!fs.existsSync(dest),'安装冲突，请先检查已有版本');fs.renameSync(stage,dest)
  }
  return {...report,result:exists?'已是相同版本，未修改':'文件已放入技能目录，下一步请验证 Codex 是否识别'}
}
async function main(){
  const op=process.argv[2]||'--check';
  const result=run(op);
  if(op==='--verify'){
    const {detect}=require('./tools/discover.cjs');
    Object.assign(result,await detect(result.destination));
    result.verified=result.filesVerified&&result.recognized===true;
    if(!result.verified)process.exitCode=2
  }
  console.log(JSON.stringify(result,null,2))
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={run,files};
