(() => {
'use strict';
const byId=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const SVG='http://www.w3.org/2000/svg';
function element(parent,type,attrs){
 const node=document.createElementNS(SVG,type);
 for(const [key,val] of Object.entries(attrs))node.setAttribute(key,val);
 parent.appendChild(node);return node
}
function animate(root,button,name,render,still){
 let active=!reduced.matches,shown=false,elapsed=active?0:still,last=0,frame;
 function tick(now){
  if(!last||now-last>32){
   if(last)elapsed+=Math.min(.1,(now-last)/1000);
   last=now;render(elapsed);
  }
  frame=requestAnimationFrame(tick);
 }
 function sync(){
  cancelAnimationFrame(frame);last=0;
  const label=active?'Pause':'Play';
  button.textContent=label;button.setAttribute('aria-label',label+' '+name);
  render(elapsed);
  if(shown&&active&&!document.hidden)frame=requestAnimationFrame(tick);
 }
 button.onclick=()=>{active=!active;sync()};
 new IntersectionObserver(([entry])=>{shown=entry.isIntersecting;sync()},{threshold:.08}).observe(root);
 reduced.addEventListener('change',()=>{active=!reduced.matches;sync()});
 document.addEventListener('visibilitychange',sync);
 sync();return (time,stop=false)=>{elapsed=time;if(stop)active=false;sync()};
}
// Illustrative events. Only the gas-line example crosses the methane limit.
const amber='#ffbd83',blue='#8dc2ff',mint='#68f2d1';
let drain=true;
const drops=Array.from({length:15},()=>element(byId('rain'),'path',{}));
const dots=Array.from({length:26},(_,i)=>element(byId('plume'),'circle',{fill:i%2?blue:amber,r:3+i%3}));
const gasPaths=[...document.querySelectorAll('.trace')];
function line(samples,x0,y0,w,h){
 return samples.map((v,i)=>(i?'L':'M')+(x0+w*i/(samples.length-1)).toFixed(2)+' '+(y0-h*v).toFixed(2)).join(' ');
}
function renderGas(t){
 const phase=(t%6)/6;
 byId('rain').style.display=drain?'':'none';
 drops.forEach((node,i)=>{
  const x=45+(i*19)%84,y=40+(t*44+17*i)%29;
  node.setAttribute('d','M'+x+' '+y+'l-3 6');
 });
 dots.forEach((node,i)=>{
  const f=(t*.29+i*.381966)%1,wobble=Math.sin(f*7+i*2.7),v=Math.sin(i*1.6+f*10);
  const x=drain?231+20*f+wobble*(8+40*f):353-72*f+wobble*4;
  const y=drain?240-128*f:84+v*(9+14*f);
  node.setAttribute('cx',x);node.setAttribute('cy',y);
  node.setAttribute('opacity',!drain&&i%2?0:Math.min(.97,5*f,5*(1-f)));
 });
 byId('waves').setAttribute('opacity',drain?0:.72+.26*Math.cos(t*3));
 gasPaths.forEach((node,k)=>{
  const carbon=k===1;
  const points=Array.from({length:81},(_,i)=>{
   const x=i/80;
   return .011*Math.sin(i*.47+t*1.6)+(carbon?.025:.135)+
     (carbon&&!drain?0:(carbon?.61:drain?.25:.69)*smooth((x-(carbon?.27:.22))/.33));
  });
  node.setAttribute('d',line(points,2,52,146,49));
  node.setAttribute('pathLength','1');
  node.setAttribute('stroke-dasharray','1 1');
  node.setAttribute('stroke-dashoffset',1-clamp(.62+phase*.75));
 });
}
const gasSeek=animate(byId('basement'),byId('gasPause'),'basement animation',renderGas,4);
const eventButtons=[...document.querySelectorAll('[data-event]')];
eventButtons.forEach(btn=>btn.onclick=()=>{
 drain=btn.dataset.event==='drain';
 eventButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 byId('led').setAttribute('fill',drain?'#118662':'#ff4338');
 byId('alarmState').classList.toggle('sounding',!drain);
 byId('alarmName').textContent=drain?'No alarm':'Methane alarm';
 byId('sourceCopy').textContent=drain?'After heavy rain, gas enters through the floor drain. Both readings rise, but methane stays below the alarm threshold in this example.':'Gas leaks from a pipe in the basement. Methane crosses the alarm threshold and the detector sounds, while CO₂ stays near its usual level.';
 byId('chLabel').textContent=drain?'Below the alarm threshold':'Above the alarm threshold';
 byId('sourceLabel').textContent=drain?'Rises with methane':'Stays near baseline';
 byId('signalCopy').textContent=drain?'The two gases rising together suggest a possible sewer source.':'The rise in methane alone suggests a possible natural gas leak.';
 gasSeek(4);
});
// aminejouini/Inverted_wheleed_pendulum 9491682. Reproduce the Simulink
// sample/hold and saturation. Propagate the continuous plant exactly every
// 5 ms, holding each command for 10 steps. Matrix from expm([A B;0 0]*.005).
const A5=[[1.001104890106502,.005001841365828986,2.921797438888865e-7],
 [.4420288064458991,1.001104890106502,.0001168718774698485],
 [-.4418102790327111,-.001104525887406559,.9988944387760751]];
const B5=[-.00001507276456569653,-.006029104790111233,.05703292028184125];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
function simulate(K){
 let x=[Math.PI/36,0,0],phi=0,u=0;
 return Array.from({length:401},(_,n)=>{
  if(n%10===0)u=Math.max(-12,Math.min(12,-dot(K,x)));
  const sample={angle:x[0],spin:phi,u,speed:x[1],wheel:x[2]};
  const next=A5.map((row,i)=>dot(row,x)+B5[i]*u);
  phi+=.0025*(x[2]+next[2]);x=next;return sample;
 });
}
// Discrete Riccati solution with Ts=0.05. Comparison Q=I,R=10 (C comment)
// and MATLAB script Q=diag(1000,1,1),R=1. These are K, before negation.
const first=simulate([-149.65824854836976,-16.10827613652346,-.20256694627258]);
const tuned=simulate([-200.1203035481064,-21.719841021592032,-.498949624783155]);
const stages=[
 ['Model the coupled motion','I derived the nonlinear equations of motion from the kinetic energy of the pendulum and wheel and the gravitational potential energy of the system.'],
 ['Linearize near upright','For small angles in radians, sin θ is close to θ. My state vector contains tilt, pendulum angular velocity and wheel angular velocity.'],
 ['Simulate a 5° tilt','In Simulink, I started the pendulum 5° from upright with both speeds at zero. The controller recalculates the voltage every 50 ms and the model limits it to ±12 V.'],
 ['Compare LQR weights','Q sets the cost of state errors and R sets the cost of motor effort. With my MATLAB weights, the model settles sooner but swings farther past upright.']
];
const plot=byId('studyPlot'),stageButtons=[...document.querySelectorAll('[data-step]')];
const label=(x,y,str,cls='')=>{element(plot,'text',{x,y,class:cls}).textContent=str};
let previous=-1,curve,mark,stageDuration=7;
function stage(i){
 previous=i;plot.replaceChildren();
 byId('stepTitle').textContent=stages[i][0];byId('stepText').textContent=stages[i][1];
 stageButtons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
 if(i===0){
  label(0,51,'System energy','meta');label(0,91,'L = T − V','formula');
  label(0,138,'T   Kinetic energy');label(0,166,'Pendulum + wheel','meta');
  label(0,204,'V   Potential energy');label(0,232,'Height in the gravity field','meta');
 }else if(i===1){
  label(0,49,'Near upright','meta');label(0,86,'sin θ ≈ θ','formula');
  label(0,132,'State-space model','meta');label(0,168,'ẋ = Ax + Bu','formula');
  label(0,218,'x = [θ, θ̇, ω]ᵀ');
 }else{
  label(0,28,'Tilt from upright','meta');
  label(0,62,i===2?'u = −Kx':'Q and R tuning','formula');
  element(plot,'path',{d:'M37 78V199 M37 164H290',stroke:'#73949f','stroke-width':1.4,fill:'none'});
  label(0,90,'5°','meta');label(0,170,'0°','meta');label(37,218,'0 s','meta');label(248,218,'2 s','meta');
  const trace=data=>line(data.map(e=>e.angle),37,164,252,920);
  if(i===3)element(plot,'path',{d:trace(first),stroke:amber,fill:'none','stroke-width':3,'stroke-dasharray':'6 5'});
  curve=element(plot,'path',{d:trace(tuned),stroke:mint,fill:'none','stroke-width':3.5});
  mark=element(plot,'circle',{r:5,fill:mint});
  element(plot,'path',{d:'M0 239H18',stroke:mint,'stroke-width':4});label(25,245,'Project','meta');
  if(i===3){element(plot,'path',{d:'M112 239H130',stroke:amber,'stroke-width':4});label(138,245,'Comparison','meta')}
 }
}
function renderStudy(t){
 const i=Math.floor(t/stageDuration)%4,f=t/stageDuration%1;
 if(i!==previous)stage(i);
 let angle,spin;
 if(i===0){
  angle=.51*Math.cos(f*2*Math.PI);spin=3.1*Math.sin(f*2*Math.PI)-2.4*angle;
 }else if(i===1){
  angle=.51*(1-smooth(f*1.35))+.05*Math.sin(f*4*Math.PI);spin=-2.4*angle;
 }else{
  const path=tuned,idx=Math.round(400*clamp(f*1.14)),s=path[idx];
  angle=s.angle;spin=s.spin+angle;
  curve.setAttribute('d',idx>0?line(path.slice(0,idx+1).map(e=>e.angle),37,164,252*idx/400,920):'M37 83.7');
  mark.setAttribute('cx',37+252*idx/400);mark.setAttribute('cy',164-920*angle);
 }
 byId('arm').setAttribute('transform','translate(130 202) rotate('+angle*180/Math.PI+')');
 byId('flywheel').setAttribute('transform','rotate('+(spin-angle)*180/Math.PI+')');
 document.querySelector('.scrub i').style.transform='scaleX('+f+')';
}
const studySeek=animate(byId('pendulum'),byId('studyPause'),'controller design animation',renderStudy,26);
stageButtons.forEach((b,i)=>b.onclick=()=>studySeek((i+(byId('studyPause').textContent==='Play' ? .9 : 0))*stageDuration));
})();
