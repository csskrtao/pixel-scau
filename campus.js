// 像素华农 · 坐标以米为单位。所有区域共享投影，地面缓存精度由设备决定。
const {buildings,roads,landscape,zones,squares}=geo;
const spawnPoint={x:1250,y:1232};
const ranges=[['全校',1730,920,3400],['行政区',1249,1211,300],['华山',553,688,810],['教学区',992,929,660],['燕山',1572,405,950],['嵩山',1552,921,610],['启林南',2674,748,670],['启林北',2968,491,640],['泰山',2660,1465,1050],['湿地公园',1319,1417,420],['树木园',1930,1190,760],['东区',1710,1430,910]];
function line(p,close=true){
  let v=new Path2D();v.moveTo(...p[0]);for(let i=1;i<p.length;i++)v.lineTo(...p[i]);if(close)v.closePath();return v;
}
function fill(c,v,col){c.fillStyle=col;c.fill(v)}
function border(c,v,col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke(v)}
function disk(c,x,y,rx,ry,col){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();
}
function texture(w,h,draw){
  let c=layer(w,h);draw(c);
  let style=land.createPattern(c.canvas,'repeat');style.setTransform(new DOMMatrix().scale(.5));return style;
}
const paving=texture(56,32,c=>{
  c.fillStyle='#d7b890';c.fillRect(0,0,56,32);
  for(let i=0;i<8;i++)for(let j=-1;j<8;j++){
    let u=j*7+3*(i%2),v=i*4;
    c.fillStyle=pick(['#f0d1a5','#f6dbb1','#edd0a2']);c.fillRect(u,v,6,3);
    c.fillStyle='#ffe8c2';c.fillRect(u,v,6,1);
  }
});
const lawn=texture(722,624,c=>{
  c.fillStyle='#93c96b';c.fillRect(0,0,722,624);
  for(let i=0;i<750;i++)disk(c,ri(0,722),ri(0,624),ri(4,26),ri(2,16),pick(['#78b95944','#a6d56965','#b3d9694a']));
  for(let i=0;i<6400;i++){
    let x=ri(0,722),y=ri(0,624);
    c.fillStyle=pick(['#75b657','#b6dd76','#86c25d','#a7d764']);c.fillRect(x,y,3,1);c.fillRect(x+2,y-1,1,1);
    if(rand()<.035){c.fillStyle=pick(['#fff1ae','#ffae8c','#ffdc65']);c.fillRect(x,y,2,2)}
  }
});
const lake=texture(294,368,c=>{
  c.fillStyle='#4ebfbe';c.fillRect(0,0,294,368);
  for(let i=0;i<1670;i++){
    c.fillStyle=pick(['#89ded3','#40b6b3','#57ceca','#60d0bf']);c.fillRect(ri(0,294),ri(0,368),ri(1,12),1);
  }
});
// 功能分区图和碰撞图都由原始几何数据生成。红通道表示地类，透明区域为校外。
const m=mask;
land.scale(groundScale,groundScale);land.lineJoin=m.lineJoin=land.lineCap=m.lineCap='round';
land.fillStyle='#bbd3a6';land.fillRect(0,0,W,H);
for(let x=0;x<W;x+=40)for(let y=0;y<H;y+=40){
  land.fillStyle='#78967237';land.fillRect(x,y,1,1);
}
const marker=n=>'rgb('+n+',0,0)';
for(let zone of zones){
  let v=line(zone);border(land,v,'#82a17b',5);border(land,v,'#f8e9ba',2.5);
  fill(land,v,lawn);fill(m,v,marker(50));
}
for(let f of landscape){
  let v=line(f.p),k=f.kind;
  if(k==='water'){
    border(land,v,'#40805b',4);border(land,v,'#f8dda7',2.8);fill(land,v,lake);border(land,v,'#298f86',1.2);fill(m,v,marker(220));
    land.save();land.clip(v);
    for(let [x,y] of f.p){
      for(let i=0;i<4;i++){
        let u=x+ri(-5,5),b=y+ri(-5,5);
        disk(land,u,b,1.3,.68,'#238e81');disk(land,u,b-.36,1.1,.55,'#9ed05b');
        if(rand()<.19)disk(land,u,b-.75,.52,.53,'#ffb7bf');
      }
    }land.restore();
  }else if(['orchard','farmland'].includes(k)){drawField(land,f);fill(m,v,marker(90))}
  else if(['track','pitch','swimming_pool','sports_centre'].includes(k)){
    drawSports(land,f);fill(m,v,marker(k==='swimming_pool'?220:90));
  }else if(['wood','forest'].includes(k)){
    fill(land,v,'#65a762');fill(m,v,marker(70));
  }else if(k==='parking'){fill(land,v,'#bbbaa1');fill(m,v,marker(100))}
  else if(k==='grass'||k==='meadow'){fill(land,v,'#a2d46570');fill(m,v,marker(80))}
}
for(let p of squares){
  fill(land,line(p),paving);border(land,line(p),'#bc976a',.65);fill(m,line(p),marker(100));
}
for(let r of roads){
  r.v=line(r.p,false);r.fast=r.kind.startsWith('motorway');
  r.walk=['steps','footway','path','pedestrian'].includes(r.kind);
  // 快速路下方可能仍是可走的草地。先封闭车道，再铺设横跨它的校园道路和桥。
  if(r.fast)border(m,r.v,marker(240),r.w+1);
}
for(let r of roads)if(!r.fast)border(m,r.v,marker(100),r.w+1);
// 道路分层勾边，路口不留断缝。快速路不作为步行道路。
for(let group of [roads.filter(r=>r.fast),roads.filter(r=>!r.fast&&!r.bridge),roads.filter(r=>r.bridge&&!r.fast)]){
  for(let r of group){
    border(land,r.v,r.bridge?'#465459':'#889159',r.w+(r.bridge?3.6:2.4));
    border(land,r.v,r.bridge?'#eed3ae':'#f2d7a9',r.w+(r.bridge?2.45:1.7));
  }
  for(let r of group){
    border(land,r.v,r.fast?'#71767c':r.walk||r.kind==='service'?paving:'#9d9e99',r.w);
    if(r.kind==='steps'){land.setLineDash([.36,.9]);border(land,r.v,'#9c866c',r.w);land.setLineDash([])}
    if(r.fast||r.w>6){land.setLineDash([3,4]);border(land,r.v,'#ffedc0',.34);land.setLineDash([])}
  }
}
// 碰撞数据只需要一个通道，避免长期持有整张 RGBA 图。
function extractSurface(){
  // 按条带读取，避免同时再分配一整张 RGBA 地图。
  const values=new Uint8Array(W*H);
  for(let y=0;y<H;y+=128){
    const raw=m.getImageData(0,y,W,Math.min(128,H-y)).data;
    for(let i=0,j=y*W;i<raw.length;i+=4)values[j++]=raw[i];
  }
  return values;
}
function bounds(f){
  let a=f.p.map(p=>p[0]),b=f.p.map(p=>p[1]);
  f.l=Math.min(...a);f.r=Math.max(...a);f.u=Math.min(...b);f.d=Math.max(...b);
}
for(let f of buildings){
  bounds(f);let v=line(f.p);
  border(land,v,'#ddd4ac',2.3);fill(land,v,paving);
  land.save();land.translate(1.2,.95);fill(land,v,'#28413e32');land.restore();
  fill(m,v,marker(240));border(m,v,marker(240),.7);
  objects.push({x:f.l,y:f.u-40,z:f.d,w:f.r-f.l,h:f.d-f.u+40,bld:f});
}
const gate=landmarkArt('gate');
objects.push({x:1588,y:1506,z:1522,w:36,h:16,img:gate});
const base=extractSurface();
// 保留原始地类供绘图，树干直接写入步行网格，无需再读一次整张碰撞画布。
m.canvas.width=1;m.canvas.height=1;
const walkCost=new Uint8Array(W*H);
for(let i=0;i<base.length;i++)walkCost[i]=base[i]>25&&base[i]<190?1:0;
function typeAt(x,y){
  x=Math.round(x);y=Math.round(y);
  return x>=0&&x<W&&y>=0&&y<H?base[y*W+x]:0;
}
function buildingAppearance(f){
  if(f.art){
    const img=landmarkArt(f.art),w=f.r-f.l,h=w*img.height/img.width;
    if(f.art==='admin'||f.art==='teach3')return {img,x:f.l,y:f.d-h,w,h};
    // 纵深较大的楼栋沿真实轮廓起墙，入口的局部雕饰叠在向南的一面。
    const back=makeFacade(f),c=back.img.getContext('2d');
    c.save();c.imageSmoothingEnabled=false;c.scale(c.canvas.width/back.w,c.canvas.height/back.h);
    if(f.art==='hall'){
      // 环形砖拱与径向屋面共用一条檐口，圆顶向北偏移，南面露出门廊。
      const cx=back.w/2,cy=back.h-24;
      c.clearRect(0,0,back.w,back.h);
      c.drawImage(img,.5,back.h-h-.4,w,h);
      for(let j=0;j<=16;j++){
        const scale=1-j*.052;
        disk(c,cx,cy-j*.17,w*.49*scale,14.6*scale,j===0?'#795448':j===1?'#f5e0c4':j%4?'#fce7c2':'#f1d6b2');
      }
      for(let i=0;i<24;i++){
        let a=i*TAU/24;
        border(c,line([[cx,cy-2.6],[cx+Math.cos(a)*w*.47,cy+Math.sin(a)*14]],false),'#bc9777',.20);
      }
      disk(c,cx,cy-2.6,2.7,1.7,'#805441');disk(c,cx,cy-3.1,2.4,1.45,'#ffedc6');
    }else{
      let span=f.art==='lib'?w*.79:w;
      c.drawImage(img,(back.w-span)*.5,back.h-h*span/w-.5,span,h*span/w);
    }
    c.restore();return back;
  }
  return makeFacade(f);
}
// 屋顶遮挡以楼脚为界。主角从楼后走过时，单独淡化这一栋。
function artwork(o){
  if(o.bld&&!o.img)Object.assign(o,buildingAppearance(o.bld));
  return o;
}
function addArt(img,x,y,w){
  let h=w*img.height/img.width;
  objects.push({x:x-w/2,y:y-h,z:y,w,h,img});
}
const post=sprite(15,45,(x,y)=>{
  box(x-1,9,3,36,'#2e4141');box(x,9,1,36,'#94a892');box(x-3,41,7,4,'#354449');
  box(2,4,11,11,'#274541');box(3,5,9,8,'#ffb94e');box(5,5,5,7,'#fffcdc');
  box(1,3,13,3,'#355345');box(4,1,7,2,'#344643');
});
const seat=sprite(34,19,()=>{
  for(let i of [4,26])box(i,0,3,19,'#494944');
  for(let j of [1,6,12]){box(0,j,34,5,'#683a31');box(1,j,32,3,'#c67442');box(1,j,32,1,'#ffbf72')}
});
function light(x,y){
  addArt(post,x,y,2.2);lights.push([x,y-5.3]);disk(land,x+.5,y,.85,.4,'#27503855');
}
function grove(x,y,k,scale){
  const img=pick(forest[k][scale>10?2:1]);
  disk(land,x+1,y,scale*.37,scale*.15,'#2557384b');addArt(img,x,y,scale*1.21);
  if(k===3){
    petals.push([x,y]);land.fillStyle='#ffd2d5';
    for(let i=0;i<16;i++)land.fillRect(x+ri(-12,12)/2,y+ri(-5,5)/2,.65,.45);
  }
  if(x>=0&&x<W&&y>=0&&y<H)walkCost[Math.floor(y)*W+Math.floor(x)]=0;
}
const taken=new Set();
function green(x,y){
  const k=typeAt(x,y);
  return k===50||k===70;
}
function reserved(x,y){return Math.abs(x-1250)<85&&y>1157&&y<1291}
function plant(x,y,k,w){
  let n=Math.floor(x/6)+Math.floor(y/6)*1000;
  if(taken.has(n)||!green(x,y)||!green(x+2,y)||!green(x-2,y)||!green(x,y-1))return;
  taken.add(n);grove(x,y,k,w);
}
// 沿真实道路法向布置路灯、乔木，保留交叉口和建筑出入口。
for(let r of roads){
  if(r.fast||r.walk||r.bridge)continue;
  let offset=4;
  for(let i=1;i<r.p.length;i++){
    let [x,y]=r.p[i-1],[a,b]=r.p[i],l=Math.hypot(a-x,b-y);
    if(!l)continue;
    const dx=(a-x)/l,dy=(b-y)/l;
    for(;offset<l;offset+=14){
      for(let d of [-1,1]){
        let u=x+dx*offset-dy*d*(r.w/2+2.75),v=y+dy*offset+dx*d*(r.w/2+2.75);
        if(reserved(u,v)||!green(u,v))continue;
        if(d===1&&rand()<.30)light(u,v);
        else plant(u,v,r.name.includes('紫荆')||r.name==='鄱阳路'?3:pick([0,1,2,4]),ri(7,11));
      }
    }
    offset-=l;
  }
}
for(let y=50;y<H;y+=9)for(let x=100;x<W;x+=10){
  let u=x+ri(-4,4),v=y+ri(-4,4);
  let c=typeAt(u,v);
  if(reserved(u,v))continue;
  if(c===220&&rand()<.34)water.push([u,v,rand()*TAU]);
  if(c===70||c===50&&rand()<.34)plant(u,v,pick([0,0,1,1,2,4,4]),ri(8,14));
}
// 行政楼前的稻香草海单独绘制花带、长椅和紫荆树冠，轴线留给步行和观景。
function parterre(x,y,w,h){
  land.fillStyle='#fff0bf';land.fillRect(x-.45,y-.45,w+.9,h+.9);
  land.fillStyle='#428649';land.fillRect(x,y,w,h);
  for(let i=0;i<w*h*2.8;i++){
    let a=x+rand()*w,b=y+rand()*h;
    land.fillStyle=pick(['#9cd33e','#48a84c','#fd7753','#ffc332','#fff2a9','#ff8b9a']);
    land.fillRect(Math.round(a*2)/2,Math.round(b*2)/2,1,.5);
  }
}
// 广场铺装中心的五瓣紫荆花与石材镶边，同样使用米制尺寸。
for(let [r,c] of [[10.2,'#aa7960'],[9.8,'#ffe9b3'],[9.2,'#c88d6e'],[8.9,paving],[6.7,'#d69b75'],[6.3,'#ffe1aa']]){
  disk(land,1250,1252,r,r*.87,c);
}
for(let i=0;i<5;i++){
  let a=TAU*i/5;
  land.save();land.translate(1250,1252);land.rotate(a);
  disk(land,0,-3,1.45,2.4,'#c48664');disk(land,0,-2,.55,1.8,'#efb77b');land.restore();
}
disk(land,1250,1252,1.2,1.2,'#b27558');
for(let d of [-1,1]){
  for(let i=0;i<4;i++){
    let x=1250+d*(18+i*15);
    grove(x,1238+Math.sin(i)*1.5,3,ri(14,17));
    grove(x,1272-(d===-1?i*1.5:0),3,ri(15,17));
    grove(x,1216,1,7);
  }
  for(let v of [1220,1248,1278])light(1250+13*d,v);
  for(let v of [1245,1261]){
    addArt(seat,1250+24*d,v,5.5);parterre(1250+38*d-7,v-1.3,14,2.6);
  }
  for(let x of [1250+d*57,1250+d*35])parterre(x-7,1217,14,1.8);
  for(let i=0;i<8;i++)grove(1250+d*(41+3*i),1211+Math.cos(i)*.6,1,ri(4,6));
  for(let i=0;i<6;i++)grove(1250+d*(76+ri(3,9)),1160+i*19,1,ri(13,17));
  for(let i=0;i<7;i++)grove(1250+d*(74+ri(0,6)),1174+i*15,pick([0,1,2]),ri(9,14));
}
for(let [x,y] of [[1061,1141],[1068,1141],[1230,1060],[1218,1060],[892,856],[921,856],[610,577],[692,611],[1383,1286],[1349,1458],[1366,1461],[1000,1260]]){
  if(typeAt(x,y)<200)addArt(seat,x,y,5);
}
placeDetails();
objects.sort((a,b)=>a.z-b.z);
// 只允许走到出生点所在连通区。0 为障碍、1 为待检查，其余为步行代价。
// 四邻域足够判定连通性，因为斜走也必须保证两侧的格子都可通行。
function markReachable(){
  // 保留一圈边界，避免左右邻格跨行。
  walkCost.fill(0,0,W);walkCost.fill(0,(H-1)*W);
  for(let y=0;y<H;y++)walkCost[y*W]=walkCost[y*W+W-1]=0;
  const pending=[spawnPoint.y*W+spawnPoint.x];
  while(pending.length){
    let p=pending.pop();
    if(walkCost[p]!==1)continue;
    // 每次填充一段水平连续格。上下行的每个相邻区段只需压栈一次。
    while(walkCost[p-1]===1)p--;
    let above=false,below=false;
    for(;walkCost[p]===1;p++){
      walkCost[p]=base[p]===100?10:base[p]===70?26:21;
      const up=walkCost[p-W]===1,down=walkCost[p+W]===1;
      if(up&&!above)pending.push(p-W);
      if(down&&!below)pending.push(p+W);
      above=up;below=down;
    }
  }
}
markReachable();
function free(x,y){
  x=Math.round(x);y=Math.round(y);
  return x>=1&&x<W-1&&y>=1&&y<H-1&&walkCost[y*W+x]>1;
}
// 落脚点优先挑建筑南面或最接近的道路，避免把人直接放在建筑或水中。
function landing(x,y){
  let a=Math.round(x),b=Math.round(y),best,score=Infinity;
  for(let i=-85;i<=85;i++)for(let j=-85;j<=85;j++){
    let d=i*i+j*j;
    if(d>=score||!free(a+i,b+j))continue;
    if(typeAt(a+i,b+j)!==100)d+=144;
    if(d<score){best=[a+i,b+j];score=d}
  }
  return best||[spawnPoint.x,spawnPoint.y];
}
const sites=geo.pois.map(([name,x,y,cat,rank])=>{
  let f=buildings.find(o=>o.name===name);
  let [a,b]=landing(x,f?f.d+3:y);
  return [name,x,y,a,b,cat,rank,f];
});

