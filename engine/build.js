#!/usr/bin/env node
/* 곡 카드 → 학생 페이지 + 교사용 정답표 조립기
 *
 *   node engine/build.js cards/moonlight.json            학생 페이지(index.html)의 시험 부분을 카드 내용으로 바꾸고
 *                                                         dist/teacher-card.js(교사용에 붙일 정답·문항)를 만든다.
 *   node engine/build.js cards/moonlight.json --check    파일을 바꾸지 않고, 지금 index.html의 시험과 같은지만 비교한다.
 *
 * index.html 안의  /*@@CARD-BEGIN*\/ … /*@@CARD-END*\/  사이만 바뀐다.
 */
'use strict';
const fs=require('fs'), path=require('path');
const E=require('./templates.js');

const cardPath=process.argv[2];
const CHECK=process.argv.includes('--check');
if(!cardPath){ console.error('사용법: node engine/build.js cards/곡.json [--check]'); process.exit(2); }
const ROOT=path.resolve(__dirname,'..');
const card=JSON.parse(fs.readFileSync(cardPath,'utf8'));
const {student,teacher}=E.buildExam(card);
const cardDir=path.join(ROOT,'cards');

/* 학생 페이지에 들어갈 코드: 정답은 들어가지 않는다 */
function studentBlock(){
  const exc=Object.entries(student.sections).map(([id,s])=>{
    const b64=fs.readFileSync(path.join(cardDir,s.file)).toString('base64');
    return `  {id:${JSON.stringify(id)},mark:${JSON.stringify(E.MARK[id])},file:${JSON.stringify('audio/'+path.basename(s.file))},src:'data:audio/mpeg;base64,${b64}'}`;
  }).join(',\n');
  return `/*@@CARD-BEGIN*/
/* 이 부분은 engine/build.js가 ${path.basename(cardPath)}에서 만든 것입니다. 직접 고치지 말고 카드를 고친 뒤 다시 조립하세요. */
const ELEMENTS=${JSON.stringify(student.elements)};
const EXC=[
${exc}
];
const MARK=${JSON.stringify(E.MARK)};
const EXAM=${JSON.stringify(student.exam)};
const ITEMS=${JSON.stringify(student.items)};
const ITEM_BY_ID=Object.fromEntries(ITEMS.map(i=>[i.id,i]));
const UNITS=${JSON.stringify(student.units)};
/*@@CARD-END*/`;
}

/* 교사용(아티팩트)에 붙일 코드: 정답표는 기존과 같은 방식으로 가려 둔다 */
function teacherBlock(){
  const kb=Buffer.from(JSON.stringify(teacher.key),'utf8'); const mask='nk525';
  const x=Buffer.alloc(kb.length); for(let i=0;i<kb.length;i++) x[i]=kb[i]^mask.charCodeAt(i%mask.length);
  return `/*@@CARD-BEGIN*/
const EXAM=${JSON.stringify(teacher.exam)};
const PIECE_NAME=${JSON.stringify(teacher.piece)};
const ITEMS=${JSON.stringify(teacher.items.map(it=>{ const c=Object.assign({},it); delete c.tpl; return c; }))};
const ITEM_BY_ID=Object.fromEntries(ITEMS.map(i=>[i.id,i]));
const UNITS=${JSON.stringify(teacher.units)};
const RULES=${JSON.stringify(teacher.rules)};
const KEY_B64='${x.toString('base64')}';
/*@@CARD-END*/`;
}

/* ---- 비교: 지금 index.html의 시험과 조립 결과가 같은가 ---- */
function currentStudent(html){
  const a=html.indexOf('const NK=(function(){'), b=html.indexOf('function hash32',a);
  const src=html.slice(a,b).replace(/src:'data:audio\/mpeg;base64,[^']*'/g,"src:''");
  const body=src.replace('const NK=(function(){','').replace("'use strict';",'');
  return Function(body+'\nreturn {ITEMS,UNITS,EXAM,ELEMENTS,MARK};')();
}
/* 속성 적는 순서와 after 목록 순서는 동작에 영향이 없으므로 맞춰서 비교한다 */
function canon(v,k){
  if(Array.isArray(v)){ const a=v.map(x=>canon(x)); return k==='after'? a.slice().sort() : a; }
  if(v&&typeof v==='object') return Object.fromEntries(Object.keys(v).sort().map(x=>[x,canon(v[x],x)]));
  return v;
}
function same(a,b){ return JSON.stringify(canon(a))===JSON.stringify(canon(b)); }

const htmlPath=path.join(ROOT,'index.html');
let html=fs.readFileSync(htmlPath,'utf8');
const cur=currentStudent(html);
const genItems=student.items.map(it=>{ const c=Object.assign({},it); delete c.sec; return c; });
const curItems=cur.ITEMS.map(it=>{ const c=Object.assign({},it); delete c.sec; return c; });
let diff=0;
genItems.forEach((g,i)=>{ const c=curItems[i]; if(!c||!same(g,c)){ diff++; console.log('다름:',g.id,'\n  조립:',JSON.stringify(g).slice(0,300),'\n  현재:',JSON.stringify(c).slice(0,300)); } });
if(curItems.length!==genItems.length){ diff++; console.log('문항 수가 다름',curItems.length,genItems.length); }
if(!same(cur.UNITS,student.units)){ diff++; console.log('출제 순서 규칙이 다름\n  조립:',JSON.stringify(student.units),'\n  현재:',JSON.stringify(cur.UNITS)); }
if(cur.EXAM!==student.exam){ diff++; console.log('시험 버전표가 다름',cur.EXAM,student.exam); }
console.log(diff? `학생용 문항: ${diff}곳 다름` : `학생용 문항: 지금 index.html과 같음 (${genItems.length}문항, 버전표 ${student.exam})`);

if(CHECK){ process.exit(diff?1:0); }

/* ---- 쓰기 ---- */
const blk=studentBlock();
if(html.includes('/*@@CARD-BEGIN*/')){
  html=html.replace(/\/\*@@CARD-BEGIN\*\/[\s\S]*?\/\*@@CARD-END\*\//,()=>blk);
} else {
  const a=html.indexOf("const ELEMENTS="), b=html.indexOf('function hash32',a);
  if(a<0||b<0) throw new Error('index.html에서 시험 부분을 찾지 못했습니다.');
  html=html.slice(0,a)+blk+'\n\n'+html.slice(b);
}
fs.writeFileSync(htmlPath,html);
fs.mkdirSync(path.join(ROOT,'dist'),{recursive:true});
fs.writeFileSync(path.join(ROOT,'dist','teacher-card.js'),teacherBlock()+'\n');
console.log('index.html과 dist/teacher-card.js를 만들었습니다.');
