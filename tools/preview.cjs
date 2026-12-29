'use strict';
const fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'../agent-memory-manager',n),'utf8');
const html=read('assets/index.html')
.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('assets/style.css')+'</style>')
.replace('<script src="rules.js"></script>',()=>'<script>window.AMM_PREVIEW=true;\n'+read('scripts/rules.cjs')+'</script>')
.replace('<script src="ui.js"></script>',()=>'<script>'+read('assets/ui.js')+'</script>');
fs.writeFileSync(path.join(__dirname,'../体验记忆管家.html'),html);
