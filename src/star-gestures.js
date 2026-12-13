// Adapted interaction pattern from Puzzle Parlour's ptr() and anchored jigsaw
// pinch camera, MIT, 490ba918aa703a2a4c3ffe3c0ec4f1a139ba46b0. Lords and Domains
// 345eb43616874726967c64d2b999594497bb4fec supplies the bounded zoom precedent.
const MitchellStarGestures=(()=>{
 const clamp=z=>Math.max(1,Math.min(3,z));
 function anchor(frame,board,x,y){const r=frame.getBoundingClientRect(),style=getComputedStyle(frame),px=parseFloat(style.paddingLeft)||0,py=parseFloat(style.paddingTop)||0;return {x,y,u:(frame.scrollLeft+x-r.left-px)/board.offsetWidth,v:(frame.scrollTop+y-r.top-py)/board.offsetHeight};}
 function zoomAt(frame,board,z,point,onZoom){
  const r=frame.getBoundingClientRect();point??=anchor(frame,board,r.left+frame.clientWidth/2,r.top+frame.clientHeight/2);
  onZoom(clamp(z));const style=getComputedStyle(frame),px=parseFloat(style.paddingLeft)||0,py=parseFloat(style.paddingTop)||0;
  frame.scrollLeft=point.u*board.offsetWidth-(point.x-r.left)+px;
  frame.scrollTop=point.v*board.offsetHeight-(point.y-r.top)+py;
 }
 function attach({frame,board,enabled,getZoom,onZoom,onTap,canGrab,onGrab,onDrop}){
  frame.dataset.pointerGestures=window.PointerEvent?'on':'off';
  if(!window.PointerEvent)return {cancel(){}};
  const points=new Map();let start=null,pinch=null,ghost=null,origin=null;
  const clearGhost=()=>{ghost?.remove();ghost=null;origin?.classList.remove('drag-origin');origin=null;};
  function cancel(){clearGhost();for(const id of points.keys()){try{frame.releasePointerCapture(id);}catch(error){}}points.clear();start=null;pinch=null;frame.dataset.panning='false';}
  function beginPinch(){clearGhost();if(start)start.moved=true;const [a,b]=[...points.values()];pinch={distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),zoom:getZoom(),anchor:anchor(frame,board,(a.x+b.x)/2,(a.y+b.y)/2)};}
  frame.addEventListener('pointerdown',e=>{
   if(!enabled()||(e.pointerType==='mouse'&&e.button!==0))return;
   points.set(e.pointerId,{x:e.clientX,y:e.clientY});frame.setPointerCapture?.(e.pointerId);
   if(points.size===1){const cell=e.target.closest('.cell');const index=cell?Number(cell.dataset.index):null;start={x:e.clientX,y:e.clientY,scrollX:frame.scrollLeft,scrollY:frame.scrollTop,index,grab:index!==null&&canGrab(index),moved:false};}
   else if(points.size===2)beginPinch();
  });
  frame.addEventListener('pointermove',e=>{
   if(!points.has(e.pointerId))return;e.preventDefault();points.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(points.size>=2){if(!pinch)beginPinch();const [a,b]=[...points.values()],distance=Math.hypot(a.x-b.x,a.y-b.y);zoomAt(frame,board,pinch.zoom*distance/pinch.distance,{...pinch.anchor,x:(a.x+b.x)/2,y:(a.y+b.y)/2},onZoom);return;}
   if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.hypot(dx,dy)>8)start.moved=true;if(!start.moved)return;
   if(start.grab){
    if(!ghost){const cell=board.querySelector('[data-index="'+start.index+'"]'),disc=cell?.querySelector('.disc');if(!disc)return;const r=disc.getBoundingClientRect();ghost=disc.cloneNode(true);ghost.classList.add('drag-marble');ghost.style.width=Math.max(28,r.width)+'px';ghost.style.height=Math.max(28,r.height)+'px';document.body.append(ghost);origin=cell;origin.classList.add('drag-origin');onGrab(start.index);}
    ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
   }else{frame.dataset.panning='true';frame.scrollLeft=start.scrollX-dx;frame.scrollTop=start.scrollY-dy;}
  },{passive:false});
  function end(e){
   if(!points.has(e.pointerId))return;const wasMulti=!!pinch,finished=start;
   points.delete(e.pointerId);try{frame.releasePointerCapture(e.pointerId);}catch(error){}
   if(points.size){const p=[...points.values()][0];start={x:p.x,y:p.y,scrollX:frame.scrollLeft,scrollY:frame.scrollTop,index:null,grab:false,moved:true};pinch=null;clearGhost();return;}
   const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest('.cell');const destination=cell&&board.contains(cell)?Number(cell.dataset.index):null;
   start=null;pinch=null;frame.dataset.panning='false';clearGhost();
   if(e.type==='pointercancel'||wasMulti||!finished)return;
   if(finished.moved){if(finished.grab&&destination!==null)onDrop(finished.index,destination);}
   else if(finished.index!==null)onTap(finished.index);
  }
  frame.addEventListener('pointerup',end);frame.addEventListener('pointercancel',end);
  frame.addEventListener('lostpointercapture',e=>{if(points.has(e.pointerId))end({pointerId:e.pointerId,type:'pointercancel',clientX:0,clientY:0});});
  // Pointer gestures perform their own taps. Keyboard clicks (detail 0) keep
  // the native button path; a pan/pinch must never synthesize a game move.
  frame.addEventListener('click',e=>{if(enabled()&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();}},true);
  frame.addEventListener('wheel',e=>{if(!enabled()||!e.ctrlKey)return;e.preventDefault();zoomAt(frame,board,getZoom()*Math.exp(-e.deltaY*.004),anchor(frame,board,e.clientX,e.clientY),onZoom);},{passive:false});
  return {cancel};
 }
 return {clamp,anchor,zoomAt,attach};
})();
if(typeof module!=='undefined')module.exports=MitchellStarGestures;
