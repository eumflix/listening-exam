/* 문항 틀 (곡이 바뀌어도 그대로 쓰는 부분)
 *
 * 곡 카드(cards/*.json)의 items 목록에 {tpl:'tempo', sec:'A'}처럼 적으면,
 * 여기 정의된 틀이 카드의 facts를 읽어 문항(학생용)과 정답표(교사용)를 만든다.
 * 보기와 오답 해설은 아래 낱말 묶음(VOCAB)에서 가져오므로 곡을 바꿀 때 토큰이 들지 않는다.
 *
 * 브라우저(<script src>)와 node(require) 양쪽에서 쓴다.
 */
(function(root){
'use strict';

const MARK={A:'㉠',B:'㉡',C:'㉢'};
const ELEMENTS=['빠르기','박자','셈여림','음색','선율'];

/* 낱말 묶음: 범주마다 보기(t), 정답일 때 설명(ex), 오답일 때 설명(why).
   {m}은 구간 표시(㉠)로 바뀐다. 각 보기의 near는 '함께 오답으로 내기 좋은' 보기 순서. */
const VOCAB={
  ensemble:{
    piano_solo:{t:'피아노 독주',ex:'{m}은 피아노 한 대로 연주합니다.',why:'{m}은 피아노 한 대로 연주하는 소리입니다.'},
    string_quartet:{t:'현악 4중주',ex:'{m}은 바이올린 2·비올라·첼로가 함께 연주합니다.',why:'현악 4중주는 바이올린 2·비올라·첼로로 연주합니다.'},
    orchestra:{t:'오케스트라(관현악)',ex:'{m}은 여러 악기가 함께 연주하는 관현악입니다.',why:'오케스트라는 여러 악기가 함께 연주하는 편성입니다.'},
    choir:{t:'합창',ex:'{m}은 여러 사람이 함께 노래하는 합창입니다.',why:'사람의 목소리(합창)가 중심이 되는 편성입니다.'},
    violin_piano:{t:'바이올린과 피아노',ex:'{m}은 바이올린과 피아노가 함께 연주합니다.',why:'바이올린과 피아노 두 악기가 함께 연주하는 편성입니다.'},
    guitar_solo:{t:'기타 독주',ex:'{m}은 기타 한 대로 연주합니다.',why:'기타 한 대로 연주하는 편성입니다.'},
    band:{t:'밴드(드럼·기타·베이스)',ex:'{m}은 드럼·기타·베이스가 함께 연주하는 밴드 편성입니다.',why:'드럼·기타·베이스가 함께 연주하는 밴드 편성입니다.'}
  },
  tempo:{
    slow_walk:{t:'천천히 걷는 듯 느리다',ex:'{m}은 느린 빠르기로 일정하게 흐릅니다.',why:'{m}은 천천히 걷는 듯한 느린 부분이 아닙니다.'},
    slow_sing:{t:'느린 빠르기로 노래하듯 흐른다',ex:'{m}은 느린 빠르기로 노래하듯 흐릅니다.',why:'{m}은 느리게 노래하는 부분이 아닙니다.'},
    fast_flow:{t:'빠르게 쉬지 않고 흐른다',ex:'{m}은 빠르게 쉬지 않고 흐릅니다.',why:'{m}은 빠르게 달리는 부분이 아닙니다.'},
    very_fast:{t:'아주 빠르게 휘몰아친다',ex:'{m}은 아주 빠르게 휘몰아칩니다.',why:'{m}은 아주 빠르게 몰아치는 부분이 아닙니다.'},
    moderate:{t:'보통 빠르기로 걷듯 흐른다',ex:'{m}은 보통 빠르기로 걷듯 흐릅니다.',why:'{m}은 보통 빠르기로 걷는 부분이 아닙니다.'},
    rit_stop:{t:'점점 느려지다가 멈춘다',ex:'{m}은 점점 느려지다가 멈춥니다.',why:'{m} 구간에서는 빠르기가 크게 바뀌지 않습니다.'},
    changing:{t:'박마다 빠르기가 계속 바뀐다',ex:'{m}은 빠르기가 계속 바뀝니다.',why:'{m}은 빠르기가 박마다 바뀌지 않습니다.'},
    no_beat:{t:'박이 느껴지지 않아 판단하기 어렵다',ex:'{m}은 박이 뚜렷하지 않습니다.',why:'{m}은 박이 분명하게 느껴집니다.'}
  },
  mood:{
    dark_calm_minor:{t:'어둡고 고요하며 쓸쓸한 단조의 느낌',ex:'{m}은 단조로, 작은 소리로 잔잔하게 이어지는 어둡고 쓸쓸한 부분입니다.',why:'{m}은 어둡고 고요하며 쓸쓸한 부분이 아닙니다.'},
    fierce_minor:{t:'거세고 격렬하게 몰아치는 단조의 느낌',ex:'{m}은 단조로, 빠른 음과 센 악센트가 거세게 몰아치는 부분입니다.',why:'{m}은 거세게 몰아치는 부분이 아닙니다.'},
    bright_warm_major:{t:'밝고 포근한 장조의 느낌',ex:'{m}은 밝고 포근한 장조입니다.',why:'{m}은 밝고 포근한 장조가 아닙니다.'},
    bright_sing_major:{t:'밝고 따뜻하게 노래하는 장조의 느낌',ex:'{m}은 밝고 따뜻하게 노래하는 장조입니다.',why:'{m}은 밝고 따뜻한 장조가 아닙니다.'},
    playful:{t:'우스꽝스럽고 장난스러운 느낌',ex:'{m}은 장난스럽고 익살스러운 부분입니다.',why:'{m}은 장난스럽거나 우스꽝스러운 부분이 아닙니다.'},
    grand_march:{t:'웅장하고 엄숙한 행진곡의 느낌',ex:'{m}은 웅장하고 엄숙한 행진곡 같은 부분입니다.',why:'{m}은 행진곡처럼 웅장하고 엄숙한 부분이 아닙니다.'},
    peaceful_sway:{t:'느긋하고 평화롭게 흔들리는 느낌',ex:'{m}은 느긋하고 평화롭게 흔들리는 부분입니다.',why:'{m}은 느긋하고 평화로운 부분이 아닙니다.'}
  },
  texture:{
    melody_over_acc:{t:'낮은 소리가 받치고, 잔잔한 반주 위로 선율이 노래하듯 흐른다',ex:'{m}은 낮은 소리가 받치고, 잔잔한 반주 위로 선율이 노래하듯 흐릅니다.',why:'{m}은 잔잔한 반주 위로 선율이 노래하는 짜임이 아닙니다.'},
    fast_runs_bass:{t:'빠르게 오르내리는 음들이 중심이 되고, 낮은 소리가 강하게 받쳐 준다',ex:'{m}은 빠르게 오르내리는 음들이 중심이 되고, 낮은 소리가 강하게 받쳐 줍니다.',why:'{m}은 빠른 음들이 몰아치는 짜임이 아닙니다.'},
    dialogue:{t:'여러 악기가 서로 다른 선율을 주고받는다',ex:'{m}은 여러 악기가 서로 다른 선율을 주고받습니다.',why:'{m}에서는 여러 악기가 선율을 주고받지 않습니다.'},
    canon:{t:'같은 선율을 여러 사람이 차례로 늦게 따라 한다',ex:'{m}은 같은 선율을 차례로 따라 하는 짜임입니다.',why:'{m}에는 같은 선율을 차례로 따라 하는 짜임(돌림노래)이 나오지 않습니다.'},
    unison:{t:'모두 같은 선율을 한목소리로 연주한다',ex:'{m}은 모두 같은 선율을 함께 연주합니다.',why:'{m}은 모두가 같은 선율만 연주하는 짜임이 아닙니다.'}
  },
  sound:{
    soft_legato:{t:'부드럽고 울림이 번지듯 이어지는 소리',ex:'{m}은 음들이 이어지며 울림이 번지듯 부드럽게 들립니다.',why:'{m}은 소리가 번지듯 부드럽게 이어지는 부분이 아닙니다.'},
    bright_strong:{t:'또렷하고 강하게 터져 나오는 소리',ex:'{m}은 또렷하고 강한 소리가 터져 나옵니다.',why:'{m}은 강하게 터져 나오는 소리가 아닙니다.'},
    staccato:{t:'짧고 또각또각 끊어지는 소리',ex:'{m}은 짧게 끊어지는 소리입니다.',why:'{m}은 짧게 끊어 치는 소리가 아닙니다.'},
    harsh:{t:'날카롭고 시끄럽게 부딪히는 소리',ex:'{m}은 날카롭게 부딪히는 소리입니다.',why:'{m}은 날카롭고 시끄러운 부분이 아닙니다.'},
    on_off:{t:'소리가 갑자기 사라졌다 나타나는 소리',ex:'{m}은 소리가 사라졌다 나타납니다.',why:'{m}에서 소리는 사라졌다 나타나지 않습니다.'},
    whisper:{t:'아주 작게 속삭이듯 이어지는 소리',ex:'{m}은 아주 작게 속삭이듯 이어집니다.',why:'{m}은 속삭이듯 작은 소리가 아닙니다.'},
    long_tones:{t:'느리게 늘어나는 긴 소리가 중심이 된다',ex:'{m}은 긴 소리가 중심이 됩니다.',why:'{m}은 긴 소리가 중심이 되는 부분이 아닙니다.'}
  }
};

/* 오답 보기를 카드가 정하지 않았을 때 고를 기본 후보 (정답과 확실히 구별되는 것 위주) */
const DEFAULT_WRONG={
  ensemble:['string_quartet','orchestra','choir','piano_solo','violin_piano','band'],
  tempo:{slow_walk:['fast_flow','rit_stop','no_beat'],slow_sing:['very_fast','changing','no_beat'],fast_flow:['slow_walk','rit_stop','no_beat'],very_fast:['slow_sing','changing','no_beat'],moderate:['very_fast','slow_sing','no_beat'],_:['slow_walk','very_fast','no_beat']},
  mood:{dark_calm_minor:['bright_warm_major','playful','grand_march'],fierce_minor:['bright_sing_major','peaceful_sway','playful'],bright_warm_major:['dark_calm_minor','fierce_minor','grand_march'],bright_sing_major:['dark_calm_minor','fierce_minor','playful'],_:['dark_calm_minor','bright_warm_major','playful']},
  texture:{melody_over_acc:['fast_runs_bass','dialogue','canon'],fast_runs_bass:['melody_over_acc','dialogue','canon'],_:['melody_over_acc','fast_runs_bass','canon']},
  sound:{soft_legato:['staccato','harsh','on_off'],bright_strong:['soft_legato','whisper','long_tones'],_:['soft_legato','staccato','harsh']}
};

const fill=(s,sec)=>String(s||'').replace(/\{m\}/g,MARK[sec]||'');
const mmss=t=>{ t=Math.max(0,Math.round(+t||0)); return Math.floor(t/60)+':'+String(t%60).padStart(2,'0'); };

/* 객관식 틀 공통: 범주 cat, 카드 facts[cat][sec]가 정답 */
function choiceTpl(cat,title,q,extra){
  return Object.assign({
    type:'choice', cat, pts:1, shuffle:true,
    title:sec=>title.replace('{m}',MARK[sec]),
    build(card,spec){
      const sec=spec.sec; const V=VOCAB[cat];
      const ok=((card.facts||{})[cat]||{})[sec];
      if(!V[ok]) throw new Error(`카드 facts.${cat}.${sec} 값 '${ok}'이(가) 낱말 묶음에 없습니다.`);
      let wrong=spec.wrong;
      if(!wrong){ const d=DEFAULT_WRONG[cat]; wrong=(Array.isArray(d)? d : (d[ok]||d._)).filter(x=>x!==ok).slice(0,3); }
      const keys=[ok].concat(wrong.filter(x=>x!==ok));
      keys.forEach(k=>{ if(!V[k]) throw new Error(`보기 '${k}'이(가) ${cat} 낱말 묶음에 없습니다.`); });
      const ov=spec.override||{};
      return {
        q:fill(spec.q||q,sec), audio:[sec],
        options:keys.map(k=>({key:k,t:V[k].t})),
        okKeys:[ok],
        explain:ov.explain||fill(V[ok].ex,sec),
        why:Object.fromEntries(wrong.map(k=>[k,(ov.why&&ov.why[k])||fill(V[k].why,sec)]))
      };
    }
  },extra||{});
}

/* 문항 틀 목록. after: 이 범주 문항들이 먼저 나온 뒤에 나오기(보기가 글쓰기의 힌트가 되지 않게) */
const TEMPLATES={
  ensemble: choiceTpl('ensemble','악기 편성({m})','{m}을 듣고, 이 곡을 연주하는 악기 편성으로 알맞은 것은?'),
  tempo:    choiceTpl('tempo','빠르기({m})','{m}의 빠르기로 알맞은 것은?'),
  mood:     choiceTpl('mood','분위기({m})','{m}의 분위기로 가장 알맞은 것은?',{after:['feel','contrast']}),
  texture:  choiceTpl('texture','소리의 짜임({m})','{m}의 소리의 짜임으로 알맞은 것은?',{after:['feel','contrast','tempo','mood']}),
  sound:    choiceTpl('sound','소리 느낌({m})','{m}의 소리 느낌으로 알맞은 것은?',{after:['feel','contrast','tempo','mood']}),

  feel:{type:'text',pts:1,title:sec=>`${MARK[sec]}을 들은 느낌`,
    build:(card,spec)=>({q:fill('{m}을 들은 느낌을 쓰고, 왜 그렇게 느꼈는지 음악의 특징(빠르기·음색·선율·셈여림 등)과 함께 한두 문장으로 써 보세요.',spec.sec),audio:[spec.sec],
      rubric:[fill('{m}을 들은 느낌을 자기 말로 성의 있게 썼다',spec.sec),'그렇게 느낀 이유를 음악의 특징(빠르기·음색·선율·셈여림 등)과 연결해 썼다']})},
  contrast:{type:'text',pts:1,title:()=>'㉠과 ㉡의 분위기 차이',
    build:()=>({q:'㉠과 ㉡의 분위기가 어떻게 다른지 쓰고, 그 차이가 어떤 음악적 특징에서 느껴졌는지 한두 문장으로 써 보세요.',audio:['A','B'],
      rubric:['㉠과 ㉡의 분위기 차이를 자기 말로 성의 있게 썼다','차이가 생긴 까닭을 음악의 특징과 연결해 설명했다']})},
  imagine:{type:'text',pts:1,title:()=>'듣고 상상하기(㉠→㉡)',
    build:()=>({q:'㉠에서 ㉡으로 이어지는 영화나 드라마의 한 장면을 상상해 보세요. 어떤 장면인지, 음악의 어떤 특징 때문에 그런 장면이 떠올랐는지 한두 문장으로 써 보세요.',audio:['A','B'],
      rubric:['어울리는 장면을 구체적으로 상상해 자기 말로 썼다','그 장면이 떠오른 까닭을 음악의 특징(빠르기·셈여림·음색·선율 등)과 연결해 썼다']})},
  reason:{type:'struct',pts:3,last:true,title:()=>'느낌과 근거 쓰기',
    build:()=>({q:'㉠과 ㉡ 중 한 구간을 골라, 들은 느낌을 두 문장 안으로 써 보세요. 빠르기·박자·셈여림·음색·선율 중 하나 이상을 근거로 들어 주세요.',audio:['A','B'],
      rubric:['어느 구간인지 골랐다','음악 요소(빠르기·박자·셈여림·음색·선율)를 근거로 들었다','근거와 느낌을 ‘~해서 ~하게 들렸다’처럼 연결해 썼다']})},

  /* ---- 2단계 새 틀: 깊게 듣고, 채점은 자동 ---- */

  /* 순간 고르기: 한 구간 안의 짧은 조각 2~3개 중 질문에 맞는 순간을 고른다. 조각은 카드 moments에서(곡 만들기 도구가 셈여림 곡선으로 자동 제안). */
  moment:{type:'moment',pts:1,shuffle:true,title:sec=>`순간 고르기(${MARK[sec]})`,
    build(card,spec){
      const m=(card.moments||{})[spec.sec]; if(!m||!m.clips||m.clips.length<2) throw new Error(`카드 moments.${spec.sec}에 조각이 2개 이상 있어야 합니다.`);
      const ask=m.ask||'가장 세게 몰아치는 순간';
      return {q:fill(`{m}에서 잘라 낸 짧은 조각들이에요. 각각 들어 보고, ${ask}은 어느 것인지 고르세요.`,spec.sec),audio:[],sec:spec.sec,
        /* 보기 글자는 교사용 보고서에 보일 시간 구간. 학생 화면은 화면 순서대로 '조각 가·나·다'로만 보인다 */
        options:m.clips.map((c,i)=>({key:'c'+i,t:`${mmss(c.from)}~${mmss(c.to)}`,from:c.from,to:c.to})),
        okKeys:['c'+m.ok],explain:fill(m.explain||`{m}에서 ${ask}은 ${mmss(m.clips[m.ok].from)}~${mmss(m.clips[m.ok].to)} 부분입니다.`,spec.sec),
        why:Object.fromEntries(m.clips.map((c,i)=>i===m.ok?null:['c'+i,c.why||'이 조각은 다른 조각보다 덜 그렇게 들립니다.']).filter(Boolean)),
        reasons:m.reasons||null};
    }},

  /* 들린 순서 맞히기: 카드 events[sec]의 사건들을 들린 순서대로 놓는다. 위치마다 맞으면 부분 점수. */
  order:{type:'order',pts:1,title:sec=>`들린 순서(${MARK[sec]})`,after:['texture'],
    build(card,spec){
      const ev=(card.events||{})[spec.sec]; if(!ev||ev.length<3) throw new Error(`카드 events.${spec.sec}에 사건이 3개 이상 있어야 합니다.`);
      return {q:fill('{m}을 처음부터 끝까지 듣고, 들린 순서대로 놓으세요.',spec.sec),audio:[spec.sec],
        options:ev.map((t,i)=>({key:'e'+i,t})),okKeys:ev.map((t,i)=>'e'+i),
        explain:fill('{m}에서는 '+ev.join(' → ')+' 순서로 들립니다.',spec.sec)};
    }},

  /* 낱말로 감상평: 카드 keywords에서 2개 이상을 넣어 한 문장. 채점은 낱말 수·글자 수만 자동으로 본다(AI 없음). */
  kwessay:{type:'kw',pts:2,last:true,title:()=>'낱말로 감상평 쓰기',
    build(card){
      const kw=card.keywords||[]; if(kw.length<4) throw new Error('카드 keywords에 낱말이 4개 이상 있어야 합니다.');
      return {q:'아래 낱말 가운데 두 개 이상을 넣어, 이 음악에 대한 나의 감상을 한두 문장으로 써 보세요.',audio:['A','B'],keywords:kw,
        rubric:['낱말을 두 개 이상 넣었다','15자 이상 자기 말로 썼다']};
    }}
};

/* 카드 → 시험 묶음. student에는 정답이 없고, key는 교사용 정답표. */
function buildExam(card){
  const items=[], key={}, units=[];
  const sortKo=(a,b)=>a.t<b.t?-1:a.t>b.t?1:0;
  card.items.forEach((spec,n)=>{
    const tp=TEMPLATES[spec.tpl]; if(!tp) throw new Error(`문항 틀 '${spec.tpl}'이(가) 없습니다.`);
    const b=tp.build(card,spec);
    const id=spec.id||(spec.tpl+(spec.sec||'')+(n+1));
    const it={id,label:String(n+1),title:tp.title(spec.sec),type:tp.type,pts:spec.pts||tp.pts,audio:b.audio,q:b.q,tpl:spec.tpl,sec:spec.sec||''};
    if(tp.shuffle) it.shuffle=true;
    if(b.options){
      /* 학생용 보기 id는 가나다순 k0~ (화면 순서는 학생마다 섞임). 순서 문항은 사건 순서를 숨기려고 같은 방식 */
      const sorted=b.options.slice().sort(sortKo);
      const kOf={}; sorted.forEach((o,i)=>{ kOf[o.key]='k'+i; });
      it.opts=sorted.map((o,i)=>{ const x={id:'k'+i,t:o.t}; if(o.from!=null){ x.from=o.from; x.to=o.to; } return x; });
      key[id]={ok:b.okKeys.map(k=>kOf[k]),explain:b.explain};
      if(b.why) key[id].why=Object.fromEntries(Object.entries(b.why).map(([k,v])=>[kOf[k],v]));
    } else key[id]={ok:[]};
    if(b.rubric) key[id].rubric=b.rubric;
    if(b.keywords) it.keywords=b.keywords;
    if(b.sec) it.sec=b.sec;
    items.push(it);
  });
  /* 출제 순서 규칙: 틀의 after(범주) → 실제 문항 id로 */
  items.forEach(it=>{
    const tp=TEMPLATES[it.tpl]; const u={id:it.id,items:[it.id]};
    if(tp.after){ const a=items.filter(x=>x!==it && tp.after.includes(x.tpl)).map(x=>x.id); if(a.length) u.after=a; }
    if(tp.last) u.last=true;
    units.push(u);
  });
  const student={exam:card.exam,piece:card.piece,elements:ELEMENTS,mark:MARK,sections:card.sections,
    items:items.map(it=>{ const c=Object.assign({},it); delete c.title; delete c.tpl; return c; }),units};
  const teacher={exam:card.exam,piece:card.piece,items,units,rules:rulesText(items,units),key:{items:key,excerpts:Object.fromEntries(Object.entries(card.sections).map(([s,v])=>[s,v.desc||'']))}};
  return {student,teacher};
}

function rulesText(items,units){
  const lab=id=>items.find(x=>x.id===id);
  const out=[];
  const groups={};
  units.forEach(u=>{ if(!u.after) return; const k=u.after.join(','); (groups[k]=groups[k]||[]).push(u.id); });
  Object.entries(groups).forEach(([after,ids])=>{
    const a=after.split(','); const nm=x=>{ const it=lab(x); return `${it.label}번(${it.title})`; };
    out.push({text:`${ids.map(nm).join(', ')}은 ${a.map(nm).join(', ')}보다 뒤에 나옵니다.`,why:'앞 문항의 보기 낱말이 뒤 문항의 힌트가 되지 않게 하기 위해서입니다.'});
  });
  const last=units.filter(u=>u.last).map(u=>lab(u.id));
  if(last.length) out.push({text:`${last.map(it=>`${it.label}번(${it.title})`).join(', ')}은 항상 맨 마지막에 나옵니다.`,why:'앞 문항에서 확인한 특징을 바탕으로 쓰는 종합 문항이기 때문입니다.'});
  return out;
}

/* ---- 페이지에 끼워 넣을 코드 만들기 (node·브라우저 공용) ---- */
function b64OfBytes(u8){
  if(typeof Buffer!=='undefined') return Buffer.from(u8).toString('base64');
  let s=''; for(let i=0;i<u8.length;i+=0x8000) s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000)); return btoa(s);
}
/* audio: {A:{name:'a.mp3', b64:'...'}, ...} */
function studentBlock(student,audio,cardName){
  const exc=Object.keys(student.sections).map(id=>{
    const a=audio[id]; if(!a) throw new Error(`구간 ${id}의 음원이 없습니다.`);
    const mime=/\.(m4a|mp4|aac)$/i.test(a.name)? 'audio/mp4' : /\.wav$/i.test(a.name)? 'audio/wav' : /\.ogg$/i.test(a.name)? 'audio/ogg' : 'audio/mpeg';
    return `  {id:${JSON.stringify(id)},mark:${JSON.stringify(MARK[id])},file:${JSON.stringify('audio/'+a.name)},src:'data:${mime};base64,${a.b64}'}`;
  }).join(',\n');
  return `/*@@CARD-BEGIN*/
/* 이 부분은 곡 카드(${cardName||'card'})에서 조립한 것입니다. 직접 고치지 말고 카드를 고친 뒤 다시 조립하세요. */
const ELEMENTS=${JSON.stringify(student.elements)};
const EXC=[
${exc}
];
const MARK=${JSON.stringify(MARK)};
const EXAM=${JSON.stringify(student.exam)};
const ITEMS=${JSON.stringify(student.items)};
const ITEM_BY_ID=Object.fromEntries(ITEMS.map(i=>[i.id,i]));
const UNITS=${JSON.stringify(student.units)};
/*@@CARD-END*/`;
}
function teacherBlock(teacher){
  const kb=new TextEncoder().encode(JSON.stringify(teacher.key)); const mask='nk525';
  const x=new Uint8Array(kb.length); for(let i=0;i<kb.length;i++) x[i]=kb[i]^mask.charCodeAt(i%mask.length);
  return `/*@@CARD-BEGIN*/
const EXAM=${JSON.stringify(teacher.exam)};
const PIECE_NAME=${JSON.stringify(teacher.piece)};
const ITEMS=${JSON.stringify(teacher.items.map(it=>{ const c=Object.assign({},it); delete c.tpl; return c; }))};
const ITEM_BY_ID=Object.fromEntries(ITEMS.map(i=>[i.id,i]));
const UNITS=${JSON.stringify(teacher.units)};
const RULES=${JSON.stringify(teacher.rules)};
const KEY_B64='${b64OfBytes(x)}';
/*@@CARD-END*/`;
}
/* 학생 페이지 html의 시험 부분을 새 블록으로 바꾼다 */
function injectStudent(html,blk){
  if(html.includes('/*@@CARD-BEGIN*/')) return html.replace(/\/\*@@CARD-BEGIN\*\/[\s\S]*?\/\*@@CARD-END\*\//,()=>blk);
  const a=html.indexOf('const ELEMENTS='), b=html.indexOf('function hash32',a);
  if(a<0||b<0) throw new Error('학생 페이지에서 시험 부분을 찾지 못했습니다.');
  return html.slice(0,a)+blk+'\n\n'+html.slice(b);
}

const API={VOCAB,TEMPLATES,DEFAULT_WRONG,MARK,ELEMENTS,buildExam,studentBlock,teacherBlock,injectStudent,b64OfBytes};
if(typeof module!=='undefined'&&module.exports) module.exports=API; else root.NKEngine=API;
})(typeof window!=='undefined'?window:globalThis);
