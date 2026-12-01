#!/usr/bin/env node
/* 곡 카드 → 학생 페이지 + 교사용 정답표 조립기 (node용. 브라우저에서는 tools/card-maker.html이 같은 일을 한다)
 *
 *   node engine/build.js cards/moonlight.json                 index.html의 시험 부분을 카드로 바꾸고 dist/teacher-card.js를 만든다
 *   node engine/build.js cards/moonlight.json --check         바꾸지 않고, 지금 index.html의 시험과 같은지만 비교한다
 *   node engine/build.js cards/x.json --out dist/x.html       index.html은 그대로 두고 새 파일로 만든다
 */
'use strict';
const fs=require('fs'), path=require('path');
const E=require('./templates.js');

const args=process.argv.slice(2);
const cardPath=args[0];
const CHECK=args.includes('--check');
const outIdx=args.indexOf('--out'); const OUT=outIdx>=0? args[outIdx+1] : null;
if(!cardPath){ console.error('사용법: node engine/build.js cards/곡.json [--check] [--out 파일]'); process.exit(2); }
const ROOT=path.resolve(__dirname,'..');
const card=JSON.parse(fs.readFileSync(cardPath,'utf8'));
const {student,teacher}=E.buildExam(card);
const cardDir=path.join(ROOT,'cards');

/* 속성 적는 순서와 after 목록 순서는 동작에 영향이 없으므로 맞춰서 비교한다 */
function canon(v,k){
  if(Array.isArray(v)){ const a=v.map(x=>canon(x)); return k==='after'? a.slice().sort() : a; }
  if(v&&typeof v==='object') return Object.fromEntries(Object.keys(v).sort().map(x=>[x,canon(v[x],x)]));
  return v;
}
const same=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
function currentStudent(html){
  const a=html.indexOf('const NK=(function(){'), b=html.indexOf('function hash32',a);
  const body=html.slice(a,b).replace(/src:'data:audio\/[a-z0-9]+;base64,[^']*'/g,"src:''").replace('const NK=(function(){','').replace("'use strict';",'');
  return Function(body+'\nreturn {ITEMS,UNITS,EXAM};')();
}

const htmlPath=path.join(ROOT,'index.html');
let html=fs.readFileSync(htmlPath,'utf8');

if(CHECK){
  const cur=currentStudent(html);
  const strip=it=>{ const c=Object.assign({},it); delete c.sec; return c; };
  const g=student.items.map(strip), c=cur.ITEMS.map(strip);
  let diff=0;
  g.forEach((x,i)=>{ if(!same(x,c[i])){ diff++; console.log('다름:',x.id,'\n  카드:',JSON.stringify(x).slice(0,240),'\n  지금:',JSON.stringify(c[i]||null).slice(0,240)); } });
  if(g.length!==c.length){ diff++; console.log('문항 수가 다름',c.length,'→',g.length); }
  if(!same(cur.UNITS,student.units)){ diff++; console.log('출제 순서 규칙이 다름'); }
  if(cur.EXAM!==student.exam){ diff++; console.log('시험 버전표가 다름',cur.EXAM,'→',student.exam); }
  console.log(diff? `${diff}곳 다름` : `지금 index.html과 같음 (${g.length}문항, 버전표 ${student.exam})`);
  process.exit(diff?1:0);
}

const audio={};
Object.entries(student.sections).forEach(([id,s])=>{ audio[id]={name:path.basename(s.file),b64:fs.readFileSync(path.join(cardDir,s.file)).toString('base64')}; });
const out=E.injectStudent(html,E.studentBlock(student,audio,path.basename(cardPath)));
const target=OUT? path.resolve(OUT) : htmlPath;
fs.mkdirSync(path.dirname(target),{recursive:true});
fs.writeFileSync(target,out);
fs.mkdirSync(path.join(ROOT,'dist'),{recursive:true});
const tname=OUT? path.basename(OUT).replace(/\.html?$/,'')+'-teacher-card.js' : 'teacher-card.js';
fs.writeFileSync(path.join(ROOT,'dist',tname),E.teacherBlock(teacher)+'\n');
console.log(`${path.relative(ROOT,target)}와 dist/${tname}를 만들었습니다. (${student.items.length}문항, 버전표 ${student.exam})`);
