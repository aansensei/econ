const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),core=require(path.join(root,'chapter910.js'));
const dataCode=fs.readFileSync(path.join(root,'chapter910-data.js'),'utf8'),main=fs.readFileSync(path.join(root,'chapter910.js'),'utf8');
const audit=JSON.parse(fs.readFileSync(path.join(root,'chapter910-assets/source-audit.json'),'utf8'));
const storage=new Map([['econ302_stats','{"existing":{"attempts":2}}'],['econ302_ch6_v1','{"existing":true}'],['econ302_ch78_v1','{"existing":true}']]);
function load(hash='#review',random=Math.random){
 const nodes=new Map(),timers={cleared:[]};
 function node(id){if(!nodes.has(id))nodes.set(id,{innerHTML:'',hidden:false,handlers:{},children:[],classList:{toggle(){}},addEventListener(name,fn){this.handlers[name]=fn;},querySelector(){return null;},append(child){this.children.push(child);},setAttribute(){},scrollIntoView(){},showModal(){this.open=true;},close(value){this.returnValue=value;this.open=false;this.handlers.close?.();}});return nodes.get(id);}
 const context=vm.createContext({Math:Object.assign(Object.create(Math),{random}),window:{scrollTo(){}},document:{getElementById:node,querySelectorAll(){return [];},createElement(){return node('warning');}},location:{hash},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},setInterval(){return 1;},clearInterval:id=>timers.cleared.push(id),console});
 vm.runInContext(dataCode,context);const end=main.lastIndexOf('}');
 vm.runInContext(main.slice(0,end)+'globalThis.testAPI={selectedQuestions,show,check,start,submit,card,getState:()=>state};'+main.slice(end),context);
 return {api:context.testAPI,data:JSON.parse(JSON.stringify(context.window.CHAPTER910_DATA)),node,location:context.location,timers};
}
let model=load('#review',()=>0);const data=model.data,questions=data.questions,active=questions.filter(q=>!q.withdrawn);

// Answer keys transcribed by eye from the rendered PDF pages (bold option in each bracket, or the Answer line).
const WORD={I:'an increase',D:'a decrease',N:'no change',A:'an ambiguous-change'},w=s=>s.split('').map(x=>WORD[x]);
const SHOCK_KEYS={
 '1_1':['an exogenous increase','a steeper'],'1_2':['an exogenous increase','a steeper'],'1_3':['an exogenous decrease','a flatter'],
 '2_1':w('IDDDAADD'),'2_2':w('DIIIAAII'),'3_1':w('IIDIIDAI'),'3_2':w('DDIDDIAD'),
 '4_1':w('NDNN'),'4_2':w('NINN'),'4_3':w('IIII'),'4_4':w('DDDD'),'4_5':w('NINN'),'4_6':w('NDNN'),'4_7':w('IDII'),'4_8':w('DIDD'),
 '4_9':w('NINN'),'4_10':w('NDNN'),'4_11':w('IIII'),'4_12':w('IDII'),'4_13':w('NINN'),'4_14':w('NINN'),'4_15':w('IDII'),'4_16':w('DIDD'),
 '6_1':['over-estimate','under-estimate','over-estimate','over-estimate'],
 '6_2':['under-estimate','over-estimate','under-estimate','under-estimate'],
 '7_1':[...w('DID'),'failure'],'7_2':[...w('IDI'),'failure'],'7_3':[...w('NNN'),'satisfaction'],'7_4':[...w('NNN'),'satisfaction'],
 '8_1':['increase','ambiguously change','increase','increase'],'8_2':['decrease','ambiguously change','decrease','decrease'],
 '9_18':['higher than','higher'],'9_19':['much less likely','much less likely']
};
const MCQ_KEYS={5:'CBBBACDDC',9:'ACDABCBACBAADDBBA'};
const keyOf=q=>q.pool+'_'+q.number;
assert.equal(questions.filter(q=>q.type==='shock').length,Object.keys(SHOCK_KEYS).length);
assert.equal(questions.filter(q=>q.type==='mcq').length,MCQ_KEYS[5].length+MCQ_KEYS[9].length);
for(const q of questions){
 if(q.type==='shock')assert.deepEqual(q.fields.map(f=>f.opts[f.ans]),SHOCK_KEYS[keyOf(q)],q.id);
 else{assert.equal('ABCD'[q.ans],MCQ_KEYS[q.pool][q.number-1],q.id);assert.equal(q.keyText,'Answer: '+'ABCD'[q.ans],q.id);}
}
assert.deepEqual(questions.flatMap(q=>(q.fields||[]).map(f=>f.opts[f.ans])),audit.bracketKeys);

// source file integrity
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,data.source.url))).digest('hex'),data.source.sha256);
assert.equal(audit.source.sha256,data.source.sha256);
assert.equal(data.source.pages,22);assert.equal(audit.pages.length,22);
for(let page=1;page<=22;page++)assert(fs.existsSync(path.join(root,'chapter910-assets/source-pages/page-'+page+'.png')));

// question bank shape
assert.equal(questions.length,59);assert.equal(new Set(questions.map(q=>q.id)).size,59);assert.deepEqual(questions.map(q=>q.id),audit.questionIds);
// Pool 9 Questions 16-19 were withdrawn by the professor on Dec 1 (Canvas announcement); they stay in the source PDF but not in the bank.
assert.deepEqual(questions.filter(q=>q.withdrawn).map(q=>q.id),['c910p9_16','c910p9_17','c910p9_18','c910p9_19']);assert(data.withdrawnNote.includes('16-19'));
const sizes={1:3,2:2,3:2,4:16,5:9,6:2,7:4,8:2,9:15},worth={1:2,2:3,3:3,4:2,5:1,6:2,7:2,8:2,9:1};
assert.equal(data.pools.length,9);
for(const pool of data.pools){const items=active.filter(q=>q.pool===pool.id);assert.equal(items.length,sizes[pool.id],'pool '+pool.id);assert.deepEqual(items.map(q=>q.number),items.map((_,i)=>i+1));assert.equal(pool.pts,worth[pool.id]);assert(items.every(q=>q.pts===worth[pool.id]));}
assert.equal(active.length,55);assert.equal(active.reduce((n,q)=>n+q.pts,0),90);assert.equal(questions.reduce((n,q)=>n+q.pts,0),94);

// every word of every page is carried by the title, instructions, pool headings and questions
const normalize=text=>text.replace(/\s+/g,'');
assert.equal(normalize(data.title+'\n'+data.instructions),normalize(audit.pages[0].text));
for(const page of audit.pages.slice(1)){
 let text='';
 for(const pool of data.pools){
  if(pool.page===page.number)text+=pool.title;
  text+=questions.filter(q=>q.pool===pool.id&&q.page===page.number).map(q=>q.originalText).join('');
 }
 assert.equal(normalize(text),normalize(page.text),'Full source page '+page.number);
}
for(const q of questions){
 const rebuilt=q.type==='mcq'?q.number+'.'+q.stem+q.opts.map((o,i)=>String.fromCharCode(65+i)+'.'+o).join('')+q.keyText:q.number+'.'+q.stem+q.fields.map(f=>f.sourceLine).join('');
 assert.equal(normalize(rebuilt),normalize(q.originalText),q.id);
 assert(!/[–—ﬀ-ﬄ]|[A-Za-z][0-9_][A-Za-z]/.test(JSON.stringify(q)),q.id+' has a broken character');
}

// grading: full marks, partial credit per part, empty answers
for(const q of questions){
 if(q.type==='mcq'){
  assert(q.opts.length===4||q.id==='c910p9_16');
  for(let a=0;a<q.opts.length;a++)assert.equal(core.grade(q,a).points,a===q.ans?q.pts:0);
  assert.equal(core.answered(q,q.opts.length),false);assert.equal(core.answered(q,q.ans),true);
 }else{
  const right=q.fields.map(f=>f.ans);
  assert.equal(core.grade(q,right).points,q.pts);assert.equal(core.grade(q,right).correct,true);
  right.forEach((_,i)=>{const one=right.slice();one[i]=(one[i]+1)%q.fields[i].opts.length;const r=core.grade(q,one);assert(Math.abs(r.points-q.pts*(right.length-1)/right.length)<1e-9);assert.equal(r.correct,false);});
  assert.equal(core.answered(q,right.slice(1)),false);assert.equal(core.answered(q,right),true);
 }
 assert.equal(core.grade(q,null).points,0);assert.equal(core.answered(q,null),false);
}

// quiz draw: 20 points with the practice plan
for(let trial=0;trial<200;trial++){
 const ids=core.draw(active),items=active.filter(q=>ids.includes(q.id)),count=p=>items.filter(q=>q.pool===p).length;
 assert.equal(new Set(ids).size,ids.length);assert.deepEqual(ids,items.map(q=>q.id));assert.equal(items.reduce((n,q)=>n+q.pts,0),20);
 assert.deepEqual([count(1),count(2)+count(3),count(4),count(5),count(6),count(7),count(8),count(9)],[1,1,2,3,1,1,1,2]);
}

// UI
assert(model.node('app').innerHTML.includes('55 câu'));assert(model.node('app').innerHTML.includes('0/90 điểm'));
const homeModel=load('');
for(const label of ['Ch 9/10 Potential Quiz','id="s-total">55</div>','90 points in the bank','left out because the professor removed them','Review Mode','Ôn theo Pool','Quiz Mode','Review Mistakes','Original PDF'])assert(homeModel.node('app').innerHTML.includes(label),label);
const shock=active[3],mcq=active.find(q=>q.type==='mcq'),state=model.api.getState();
state.answers[shock.id]=shock.fields.map((f,i)=>i===0?(f.ans+1)%f.opts.length:f.ans);model.api.check(shock.id);
assert(Math.abs(state.results[shock.id].points-3*7/8)<1e-9);assert(model.node('app').innerHTML.includes('Đúng một phần: 2.625/3 điểm'));
state.answers[mcq.id]=mcq.ans;model.api.check(mcq.id);assert(model.node('app').innerHTML.includes('Đúng: 1/1 điểm'));
model=load('#mistakes');assert.equal(model.api.selectedQuestions().length,1);
// Theo Pool view: unshuffled, grouped by pool in the order of the professor's answer file
model=load('#pools',()=>0.99);
const ids=()=>JSON.stringify(model.api.selectedQuestions().map(q=>q.id));
assert.equal(ids(),JSON.stringify(active.map(q=>q.id)),'pools view keeps source order');
const poolHtml=model.node('app').innerHTML;
assert(poolHtml.includes('Ôn theo Pool'));assert(!poolHtml.includes('data-refresh'));assert(poolHtml.includes('id="pool-filter"'));
let lastAt=-1;for(const pool of data.pools){const at=poolHtml.indexOf('<h2 class="pool-heading">'+pool.title);assert(at>lastAt,'pool heading order '+pool.id);lastAt=at;}
model.api.getState().pool='9';assert.equal(ids(),JSON.stringify(active.filter(q=>q.pool===9).map(q=>q.id)));assert.equal(model.api.selectedQuestions().length,15);
model.api.getState().pool='4';assert.equal(ids(),JSON.stringify(active.filter(q=>q.pool===4).map(q=>q.id)));assert.equal(model.api.selectedQuestions().length,16);
model.api.show('source');assert(model.node('app').innerHTML.includes('The remining 50%'));assert.equal((model.node('app').innerHTML.match(/Trang gốc \d+/g)||[]).length,22);
model.api.start();const quiz=model.api.getState().quiz;assert(Math.abs(quiz.deadline-Date.now()-1800000)<5000);
for(const id of quiz.ids){const q=questions.find(item=>item.id===id);quiz.answers[id]=q.type==='mcq'?q.ans:q.fields.map(f=>f.ans);}
(async()=>{
 await model.api.submit(true);assert.equal(quiz.submitted,true);assert(model.node('app').innerHTML.includes('20/20 điểm'));
 model=load('#review');
 const dialog=model.node('reset-dialog');let resetting=model.node('reset-progress').handlers.click();dialog.close('ok');await resetting;
 model=load('#review');assert(!model.node('app').innerHTML.includes('class="feedback'));

 // other pages keep their own storage and link here
 assert.equal(storage.get('econ302_stats'),'{"existing":{"attempts":2}}');assert.equal(storage.get('econ302_ch6_v1'),'{"existing":true}');assert.equal(storage.get('econ302_ch78_v1'),'{"existing":true}');
 for(const file of ['index.html','Econ302_Ch1-4_Quiz_Study.html','midterm.html','chapter6.html','chapter78.html','practice.html','cheatsheet.html'])assert(fs.readFileSync(path.join(root,file),'utf8').includes('href="chapter910.html"'),file+' links to Chapter 9/10');
 const html=fs.readFileSync(path.join(root,'chapter910.html'),'utf8');
 for(const href of ['index.html','chapter6.html','chapter78.html','practice.html','midterm.html'])assert(html.includes('href="'+href+'"'),href);
 assert(html.includes('data-view="pools"'));assert(html.includes('chapter910.js?v=20261202.1')&&html.includes('chapter910-data.js?v=20261202.1'));
 for(const file of ['chapter910.js','chapter910-data.js','midterm.css','chapter6.css'])assert(fs.existsSync(path.join(root,file)));
 console.log('PASS: Chapter 9/10 source wording and keys (59 source questions with 164 keyed answers, 22 pages; 55 questions in the bank after the Dec 1 removal of Pool 9 Q16-19), grading, quiz draw, UI, storage isolation, navigation links.');
})().catch(error=>{console.error(error);process.exitCode=1;});
