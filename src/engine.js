const MitchellCheckers = (()=>{
 const side=v=>v>2?v-2:v;
 const inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
 const key=s=>s.board.join('')+':'+s.current;
 function initial(){const board=Array(64).fill(0);for(let r=0;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2&&r!==3&&r!==4)board[r*8+c]=r<3?2:1;const s={board,current:1,forced:null,quiet:0,over:false,winner:null,drawReason:null,positions:[]};s.positions=[key(s)];return s;}
 function steps(board,from,captures){
  const piece=board[from],p=side(piece);if(!p)return[];
  const r=Math.floor(from/8),c=from%8,directions=piece>2?[-1,1]:[p===1?-1:1],result=[];
  for(const dr of directions)for(const dc of [-1,1]){
   const nr=r+dr,nc=c+dc;if(!inside(nr,nc))continue;
   const near=nr*8+nc;
   if(captures){const tr=r+dr*2,tc=c+dc*2;if(inside(tr,tc)&&board[near]&&side(board[near])!==p&&!board[tr*8+tc])result.push({from,to:tr*8+tc,capture:near});}
   else if(!board[near])result.push({from,to:near,capture:null});
  }return result;
 }
 function legal(s){
  if(s.over)return[];
  if(s.forced!==null)return steps(s.board,s.forced,true);
  let captures=[],plain=[];
  for(let i=0;i<64;i++)if(side(s.board[i])===s.current){captures.push(...steps(s.board,i,true));plain.push(...steps(s.board,i,false));}
  return captures.length?captures:plain;
 }
 function apply(s,requested){
  if(!requested||!Number.isInteger(requested.from)||!Number.isInteger(requested.to))throw Error('Invalid move');
  const move=legal(s).find(m=>m.from===requested.from&&m.to===requested.to);if(!move)throw Error('Illegal checkers move');
  const next={...s,board:s.board.slice(),positions:s.positions.slice()},piece=s.board[move.from],mover=s.current;
  next.board[move.from]=0;next.board[move.to]=piece;if(move.capture!==null)next.board[move.capture]=0;
  const row=Math.floor(move.to/8),promotes=piece<=2&&(mover===1?row===0:row===7);
  if(promotes)next.board[move.to]=mover+2;
  next.quiet=move.capture!==null||piece<=2?0:s.quiet+1;next.forced=null;
  if(move.capture!==null&&!promotes&&steps(next.board,move.to,true).length){next.forced=move.to;return next;}
  next.current=3-mover;
  if(!legal(next).length){next.over=true;next.winner=mover;return next;}
  next.positions.push(key(next));
  if(next.quiet>=80){next.over=true;next.drawReason='Forty moves each without a capture or a man move';}
  else if(next.positions.filter(k=>k===key(next)).length>=3){next.over=true;next.drawReason='The same position occurred three times';}
  return next;
 }
 function replay(moves){if(!Array.isArray(moves)||moves.length>1000)throw Error('Invalid move list');return moves.reduce((s,m)=>apply(s,m),initial());}
 function evaluate(s,p){if(s.over)return s.winner===null?0:s.winner===p?100000:-100000;let score=0;for(let i=0;i<64;i++){const v=s.board[i];if(!v)continue;const who=side(v),r=Math.floor(i/8),c=i%8;score+=(who===p?1:-1)*((v>2?175:100)+(v<=2?(who===1?7-r:r)*5:0)+(c>1&&c<6&&r>1&&r<6?8:0));}return score;}
 function choose(s,level='club'){
  const options=legal(s);if(!options.length)return null;const p=s.current,max=level==='quick'?1:level==='strong'?6:4;
  let nodes=0;const limit=level==='strong'?26000:9000;
  function search(position,depth,a,b){if(position.over||depth<=0||++nodes>limit)return evaluate(position,p);const moves=legal(position),maximize=position.current===p;let best=maximize?-Infinity:Infinity;for(const move of moves){const n=apply(position,move),v=search(n,depth-(n.current!==position.current?1:0),a,b);best=maximize?Math.max(best,v):Math.min(best,v);if(maximize)a=Math.max(a,best);else b=Math.min(b,best);if(a>=b||nodes>limit)break;}return best;}
  let best=options[0],value=-Infinity;
  for(const move of options){const n=apply(s,move),v=search(n,max-(n.current!==s.current?1:0),-Infinity,Infinity);if(v>value){value=v;best=move;}}
  return {from:best.from,to:best.to};
 }
 return {initial,legal,apply,replay,choose,side};
})();
const MitchellTicTacToe = (()=>{
 const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 const initial=()=>({board:Array(9).fill(0),current:1,over:false,winner:null,winning:[]});
 function legal(s){return s.over?[]:s.board.flatMap((v,i)=>v?[]:[i]);}
 function apply(s,m){if(!Number.isInteger(m)||!legal(s).includes(m))throw Error('Illegal tic-tac-toe move');const next={...s,board:s.board.slice(),current:3-s.current};next.board[m]=s.current;const win=lines.find(l=>l.every(i=>next.board[i]===s.current));if(win){next.over=true;next.winner=s.current;next.winning=win.slice();}else if(next.board.every(Boolean))next.over=true;return next;}
 function replay(moves){if(!Array.isArray(moves)||moves.length>9)throw Error('Invalid move list');return moves.reduce((s,m)=>apply(s,m),initial());}
 function choose(s,level='club'){
  const options=legal(s);if(!options.length)return null;
  if(level==='quick')return options[Math.floor(Math.random()*options.length)];
  const p=s.current;
  function search(n,depth){if(n.over)return n.winner===null?0:n.winner===p?10-depth:depth-10;const values=legal(n).map(m=>search(apply(n,m),depth+1));return n.current===p?Math.max(...values):Math.min(...values);}
  let best=options[0],score=-Infinity;
  for(const move of options){const value=search(apply(s,move),0);if(value>score){score=value;best=move;}}return best;
 }
 return {initial,legal,apply,replay,choose};
})();
if(typeof module!=='undefined')module.exports={Checkers:MitchellCheckers,TicTacToe:MitchellTicTacToe};
