'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {randomBytes}=require('node:crypto');
const R=require('./rules.cjs'),{store}=require('./store.cjs');
const web=path.resolve(__dirname,'../assets');
const assets={'/':['index.html','text/html'],'/style.css':['style.css','text/css'],'/ui.js':['ui.js','text/javascript'],'/rules.js':['../scripts/rules.cjs','text/javascript']};
function dispatch(db,a){
  switch(a.op){
    case 'info':return db.info();
    case 'preview':return db.preview(a.name);
    case 'book':return R.book(db.load(),a.scope);
    default:return db.commit(a)
  }
}
function serve(db=store()){
  const key=randomBytes(24).toString('hex');
  let origin,expiry;
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'self'");
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    function send(code,v,mime='application/json'){
      res.writeHead(code,{'Content-Type':mime+'; charset=utf-8'});
      res.end(typeof v==='string'?v:JSON.stringify(v))
    }
    if(!origin||'http://'+req.headers.host!==origin)return send(403,{error:'Host'});
    if(req.method==='GET'&&Object.hasOwn(assets,req.url)){
      const [filename,type]=assets[req.url];return send(200,fs.readFileSync(path.join(web,filename),'utf8'),type)
    }
    if(req.url!=='/api'||req.method!=='POST')return send(404,{error:'Not found'});
    if(req.headers.origin!==origin||req.headers['x-amm']!==key||req.headers['content-type']!=='application/json')return send(403,{error:'请重新打开启动时提供的本地链接'});
    try{
      const chunks=[];let size=0;
      for await(const b of req){size+=b.length;R.check(size<=2*1024*1024,'一次最多提交 2 MB');chunks.push(b)}
      const a=JSON.parse(Buffer.concat(chunks).toString());
      expiry.refresh();
      send(200,dispatch(db,a))
    }catch(e){send(400,{error:e instanceof SyntaxError?'格式有误，请核对数据':e.message})}
  });
  return new Promise((resolve,reject)=>{
    server.on('error',reject);
    server.listen(0,'127.0.0.1',()=>{
      origin='http://127.0.0.1:'+server.address().port;
      expiry=setTimeout(()=>server.close(),45*60*1000).unref();
      server.on('close',()=>clearTimeout(expiry));
      resolve({server,url:origin+'/#'+key,origin,key})
    })
  })
}
async function run([cmd,arg]){
  const db=store(),output=x=>console.log(JSON.stringify(x,null,2));
  const status=({s,list,location,mirror,mirrorOK,warning,added,skipped})=>({location,revision:s.rev,roles:s.roles,pending:s.items.filter(i=>i.state==='pending').length,active:s.items.filter(i=>i.state==='active').length,snapshots:list.length,mirror,mirrorOK,warning,added,skipped});
  const input=()=>fs.readFileSync(0,'utf8').replace(/^\uFEFF/,'');
  switch(cmd){
    case 'serve':case 'open':{
      db.load();
      const {url}=await serve(db);
      console.log('本机记忆管理台 · 45 分钟无操作后停止，按 Ctrl+C 可提前结束。\n请勿分享本次临时链接\n'+url);
      if(cmd==='open' && process.platform==='win32'){
        const proc=require('node:child_process').spawn(path.join(process.env.SystemRoot,'explorer.exe'),[url],{windowsHide:true,stdio:'ignore'});
        proc.on('error',()=>console.log('请手动打开上面的地址。'));proc.unref()
      }
      break
    }
    case 'status':output(status(db.info()));break;
    case 'read':output(R.manual(db.load(),arg||R.ALL));break;
    case 'topics':output(R.manual(db.load(),arg||R.ALL).map(x=>[x.scope,x.topic]));break;
    case 'export':output(R.book(db.load(),arg||R.ALL));break;
    case 'restore-empty':output(status(db.recover(arg)));break;
    case 'mirror':output(status(db.configure(arg)));break;
    case 'backup':output(status(db.commit({op:'snapshot',rev:db.load().rev})));break;
    case 'draft':case 'extract':case 'import':{
      const rev=db.load().rev;
      const a=cmd==='draft'?{rows:JSON.parse(input())}:cmd==='extract'?{raw:input(),scope:arg||R.ALL}:{book:JSON.parse(input())};
      output(status(db.commit({op:cmd,rev,...a})));break
    }
    default:throw Error('使用 status | serve | open | read [岗位] | topics [岗位] | extract [岗位] | draft | export [岗位] | import | backup | mirror 目录或off | restore-empty 快照文件')
  }
}
if(require.main===module)run(process.argv.slice(2)).catch(e=>{console.error(e instanceof SyntaxError?'无法解析数据，请检查格式或从备份恢复':e.message);process.exitCode=1});
module.exports={serve,dispatch};
