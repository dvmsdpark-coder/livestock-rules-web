import {resolveLegalReferences} from './legal-references.js?v=20261202-1';
import {normalizeQuestion} from './question.js?v=20261202-1';
import {annexExcerpt} from './annex-excerpts.js?v=20261202-1';
import {annexReferences} from './annexes.js?v=20261202-1';
// Source-only presentation and internal legal references. No generated legal text.
import {activeArticles} from './provisions.js?v=20261202-1';
const squash=s=>s.replace(/\s+/gu,'');
const clean=s=>s.replace(/[\sㆍ·]/gu,'');
const circled='①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';
const readable=s=>s.replace(/([^\n])\n(?!\s*(?:[①-⑳]|\d+(?:\.\d+)*[. ]|[가-힣]\.\s|[-▷※]))/gu,'$1 ').trim();
const uniqueParts=parts=>parts.filter((p,i)=>parts.findIndex(x=>x.page===p.page&&x.text===p.text)===i);
const articleCache=new WeakMap(),unitCache=new WeakMap();
export function articleIn(entry,number,asOf=entry.asOf||entry.doc.from){
 let cache=articleCache.get(entry);if(!cache){cache=new Map();articleCache.set(entry,cache);}const key=number+'@'+asOf;if(cache.has(key))return cache.get(key);
 const found=activeArticles(entry,asOf).find(a=>a.number===number);
 const article=found?{...found,parts:uniqueParts(found.parts)}:null;cache.set(key,article);return article;
}
function source(parts){
 let offset=0;const spans=parts.map(p=>{const s={...p,start:offset,end:offset+p.text.length};offset=s.end+1;return s;});
 return {text:parts.map(p=>p.text).join('\n'),spans};
}
function slices(src,start,end){return src.spans.flatMap(p=>{
 const a=Math.max(start,p.start),b=Math.min(end,p.end);if(a>=b)return [];
 const from=a-p.start,to=b-p.start,text=p.text.slice(from,to);let display=readable(text);
 if(p.display&&squash(p.display)===squash(p.text)){
  const first=squash(p.text.slice(0,from)).length,last=squash(p.text.slice(0,to)).length;
  const positions=[...p.display.matchAll(/\S/gu)].map(m=>m.index);
  if(last>first)display=p.display.slice(positions[first],positions[last-1]+1);
 }
 return text.trim()?[{page:p.page,text,display}]:[];
});}
export function legalUnits(article){
 if(unitCache.has(article))return unitCache.get(article);
 const src=source(article.parts),units=[];
 const paragraphs=[...src.text.matchAll(/(?:^|\n|(?<=\)))\s*([①-⑳])/gu)];
 const ranges=paragraphs.length?paragraphs.map((m,i)=>({start:m.index,end:paragraphs[i+1]?.index??src.text.length,paragraph:circled.indexOf(m[1])+1})): [{start:0,end:src.text.length,paragraph:null}];
 for(const range of ranges){
  const parent={...range,item:null,label:article.number+(range.paragraph?' 제'+range.paragraph+'항':'')};
  units.push({...parent,parts:slices(src,parent.start,parent.end)});
  const text=src.text.slice(range.start,range.end),items=[...text.matchAll(/(?:^|\n)[ \t]*(\d+(?:의\d+)?)\.[ \t]*/gu)].filter(m=>Number(m[1].split('의')[0])<=100&&!/^\d{1,2}\.\s*\d{1,2}\.\s*>/u.test(text.slice(m.index).trimStart()));
  for(let i=0;i<items.length;i++){
   const start=range.start+items[i].index,end=range.start+(items[i+1]?.index??text.length),item=items[i][1].includes('의')?items[i][1]:Number(items[i][1]);
   units.push({start,end,paragraph:range.paragraph,item,label:parent.label+' 제'+item+'호',parts:slices(src,start,end)});
  }
 }
 const result={src,units};unitCache.set(article,result);return result;
}
function locate(article,parts){
 const parsed=legalUnits(article);let start=Infinity,end=-1;
 for(const part of parts){
  const span=parsed.src.spans.find(p=>p.page===part.page&&p.text.includes(part.text));if(!span)return null;
  const at=span.start+span.text.indexOf(part.text);start=Math.min(start,at);end=Math.max(end,at+part.text.length);
 }
 return parsed.units.filter(u=>u.start<=start&&u.end>=end).sort((a,b)=>(a.end-a.start)-(b.end-b.start))[0]||null;
}
export function references(text,sourceDoc,corpus,audit=[]){return resolveLegalReferences(text,sourceDoc,corpus,{articleIn,legalUnits},audit);}
const delegationCache=new WeakMap();
const verifiedDelegationProvisions=[
 // Reviewed implementing provisions for indirect or competing citations.
 {law:'제3조의2',paragraph:5,type:'시행령',article:'제2조의2',title:'가축전염병 발생 현황에 대한 정보공개'},
 {law:'제3조의3',paragraph:2,article:'제3조의4',title:'국가가축방역통합정보시스템의 구축ㆍ운영'},
 {law:'제3조의4',paragraph:7,article:'제3조의5',title:'중점방역관리지구 지정 등'},
 {law:'제4조',paragraph:7,article:'제5조',title:'심의회의 구성 및 운영'},
 {law:'제5조',paragraph:2,type:'시행령',article:'제2조의3',title:'검역 및 방역 시설 설치ㆍ운영'},
 {law:'제5조',paragraph:12,article:'제7조의2',title:'외국인 근로자 고용 신고 등'},
 {law:'제5조의2',paragraph:1,article:'제7조의5',title:'방역관리 책임자'},
 {law:'제5조의2',paragraph:6,article:'제7조의5',title:'방역관리 책임자'},
 {law:'제5조의3',paragraph:4,article:'제7조의9',title:'소독ㆍ방제의 기준 및 기록 등'},
 {law:'제6조',paragraph:3,article:'제9조',title:'가축방역교육의 지원 등'},
 {law:'제7조',paragraph:1,type:'시행령',article:'제3조',title:'가축방역관을 두는 기관 등'},
 {law:'제9조의2',paragraph:2,type:'시행령',article:'제3조의2',title:'가축전염병기동방역기구의 설치 등'},
 {law:'제11조',paragraph:1,article:'제13조',title:'죽거나 병든 가축의 신고'},
 {law:'제13조',paragraph:9,article:'제16조의2',title:'역학조사관의 지정 등'},
 {law:'제15조',paragraph:3,article:'제18조',title:'가축방역업무의 공동실시'},
 {law:'제15조의2',paragraph:2,article:'제18조의2',title:'가축의 입식 사전 신고'},
 {law:'제16조',paragraph:6,article:'제19조',title:'검사증명서의 휴대 등'},
 {law:'제17조',paragraph:1,article:'제20조',title:'소독설비 및 실시 등'},
 {law:'제17조',paragraph:2,article:'제20조',title:'소독설비 및 실시 등'},
 {law:'제17조의2',paragraph:3,article:'제20조의2',title:'출입기록의 작성ㆍ보존 등'},
 {law:'제17조의3',paragraph:1,article:'제20조의3',title:'시설출입차량 등록 신청'},
 {law:'제17조의3',paragraph:2,article:'제20조의5',title:'차량무선인식장치의 장착 등'},
 {law:'제17조의3',paragraph:6,article:'제20조의7',title:'차량무선인식장치의 기능'},
 {law:'제17조의3',paragraph:11,article:'제20조의4',title:'시설출입차량 등록증의 발급 등'},
 {law:'제17조의6',paragraph:1,article:'제20조의9',title:'가축의 소유자등의 방역기준'},
 {law:'제18조',paragraph:2,article:'제21조',title:'질병관리 등급기준 등'},
 {law:'제19조',paragraph:1,ordered:[
  ['제22조','격리 등의 명령'],
  ['제22조의2','이동승인 신청'],
  ['제22조의2','이동승인 신청']
 ]},
 {law:'제19조',paragraph:7,type:'시행령',article:'제6조',title:'가축사육시설의 폐쇄명령 등'},
 {law:'제19조의2',paragraph:6,article:'제22조의5',title:'일시 이동중지 명령'},
 {law:'제20조',paragraph:1,article:'제23조',title:'살처분 명령 등'},
 {law:'제20조',paragraph:3,article:'제23조',title:'살처분 명령 등'},
 {law:'제21조',paragraph:1,article:'제24조',title:'도태의 권고 및 명령'},
 {law:'제22조',paragraph:2,type:'시행령',article:'제8조',title:'사체의 재활용 등'},
 {law:'제23조',paragraph:1,article:'제20조',title:'소독설비 및 실시 등'},
 {law:'제29조',paragraph:1,article:'제30조',title:'명예가축방역감시원의 위촉ㆍ임무 등'},
 {law:'제29조',paragraph:2,article:'제30조',title:'명예가축방역감시원의 위촉ㆍ임무 등'},
 {law:'제31조',article:'제31조',title:'지정검역물'},
 {law:'제32조',paragraph:4,article:'제33조',title:'수입금지 지역 등'},
 {law:'제33조',paragraph:2,article:'제34조',title:'수입금지물건 등에 대한 조치명령 및 이행기간'},
 {law:'제35조',paragraph:3,article:'제36조',title:'동물수입의 사전신고 등'},
 {law:'제39조',paragraph:1,article:'제37조',title:'검역신청과 검역기준'},
 {law:'제40조',article:'제41조',title:'검역증명서의 교부 등'},
 {law:'제41조',paragraph:5,article:'제41조',title:'검역증명서의 교부 등'},
 {law:'제42조',paragraph:2,article:'제42조',title:'검역시행장의 지정 등'},
 {law:'제42조',paragraph:4,article:'제42조',title:'검역시행장의 지정 등'},
 {law:'제43조',paragraph:6,article:'제20조',title:'소독설비 및 실시 등'},
 {law:'제46조',paragraph:1,article:'제45조의2',title:'수수료 적용대상 등'},
 {law:'제46조',paragraph:2,article:'제45조의2',title:'수수료 적용대상 등'},
 {law:'제48조',paragraph:1,type:'시행령',article:'제11조',title:'보상금 등'},
 {law:'제48조',paragraph:3,type:'시행령',article:'제11조',title:'보상금 등'},
 {law:'제48조',paragraph:4,type:'시행령',article:'제11조',title:'보상금 등'},
 {law:'제48조',paragraph:7,type:'시행령',article:'제11조',title:'보상금 등'},
 {law:'제48조의2',paragraph:2,type:'시행령',article:'제11조의2',title:'폐업지원금의 지급 등'},
 {law:'제48조의3',paragraph:5,type:'시행령',article:'제11조의5',title:'가축전염병 피해 보상금의 지급 신청 등'},
 {law:'제49조',paragraph:3,type:'시행령',article:'제12조',title:'생계안정비용 등'},
 {law:'제49조의2',paragraph:6,type:'시행령',article:'제12조의3',title:'심리적ㆍ정신적 치료'},
 {law:'제50조',paragraph:1,type:'시행령',article:'제13조',title:'비용의 지원'},
 {law:'제50조',paragraph:2,type:'시행령',article:'제13조',title:'비용의 지원'},
 {law:'제52조의3',paragraph:7,article:'제47조의2',title:'정보 제공 대상 등'},
 {law:'제54조',article:'제48조',title:'가축방역관 등의 증표'},
 {law:'제60조',paragraph:4,type:'시행령',article:'제16조',title:'과태료의 부과기준'}
];
const delegationKey=(type,article,paragraph,item,subitem)=>[type,article,paragraph,item,subitem].join('|');
function subordinateCitations(doc,corpus){
 let cache=delegationCache.get(corpus);
 if(!cache){cache=new Map();delegationCache.set(corpus,cache);}
 if(cache.has(doc.id))return cache.get(doc.id);
 const citations=new Map();
 for(const e of corpus.filter(e=>['시행령','시행규칙'].includes(e.doc.type)&&clean(e.doc.title)===clean(doc.title)+e.doc.type)){
  const articles=activeArticles(e);
  for(const a of articles){
   const text=a.parts.map(p=>p.text).join('\n');
   const refs=references(text,e.doc,corpus);
   for(const [i,r] of refs.entries()){
    if(r.documentId!==doc.id)continue;
    let after=text.slice(r.end);
    const subitem=r.item!=null?after.match(/^\s*([가-힣])\s*목/u):null;
    if(subitem)after=after.slice(subitem[0].length);
    after=after.replace(/^\s*각\s*(?:호|목)\s*외의\s*부분/u,'');
    // The governing words can follow the last citation in a list.
    let end=r.end;
    for(const next of refs.slice(i+1)){
     if(next.documentId!==doc.id||!/^\s*(?:[,，ㆍ·]\s*|및\s*|또는\s*)+$/u.test(text.slice(end,next.start)))break;
     end=next.end;
    }
    if(end!==r.end&&!subitem)after=text.slice(end);
    after=after.replace(/^\s*(?:본문|단서|전단|후단)?\s*\([^()]{0,140}에서\s*준용하는\s*경우를\s*포함한다\)/u,'');
    if(!/^\s*(?:(?:본문|단서|전단|후단)\s*)?(?:에\s*따[른라]|에서|의\s*규정에\s*따[른라])/u.test(after))continue;
    const key=delegationKey(e.doc.type,r.articleNumber,r.paragraph,r.item,subitem?.[1]);
    const list=citations.get(key)||[];
    const quote=after.match(/^\s*(?:(?:본문|단서|전단|후단)\s*)?(?:에서(?:\s*말하는)?|에\s*따른)\s*[“"‘]([^”"’]+)[”"’]/u)?.[1];
    list.push({documentId:e.doc.id,articleNumber:a.number,quote:quote||''});
    citations.set(key,list);
   }
  }
  for(const row of verifiedDelegationProvisions){
   const destinations=row.ordered||[[row.article,row.title]];
   if(e.doc.type!==(row.type||'시행규칙')||!destinations.every(([number,title])=>articles.some(a=>a.number===number&&clean(a.title)===clean(title))))continue;
   const key=delegationKey(e.doc.type,row.law,row.paragraph);
   citations.set(key,destinations.map(([articleNumber],i)=>({documentId:e.doc.id,articleNumber,quote:'',reviewed:true,order:row.ordered?i:null})));
  }
 }
 cache.set(doc.id,citations);return citations;
}
export function delegationReferences(text,doc,target,corpus){
 if(!target?.articleNumber||doc.type!=='법률'||clean(doc.title)!=='가축전염병예방법')return [];
 const result=[];
 const positions=[...text.matchAll(/\S/gu)].map(m=>m.index);
 const phrases=[...squash(text).matchAll(/(대통령령|농림축산식품부령)으로정(?:하(?:는|다|고|며|여야|도록)|한(?:다)?|할)/gu)]
  .map(m=>({word:m[1],compact:m[0],start:positions[m.index],end:positions[m.index+m[0].length-1]+1}));
 if(!phrases.length)return result;
 const units=target.wholeArticle||target.paragraph&&!target.item?legalUnits({number:target.articleNumber,parts:[{text,page:1}]}).units:[];
 const citations=subordinateCitations(doc,corpus);
 for(const m of phrases){
  const type=m.word==='대통령령'?'시행령':'시행규칙';
  const unit=units.filter(u=>m.start>=u.start&&m.start<u.end).at(-1);
  const scope=unit?.paragraph==null&&!target.wholeArticle?target:unit||target;
  const start=unit?.start??0,end=unit?.end??text.length;
  const markers=scope.item==null?[]:[...text.slice(start,end).matchAll(/(?:^|\n)[ \t]*([가-하])\.[ \t]*(?=\S)/gu)];
  const marker=markers.findLastIndex(mark=>start+mark.index<=m.start);
  const subitem=markers[marker]?.[1];
  const low=marker<0?start:start+markers[marker].index;
  const high=markers[marker+1]?start+markers[marker+1].index:end;
  const candidates=citations.get(delegationKey(type,target.articleNumber,scope.paragraph,scope.item,subitem))||[];
  const firstItem=unit&&!unit.item?units.find(u=>u.item&&u.paragraph===unit.paragraph):null;
  const scopeEnd=firstItem?.start??high;
  const scopePhrases=phrases.filter(other=>other.word===m.word&&other.start>=low&&other.start<scopeEnd);
  const context=squash(text.slice(low,high));
  const position=squash(text.slice(low,m.start)).length;
  const quoted=candidates.filter(c=>{
   const quote=squash(c.quote),offset=quote.indexOf(m.compact);
   return offset>=0&&context.slice(position-offset,position-offset+quote.length)===quote;
  });
  const matches=candidates.some(c=>c.order!=null)
   ?candidates.filter(c=>candidates.length===scopePhrases.length&&c.order===scopePhrases.indexOf(m))
   :quoted.length?quoted:scopePhrases.length===1?candidates:candidates.filter(c=>c.reviewed);
  const unique=new Map(matches.map(c=>[c.documentId+'|'+c.articleNumber,c]));
  if(unique.size!==1)continue;
  const [{documentId,articleNumber}]=unique.values();
  result.push({documentId,articleNumber,start:m.start,end:m.end,label:text.slice(m.start,m.end),kind:'delegation'});
 }
 return result;
}
export function referencesForParts(parts,doc,corpus,target=null){
 let offset=0;const spans=parts.map(p=>{const text=p.display||p.text,span={...p,rendered:text,start:offset,end:offset+text.length};offset=span.end+1;return span;}),joined=spans.map(p=>p.rendered).join('\n');
 const all=[...references(joined,doc,corpus),...annexReferences(joined,doc,corpus),...delegationReferences(joined,doc,target,corpus)].sort((a,b)=>a.start-b.start);
 return spans.map(({rendered,start,end,...part})=>({...part,references:all.flatMap(r=>{const a=Math.max(start,r.start),b=Math.min(end,r.end);return a<b?[{...r,start:a-start,end:b-start,label:rendered.slice(a-start,b-start)}]:[];})}));
}
const addRefs=referencesForParts;
function sopUnits(parts){
 const src=source(parts),markers=[...src.text.matchAll(/(?:^|\n)[ \t]*(\d+(?:\.\d+)+)\.?[ \t]*(?=[가-힣「(<-])/gu)];
 return markers.map((m,i)=>{
  const depth=m[1].split('.').length;
  let end=src.text.length;
  for(let j=i+1;j<markers.length;j++)if(markers[j][1].split('.').length<=depth){end=markers[j].index;break;}
  // A new numbered subsection must not be absorbed into the previous unit.
  const boundary=/\n[ \t]*\d+\.[ \t]+(?=[가-힣<])/gu;boundary.lastIndex=m.index+1;const top=boundary.exec(src.text);if(top&&top.index<end)end=top.index;
  return {label:'절차 '+m[1],number:m[1],parts:slices(src,m.index,end),start:m.index,end};
 });
}
function questionIntent(question){
 if(/신고/u.test(question)&&/방법|절차|어떻게|신고사항|무슨내용/u.test(question))return 'reporting-method';
 if(/신고/u.test(question)&&/어디|누구|기관|신고처/u.test(question))return 'reporting';
 if(/이동제한/u.test(question)&&/해제|언제|풀리|며칠/u.test(question))return 'release';
 if(/농장/u.test(question)&&/소독/u.test(question))return 'cleaning';
 return null;
}
function score(text,question){
 const terms=[...question.matchAll(/[가-힣A-Za-z]{2,}/gu)].map(m=>m[0].replace(/(?:인가요|하나요|되나요|에서는|에게|으로|에서|은|는|을|를|의|이|가)$/u,''));
 return terms.filter(t=>t.length>1&&!['어디','어떻게','무엇','알려','주세요','구제역','발생하면'].includes(t)&&squash(text).includes(t)).length;
}
function selectFocus(group,question,mode){
 if(mode==='classification')return group.classificationFocus||[];
 if(mode==='definition'||group.match==='방역지역 정의 연결')return [{label:group.locator||group.heading,parts:group.parts}];
 if(['form','table','figure'].includes(group.kind))return [];
 const intent=questionIntent(question);
 if(group.docType==='SOP'){
  if(group.sopFocus)return group.sopFocus.map(u=>({...u,note:'SOP 항목 발췌 · 이어지는 페이지와 전체 절의 조건을 함께 확인하세요.'}));
  if(intent==='cleaning'){
   const src=source(group.parts),start=src.text.match(/(?:^|\n)[ \t]*(?:<\s*기본원칙\s*>|\d+\.[ \t]*기본원칙)[^\n]*\n/u);
   if(start){const tail=src.text.slice(start.index+start[0].length),end=tail.search(/\n[ \t]*\d+\.[ \t]+[가-힣]/u);return [{label:'기본원칙',parts:slices(src,start.index,end<0?src.text.length:start.index+start[0].length+end)}];}
  }
  const units=sopUnits(group.parts);
  if(intent==='reporting'||intent==='reporting-method'){
   const u=units.find(u=>u.number==='1.1');if(!u)return [];
   const src=source(u.parts),at=intent==='reporting'?src.text.match(/즉시\s*(?:구제역\s*)?신고/u):null;
   return [{...u,parts:at?slices(src,at.index,src.text.length):u.parts,note:at?'신고처만 발췌 · 신고요건과 후속 조치는 전체 원문에서 확인하세요.':null}];
  }
  if(intent==='release'||intent==='cleaning'){
   const top=units.filter(u=>u.number.startsWith('1.')&&u.number.split('.').length===2);
   if(top.length)return top.slice(0,3);
   const src=source(group.parts),numbered=[...src.text.matchAll(/(?:^|\n)[ \t]*(\d+)\.[ \t]+(?=[가-힣])/gu)];
   if(numbered.length)return [{label:'절차 '+numbered[0][1],parts:slices(src,numbered[0].index,numbered[1]?.index??src.text.length)}];
   return [];
  }
  return [];
 }
 const article=group.article;if(!article)return [];
 const parsed=legalUnits(article),explicit=question.match(/제\s*\d+\s*조(?:\s*의\s*\d+)?(?:\s*제\s*(\d+)\s*항)?(?:\s*제\s*(\d+)\s*호)?/u);
 if(explicit&&(explicit[1]||explicit[2])){
  const matched=parsed.units.filter(u=>(!explicit[1]||u.paragraph===Number(explicit[1]))&&(!explicit[2]||u.item===Number(explicit[2])));
  return matched.length===1?matched:[];
 }
 if(mode==='material'||mode==='ranked'){
  return (group.materialScopes||group.retrievalScopes||[]).flatMap(scope=>{
   const u=parsed.units.find(u=>u.paragraph===scope.paragraph&&u.item===scope.item);if(!u)return [];
   const parent=parsed.units.find(p=>!p.item&&p.paragraph===u.paragraph);
   const first=parsed.units.find(p=>p.item&&p.paragraph===u.paragraph);
   const context=u.item&&first?slices(parsed.src,parent.start,first.start):[];
   return [{...u,parts:[...context,...u.parts],note:u.item?'해당 항의 적용 조건과 관련 호를 함께 발췌했습니다. 다른 호와 전체 맥락은 전체 조문에서 확인하세요.':null}];
  });
 }
 const parents=parsed.units.filter(u=>!u.item);
 if(mode==='topic')return parents.filter(u=>u.paragraph===1||!u.paragraph).slice(0,1);
 if(intent==='reporting'||intent==='reporting-method')return parents.filter(u=>u.paragraph===1||intent==='reporting-method'&&group.docType==='시행규칙'&&[3,4].includes(u.paragraph));
 const ranked=parents.map(u=>({...u,rank:score(u.parts.map(p=>p.text).join(' '),question)})).sort((a,b)=>b.rank-a.rank);
 if(ranked[0]?.rank>0)return ranked.slice(0,2).filter(u=>u.rank===ranked[0].rank);
 if(parents.length===1)return parents;
 return [];
}
export function presentResults(corpus,result,question){
 const originalQuestion=question;question=normalizeQuestion(question);
 const groups=[];
 for(const row of result.results){
  const entry=corpus.find(e=>e.doc.id===row.documentId);if(!entry)continue;
  let article=null;
  const number=row.heading?.match(/제\s*\d+\s*조(?:의\s*\d+)?/u)?.[0];
  if(number&&!(['form','table'].includes(row.kind)))article=articleIn(entry,clean(number),result.asOf);
  if(!article&&row.match==='정의 항목 일치'||!article&&row.match==='방역지역 정의 연결'){
   article=activeArticles(entry,result.asOf).find(a=>a.title==='정의'&&a.parts.some(p=>p.page===row.page&&p.text.includes(row.text)))||null;
   if(article)article=articleIn(entry,article.number,result.asOf);
  }
  const key=row.documentId+'|'+(row.sopKey||article?.number||row.heading)+'|'+(row.scenario||'')+'|'+(row.match.includes('정의')?row.heading:'');
  let group=groups.find(g=>g.key===key);
  if(!group){group={...row,key,doc:entry.doc,article,parts:[],fullParts:[],focus:[]};groups.push(group);}
  if(!group.parts.some(p=>p.page===row.page&&p.text===row.text))group.parts.push({page:row.page,text:row.text,display:row.display||readable(row.text)});
 }
 for(const g of groups){
  g.fullParts=uniqueParts(g.article?.parts||g.parts).map(p=>({page:p.page,text:p.text,display:p.display||readable(p.text)}));
  const location=g.article?locate(g.article,g.parts):null;
  g.locator=location?.label||g.article?.number||(['form','table'].includes(g.kind)?g.heading:g.sopKey?g.heading:'SOP 절차');
  if(g.docType!=='SOP'&&!g.article)g.locator=['form','table','figure'].includes(g.kind)?g.heading:'PDF '+g.page+'쪽 · 관련 후보';
  g.articleNumber=g.article?.number||null;g.articleTitle=g.article?.title||g.heading;
  g.target=g.article?{documentId:g.documentId,articleNumber:g.article.number,paragraph:location?.paragraph||null,item:location?.item||null}:null;
  if(g.kind==='table'){const entry=corpus.find(e=>e.doc.id===g.documentId),a=entry.index.annexes.find(a=>a.part.page===g.page&&a.heading===g.heading);if(a)g.annexExcerpt=annexExcerpt(entry,a,question);}
  if(g.annexExcerpt){g.locator=g.annexExcerpt.label+' · '+(g.annexExcerpt.selected.map(u=>u.label).join(' · ')||'항목 선택');g.articleTitle=g.heading.split(' · ').at(-1).replace(/^\[[^\]]+\]\s*/u,'');}
  g.focus=selectFocus(g,question,result.mode).map(u=>({label:u.label,note:u.note,paragraph:u.paragraph,item:u.item,parts:addRefs(u.parts,g.doc,corpus,g.target?{...g.target,paragraph:u.paragraph??g.target.paragraph,item:u.item??g.target.item}:null)}));
  if(g.focus.length===1){g.locator=g.focus[0].label;if(g.target&&g.focus[0].paragraph!==undefined)g.target={...g.target,paragraph:g.focus[0].paragraph,item:g.focus[0].item};}
  g.needsContext=g.docType==='SOP'&&g.focus.some(u=>/(?:아래|다음)[^.]{0,45}(?:검사|절차)/u.test(u.parts.map(p=>p.text).join(' ').replace(/\s+/gu,' ')));
  if(g.annexExcerpt){const entry=corpus.find(e=>e.doc.id===g.documentId);g.fullParts=entry.index.pages.filter(p=>p.page>=g.page&&p.page<=(g.endPage||g.page)).map(p=>({...p,display:readable(p.text)}));}
  g.fullParts=addRefs(g.fullParts,g.doc,corpus,g.articleNumber?{articleNumber:g.articleNumber,wholeArticle:true}:null);
  g.primary=result.mode==='procedure'?g.docType==='SOP':result.mode==='zone'?g.match==='방역지역 정의 연결':true;
  if(result.mode==='topic')g.primary=g.topicPrimary;
  if(result.mode==='material')g.primary=g.materialPrimary;
  if(result.mode==='ranked')g.primary=g.retrievalPrimary;
  if(g.match==='SOP 관련 후보')g.primary=false;
  if(result.mode==='related')g.primary=false;
  delete g.article;
 }
 if(!groups.some(g=>g.primary)&&!['related','ranked'].includes(result.mode))for(const g of groups)g.primary=true;
 groups.sort((a,b)=>({'법률':0,'시행령':1,'시행규칙':2,'고시':3,'SOP':4}[a.docType]??9)-({'법률':0,'시행령':1,'시행규칙':2,'고시':3,'SOP':4}[b.docType]??9));
 return {groups,question:originalQuestion,scope:questionIntent(question)};
}
export function articleDetail(corpus,target){
 const entry=corpus.find(e=>e.doc.id===target.documentId),article=entry&&articleIn(entry,target.articleNumber,target.asOf||entry.asOf||entry.doc.from);
 if(!article)return {error:'이 기준일에 게시된 해당 조문을 찾지 못했습니다.'};
 const {units}=legalUnits(article),selected=units.filter(u=>(!target.paragraph||u.paragraph===Number(target.paragraph))&&(target.item?u.item===Number(target.item):!target.paragraph||!u.item));
 const scope=selected.length===1?selected[0]:null;
 const citations=[];
 for(const e of corpus){
  if(e.doc.type==='SOP')continue;
  const seen=new Set();
  for(const a of activeArticles(e,target.asOf||e.asOf||e.doc.from)){
   if(seen.has(a.number)||e.doc.id===entry.doc.id&&a.number===article.number)continue;seen.add(a.number);
   const match=references(a.parts.map(p=>p.text).join('\n'),e.doc,corpus).find(r=>r.documentId===entry.doc.id&&r.articleNumber===article.number&&(!target.paragraph||!r.paragraph||r.paragraph===Number(target.paragraph))&&(!target.item||!r.item||r.item===Number(target.item)));
   if(match)citations.push({documentId:e.doc.id,articleNumber:a.number,title:e.doc.title,articleTitle:a.title,label:match.label});
  }
 }
 return {doc:entry.doc,number:article.number,title:article.title,target,scopeLabel:scope?.label||article.number,
  scope:scope?addRefs(scope.parts,entry.doc,corpus,target):[],
  parts:addRefs(article.parts.map(p=>({page:p.page,text:p.text,display:p.display||readable(p.text)})),entry.doc,corpus,{articleNumber:article.number,wholeArticle:true}),
  citations,scopeMissing:Boolean((target.paragraph||target.item)&&!scope)};
}
