(()=>{
 'use strict';
 const engines={checkers:MitchellCheckers,ttt:MitchellTicTacToe,chinese:MitchellChineseCheckers},$=id=>document.getElementById(id),KEY='mitchell-checkers-v1';
 const defaults={mode:'cpu',cpuSeat:'2',strength:'club',boardTheme:'forest',theme:'auto',hints:true,coords:false,sound:false,motion:true,forcedJumps:true};
 let prefs={...defaults},variant='checkers',sessions={},library=[],moves=[],state=engines.checkers.initial(),active={mode:'cpu',cpuSeat:'2',forcedJumps:true},selected=null,hinted=null,busy=false,worker=null,timer=0,generation=0,focus=40,lastTarget=null,audio=null,storageWarning=false,zoom=1,gestures=null;
 const E=()=>engines[variant],cpu=()=>active.mode==='cpu'?+active.cpuSeat:0,cpuTurn=()=>!state.over&&state.current===cpu(),who=p=>variant==='ttt'?(p===1?'X':'O'):(p===1?'Red':'Black'),tell=t=>{$('feedback').textContent=t;};
 const coordinate=i=>variant==='ttt'?String(i+1):variant==='chinese'?'Hole '+(i+1):'abcdefgh'[i%8]+(Math.floor(i/8)+1);
 function game(){return {format:variant==='checkers'&&!active.forcedJumps?'mitchell-checkers-v2':'mitchell-checkers-v1',variant,moves:moves.map(m=>typeof m==='number'?m:{from:m.from,to:m.to}),mode:active.mode,cpuSeat:active.cpuSeat,...(variant==='checkers'?{forcedJumps:active.forcedJumps}:{})};}
 function validate(raw){if(!raw||!['mitchell-checkers-v1','mitchell-checkers-v2'].includes(raw.format)||!['checkers','ttt','chinese'].includes(raw.variant)||!['hot','cpu'].includes(raw.mode)||!['1','2'].includes(raw.cpuSeat))throw Error('This is not a supported Mitchell D Checkers game.');if(raw.format==='mitchell-checkers-v2'&&(raw.variant!=='checkers'||typeof raw.forcedJumps!=='boolean'))throw Error('Invalid version-two rule.');if(raw.variant==='checkers'&&raw.forcedJumps!==undefined&&typeof raw.forcedJumps!=='boolean')throw Error('Invalid forced-jumps rule.');const forcedJumps=raw.forcedJumps===undefined?true:raw.forcedJumps;engines[raw.variant].replay(raw.moves,{forcedJumps});return {format:raw.format,variant:raw.variant,moves:raw.moves.map(m=>typeof m==='number'?m:{from:m.from,to:m.to}),mode:raw.mode,cpuSeat:raw.cpuSeat,...(raw.variant==='checkers'?{forcedJumps}:{})};}
 function replay(list){return variant==='checkers'?E().replay(list,{forcedJumps:active.forcedJumps}):E().replay(list);}
 function persist(){sessions[variant]=game();try{localStorage.setItem(KEY,JSON.stringify({preferences:prefs,variant,sessions,library}));return true;}catch(error){if(!storageWarning){storageWarning=true;tell('Browser storage is unavailable or full. Export a game to keep it.');}return false;}}
 function stop(){gestures?.cancel();generation++;clearTimeout(timer);worker?.terminate();worker=null;busy=false;}
 function tone(){if(!prefs.sound)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});const o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);o.frequency.value=variant==='ttt'?550:340;g.gain.setValueAtTime(.04,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.09);o.start();o.stop(audio.currentTime+.1);}catch(error){}}
 function rules(){
  $('rules').replaceChildren();
  const items=variant==='chinese'?['Two-player Chinese checkers: ten marbles each on a full 121-hole star. Red starts. Race into the opposite triangle.','Move one marble one step to an adjacent empty hole, or hop over a neighbouring marble into an empty hole beyond it.','A chain can hop in any of the six directions, over either side’s marbles. Nothing is captured.','Select a marble to see every legal endpoint. Choosing an endpoint performs a legal step or hop chain automatically; the hint shows the route length.','All six points are usable. There are no extra camp restrictions at this table. Fill all ten opposite-camp holes with your marbles to win.','Tap a marble and destination, or drag a marble onto a legal endpoint. Drag empty board to pan; pinch with two fingers to zoom. Use the zoom buttons for an alternative. The computer uses a distance-and-arrival heuristic with bounded lookahead, not a solved strategy.']:variant==='checkers'?[(active.forcedJumps?'American 8×8 checkers.':'8×8 checkers with optional captures (house rule).')+' Red moves first. Select a piece, then a highlighted diagonal destination.','Men move one square diagonally forward and also capture forward. Kings move one square diagonally forward or backward. A capture jumps over an adjacent opponent into the empty square beyond; kings can jump in either direction.',(active.forcedJumps?'Forced jumps are on: take a capture when one is available.':'Forced jumps are off: choose a capture or an ordinary legal move.')+' In either setting, finish a started multiple jump with the same piece.','A man becomes a king on the far row. Crowning ends that turn, even if the new king could jump again.','You win when your opponent has no legal move. At this table, threefold repetition or 40 moves each without a capture or a man move is an automatic draw.']:['X moves first. Place your mark in an empty square.','Three marks in a row, column or diagonal wins. A full board without a winning line is a draw.','Quick plays a random legal square. Club and Challenge search the full game tree; they cannot be beaten with correct play.'];
  const list=document.createElement('ol');list.className='rules';for(const text of items){const li=document.createElement('li');li.textContent=text;list.append(li);}$('rules').append(list);
 }
 function sizeStar(){const wrap=$('board').parentElement;wrap.style.height=variant==='chinese'?wrap.clientWidth+'px':'';}
 window.addEventListener('resize',sizeStar);
 function render(){
  document.documentElement.dataset.board=prefs.boardTheme;document.documentElement.dataset.ui=prefs.theme;document.documentElement.dataset.motion=prefs.motion?'on':'off';
  $('title').textContent=variant==='checkers'?'Mitchell D Checkers':variant==='chinese'?'Chinese checkers':'Tic-tac-toe';$('subtitle').textContent=variant==='chinese'?'Across the star, one good hop at a time.':variant==='checkers'?'A familiar table. A fresh challenge. Find your next good move.':'A smaller board. The same good company. Three in a row.';
  for(const kind of ['checkers','ttt','chinese'])$('choose-'+kind).setAttribute('aria-pressed',String(variant===kind));
  $('checkers-rule-options').hidden=variant!=='checkers';
  const legal=E().legal(state),human=!state.over&&!busy&&!cpuTurn(),count=variant==='ttt'?9:variant==='chinese'?121:64;
  const destinations=variant==='ttt'?legal:legal.filter(m=>m.from===selected).map(m=>m.to);
  const capturedFocus=document.activeElement?.dataset?.index;
  $('board').className='board '+variant;$('board').replaceChildren();$('board').parentElement.classList.toggle('star-table',variant==='chinese');$('star-zoom').hidden=variant!=='chinese';$('board').style.width=variant==='chinese'?(zoom*100)+'%':'';$('zoom-label').textContent=Math.round(zoom*100)+'%';$('zoom-out').disabled=zoom<=1;$('zoom-in').disabled=zoom>=3;sizeStar();
  if(focus>=count)focus=0;
  for(let i=0;i<count;i++){
   const cell=document.createElement('button');cell.type='button';cell.className='cell';cell.dataset.index=i;cell.tabIndex=i===focus?0:-1;
   const v=state.board[i],r=Math.floor(i/8),c=i%8;
   if(variant==='chinese'){
    const point=MitchellChineseCheckers.layout[i];cell.style.left=(point.x-2.7)+'%';cell.style.top=(point.y-2.7)+'%';if(point.camp>=0)cell.classList.add('camp'+point.camp);
    if(v){const disc=document.createElement('span');disc.className='disc '+(v===1?'red':'black');cell.append(disc);}if(i===selected)cell.classList.add('selected');if(i===lastTarget)cell.classList.add('last');const possible=legal.find(m=>m.from===selected&&m.to===i);cell.setAttribute('aria-label',coordinate(i)+': '+(v?who(v)+' marble':'empty')+(possible?', '+(possible.hop?possible.path.length+' hop route':'one step'):''));
   }else if(variant==='checkers'){
    cell.classList.add((r+c)%2?'dark':'light');
    if(v){const disc=document.createElement('span');disc.className='disc '+(E().side(v)===1?'red':'black')+(v>2?' king':'')+(prefs.motion&&i===lastTarget?' changed':'');cell.append(disc);}
    if(i===selected)cell.classList.add('selected');
    if(i===lastTarget)cell.classList.add('last');
    cell.setAttribute('aria-label',coordinate(i)+': '+(v?who(E().side(v))+(v>2?' king':' man'):'empty')+(human&&destinations.includes(i)?', legal destination':''));
   }else{cell.textContent=v?who(v):'';cell.setAttribute('aria-label','Square '+(i+1)+': '+(v?who(v):'empty'));if(state.winning.includes(i))cell.classList.add('winning');}
   if(human&&prefs.hints&&destinations.includes(i))cell.classList.add('valid');
   const hintTo=variant==='ttt'?hinted:hinted?.to;
   if(human&&i===hintTo)cell.classList.add('valid','hinted');
   if(prefs.coords&&(variant!=='checkers'||(r+c)%2)){const label=document.createElement('span');label.className='coordinate';label.textContent=coordinate(i);cell.append(label);}
   cell.onclick=()=>{focus=i;click(i);};
   cell.onkeydown=event=>{const cols=variant==='ttt'?3:8,delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols};if(event.key in delta){event.preventDefault();const sign=document.documentElement.dataset.flipped==='true'?-1:1;if(variant==='chinese'){const dir={ArrowLeft:[-sign,0],ArrowRight:[sign,0],ArrowUp:[0,-sign],ArrowDown:[0,sign]}[event.key],point=MitchellChineseCheckers.layout[i];const next=MitchellChineseCheckers.layout.filter(p=>(p.x-point.x)*dir[0]+(p.y-point.y)*dir[1]>.1).sort((a,b)=>{const cost=p=>Math.abs((p.x-point.x)*dir[1]-(p.y-point.y)*dir[0])*5+Math.hypot(p.x-point.x,p.y-point.y);return cost(a)-cost(b);})[0];if(next)focus=next.index;}else focus=(i+delta[event.key]*sign+count)%count;cell.tabIndex=-1;const next=$('board').querySelector('[data-index="'+focus+'"]');next.tabIndex=0;next.focus();}};
   $('board').append(cell);
  }
  lastTarget=null;
  if(capturedFocus!==undefined)$('board').querySelector('[data-index="'+focus+'"]')?.focus({preventScroll:true});
  for(let i=0;i<2;i++){
   $('name'+i).textContent=who(i+1);$('who'+i).textContent=active.mode==='hot'?'Player '+(i+1):cpu()===i+1?'Computer':'You';
   $('score'+i).textContent=variant==='chinese'?MitchellChineseCheckers.goals[i+1].filter(square=>state.board[square]===i+1).length+'/10':state.board.filter(v=>variant==='ttt'?v===i+1:MitchellCheckers.side(v)===i+1).length;
   $('panel'+i).classList.toggle('active',!state.over&&state.current===i+1);
   $('mini'+i).className='disc '+(i?'black':'red');$('mini'+i).textContent=variant==='ttt'?who(i+1):'';
  }
  $('status').textContent=state.over?(state.winner?who(state.winner)+' wins!':'A drawn game'):who(state.current)+(busy?' is thinking…':' to move');
  $('detail').textContent=state.over?(state.drawReason||'Save this game or start another.'):busy?'Local computer search; the page stays available.':variant==='chinese'?'Select a marble, then a reachable endpoint. Your score shows arrivals.':variant==='checkers'?(state.forced!==null?'Continue the jump with the selected piece.':legal.some(m=>m.capture!==null)?(active.forcedJumps?'A capture is available and must be taken.':'A capture is available, or choose an ordinary legal move.'):selected!==null?'Choose a highlighted destination.':'Select a piece, then its diagonal destination.'):'Choose an empty square.';
  $('move-count').textContent=(variant==='checkers'?'Step ':'Move ')+(moves.length+1);$('undo').disabled=!moves.length;$('hint').disabled=!human;
  $('level-note').textContent=variant==='chinese'?'Local race heuristic: Quick one ply, Club two, Challenge three; bounded candidate search.':variant==='ttt'?(prefs.strength==='quick'?'Quick plays a random legal square.':'Full-tree search: perfect play draws.'):({quick:'Quick looks one turn ahead.',club:'Club looks four turns ahead, within a node limit.',strong:'Challenge looks six turns ahead, within a node limit.'}[prefs.strength]);
  $('history').replaceChildren();moves.forEach((m,i)=>{const n=document.createElement('span');n.className='move';n.textContent=(i+1)+'. '+(typeof m==='number'?coordinate(m):coordinate(m.from)+'–'+coordinate(m.to));$('history').append(n);});
 }
 function click(i){
  if(state.over||busy||cpuTurn())return;
  if(variant==='ttt'){if(E().legal(state).includes(i))play(i);return;}
  const legal=E().legal(state),target=legal.find(m=>m.from===selected&&m.to===i);
  if(target){play({from:target.from,to:target.to});return;}
  if(legal.some(m=>m.from===i)){selected=i;hinted=null;render();}
  else tell(state.forced!==null?'Finish the capture with the same piece.':(variant==='checkers'&&active.forcedJumps?'Choose a piece with a legal move. Captures take priority.':'Choose a piece with a legal move.'));
 }
 function play(move){
  const limit=variant==='ttt'?9:variant==='chinese'?2000:1000;if(moves.length>=limit){tell('This game has reached its recorded-move limit. Export it or start another.');render();return;}
  state=E().apply(state,move);moves.push(typeof move==='number'?move:{from:move.from,to:move.to});selected=variant==='checkers'?state.forced:null;hinted=null;lastTarget=typeof move==='number'?move:move.to;tone();persist();render();queue();
 }
 function queue(){
  if(!cpuTurn())return;busy=true;render();const id=++generation;
  timer=setTimeout(()=>{
   if(id!==generation)return;
   const fallback=()=>{if(id!==generation)return;worker?.terminate();worker=null;busy=false;tell('Background search is unavailable; this turn uses Quick.');play(E().choose(state,'quick'));};
   try{const url=URL.createObjectURL(new Blob([MITCHELL_WORKER_SOURCE],{type:'text/javascript'}));try{worker=new Worker(url);}finally{URL.revokeObjectURL(url);}worker.onmessage=event=>{if(id!==generation)return;if(event.data.error){fallback();return;}const move=event.data.move,legal=E().legal(state),valid=variant==='ttt'?legal.includes(move):legal.some(m=>m.from===move?.from&&m.to===move?.to);worker.terminate();worker=null;busy=false;if(valid)play(move);else{tell('Computer move was refused. No move was applied.');render();}};worker.onerror=event=>{event.preventDefault();fallback();};worker.postMessage({variant,state,level:prefs.strength});}catch(error){fallback();}
  },180);
 }
 function load(raw){const valid=validate(raw);stop();variant=valid.variant;moves=valid.moves;active={mode:valid.mode,cpuSeat:valid.cpuSeat,forcedJumps:valid.forcedJumps??true};state=replay(moves);selected=variant==='checkers'?state.forced:null;hinted=null;focus=variant==='ttt'?0:40;$('mode').value=active.mode;$('cpuSeat').value=active.cpuSeat;$('forcedJumps').checked=variant==='checkers'?active.forcedJumps:prefs.forcedJumps;rules();persist();render();queue();}
 function switchGame(kind){if(kind===variant)return;sessions[variant]=game();const next=sessions[kind]||{format:'mitchell-checkers-v1',variant:kind,moves:[],mode:prefs.mode,cpuSeat:prefs.cpuSeat,forcedJumps:prefs.forcedJumps};load(next);tell('Switched games. Your other game is kept on this browser.');}
 function libraryView(){$('library').replaceChildren();for(const item of library){const li=document.createElement('li'),text=document.createElement('span'),buttons=document.createElement('span'),open=document.createElement('button'),remove=document.createElement('button');li.className='library-item';text.textContent=item.name+' · '+(item.game.variant==='ttt'?'Tic-tac-toe':item.game.variant==='chinese'?'Chinese checkers':'Checkers');open.textContent='Open';open.setAttribute('aria-label','Open '+item.name);open.onclick=()=>{if(moves.length&&!confirm('Replace the current game with '+item.name+'?'))return;load(item.game);tell('Opened '+item.name);};remove.textContent='Delete';remove.setAttribute('aria-label','Delete '+item.name);remove.onclick=()=>{if(!confirm('Delete saved game '+item.name+'?'))return;library=library.filter(g=>g.id!==item.id);persist();libraryView();};buttons.append(open,remove);li.append(text,buttons);$('library').append(li);}}
 try{
  const raw=JSON.parse(localStorage.getItem(KEY)||'null');
  if(raw){for(const k of Object.keys(defaults)){const n=$(k);if(typeof defaults[k]==='boolean'){if(typeof raw.preferences?.[k]==='boolean')prefs[k]=raw.preferences[k];}else if([...n.options].some(o=>o.value===raw.preferences?.[k]))prefs[k]=raw.preferences[k];}
   for(const kind of ['checkers','ttt','chinese'])if(raw.sessions?.[kind]){try{const valid=validate(raw.sessions[kind]);if(valid.variant===kind)sessions[kind]=valid;}catch(error){tell('One saved game could not be restored.');}}
   library=(Array.isArray(raw.library)?raw.library:[]).slice(0,20).filter(item=>{try{return typeof item.name==='string'&&item.name.length<=50&&typeof item.id==='string'&&!!validate(item.game);}catch(error){return false;}});if(['checkers','ttt','chinese'].includes(raw.variant))variant=raw.variant;
  }
 }catch(error){tell('Saved data could not be read. A new game is ready.');}
 for(const key of Object.keys(defaults)){const n=$(key);if(typeof defaults[key]==='boolean')n.checked=prefs[key];else n.value=prefs[key];n.onchange=()=>{prefs[key]=n.type==='checkbox'?n.checked:n.value;if(key==='mode'||key==='cpuSeat'||key==='forcedJumps'){tell('Start a new game to apply the mode, seat or forced-jumps change.');persist();return;}if(key==='strength'&&busy)tell('The new level applies on the next computer turn.');persist();render();};}
 $('choose-checkers').onclick=()=>switchGame('checkers');$('choose-ttt').onclick=()=>switchGame('ttt');$('choose-chinese').onclick=()=>switchGame('chinese');$('zoom-in').onclick=()=>changeZoom(zoom+.5);$('zoom-out').onclick=()=>changeZoom(zoom-.5);
 $('new').onclick=()=>{if(moves.length&&!state.over&&!confirm('Replace the current game? Save a named copy first to keep it.'))return;load({format:'mitchell-checkers-v1',variant,moves:[],mode:$('mode').value,cpuSeat:$('cpuSeat').value,forcedJumps:$('forcedJumps').checked});tell('New game. '+who(1)+' plays first.');};
 $('undo').onclick=()=>{stop();do{if(!moves.length)break;const mover=replay(moves.slice(0,-1)).current;moves.pop();if(active.mode==='hot'||mover!==cpu()){if(variant==='checkers'&&replay(moves).forced!==null)continue;break;}}while(moves.length);state=replay(moves);selected=variant==='checkers'?state.forced:null;hinted=null;persist();render();tell('Turn undone.');queue();};
 $('hint').onclick=()=>{if(busy||cpuTurn()||state.over)return;if(variant==='chinese'){hinted=E().choose(state,'quick');selected=hinted.from;const route=E().legal(state).find(m=>m.from===hinted.from&&m.to===hinted.to);tell('Try '+coordinate(hinted.from)+' to '+coordinate(hinted.to)+' · '+(route.hop?route.path.length+' hop'+(route.path.length===1?'':'s'):'one step')+'.');}else if(variant==='checkers'){const legal=E().legal(state);hinted=legal.find(m=>m.capture!==null)||legal[0];selected=hinted.from;tell('Try '+coordinate(hinted.from)+' to '+coordinate(hinted.to)+(hinted.capture!==null?' and take the capture.':'. This is a legal suggestion, not deep analysis.'));}else{hinted=E().choose(state,'club');tell('Try square '+(hinted+1)+'. The hint checks the remaining game tree.');}render();};
 $('save').onclick=()=>{if(library.length>=20){tell('Your library has 20 games. Export or delete a copy before adding another.');return;}const item={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),name:$('save-name').value.trim()||'Game '+(library.length+1),game:game()};library.push(item);if(!persist()){library.pop();return;}libraryView();tell('Saved '+item.name+' in this browser.');};
 $('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(game(),null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='mitchell-'+variant+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 $('import').onchange=async event=>{const file=event.target.files[0];event.target.value='';if(!file)return;if(file.size>100000){tell('That game file is too large.');return;}try{const valid=validate(JSON.parse(await file.text()));if(moves.length&&!confirm('Replace the current game with this imported game?'))return;load(valid);tell('Imported and checked every move.');}catch(error){tell('Import refused: '+error.message);}};
 function setZoom(z){zoom=MitchellStarGestures.clamp(z);$('board').style.width=(zoom*100)+'%';$('zoom-label').textContent=Math.round(zoom*100)+'%';$('zoom-out').disabled=zoom<=1;$('zoom-in').disabled=zoom>=3;}
 function changeZoom(z){MitchellStarGestures.zoomAt($('board').parentElement,$('board'),z,null,setZoom);}
 libraryView();load(sessions[variant]||{format:'mitchell-checkers-v1',variant,moves:[],mode:prefs.mode,cpuSeat:prefs.cpuSeat,forcedJumps:prefs.forcedJumps});MitchellComfort.attach(KEY+'-colors',false);
 gestures=MitchellStarGestures.attach({frame:$('board').parentElement,board:$('board'),enabled:()=>variant==='chinese',getZoom:()=>zoom,onZoom:setZoom,onTap:i=>{focus=i;click(i);},canGrab:i=>!busy&&!state.over&&!cpuTurn()&&state.board[i]===state.current&&E().legal(state).some(m=>m.from===i),onGrab:i=>{selected=i;hinted=null;focus=i;render();},onDrop:(from,to)=>{if(busy||state.over||cpuTurn())return;const move=E().legal(state).find(m=>m.from===from&&m.to===to);if(move)play({from,to});else tell('That is not a legal endpoint. No marble was moved.');}});
})();
