
'use strict';

/* Helpers */
function qs(sel){ return document.querySelector(sel); }
function esc(s){ return String(s||'').replace(/[&<>"']/g,function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"\'":'&#39;'})[c]; }); }

/* Storage keys */
var NAME_KEY='tt-name';
var GOAL_KEY='tt-goals';
var JKEY='tt-journal';

var editingId=null;

/* Load persisted data */
var goals=[]; var journal=[];
try{ goals=JSON.parse(localStorage.getItem(GOAL_KEY)||'[]')||[]; }catch(e){ goals=[]; }
try{ journal=JSON.parse(localStorage.getItem(JKEY)||'[]')||[]; }catch(e){ journal=[]; }

/* Welcome */
function renderWelcome(){
  var n = (localStorage.getItem(NAME_KEY)||'').trim();
  qs('#welcomeTitle').textContent = n ? ('Welcome back, '+n+'!') : 'Welcome!';
  qs('#welcomeSub').textContent = n ? 'Glad to see you again.' : 'Set your name once; we will remember it next time.';
  var input = qs('#nameInput');
  if(input && n && !input.value){ input.value = n; }
}
function saveName(){
  var v = (qs('#nameInput').value||'').trim();
  if(!v){ alert('Please enter a name'); return; }
  localStorage.setItem(NAME_KEY, v);
  renderWelcome();
}

/* ===== Vision Board (starter) ===== */
var VKEY='tt-vision';
var vision=[];
try{ vision=JSON.parse(localStorage.getItem(VKEY)||'[]'); }catch(e){ vision=[]; }

function saveVision(){ try{ localStorage.setItem(VKEY, JSON.stringify(vision)); }catch(e){} }

function renderVision(){
  var box=qs('#vbGrid'); if(!box) return;
  box.innerHTML='';
  if(!vision.length){
    box.innerHTML='<div class="sub">(no images yet)</div>';
    return;
  }
  vision.forEach(function(v){
    var card=document.createElement('div');
    card.style.border='1px solid #ddd';
    card.style.borderRadius='8px';
    card.style.overflow='hidden';
    card.style.background='#fff';
    card.style.display='flex';
    card.style.flexDirection='column';

    // Image
    var img=document.createElement('img');
    img.src=v.url;
    img.alt=v.caption||'Vision';
    img.style.width='100%';
    img.style.height='auto';
    img.onerror=function(){ // hide broken images gracefully
      img.style.display='none';
      caption.style.paddingTop='10px';
    };

    // Caption
    var caption=document.createElement('div');
    caption.style.padding='8px';
    caption.style.fontSize='13px';
    caption.textContent=v.caption||'';

    // Remove button
    var rm=document.createElement('button');
    rm.textContent='Remove';
    rm.style.width='100%';
    rm.style.border='none';
    rm.style.background='#a49393';
    rm.style.color='#fff';
    rm.style.padding='8px';
    rm.style.cursor='pointer';
    rm.onclick=function(){ deleteVision(v.id); };

    card.appendChild(img);
    card.appendChild(caption);
    card.appendChild(rm);
    box.appendChild(card);
  });
}

function addVision(){
  var url=(qs('#vbUrl').value||'').trim();
  var cap=(qs('#vbCaption').value||'').trim();
  if(!url){ alert('Please enter an image URL'); return; }
  vision.push({ id: Date.now(), url: url, caption: cap });
  saveVision();
  qs('#vbUrl').value=''; qs('#vbCaption').value='';
  renderVision();
}

function deleteVision(id){
  vision = vision.filter(function(v){ return v.id!==id; });
  saveVision();
  renderVision();
}

/* Goals */
function persistGoals(){ try{ localStorage.setItem(GOAL_KEY, JSON.stringify(goals)); }catch(e){} }
function clearGoalForm(){
  qs('#title').value='';
  qs('#due').value='';
  qs('#description').value='';
  qs('#why').value='';
  qs('#category').selectedIndex=0;
  editingId=null;
  qs('#addBtn').textContent='Add Goal';
}

/* Active + Completed render with search/sort for active */
function renderGoals(){
  var search=(qs('#searchInput')?qs('#searchInput').value:'').toLowerCase();
  var sortBy=(qs('#sortSelect')?qs('#sortSelect').value:'dueSoon');

  var activeBox=qs('#goalList'); activeBox.innerHTML='';
  var activeEmpty=qs('#goalEmpty');

  var doneBox=qs('#completedList'); doneBox.innerHTML='';
  var doneEmpty=qs('#completedEmpty');
  var doneCard=qs('#completedCard');

  var active=goals.filter(function(g){ return !g.completed; });
  var completed=goals.filter(function(g){ return g.completed; });

  if(search){
    active=active.filter(function(g){
      var hay=(g.title+' '+g.category+' '+(g.description||'')+' '+(g.why||'')).toLowerCase();
      return hay.indexOf(search)!==-1;
    });
  }

  function cmp(a,b){
    if(sortBy==='category'){ return (a.category||'').localeCompare(b.category||''); }
    if(sortBy==='title'){ return (a.title||'').localeCompare(b.title||''); }
    if(sortBy==='status'){ return (a.completed===b.completed)?0:(a.completed?1:-1); }
    var ad=a.due?new Date(a.due+'T00:00').getTime():Infinity;
    var bd=b.due?new Date(b.due+'T00:00').getTime():Infinity;
    return ad-bd;
  }
  active.sort(cmp);

  if(active.length===0){ if(activeEmpty) activeEmpty.style.display='block'; } else { if(activeEmpty) activeEmpty.style.display='none'; }

  for(var i=0;i<active.length;i++){
    var g=active[i];
    var d=document.createElement('div'); d.className='goal-item';
    var lines=[];
    lines.push('<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap">');
    lines.push('<div style="flex:1;min-width:260px">');
    lines.push('<div><strong>'+esc(g.title||'')+'</strong> (Category: '+esc(g.category||'')+', Due: '+(g.due||'-')+')</div>');
    if(g.description){ lines.push('<div class="sub"><strong>Description:</strong> '+esc(g.description)+'</div>'); }
    if(g.why){ lines.push('<div class="sub"><strong>Why it matters:</strong> '+esc(g.why)+'</div>'); }
    lines.push('<div class="sub">Status: Active</div>');
    lines.push('</div>');
    lines.push('<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">');
    lines.push('<button class="primary" onclick="toggleComplete('+g.id+')">Complete</button>');
    lines.push('<button class="secondary" onclick="editGoal('+g.id+')">Edit</button>');
    lines.push('<button class="secondary" onclick="deleteGoal('+g.id+')">Delete</button>');
    lines.push('</div>');
    lines.push('</div>');
    d.innerHTML=lines.join('');
    activeBox.appendChild(d);
  }

  for(var j=0;j<completed.length;j++){
    var c=completed[j];
    var e=document.createElement('div'); e.className='goal-item';
    var L=[];
    L.push('<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap">');
    L.push('<div style="flex:1;min-width:260px">');
    L.push('<div><strong>'+esc(c.title||'')+'</strong> (Category: '+esc(c.category||'')+', Due: '+(c.due||'-')+')</div>');
    if(c.description){ L.push('<div class="sub"><strong>Description:</strong> '+esc(c.description)+'</div>'); }
    if(c.why){ L.push('<div class="sub"><strong>Why it matters:</strong> '+esc(c.why)+'</div>'); }
    L.push('<div class="sub">Status: Complete</div>');
    L.push('</div>');
    L.push('<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">');
    L.push('<button class="primary" onclick="toggleComplete('+c.id+')">Reopen</button>');
    L.push('<button class="secondary" onclick="editGoal('+c.id+')">Edit</button>');
    L.push('<button class="secondary" onclick="deleteGoal('+c.id+')">Delete</button>');
    L.push('</div>');
    L.push('</div>');
    e.innerHTML=L.join('');
    doneBox.appendChild(e);
  }

  if(completed.length===0){
    if(doneEmpty) doneEmpty.style.display='block';
    if(doneCard) doneCard.style.display='none';
  }else{
    if(doneEmpty) doneEmpty.style.display='none';
    if(doneCard) doneCard.style.display='block';
  }

  renderSnapshot();
  drawChart();
}

/* CRUD */
function addOrSaveGoal(){
  var title=(qs('#title').value||'').trim();
  if(!title){ alert('Please enter a goal title'); return; }
  var gNew={
    id: editingId || Date.now(),
    category: qs('#category').value,
    title: title,
    due: qs('#due').value || '',
    description: (qs('#description').value||'').trim(),
    why: (qs('#why').value||'').trim(),
    progress: 0,
    completed: false
  };
  if(editingId){
    for(var i=0;i<goals.length;i++){
      if(goals[i].id===editingId){
        var keepDone=goals[i].completed;
        goals[i]=Object.assign({}, goals[i], gNew);
        goals[i].completed=keepDone;
        break;
      }
    }
  }else{
    goals.push(gNew);
  }
  persistGoals();
  renderGoals();
  clearGoalForm();
}
function toggleComplete(id){
  for(var i=0;i<goals.length;i++){
    if(goals[i].id===id){ goals[i].completed=!goals[i].completed; break; }
  }
  persistGoals();
  renderGoals();
}
function deleteGoal(id){
  var out=[]; for(var i=0;i<goals.length;i++){ if(goals[i].id!==id) out.push(goals[i]); }
  goals=out; persistGoals(); renderGoals();
  if(editingId===id){ clearGoalForm(); }
}
function editGoal(id){
  var g=null; for(var i=0;i<goals.length;i++){ if(goals[i].id===id){ g=goals[i]; break; } }
  if(!g) return;
  editingId=g.id;
  qs('#category').value=g.category||'Career';
  qs('#title').value=g.title||'';
  qs('#due').value=g.due||'';
  qs('#description').value=g.description||'';
  qs('#why').value=g.why||'';
  qs('#addBtn').textContent='Save Changes';
  window.scrollTo(0,0);
}

/* Journal */
function todayStr(){ var d=new Date(); var m=('0'+(d.getMonth()+1)).slice(-2); var day=('0'+d.getDate()).slice(-2); return d.getFullYear()+'-'+m+'-'+day; }

function renderJournal(){
  var box=qs('#jList'); if(!box) return;
  box.innerHTML='';

  var mode = (qs('#jSort') ? qs('#jSort').value : 'date_newest');

  var list = journal.slice(); // copy

  // sorting
  if(mode==='date_newest'){
    list.sort(function(a,b){ return (b.date||'').localeCompare(a.date||'') || (b.id-a.id); });
  }else if(mode==='date_oldest'){
    list.sort(function(a,b){ return (a.date||'').localeCompare(b.date||'') || (a.id-b.id); });
  }else if(mode==='mood_az'){
    list.sort(function(a,b){ return String(a.mood||'').localeCompare(String(b.mood||'')) || (b.id-a.id); });
  }else if(mode==='mood_za'){
    list.sort(function(a,b){ return String(b.mood||'').localeCompare(String(a.mood||'')) || (b.id-a.id); });
  }

  // cap to recent 50 (optional)
  list = list.slice(0,50);

  if(!list.length){
    box.innerHTML = '<div class="sub">(no entries yet)</div>';
    return;
  }

  for(var i=0;i<list.length;i++){
    var it=list[i];
    var entry=document.createElement('div'); entry.className='goal-item';
    var head=(it.date||'')+(it.mood?(' - '+it.mood):'');
    var safe=esc(it.text||'');
    entry.innerHTML=[
      '<div style="font-weight:700;color:#2b2b2b">'+esc(head)+'</div>',
      '<div class="sub" style="white-space:pre-wrap">'+safe+'</div>'
    ].join('');
    box.appendChild(entry);
  }
}


function saveJournal(){
  var date=qs('#jDate').value || todayStr();
  var mood=(qs('#jMood').value||'').trim();
  var text=(qs('#jText').value||'').trim();
  if(!text){ alert('Please write a short reflection.'); return; }
  var it={id:Date.now(),date:date,mood:mood,text:text};
  journal.push(it);
  try{ localStorage.setItem(JKEY, JSON.stringify(journal)); }catch(e){}
  renderJournal();
  qs('#jText').value='';
}

/* Life Balance Donut */
var chart=null;
var categories=['Career','Finances','Health','Relationships','Personal Growth','Creativity','Spirituality','Home'];
var shortLabels={'Career':'Career','Finances':'Fin','Health':'Health','Relationships':'Rel','Personal Growth':'Growth','Creativity':'Create','Spirituality':'Spirit','Home':'Home'};
var colors=['#e8d6e4','#acbaad','#c7a19b','#a47551','#b9b7bd','#e4b4b4','#e3e8e9','#b6e2d3'];

/* Inside labels: short label + count */
var insideLabels={
  id:'insideLabels',
  afterDatasetsDraw:function(chart){
    var ctx=chart.ctx, meta=chart.getDatasetMeta(0);
    if(!meta||!meta.data) return;
    var data=chart.data.datasets[0].data;
    ctx.save(); ctx.fillStyle='#333';
    meta.data.forEach(function(el,i){
      var val=data[i]; if(!val) return;
      var p=el.getProps(['x','y','startAngle','endAngle','innerRadius','outerRadius'],true);
      var angle=(p.startAngle+p.endAngle)/2; var r=(p.innerRadius+p.outerRadius)/2;
      var x=el.x+Math.cos(angle)*r; var y=el.y+Math.sin(angle)*r;
      var label=shortLabels[chart.data.labels[i]]||chart.data.labels[i];
      ctx.font='10px system-ui'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(label,x,y-7);
      ctx.fillText(String(val),x,y+7);
    });
    ctx.restore();
  }
};
Chart.register(insideLabels);

/* Nudges: 5 per category + balanced */
var nudgePool={
  'Career':[
    'Career momentum is building—keep your focus sharp.',
    'Your professional growth is on track—take one bold step forward.',
    'Consistency in your work creates lasting results.',
    'Great progress—align your career with your deeper purpose.',
    'Small wins at work lead to big breakthroughs.'
  ],
  'Finances':[
    'Financial clarity brings peace of mind—stay steady.',
    'Strong focus on finances—every choice counts.',
    'Your money habits are shaping freedom for tomorrow.',
    'Finances are growing—balance it with self-care.',
    'A solid financial step today builds resilience.'
  ],
  'Health':[
    'Health habits build energy—keep fueling your body.',
    'Wellness is leading—celebrate your consistency.',
    'Every small health step strengthens your future.',
    'Strong health focus—your energy fuels everything else.',
    'Invest in health—it multiplies across your life.'
  ],
  'Relationships':[
    'Nurturing connections creates lasting joy.',
    'Your focus on relationships strengthens your support circle.',
    'Love and trust grow with steady attention.',
    'Great work—relationships thrive with simple daily moments.',
    'Connection fuels resilience—keep reaching out.'
  ],
  'Personal Growth':[
    'Growth takes courage—your steps are inspiring.',
    'Personal growth creates momentum—stay curious.',
    'Your commitment to learning is shaping your future self.',
    'Keep growing—clarity and confidence follow.',
    'Investing in yourself multiplies everything else.'
  ],
  'Creativity':[
    'Creativity is flowing—let your ideas shine.',
    'Your creative spark fuels joy—keep exploring.',
    'Innovation starts with one small experiment.',
    'Playful creativity unlocks hidden strengths.',
    'Express yourself—your creativity is a gift.'
  ],
  'Spirituality':[
    'Your spiritual focus brings peace and grounding.',
    'Nourishing your spirit strengthens everything else.',
    'Quiet reflection fuels powerful clarity.',
    'Spiritual habits are guiding your balance.',
    'Stay connected—your spirit lights the way.'
  ],
  'Home':[
    'Your home goals are creating harmony in your life.',
    'Strong home focus—comfort fuels confidence.',
    'Caring for your space supports your growth.',
    'Every home improvement nurtures stability.',
    'Your environment is becoming a reflection of peace.'
  ],
  'Balanced':[
    'Your life wheel is balanced—keep steady with small steps.',
    'Great alignment—balance creates freedom.',
    'Peace comes from progress in every area—well done.',
    'Beautiful balance—your daily habits are working.',
    'Centered focus creates lasting joy.'
  ]
};
var lastNudgeKey=''; var lastNudgeText='';

function pickNudge(key){
  var arr=nudgePool[key]||nudgePool['Balanced'];
  if(!arr || !arr.length){ return ''; }
  var choice;
  do {
    choice = arr[Math.floor(Math.random()*arr.length)];
  } while(choice===lastNudgeText && arr.length>1);
  lastNudgeKey=key; lastNudgeText=choice;
  return choice;
}
function drawChart(){
  var canvas=qs('#balanceChart'); if(!canvas) return;
  var ctx=canvas.getContext('2d');
  var includeCompleted=qs('#includeCompleted')&&qs('#includeCompleted').checked;
  var source=includeCompleted?goals:goals.filter(function(g){return !g.completed;});
  var counts=categories.map(function(c){return source.filter(function(g){return g.category===c;}).length;});
  if(chart){chart.destroy();}
  chart=new Chart(ctx,{type:'doughnut',data:{labels:categories,datasets:[{data:counts,backgroundColor:colors,borderWidth:0}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){return c.label+': '+(c.raw||0);}}}},
      onClick:function(e,els){var box=qs('#insight');if(!els||!els.length){box.style.display='none';return;}var idx=els[0].index;var data=chart.data.datasets[0].data;var labels=chart.data.labels;var total=0;for(var i=0;i<data.length;i++){total+=data[i]||0;}var cat=labels[idx];var n=data[idx]||0;if(n>0&&total>0){var pct=Math.round((n/total)*1000)/10;box.textContent=cat+': '+n+' goal'+(n===1?'':'s')+' — '+pct+'% of current focus';}else{box.textContent='Consider a goal in '+cat;}box.style.display='block';}


    },cutout:'58%'});

  // Encouragement line
  var topCat='Balanced'; var maxCount=Math.max.apply(null,counts);
  if(maxCount>0){
    var idx=counts.indexOf(maxCount);
    if(idx>=0) topCat=categories[idx];
  }
  qs('#donutEncourage').textContent=pickNudge(topCat);
}


/* Snapshot */
function renderSnapshot(){
  var box=qs('#snapshot'); if(!box) return;
  var today=new Date(); var onTrack=0,caution=0,pastDue=0,done=0;
  for(var i=0;i<goals.length;i++){
    var g=goals[i];
    if(g.completed){done++; continue;}
    if(!g.due){onTrack++; continue;}
    var d=new Date(g.due+'T00:00'); var diff=(d-today)/(1000*60*60*24);
    if(diff<0){pastDue++;}
    else if(diff<=3){caution++;}
    else{onTrack++;}
  }
  var total=goals.length;
  var html='';
  function cell(lbl,val,cls){html+='<div class="snap '+cls+'"><strong>'+val+'</strong>'+lbl+'</div>';}
  cell('On Track',onTrack,'green');
  cell('Caution',caution,'yellow');
  cell('Past Due',pastDue,'red');
  cell('Completed',done,'soft1');
  cell('Total Goals',total,'soft2');
  box.innerHTML=html;

  // short encouragement under snapshot
  var encBox=qs('#encourage');
  if(encBox){
    if(total===0){encBox.textContent='No goals yet — start with one small step today.';}
    else if(onTrack>=caution && onTrack>=pastDue){encBox.textContent='Most goals are on track — keep the momentum!';}
    else if(pastDue>0){encBox.textContent='A few goals are past due — revisit and reset for success.';}
    else if(caution>0){encBox.textContent='Some goals are close to due — focus your energy there.';}
    else{encBox.textContent='Keep building steady progress across your goals.';}
  }
}

/* Bind events */
document.addEventListener('DOMContentLoaded',function(){
  renderWelcome(); renderGoals(); renderJournal();
  var saveBtn=qs('#saveNameBtn'); if(saveBtn) saveBtn.addEventListener('click',saveName);
  var addBtn=qs('#addBtn'); if(addBtn) addBtn.addEventListener('click',addOrSaveGoal);
  var clearBtn=qs('#clearBtn'); if(clearBtn) clearBtn.addEventListener('click',clearGoalForm);
  var jSort=qs('#jSort'); if(jSort) jSort.addEventListener('change', renderJournal);
  var jSave=qs('#jSave'); if(jSave) jSave.addEventListener('click',saveJournal);
  var inc=qs('#includeCompleted'); if(inc) inc.addEventListener('change',drawChart);
  var search=qs('#searchInput'); if(search) search.addEventListener('input',renderGoals);
  var jSort=qs('#jSort'); if(jSort) jSort.addEventListener('change', renderJournal);
  var sort=qs('#sortSelect'); if(sort) sort.addEventListener('change',renderGoals);
  var vbAdd=qs('#vbAdd'); if(vbAdd) vbAdd.addEventListener('click', addVision);
renderVision();
  var clearS=qs('#clearSearch'); if(clearS) clearS.addEventListener('click',function(){qs('#searchInput').value=''; qs('#sortSelect').selectedIndex=0; renderGoals();});
});


/* ========= Supabase: Auth + Cloud Sync (single clean block) =========
   
--------------------------------------------------------------------- */

(function(){
  // --- Project config (keep these) ---
  const SUPABASE_URL  = 'https://uqnihjnzbayquowieiqi.supabase.co';
  const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVxbmloam56YmF5cXVvd2llaXFpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY0ODUwNzUsImV4cCI6MjA3MjA2MTA3NX0.lrGAfNTgqqFbIqWB7t8fg2Gzj8fM0Ekkad75i2K2lMw';

  // --- Create the client once, re-use everywhere ---
  if (!window.supabase) { console.warn('[Supabase] Library not found; skipping.'); return; }
  const sb = window.sb || window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
  window.sb = sb;

  // --- Shims for status text + card visibility (safe if elements are missing) ---
  function setAuthStatus(msg){ var el=document.getElementById('authStatus'); if(el) el.textContent = msg || ''; }
  function setCloudStatus(msg){ var el=document.getElementById('cloudStatus'); if(el) el.textContent = msg || ''; }
  function showAuthUI(show){
    var a=document.getElementById('authCard');   if(a) a.style.display = show ? '' : 'none';
    var c=document.getElementById('cloudCard');  if(c) c.style.display = show ? 'none' : '';
  }

  // --- Magic link login ---
  async function sendMagicLink(){
    try{
      var email = (document.getElementById('authEmail')?.value || '').trim();
      if(!email){ alert('Please enter your email'); return; }
      setAuthStatus('Sending…');
      var redirectTo = window.location.origin + window.location.pathname;
      const { error } = await sb.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: redirectTo, shouldCreateUser: true }
      });
      if(error){ setAuthStatus('Error: ' + error.message); alert('Auth error: ' + error.message); return; }
      setAuthStatus('Magic link sent. Check your inbox.');
      alert('Magic link sent to ' + email);
    }catch(e){
      console.error('[Auth]', e);
      setAuthStatus('Unexpected error (see console).');
      alert('Unexpected error: ' + (e.message || e));
    }
  }

  // --- Helpers to read/write local app state ---
  // Expect these globals from your app; define fallbacks if missing.
  window.goals   = Array.isArray(window.goals)   ? window.goals   : [];
  window.journal = Array.isArray(window.journal) ? window.journal : [];
  window.vision  = Array.isArray(window.vision)  ? window.vision  : [];

  var NAME_KEY='tt-name', GOAL_KEY='tt-goals', JKEY='tt-journal', VKEY='tt-vision';

  function snapshotLocal(){
    // Pull current localStorage + in-memory arrays
    var name = '';
    try { name = localStorage.getItem(NAME_KEY) || ''; } catch(e){}
    return {
      name,
      goals:   window.goals   || [],
      journal: window.journal || [],
      vision:  window.vision  || []
    };
  }

  function restoreToLocal(payload){
    try{
      var p = payload || {};
      // write to globals
      window.goals   = Array.isArray(p.goals)   ? p.goals   : [];
      window.journal = Array.isArray(p.journal) ? p.journal : [];
      window.vision  = Array.isArray(p.vision)  ? p.vision  : [];
      // persist to localStorage for offline continuity
      localStorage.setItem(GOAL_KEY, JSON.stringify(window.goals));
      localStorage.setItem(JKEY,     JSON.stringify(window.journal));
      localStorage.setItem(VKEY,     JSON.stringify(window.vision));
      if (typeof p.name === 'string') localStorage.setItem(NAME_KEY, p.name);

      // trigger your existing renderers if present
      if (typeof window.renderGoals     === 'function') window.renderGoals();
      if (typeof window.renderJournal   === 'function') window.renderJournal();
      if (typeof window.renderVision    === 'function') window.renderVision();
      if (typeof window.renderWelcome   === 'function') window.renderWelcome();
      if (typeof window.drawChart       === 'function') window.drawChart();
    }catch(e){
      console.error('[Cloud] restore error', e);
      setCloudStatus('Error applying cloud data.');
    }
  }

  // --- Cloud SAVE/LOAD (single table: public.tracker_data) ---
  async function cloudSave(){
    const { data: { user } } = await sb.auth.getUser();
    if(!user){ setCloudStatus('Not signed in.'); alert('Please sign in first.'); return; }

    const payload = snapshotLocal();
    const { error } = await sb.from('tracker_data').upsert({
      user_id: user.id,
      data: payload,
      updated_at: new Date().toISOString()
    });
    if(error){ console.error('[CloudSave]', error); setCloudStatus('Save failed: ' + error.message); return; }
    setCloudStatus('Saved ✓ ' + new Date().toLocaleTimeString());
  }

  async function cloudLoad(){
    const { data: { user } } = await sb.auth.getUser();
    if(!user){ setCloudStatus('Not signed in.'); alert('Please sign in first.'); return; }
    const { data, error } = await sb.from('tracker_data').select('data').eq('user_id', user.id).single();
    if(error){
      // PGRST116 = no row found
      if(error.code === 'PGRST116'){ setCloudStatus('No cloud data yet.'); return; }
      console.error('[CloudLoad]', error); setCloudStatus('Load failed: ' + error.message); return;
    }
    restoreToLocal(data?.data || {});
    setCloudStatus('Loaded ✓ ' + new Date().toLocaleTimeString());
  }

  // Expose for any manual buttons / other code
  window.cloudSave = cloudSave;
  window.cloudLoad = cloudLoad;

  // --- Wire UI safely (only if elements exist) ---
  document.addEventListener('DOMContentLoaded', async function(){
    var sendBtn = document.getElementById('sendLinkBtn');
    if (sendBtn) sendBtn.addEventListener('click', sendMagicLink);

    var saveBtn = document.getElementById('cloudSave');
    if (saveBtn) saveBtn.addEventListener('click', cloudSave);

    var loadBtn = document.getElementById('cloudLoad');
    if (loadBtn) loadBtn.addEventListener('click', cloudLoad);

    // If already signed in, hide auth & auto-load cloud
    const { data: { session } } = await sb.auth.getSession();
    const signedIn = !!session?.user;
    showAuthUI(!signedIn);
    setAuthStatus(signedIn ? 'Signed in ✓' : '');
    if (signedIn) { try{ await cloudLoad(); }catch(_){} }
  });

  // --- React to auth changes (hide login; auto-load) ---
  sb.auth.onAuthStateChange(async function(_evt, session){
    const signedIn = !!session?.user;
    showAuthUI(!signedIn);
    setAuthStatus(signedIn ? 'Signed in ✓' : '');
    if (signedIn) { try{ await cloudLoad(); }catch(_){} }
  });
})();

// --- Safety re-binder for Cloud buttons ---
(function rebBindCloudButtons(){
  function bind(){
    var s = document.getElementById('cloudSave');
    var l = document.getElementById('cloudLoad');
    if (s && !s.dataset.bound){ s.addEventListener('click', cloudSave); s.dataset.bound = '1'; }
    if (l && !l.dataset.bound){ l.addEventListener('click', cloudLoad); l.dataset.bound = '1'; }
  }
  if (document.readyState !== 'loading') bind();
  document.addEventListener('DOMContentLoaded', bind);
})();



