// Orthographic scene. Coordinates on the playing surface are in centimetres.
// Poses are illustrative, independent of the recorded competition footage.
(() => {
'use strict';
const canvas=document.getElementById('table3d'), ctx=canvas.getContext('2d'),
 pause=document.getElementById('pause'), camera=document.getElementById('camera');
const {sin,cos,PI,max,min,abs,sqrt}=Math, Q=PI/2, TAU=2*PI;
const mint='#62fddd',red='#e4404c',blue='#2578e9',gold='#ffd044',pink='#ff629d',brown='#855137';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let yaw=-.19, elevation=.86, top=false,playing=!reduced.matches,visible=false, time=1.3,raf,last,dragStart;
const smooth=x=>x*x*(3-2*x),clamp=x=>max(0,min(1,x)),ease=(t,a,b)=>smooth(clamp((t-a)/(b-a)));
const teams=[
 {color:red,token:pink,take:6.4,drop:13.9,poses:[
 [0,-116,0,0],[2.6,-64,0,0],[4.4,-64,0,0],[6.1,5,0,0],[6.95,5,0,0],[9.9,-69,0,0],[11.3,-69,0,Q],[13.6,-69,55,Q],[14.5,-69,55,Q],[16.4,-69,13,Q],[17.7,-69,13,PI],[19.9,-114,13,PI]]},
 {color:red,token:gold,take:1.9,drop:6.25,poses:[
 [0,-131,-49,0],[1.6,-101,-49,0],[2.5,-101,-49,0],[3.9,-101,-49,-Q],[5.9,-101,-56,-Q],[6.8,-101,-56,-Q],[8.6,-101,-36,-Q],[9.9,-101,-36,0],[12.3,-47,-36,0],[13.6,-47,-36,-Q],[15.4,-47,-64,-Q],[16.7,-47,-64,0],[20.1,14,-64,0]]},
 {color:blue,token:gold,take:5.1,drop:12.45,poses:[
 [0,-12,-75,Q],[.8,-12,-75,Q],[4.8,-12,40,Q],[5.65,-12,40,Q],[7.3,-12,40,0],[9.4,56,40,0],[10.65,56,40,Q],[12.2,56,55,Q],[13.1,56,55,Q],[15.25,56,5,Q],[16.65,56,5,0],[19.7,118,5,0]]},
 {color:blue,token:brown,take:2.1,drop:9.2,poses:[
 [0,129,48,PI],[1.8,98,48,PI],[2.7,98,48,PI],[3.8,118,48,PI],[5.2,118,48,PI+Q],[8.95,118,-56,PI+Q],[9.9,118,-56,PI+Q],[11.5,118,-36,PI+Q],[12.8,118,-36,PI],[15.1,81,-36,PI],[16.5,81,-36,PI+Q],[18.9,81,-64,PI+Q]]}
];
function pose(r,t){
 const a=r.poses;let i=1;while(i<a.length-1 && t>a[i][0])i++;
 const lo=a[i-1],hi=a[i],f=ease(t,lo[0],hi[0]),mix=k=>lo[k]+f*(hi[k]-lo[k]);
 const x=mix(1),y=mix(2),angle=mix(3);
 const grip=ease(t,r.take-.24,r.take)-ease(t,r.drop,r.drop+.24);
 const baseHeight=r.token===pink?5.8:r.token===gold?2.9:0;
 const lift=ease(t,r.take,r.take+.46)-(1-baseHeight/8)*ease(t,r.drop-.46,r.drop)-baseHeight/8*ease(t,r.drop+.95,r.drop+1.35);
 return {x,y,angle,grip,lift};
}
function puck(r,t){
 const {x,y,angle,lift}=pose(r,max(r.take,min(t,r.drop)));
 return [x+22*cos(angle),y+22*sin(angle),lift*8];
}
// Build the playfield artwork once, then project it onto the tabletop.
const map=document.createElement('canvas');map.width=1800;map.height=1200;
const g=map.getContext('2d'); g.scale(6,6);g.translate(150,100);
let seed=103;const random=()=>((seed=seed*16807%2147483647)/2147483647);
function circle(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()}
g.fillStyle='#edcc9d';g.fillRect(-150,-100,300,200);
for(let y=-100;y<100;y+=10){
 g.fillStyle='rgba(151,82,45,'+(.03+random()*.08)+')';g.fillRect(-150,y,300,10);
 for(let j=0;j<15;j++){
  const h=y+random()*10,x=random()*310-190;g.beginPath();g.moveTo(x,h);
  g.bezierCurveTo(x+20,h-1,x+42,h+1,x+80,h);g.lineWidth=.25;g.strokeStyle='#96582620';g.stroke();
 }
}
for(const [x,y,c] of [[-101,-78,red],[-21,-78,blue],[118,-78,blue],[-69,77,red],[56,77,blue],[128,77,red],[-128,62,blue],[41,-78,red]]){
 g.fillStyle=c; g.fillRect(x-19,y-19,38,38); circle(g,x,y,18,'#fff8e9');circle(g,x,y,15,c);circle(g,x,y,14,'#faf6e9');
 circle(g,x,y,11.8,'#ede5da');circle(g,x+.35,y+.5,11.6,'#fffaed');
}
for(const x of [-92,92])for(const y of [-27,27]){
 g.fillStyle='#f9f8ef';g.fillRect(x-6,y-6,12,12);
 g.fillStyle='#242736';g.fillRect(x-5,y-5,10,10);
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(random()>.49){g.fillStyle='white';g.fillRect(x+2*a-1,y+2*b-1,2,2)}
}
for(const sign of [-1,1]){
 g.strokeStyle='#6d513d70';g.lineWidth=.65;g.beginPath();g.moveTo(-145,sign*27);g.lineTo(-42,sign*27);g.lineTo(42,-sign*27);g.lineTo(145,-sign*27);g.stroke();
 g.fillStyle=sign<0?red:blue;g.fillRect(sign*130-19,-19,38,38);
 g.fillStyle='#fff7e2';g.fillRect(sign*130-17,-17,34,34);
}
for(let i=0;i<95;i++){
 const x=(random()-.5)*230,y=(random()-.5)*125;
 if(abs(y)>14&&abs(x)<85)circle(g,x,y,.55,[red,blue,'#fff6ce','#aa78b4'][i%4]);
}
const stacks=[[-43,38,brown],[28,-38,brown],[-42,58,pink],[87,78,gold],[136,78,pink],[-71,-76,brown],[-143,44,pink],[-130,-78,pink],[141,-34,gold]];
// Project an extruded polygon into the camera plane, drawing the visible faces.
let co,si,up,tilt;
function project(x,y,z){return [x*co-y*si,(x*si+y*co)*up-z*tilt]}
function depth(x,y){return x*si+y*co}
function polygon(points,color){
 ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
 ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=.14;ctx.stroke();
}
const tones=new Map();
function shade(c,amount){
 const k=c+amount;if(tones.has(k))return tones.get(k);
 const n=parseInt(c.slice(1),16),v='rgb('+[16,8,0].map(b=>Math.round(((n>>b)&255)*amount)).join(',')+')';
 tones.set(k,v);return v;
}
function solid(base,z,h,c){
 const cap=base.map(([x,y])=>project(x,y,z+h));
 if(tilt>.001)for(let i=0;i<base.length;i++){
  const j=(i+1)%base.length;
  if(cap[i][0]<cap[j][0])continue;
  const light= .7+.17*Math.sign(cap[j][1]-cap[i][1]);
  polygon([cap[i],cap[j],[cap[j][0],cap[j][1]+h*tilt],[cap[i][0],cap[i][1]+h*tilt]],shade(c,light));
 }
 polygon(cap,c)
}
function box(x,y,z,w,d,h,c,a=0){
 const u=cos(a)*w/2,v=sin(a)*w/2,l=-sin(a)*d/2,m=cos(a)*d/2;
 solid([[x-u-l,y-v-m],[x+u-l,y+v-m],[x+u+l,y+v+m],[x-u+l,y-v+m]],z,h,c);
}
function drum(x,y,z,r,h,c){
 const [cx,cy]=project(x,y,z+h);
 const ellipse=(bottom)=>ctx.ellipse(cx,cy+bottom,r,r*up,0,0,PI);
 if(tilt>.001){
  ctx.beginPath();ellipse(h*tilt);ctx.ellipse(cx,cy,r,r*up,0,PI,0,true);ctx.closePath();
  const grad=ctx.createLinearGradient(cx-r,0,cx+r,0);grad.addColorStop(0,shade(c,.62));grad.addColorStop(.24,shade(c,.92));grad.addColorStop(1,shade(c,.55));ctx.fillStyle=grad;ctx.fill();
 }
 ctx.beginPath();ctx.ellipse(cx,cy,r,r*up,0,0,TAU);ctx.fillStyle=c;ctx.fill();
}
function token(x,y,z,c){
 drum(x,y,z+.25,6,2.4,c);drum(x,y,z+2.67,4.7,.08,shade(c,.86));drum(x,y,z+2.78,4.25,.04,c);
 box(x,y,z+2.84,3.8,3.8,.04,'#fff7e8');box(x,y,z+2.9,2.85,2.85,.04,'#3b2b30');box(x+.4,y,z+2.96,1.1,1.1,.04,'#fffbfb');
}
function flat(){
 ctx.save();ctx.transform(co,si*up,-si,co*up,0,0)
}
function shadow(x,y,r,alpha){
 const s=ctx.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,'rgba(28,19,30,'+alpha+')');s.addColorStop(1,'#130d1800');circle(ctx,x,y,r,s)
}
function robot(r,p,t){
 const {x,y,angle:a,grip,lift}=p, C=cos(a),S=sin(a),trim=r.color;
 const at=(u,v)=>[x+u*C-v*S,y+u*S+v*C];
 const part=(u,v,z,w,d,h,c)=>box(...at(u,v),z,w,d,h,c,a);
 const round=(u,v,z,r,h,c)=>drum(...at(u,v),z,r,h,c);
 const dark='#243544',metal='#d8e1e9',black='#14202c';
 part(0,0,1.5,25,24,4,dark);
 for(const side of [-1,1]){
  const near=side*cos(a+yaw)>0;
  if(!near)continue;
  const rim=(v,rad,col)=>{
   let pts=[];for(let i=0;i<24;i++)pts.push(project(...at(rad*cos(i*TAU/24),v*side),5.6+rad*sin(i*TAU/24)));
   polygon(pts,col);
  }
  rim(12.4,5.6,black);rim(13.5,5.4,black);rim(13.6,4.1,'#f3efe0');rim(13.7,1.8,dark)
 }
 part(0,0,5.6,25.5,24.5,1.2,trim);
 part(-.7,0,6.8,23,22,17,metal);
 for(const side of [-1,1]){
  if(side*cos(a+yaw)>0){
   part(-1,side*11.1,11,15,.35,9,trim);
   part(-1,side*11.4,13.4,4,.3,4,'#fff9ec');
   for(let j=0;j<3;j++)part(4,side*11.45,13+j*2,3,.15,.65,dark);
  }
  for(const end of [-1,1]){
   const u=end*11.7,v=side*11.4;
   if(depth(...at(u,v))>depth(x,y)-5)part(u,v,6.5,1.7,1.7,17.4,trim);
  }
 }
 if(sin(a+yaw)>0){
  part(11.25,0,11,1,16,10,dark);
  part(11.85,0,16,1,10,2.2,mint);
  part(12,0,8,2,4,7,'#8fa6ae');
 }
 part(0,0,23.8,25,25,1.25,trim);
 part(0,0,25.05,22.5,22.5,.75,'#eef2ed');
 part(-7,1,25.8,5.7,12,.9,dark);part(-7,1,26.7,3.8,9,.2,'#5db88d');
 round(7,-7,25.8,2.6,1.1,gold);round(7,-7,26.9,2,1.9,'#fe3946');
 round(0,0,25.8,3.4,3.3,black);round(0,0,29.1,5.3,1.2,dark);
 round(0,0,30.3,5,1,mint);round(0,0,31.3,5.2,2.2,black);
 round(0,0,33.5,3.7,.3,'#465469');round(2*cos(t*6),2*sin(t*6),33.8,.9,.1,mint);
}
function draw(t){
 co=cos(yaw);si=sin(yaw);up=sin(elevation);tilt=cos(elevation);
 const w=canvas.width,h=canvas.height;
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
 const scale=min(w/(312*abs(co)+212*abs(si)+13),h/((312*abs(si)+212*abs(co))*up+40*tilt+14));
 ctx.setTransform(scale,0,0,scale,w/2,h/2+9*tilt*scale);
 box(0,0,-8,304,204,8,'#556673');
 flat();ctx.drawImage(map,-150,-100,300,200);ctx.restore();
 const items=[],add=(x,y,fn)=>items.push({z:depth(x,y),fn});
 for(const sign of [-1,1]){
  add(0,sign*101,()=>box(0,sign*101,0,304,2,6,'#e3eaed'));
  add(sign*151,0,()=>box(sign*151,0,0,2,200,6,'#e3eaed'));
 }
 // The plates are partially filled so the grippers can finish a stack.
 for(const [x,y,two] of [[-69,77,true],[-101,-78,false],[56,77,false]]){
  add(x,y,()=>{token(x,y,0,brown);if(two)token(x,y,2.9,gold)})
 }
 const poses=teams.map(r=>pose(r,t));flat();
 for(const [x,y,c] of stacks){shadow(x+2,y+2,11,.48);add(x,y,()=>{for(let i=0;i<3;i++)token(x,y,i*2.9,c)})}
 teams.forEach((r,i)=>{
  const p=poses[i],[x,y,z]=puck(r,t);shadow(x+1,y+1,9,.45);shadow(p.x+3,p.y+5,25,.72);
  add(x,y,()=>token(x,y,z,r.token));add(p.x,p.y,()=>robot(r,p,t));
  for(const side of [-1,1]){
   const a=p.angle, u=18.8,v=(8.8-p.grip*2.1)*side;
   const ax=p.x+u*cos(a)-v*sin(a),ay=p.y+u*sin(a)+v*cos(a);
   add(ax,ay,()=>{box(ax,ay,p.lift*8+1,14.4,1.5,2.5,r.color,a);
    box(ax-5.7*cos(a),ay-5.7*sin(a),p.lift*8+1,2.9,3,4,'#425362',a)});
  }
 });
 const a=poses[0],cross=poses[2],blocked=abs(a.x-cross.x)<56&&abs(cross.y)<33&&t<5;
 ctx.lineWidth=1.1;ctx.setLineDash([2.4,2.4]);ctx.strokeStyle='#0a7785';ctx.beginPath();
 ctx.moveTo(a.x,a.y);if(t<6.4)ctx.lineTo(27,0);else if(t<13.9){ctx.lineTo(-69,a.y);ctx.lineTo(-69,77)}
 ctx.stroke();ctx.setLineDash([]);
 for(let k=0;k<48;k++){
  const theta=t*1.7+k*TAU/48,dx=cos(theta),dy=sin(theta);
  let length=min(71,(150*Math.sign(dx)-a.x)/(dx||1),(100*Math.sign(dy)-a.y)/(dy||1));
  for(const other of poses.slice(1)){
   const ox=other.x-a.x,oy=other.y-a.y,d=dx*ox+dy*oy,dist=abs(dx*oy-dy*ox);
   if(d>0&&dist<15)length=min(length,d-sqrt(225-dist*dist));
  }
  const ex=a.x+length*dx,ey=a.y+length*dy;
  ctx.strokeStyle=blocked?'#d975153e':'#057d882d';ctx.lineWidth=.48;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(ex,ey);ctx.stroke();circle(ctx,ex,ey,.65,blocked?'#ea6c1a':'#0a9595')
 }
 ctx.restore();
 items.sort((a,b)=>a.z-b.z).forEach(o=>o.fn());
 const focus=project(a.x,a.y,36);
 ctx.save();ctx.translate(...focus);ctx.fillStyle=blocked?'#ef9926':'#136d78';
 const label=blocked?'YIELD':t<6.4?'SCAN':t<13.9?'CARRY':'RETURN';
 ctx.fillRect(-15,-9,30,8.5);ctx.textAlign='center';ctx.font='bold 6px monospace';ctx.fillStyle='#fff';ctx.fillText(label,0,-2.5);ctx.restore();
}
function render(){
 const factor=min(2.5,max(1.6,window.devicePixelRatio||1)),w=Math.round(canvas.clientWidth*factor),h=Math.round(canvas.clientHeight*factor);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 if(w&&h)draw(time);
}
function tick(now){
 if(!last||now-last>=32){
  if(last)time=(time+min(now-last,100)/1000)%21;
  last=now;render();
 }
 raf=requestAnimationFrame(tick);
}
function sync(){
 cancelAnimationFrame(raf);last=0;
 pause.textContent=playing?'Pause':'Play';
 camera.textContent=top?'3D view':'Top view';
 if(visible){render();if(playing&&!document.hidden)raf=requestAnimationFrame(tick)}
}
pause.onclick=()=>{playing=!playing;sync()};
camera.onclick=()=>{top=!top;elevation=top?Q:.86;yaw=top?0:-.19;sync()};
canvas.onpointerdown=e=>{dragStart=[e.clientX,yaw];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(dragStart){yaw=dragStart[1]+(e.clientX-dragStart[0])*.009;render()}};
canvas.onlostpointercapture=canvas.onpointercancel=()=>{dragStart=null};
canvas.onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();yaw+=e.key==='ArrowRight'?.12:-.12;render()}
};
document.addEventListener('visibilitychange',sync);
reduced.addEventListener('change',()=>{playing=!reduced.matches;sync()});
new ResizeObserver(()=>{if(visible)render()}).observe(canvas);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
sync();
})();
