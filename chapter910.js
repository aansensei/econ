'use strict';

const Chapter910Core=(()=>{
 function answered(q,answer){return q.type==='mcq'?Number.isInteger(answer)&&answer>=0&&answer<q.opts.length:Array.isArray(answer)&&answer.length===q.fields.length&&answer.every((a,i)=>Number.isInteger(a)&&a>=0&&a<q.fields[i].opts.length);}
 function grade(q,answer){
  const hits=q.type==='mcq'?[Number.isInteger(answer)&&answer===q.ans]:q.fields.map((field,i)=>Array.isArray(answer)&&answer[i]===field.ans);
  const correctParts=hits.filter(Boolean).length,totalParts=hits.length;
  return {hits,correctParts,totalParts,points:q.pts*correctParts/totalParts,max:q.pts,correct:correctParts===totalParts};
 }
 function shuffle(items,random=Math.random){
  const shuffled=items.slice();
  for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
  return shuffled;
 }
 const QUIZ_PLAN=[[[1],1],[[2,3],1],[[4],2],[[5],3],[[6],1],[[7],1],[[8],1],[[9],2]];
 function draw(questions,random=Math.random){
  const selected=new Set();
  for(const [pools,count] of QUIZ_PLAN)shuffle(questions.filter(q=>pools.includes(q.pool)).map(q=>q.id),random).slice(0,count).forEach(id=>selected.add(id));
  return questions.filter(q=>selected.has(q.id)).map(q=>q.id);
 }
 return {answered,grade,draw,shuffle};
})();
if(typeof module!=='undefined')module.exports=Chapter910Core;

if(typeof document!=='undefined'){
 const DATA=window.CHAPTER910_DATA,questions=DATA.questions.filter(q=>!q.withdrawn),byId=new Map(questions.map(q=>[q.id,q]));
 const app=document.getElementById('app'),key='econ302_ch910_v1';
 let state={answers:{},results:{},history:{},pool:'all',quiz:null},view='home',tick=null;
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved&&saved.answers&&saved.results&&saved.history)state={...state,...saved};}catch(error){}
 if(!['all','1','2','3','4','5','6','7','8','9'].includes(state.pool))state.pool='all';
 if(state.quiz&&(!Array.isArray(state.quiz.ids)||!state.quiz.ids.length||!state.quiz.ids.every(id=>byId.has(id))||!Number.isFinite(state.quiz.deadline)))state.quiz=null;
 const escape=text=>String(text??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const points=value=>String(Number(value.toFixed(3)));
 const total=questions.length,totalPoints=questions.reduce((n,q)=>n+q.pts,0),pages=DATA.source.pages;
 const sourceUrl=page=>encodeURI(DATA.source.url)+'#page='+page;
 const pageImage=page=>'chapter910-assets/source-pages/page-'+page+'.png';
 function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch(error){document.getElementById('storage-warning').hidden=false;}}
 function home(){
  const histories=questions.map(q=>state.history[q.id]).filter(h=>h?.attempts>0);
  const attempts=histories.reduce((n,h)=>n+h.attempts,0),correct=histories.reduce((n,h)=>n+h.attempts-h.wrong,0);
  const mastered=questions.filter(q=>state.results[q.id]?.correct).length;
  const mistakes=questions.filter(q=>state.history[q.id]?.wrong>0).length;
  const session=state.quiz;
  app.innerHTML=`<section class="chapter-home" aria-labelledby="home-title"><h1 id="home-title">Econ 302 · Ch 9/10 Potential Quiz</h1><p class="home-subtitle">UW-Madison · Chapters 9 and 10 (two-period model, Ricardian equivalence, credit market imperfections) · 30 minutes per quiz, 20-point quiz simulation</p><p class="home-note">${total} questions across 9 pools, ${totalPoints} points in the bank.${DATA.withdrawnNote?' Pool 9 Questions 16-19 are left out because the professor removed them on Dec 1 (Canvas announcement).':''} Multi-part questions split their points evenly across the parts (a study convention: the PDF only gives points per question). Your Chapter 9/10 progress is saved on this device.</p><div class="stat-grid" aria-label="Chapter 9/10 progress"><div class="stat-card"><div class="num" id="s-total">${questions.length}</div><div class="lbl">Gradeable Questions</div></div><div class="stat-card"><div class="num" id="s-attempted">${histories.length}</div><div class="lbl">Attempted</div></div><div class="stat-card"><div class="num" id="s-pct">${attempts?Math.round(correct/attempts*100):0}%</div><div class="lbl">Accuracy</div></div><div class="stat-card"><div class="num" id="s-mastered">${mastered}</div><div class="lbl">Mastered (Last ✓)</div></div></div><p class="stats-note">Accuracy counts fully correct question attempts. Individual answer parts still receive partial credit.</p><div class="mode-cards"><section class="mode-card"><h2>📖 Review Mode</h2><p>All ${total} questions across 9 pools, in random order. Check answers and get instant feedback. Retry wrong answers.</p><button class="btn" data-home-review>Start Review</button></section><section class="mode-card"><h2>🗂 Ôn theo Pool</h2><p>${total} câu chia theo 9 pools, không trộn, đúng thứ tự trong file đáp án của cô. Lọc từng Pool để ôn dạng bài. Tiến độ dùng chung với Review.</p><button class="btn" data-home-pools>Ôn theo Pool</button></section><section class="mode-card"><h2>⏱ Quiz Mode</h2><p>30 minutes for a 20-point practice quiz drawn across the 9 pools. Submit for your score. Your quiz is saved as you work.</p><button class="btn" ${session?'data-resume':'data-view="quiz"'}>${session?(session.submitted?'View Last Quiz':'Resume Quiz'):'Start Quiz'}</button></section><section class="mode-card"><h2>❌ Review Mistakes</h2><p>${mistakes} questions previously missed. Practice them again and check each answer against the original key.</p><button class="btn" data-home-mistakes>View Mistakes</button></section><section class="mode-card"><h2>📄 Original PDF</h2><p>Read the full instructions and all ${pages} original pages. Questions, choices and answer keys follow the source PDF.</p><button class="btn" data-view="source">View Source</button></section></div></section>`;
 }
 function selectedQuestions(){
  const qs=questions.filter(q=>(state.pool==='all'||q.pool===Number(state.pool))&&(view!=='mistakes'||state.history[q.id]?.wrong>0));
  if(view!=='review')return qs;
  if(!Array.isArray(state.reviewOrder)||state.reviewOrder.length!==questions.length||new Set(state.reviewOrder).size!==questions.length||!state.reviewOrder.every(id=>byId.has(id))){
   state.reviewOrder=Chapter910Core.shuffle(questions.map(q=>q.id));save();
  }
  const selected=new Set(qs.map(q=>q.id));
  return state.reviewOrder.filter(id=>selected.has(id)).map(id=>byId.get(id));
 }
 function feedback(q,result){
  if(!result)return '';
  const status=result.correct?'correct':result.points>0?'partial':'incorrect';
  let html=`<div class="feedback ${status}" role="status"><strong>${result.correct?'Đúng':result.points>0?'Đúng một phần':'Chưa đúng'}: ${points(result.points)}/${q.pts} điểm</strong>`;
  if(q.type==='mcq')html+=`<p class="source-text">${escape(q.keyText)}<br>${String.fromCharCode(65+q.ans)}. ${escape(q.opts[q.ans])}</p>`;
  else html+='<ul class="answer-key-list">'+q.fields.map((field,i)=>`<li>${result.hits[i]?'✓':'✗'} ${escape(field.label)}<br><strong>${escape(field.opts[field.ans])}</strong> (${points(q.pts/q.fields.length)} điểm)</li>`).join('')+'</ul>';
  return html+'</div>';
 }
 function card(q,mode){
  const quiz=mode==='quiz',session=state.quiz,answer=(quiz?session.answers:state.answers)[q.id];
  const result=quiz?(session.submitted?session.results[q.id]:null):state.results[q.id],locked=!!result;
  const status=result?(result.correct?'correct':result.points>0?'partial':'incorrect'):'';
  let html=`<article class="card ${status}" data-q="${q.id}" id="q-${q.id}"><div class="card-head"><span class="source-question-number">Pool ${q.pool}, Question ${q.number}</span><span class="badge official">Official answer key</span><span>${q.pts} ${q.pts===1?'point':'points'}</span></div><div class="source-stem">${escape(q.stem)}</div>`;
  if(q.type==='mcq')html+='<div class="choices">'+q.opts.map((option,i)=>`<label class="${result&&i===q.ans?'answer':result&&answer===i?'wrong':''}"><input type="radio" name="${q.id}" value="${i}" ${answer===i?'checked':''} ${locked?'disabled':''}><span>${String.fromCharCode(65+i)}. ${escape(option)}</span></label>`).join('')+'</div>';
  else html+='<div class="shock-fields">'+q.fields.map((field,i)=>`<label class="shock-field ${result?(result.hits[i]?'answer':'wrong'):''}"><span class="source-line">${escape(field.sourceLine)}</span><select data-field="${i}" aria-label="Pool ${q.pool}, Question ${q.number}: ${'phần '+(i+1)}" ${locked?'disabled':''}><option value="">Chọn đáp án</option>${field.opts.map((option,j)=>`<option value="${j}" ${answer?.[i]===j?'selected':''}>${escape(option)}</option>`).join('')}</select></label>`).join('')+'</div>';
  if(!quiz)html+=`<div class="actions"><button class="btn small ${result?'secondary':''}" ${result?'data-retry':'data-check'}="${q.id}">${result?'Làm lại':'Check answer'}</button></div>`;
  html+=feedback(q,result)+`<p class="source-controls"><a class="source-page-link" href="${sourceUrl(q.page)}" target="_blank" rel="noopener">PDF gốc, trang ${q.page}</a></p><details class="original-page"><summary>Xem nguyên trang gốc ${q.page}</summary><img class="source-image" src="${pageImage(q.page)}" alt="Trang ${q.page} trong PDF gốc" loading="lazy"></details></article>`;
  return html;
 }
 function review(){
  const qs=selectedQuestions(),attempted=qs.filter(q=>state.results[q.id]),correct=attempted.filter(q=>state.results[q.id].correct).length;
  let html=`<div class="section-top"><div><p class="kicker">Module 3 | Chapter 9/10</p><h1>${view==='mistakes'?'Câu hay sai':view==='pools'?'Ôn theo Pool':'Chapter 9/10 Potential Quiz'}</h1></div><div class="actions">${view==='review'?'<button class="btn small secondary" data-refresh>Refresh ↺</button>':''}<a class="btn small secondary" href="${sourceUrl(1)}" target="_blank" rel="noopener">Mở PDF gốc</a></div></div><p>${view==='review'?'Câu hỏi được trộn ngẫu nhiên. Lựa chọn và đáp án giữ theo PDF gốc.':view==='pools'?'Không trộn. Câu hỏi chia theo từng Pool, đúng thứ tự trong file đáp án của cô. Dùng bộ lọc Pool để ôn từng Pool. Tiến độ dùng chung với Review.':'Câu hỏi, lựa chọn và đáp án giữ theo bản PDF. Thứ tự câu và các lựa chọn giữ như nguồn.'} Câu nhiều ô chia đều điểm cho từng ô.</p>`;
  if(view==='mistakes')html+='<p class="draft-notice">Giữ các câu từng làm sai, kể cả khi lần làm sau đã đúng.</p>';
  html+=`<div class="filters chapter6-filter"><label>Pool<select id="pool-filter" aria-label="Pool"><option value="all">All pools</option>${DATA.pools.map(pool=>`<option value="${pool.id}" ${state.pool===String(pool.id)?'selected':''}>${escape(pool.title.replace(/\n/g,' '))}</option>`).join('')}</select></label></div><p class="muted">${qs.length} câu | ${qs.reduce((n,q)=>n+(q.fields?.length||1),0)} phần trả lời | ${correct}/${qs.length} câu đúng trọn vẹn | ${points(attempted.reduce((n,q)=>n+state.results[q.id].points,0))}/${qs.reduce((n,q)=>n+q.pts,0)} điểm</p>`;
  let pool=null;
  for(const q of qs){if(view!=='review'&&q.pool!==pool){pool=q.pool;html+=`<h2 class="pool-heading">${escape(DATA.pools.find(p=>p.id===pool).title)}</h2>`;}html+=card(q,'review');}
  if(!qs.length)html+='<div class="empty">Chưa có câu phù hợp trong bộ đang chọn.</div>';
  app.innerHTML=html;
 }
 function source(){app.innerHTML=`<p class="kicker">Nguồn gốc | ${pages} trang</p><h1 class="source-document-title">${escape(DATA.title)}</h1><div class="source-controls"><a class="btn" href="${sourceUrl(1)}" target="_blank" rel="noopener">Đọc PDF gốc</a><a class="btn secondary" href="${encodeURI(DATA.source.url)}" download>Tải PDF gốc</a></div><section class="panel source-card"><h2>Hướng dẫn trong PDF</h2><div class="source-text">${escape(DATA.instructions)}</div></section><p>${total} câu trong ${DATA.pools.length} pools. Tổng ngân hàng: ${totalPoints} điểm. Trong PDF, đáp án của câu nhiều ô là lựa chọn được in đậm, đáp án MCQ là dòng Answer.</p><h2>Bản gốc theo từng trang</h2>${Array.from({length:pages},(_,i)=>`<details class="panel source-card"><summary>Trang gốc ${i+1}</summary><img class="source-image" src="${pageImage(i+1)}" alt="Trang ${i+1} trong PDF gốc" loading="lazy"></details>`).join('')}`;}
 function quizSetup(){
  const session=state.quiz;
  app.innerHTML=`<p class="kicker">Chapter 9/10</p><h1>Quiz 20 điểm</h1><div class="panel"><h2>30 phút, 20 điểm</h2><p>Bốc 1 câu Pool 1, 1 câu Pool 2 hoặc 3, 2 câu Pool 4, 3 câu Pool 5, 1 câu mỗi pool 6, 7, 8 và 2 câu Pool 9. Câu nhiều ô chia đều điểm cho từng ô.</p><p>Cách bốc này dùng để ôn tập; PDF chỉ quy định một tập con câu hỏi, không quy định số câu lấy từ từng pool. Giữ thứ tự nguồn của các câu được bốc và giữ nguyên thứ tự lựa chọn.</p><div class="actions">${session?`<button class="btn" data-resume>${session.submitted?'Xem bài đã nộp':'Tiếp tục bài đã lưu'}</button>`:''}<button class="btn ${session?'secondary':''}" data-start ${session&&!session.submitted?'disabled':''}>Bắt đầu bài mới</button></div></div>`;
 }
 function renderQuiz(){
  const session=state.quiz;if(!session){quizSetup();return;}
  const qs=session.ids.map(id=>byId.get(id));
  let html='<div class="section-top"><div><p class="kicker">Chapter 9/10 Quiz</p><h1>'+(session.submitted?'Kết quả đã lưu':'Quiz đang làm')+'</h1></div><button class="btn small secondary" data-view="quiz">Trang Quiz</button></div>';
  if(session.submitted)html+=`<section class="panel quiz-summary"><h2>${points(qs.reduce((n,q)=>n+session.results[q.id].points,0))}/20 điểm</h2><p>Mỗi phần trả lời được chấm riêng theo key PDF.</p></section>`;
  else html+='<p>30 phút cho toàn bài. Câu chưa trả lời được tính 0 điểm khi nộp.</p>';
  html+='<div class="question-jumps">'+qs.map(q=>`<button data-jump="${q.id}">Pool ${q.pool}, Q${q.number}</button>`).join('')+'</div>';
  let pool=null;
  for(const q of qs){if(q.pool!==pool){pool=q.pool;html+=`<h2 class="pool-heading">${escape(DATA.pools.find(p=>p.id===pool).title)}</h2>`;}html+=card(q,'quiz');}
  if(!session.submitted)html+='<button class="btn" data-submit>Nộp bài</button>';
  app.innerHTML=html;
 }
 function show(next){
  view=next;
  app.classList.toggle('home-view',view==='home');
  document.querySelectorAll('nav button[data-view]').forEach(button=>button.classList.toggle('active',button.dataset.view===(view==='session'?'quiz':view)));
  if(view==='home')home();else if(view==='source')source();else if(view==='quiz')quizSetup();else if(view==='session')renderQuiz();else review();
  location.hash=view;
  document.getElementById('clock').hidden=!(view==='session'&&state.quiz&&!state.quiz.submitted);
 }
 function record(q,result){const history=state.history[q.id]||{attempts:0,wrong:0};state.history[q.id]={attempts:history.attempts+1,wrong:history.wrong+(result.correct?0:1)};}
 async function refreshReview(){
  if(view!=='review')return;
  const qs=selectedQuestions(),dialog=document.getElementById('refresh-dialog');if(!qs.length||dialog.open)return;
  const scope=state.pool==='all'?'All pools':'Pool '+state.pool;
  document.getElementById('refresh-description').textContent=`Làm lại và trộn thứ tự ${qs.length} câu Review trong ${scope}? Câu trả lời và điểm Review của bộ này sẽ được xóa. Lịch sử câu sai và bài Quiz đã lưu được giữ lại.`;
  dialog.returnValue='cancel';
  const approved=await new Promise(resolve=>{dialog.addEventListener('close',()=>resolve(dialog.returnValue==='ok'),{once:true});dialog.showModal();});
  if(!approved||view!=='review')return;
  for(const q of qs){delete state.answers[q.id];delete state.results[q.id];}
  state.reviewOrder=Chapter910Core.shuffle(questions.map(q=>q.id));
  save();show('review');window.scrollTo(0,0);
 }
 async function resetProgress(){
  const dialog=document.getElementById('reset-dialog');if(dialog.open)return;
  dialog.returnValue='cancel';
  const approved=await new Promise(resolve=>{dialog.addEventListener('close',()=>resolve(dialog.returnValue==='ok'),{once:true});dialog.showModal();});
  if(!approved)return;
  clearInterval(tick);tick=null;
  const submitDialog=document.getElementById('confirm-dialog');if(submitDialog.open)submitDialog.close('cancel');
  state={answers:{},results:{},history:{},pool:'all',quiz:null};save();
  show(view==='session'?'home':view);window.scrollTo(0,0);
 }
 function start(){if(state.quiz&&!state.quiz.submitted)return;state.quiz={ids:Chapter910Core.draw(questions),answers:{},results:{},deadline:Date.now()+1800000,submitted:false};save();show('session');startClock();window.scrollTo(0,0);}
 async function submit(expired=false){
  const session=state.quiz;if(!session||session.submitted)return;
  if(!expired){const dialog=document.getElementById('confirm-dialog');const approved=await new Promise(resolve=>{dialog.addEventListener('close',()=>resolve(dialog.returnValue==='ok'),{once:true});dialog.showModal();});if(!approved||session!==state.quiz||session.submitted)return;}
  else{const dialog=document.getElementById('confirm-dialog');if(dialog.open)dialog.close('cancel');}
  for(const id of session.ids){const q=byId.get(id),answer=session.answers[id],result=Chapter910Core.grade(q,answer);session.results[id]=result;state.results[id]=result;state.answers[id]=Array.isArray(answer)?answer.slice():answer??null;record(q,result);}
  session.submitted=true;save();clearInterval(tick);document.getElementById('clock').hidden=true;show('session');window.scrollTo(0,0);
 }
 function startClock(){clearInterval(tick);const update=()=>{const session=state.quiz;if(!session||session.submitted){clearInterval(tick);return;}const left=Math.max(0,Math.ceil((session.deadline-Date.now())/1000));document.getElementById('clock-time').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');if(!left)submit(true);};update();if(state.quiz&&!state.quiz.submitted)tick=setInterval(update,1000);}
 function check(id){
  const q=byId.get(id);if(state.results[id])return;
  if(!Chapter910Core.answered(q,state.answers[id])){const el=document.getElementById('q-'+id);let warning=el.querySelector('.input-warning');if(!warning){warning=document.createElement('p');warning.className='warning input-warning';warning.setAttribute('role','alert');el.append(warning);}warning.textContent='Chọn đầy đủ đáp án trước khi Check answer.';return;}
  const result=Chapter910Core.grade(q,state.answers[id]);state.results[id]=result;record(q,result);save();show(view);
 }
 app.addEventListener('change',event=>{
  const el=event.target;if(el.id==='pool-filter'){state.pool=el.value;save();show(view);return;}
  const cardEl=el.closest('[data-q]');if(!cardEl)return;
  const id=cardEl.dataset.q,q=byId.get(id),answers=view==='session'?state.quiz.answers:state.answers;
  if((view==='session'&&state.quiz.submitted)||(view!=='session'&&state.results[id]))return;
  if(q.type==='mcq')answers[id]=Number(el.value);
  else{const a=Array.isArray(answers[id])?answers[id].slice():Array(q.fields.length).fill(null);a[Number(el.dataset.field)]=el.value===''?null:Number(el.value);answers[id]=a;}
  save();
 });
 app.addEventListener('click',event=>{const button=event.target.closest('button');if(!button)return;const d=button.dataset;if(d.jump)document.getElementById('q-'+d.jump).scrollIntoView({behavior:'smooth',block:'start'});else if('homeReview'in d||'homeMistakes'in d||'homePools'in d){state.pool='all';save();show('homeReview'in d?'review':'homePools'in d?'pools':'mistakes');}else if('refresh'in d)return refreshReview();else if(d.view)show(d.view);else if(d.check)check(d.check);else if(d.retry){delete state.results[d.retry];save();show(view);}else if('start'in d)start();else if('resume'in d){show('session');startClock();}else if('submit'in d)submit();});
 document.querySelectorAll('nav button[data-view]').forEach(button=>button.addEventListener('click',()=>show(button.dataset.view)));
 document.getElementById('reset-progress').addEventListener('click',resetProgress);
 document.getElementById('submit-top').addEventListener('click',()=>submit());
 const initial=location.hash.slice(1);show(['home','review','pools','mistakes','source','quiz','session'].includes(initial)?initial:'home');
 if(state.quiz&&!state.quiz.submitted)startClock();
}
