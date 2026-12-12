// 矢量图标只用于界面，地图和小人使用像素画。
const $=id=>document.getElementById(id);
const paths={
 sun:'<path stroke="#9a592a" d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/><circle cx="12" cy="12" r="5" fill="#ffbf35" stroke="#ad6426"/>',
 moon:'<path fill="#ffcc51" d="M21 14A10 10 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z"/>',
 tags:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" fill="#f27e54"/><circle cx="12" cy="10" r="2.5" fill="#fff5d7"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3v.1"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 center:'<circle cx="12" cy="12" r="7"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
 close:'<path d="M5 5l14 14M19 5 5 19"/>',
 hand:'<path stroke-width="1.8" d="M7 20 2 12q0-3 3-1l2 2V5a1.7 1.7 0 0 1 3.4 0v6-8a1.7 1.7 0 0 1 3.4 0v8-6a1.7 1.7 0 0 1 3.4 0v7-4a1.7 1.7 0 0 1 3.4 0v6l-2 7H8Z"/>',
 walk:'<circle cx="14" cy="4" r="2" fill="currentColor"/><path d="m6 12 2-4 5-1 4 5h3M13 7l-2 7 5 3 1 5m-6-8-3 5-4 2"/>',
 map:'<path fill="#85bf7a" d="m2 5 7-2 6 3 7-2v15l-7 2-6-3-7 2Z"/><path fill="#fddd81" d="m9 3 6 3v15l-6-3Z"/>'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
for(let key of ['sun','tags','help','plus','minus','center','close'])$(key).innerHTML=icon(key);
document.querySelectorAll('i').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const screenCanvas=$('scene'),ctx=screenCanvas.getContext('2d',{alpha:false});
let sw,sh,ratio,minZoom,maxZoom,zoom,baseZoom,camX=1250,camY=1205,walking=false,night=false,labels=true;
const player={x:1250,y:1232,dir:'down',phase:0,style:0};
const keys=new Set(),pointers=new Map(),joy={x:0,y:0};
let route=[],timer,previous=0,t=0,drag=null,pinch=null,target=null;
let measuring=false,marks=[];
const say=msg=>{clearTimeout(timer);$('notice').hidden=false;$('notice').textContent=msg;timer=setTimeout(()=>$('notice').hidden=true,3000)};
const actors=[];
function crowd(x,y,a,b,n){
  for(let j=0;j<n;j++){
    actors.push({x,y,a,b,origin:j*2/n+rand()*.1,speed:ri(11,19)/10/Math.hypot(a-x,b-y),style:ri(1,16)});
  }
}

// 由一版的 106 名学生减至 71 名，按道路长度分散到各区。
crowd(1188,1223,1320,1223,4);crowd(1246,1220,1246,1288,2);crowd(1254,1217,1254,1285,2);
crowd(1345,1160,1345,1298,2);crowd(1148,1187,1147,1250,2);
// 错开行政楼入口的相遇时间，让初始画面不至于几位同学叠在一起。
[.09,.32,.72,1.14,.44,1.1,.74,1.8].forEach((v,i)=>actors[i].origin=v);
let walks=[];
for(let r of roads)if(!r.fast)for(let j=1;j<r.p.length;j++){
  let [x,y]=r.p[j-1],[u,v]=r.p[j];
  if(Math.hypot(u-x,v-y)>33&&free(x,y)&&free(u,v)&&free((x+u)/2,(y+v)/2))walks.push([x,y,u,v]);
}
while(actors.length<71&&walks.length)crowd(...walks.splice(ri(0,walks.length-1),1)[0],1);
const pins=sites.map(([name],i)=>{
  let b=document.createElement('button');b.className='pin';b.innerHTML=icon('tags');b.append(name);
  b.onclick=()=>showSite(i);$('markers').append(b);return b;
});
function constrain(){
  let ax=Math.min(W/2,sw/zoom/2),ay=Math.min(H/2,sh/zoom/2);
  camX=clamp(camX,ax,W-ax);camY=clamp(camY,ay,H-ay);
  let unit=[1,2,5,10,20,50,100,200,500,1000].filter(v=>v*zoom<(sw<600?74:110)).pop()||1;
  $('scale').textContent=unit+' 米';$('scale').style.width=unit*zoom+'px';
  $('plus').disabled=zoom>=maxZoom-.001;$('minus').disabled=zoom<=minZoom+.001;
}
function resize(){
  sw=innerWidth;sh=innerHeight;ratio=Math.min(2,devicePixelRatio||1);
  screenCanvas.width=sw*ratio;screenCanvas.height=sh*ratio;
  ctx.imageSmoothingEnabled=false;
  minZoom=Math.min(sw/W,sh/H)*.98;
  baseZoom=Math.min(13,sw<625?sw/151:Math.min(sw/193,sh/161));maxZoom=32;
  zoom=clamp(zoom||baseZoom,minZoom,maxZoom);constrain();
}
resize();window.addEventListener('resize',resize);
function position(x,y){return [camX+(x-sw/2)/zoom,camY+(y-sh/2)/zoom]}
function magnify(k,x=sw/2,y=sh/2){
  const [a,b]=position(x,y);zoom=clamp(zoom*k,minZoom,maxZoom);
  camX=a-(x-sw/2)/zoom;camY=b-(y-sh/2)/zoom;constrain();
}
function focusAt(x,y){camX=x;camY=y;constrain()}
function mode(on,prompt=true){
  if(measuring)setMeasure(false);
  walking=on;route=[];target=null;
  document.body.classList.toggle('walking',on);
  $('walk').setAttribute('aria-pressed',on);$('browse').setAttribute('aria-pressed',!on);
  $('mini').hidden=on;$('joystick').hidden=!on;
  if(on){zoom=Math.max(zoom,Math.max(baseZoom,10));focusAt(player.x,player.y)}
  if(prompt)say(on?'方向键 / WASD 或摇杆移动，也可点地面前往':'拖动地图浏览，滚轮或双指缩放，点地标查看');
}
function setMeasure(on){
  measuring=on;marks=[];
  $('measure').setAttribute('aria-pressed',on);
  $('markers').hidden=on;
  screenCanvas.style.cursor=on?'crosshair':'';
  if(on)say('点击两个地面位置，测量直线距离');
}
$('measure').onclick=()=>{if(walking)mode(false,false);setMeasure(!measuring)};
$('browse').onclick=()=>mode(false);$('walk').onclick=()=>mode(true);
$('plus').onclick=()=>magnify(1.45);$('minus').onclick=()=>magnify(1/1.45);
$('center').onclick=()=>{zoom=baseZoom;focusAt(player.x,player.y);say('已回到橙帽同学身边')};
$('sun').onclick=()=>{
  night=!night;$('sun').innerHTML=icon(night?'moon':'sun');
  $('sun').title=night?'切换为白天':'切换为夜景';$('sun').setAttribute('aria-label',$('sun').title);
};
$('tags').onclick=()=>{
  labels=!labels;$('tags').setAttribute('aria-pressed',labels);
  $('tags').title=labels?'隐藏地标':'显示地标';$('tags').setAttribute('aria-label',$('tags').title);
  $('tags').style.filter=labels?'':'grayscale(1)';
};
function show(title,html){
  keys.clear();$('panel').querySelector('h2').textContent=title;$('content').innerHTML=html;
  if(!$('panel').open)$('panel').showModal();
  $('panel').scrollTop=0;
}
$('close').onclick=()=>$('panel').close();
$('panel').onclick=e=>{const r=$('panel').getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('panel').close()};

const notes={
  '行政楼':'红墙绿瓦的主楼面向稻香草海。主楼两侧的翼楼向南伸出，正中台阶通往花道。',
  '红满堂':'建于 1958 年的无柱大厅。圆形屋顶采用砖拱薄壳结构，南面就是洪泽湖。',
  '五号楼 · 校史馆':'老校舍里收藏着华农的办学记忆。向东走是竹铭草海，向东南走可到洪泽湖。',
  '图书馆总馆':'图书馆北侧是宁荫湖，南侧靠近丁颖故居。沿路可以走到行政楼。',
  '紫荆桥':'跨越华南快速干线，连接主校园与泰山区。',
  '西湖':'位于华山学生宿舍区，水岸弯曲，宿舍楼顺着岸线排列。',
  '稻香草海':'行政楼前的草地，紫荆盛放时能在花树之间看到红墙和绿瓦。'
};
function showSite(i){
  let [name,x,y,a,b,cat,rank,f]=sites[i];
  let distance=Math.hypot(player.x-a,player.y-b);
  let size=f?'<p>楼体东西跨度约 '+Math.round(f.r-f.l)+' 米，南北跨度约 '+Math.round(f.d-f.u)+' 米。</p>':'';
  if(geo.approx.includes(name))size+='<small>此处的位置或楼号根据校园图估算。</small>';
  show(name,'<small>'+cat+' · 距小人直线约 '+Math.round(distance)+' 米</small>'+(notes[name]?'<p>'+notes[name]+'</p>':'')+size+
    '<button class="primary" id="go">传送到这里</button><button class="outline" id="view">在地图上查看</button>');
  $('go').onclick=()=>{
    $('panel').close();Object.assign(player,{x:a,y:b,dir:'down',phase:0});
    route=[];target=null;zoom=walking?Math.max(10,baseZoom):baseZoom;focusAt(a,b-12);say('已到达'+name);
  };
  $('view').onclick=()=>{$('panel').close();mode(false,false);zoom=Math.min(13,Math.max(baseZoom,sw/168));focusAt(x,y)};
}
function region(i){
  const [name,x,y,w]=ranges[i];mode(false,false);zoom=i?clamp(sw/w,minZoom,14):minZoom;
  focusAt(x,y);$('panel').close();$('notice').hidden=true;
}
$('all').onclick=()=>region(0);
$('catalog').onclick=()=>{
  show('校园地标','<input type="search" id="search" placeholder="搜索楼名、学院、宿舍或片区" aria-label="搜索地标"><div id="regions"></div><div id="categories"></div><div class="list"></div>');
  const regions=$('regions'),cats=$('categories'),out=document.querySelector('.list');
  let cat='全部';
  function button(el,name,fn){let b=document.createElement('button');b.textContent=name;b.onclick=fn;el.append(b);return b}
  ranges.forEach(([name],i)=>button(regions,name,()=>region(i)));
  const update=()=>{
    out.replaceChildren();
    const q=$('search').value.trim().replace(/宿舍|公寓|区/g,'').replace('5号楼','五号楼');
    sites.forEach(([name,x,y,a,b,k],i)=>{
      if((cat==='全部'||cat===k)&&name.replace(/宿舍|公寓|区/g,'').includes(q))button(out,name,()=>showSite(i));
    });
    if(!out.children.length)out.textContent='没有找到匹配的地点';
  };
  for(let k of ['全部','教学','住宿','餐饮','运动','风景','校园']){
    const btn=button(cats,k,()=>{cat=k;for(let b of cats.children)b.classList.toggle('active',b===btn);update()});
    btn.classList.toggle('active',k===cat);
  }
  $('search').oninput=update;update();
};
$('help').onclick=()=>show('漫游指南','<p><b>自由浏览</b>　拖动、滚轮或双指缩放。点全校总览或小地图定位，点同学对话。</p><p><b>步行探索</b>　用方向键、WASD 或摇杆控制小人，点地面自动寻路。建筑仅开放外观。</p><p><b>地标</b>　按片区、类别及楼名找地点。太阳切换昼夜，图钉控制标注显隐。</p><p><b>量距</b>　点右侧直尺，再点两个地面位置。黄色线是建筑占地边界，地面坐标以米计，远景人物会放大以便辨认。</p><small>平面按米绘制，北向朝上。依据 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap 贡献者（ODbL）</a> 与 <a href="https://www.scau.edu.cn/17991/list.htm" target="_blank" rel="noopener">校方地图</a>。楼体高度、部分门楼、门牌、路宽、植被和人物为艺术化补绘。无室内地图，请勿用于实际导航。</small>');
// 一米网格广度优先寻路，数组复用，水面和建筑不能穿越。
let from,queue;
function allocateRoute(){
  if(!from){from=new Int32Array(W*H);queue=new Int32Array(W*H)}
}
function navigate(x,y){
  route=[];target=null;
  allocateRoute();
  if(!free(x,y)){say('这里走不到，请点旁边的路面');return}
  from.fill(-1);
  const cell=(a,b)=>Math.round(a)+Math.round(b)*W;
  let start=cell(player.x,player.y),end=cell(x,y),head=0,tail=1;
  from[start]=start;queue[0]=start;
  const neighbors=[1,-1,W,-W];
  while(head<tail&&from[end]===-1){
    let p=queue[head++];
    for(let d of neighbors){
      let q=p+d;
      if(from[q]!==-1||!free(q%W,Math.floor(q/W)))continue;
      from[q]=p;queue[tail++]=q;
    }
  }
  if(from[end]===-1){say('未找到连通步道，可以通过地标传送');return}
  for(let p=end;p!==start;p=from[p])route.push([p%W,Math.floor(p/W)]);
  target=route[0];
}
const coords=()=>{let [[a,b],[c,d]]=[...pointers.values()];return [(a+c)/2,(b+d)/2,Math.hypot(a-c,b-d)]};
screenCanvas.onpointerdown=e=>{
  screenCanvas.setPointerCapture(e.pointerId);let x=e.clientX,y=e.clientY;
  pointers.set(e.pointerId,[x,y]);drag={x,y,ox:camX,oy:camY,moved:false};
  if(pointers.size===2){pinch=coords();drag.moved=true}
};
screenCanvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size>=2&&pinch){
    let [x,y,d]=coords();magnify(d/Math.max(1,pinch[2]),x,y);pinch=[x,y,d];return;
  }
  if(!drag)return;
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>5)drag.moved=true;
  if(drag.moved&&!walking)focusAt(drag.ox-dx/zoom,drag.oy-dy/zoom);
};
screenCanvas.onpointerup=e=>{
  if(drag&&!drag.moved&&!pinch){
    let [x,y]=position(e.clientX,e.clientY);
    const who=actors.find(a=>Math.abs(x-a.px)<1.8&&y<a.py+.6&&y>a.py-4.5);
    if(measuring){
      if(marks.length===2)marks=[];
      marks.push([x,y]);$('notice').hidden=true;
    }else if(who&&zoom>2)chat(who);else if(walking)navigate(x,y);else if(zoom<1.8){zoom=baseZoom;focusAt(x,y)}
  }
  pointers.delete(e.pointerId);drag=pinch=null;
};
screenCanvas.onpointercancel=()=>{pointers.clear();drag=pinch=null};
screenCanvas.onwheel=$('markers').onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0016),e.clientX,e.clientY)};
const stick=$('joystick');
function moveStick(e){
  let r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2;
  let k=Math.max(33,Math.hypot(x,y));joy.x=x/k;joy.y=y/k;
  stick.firstElementChild.style.transform='translate('+joy.x*33+'px,'+joy.y*33+'px)';
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);moveStick(e)};
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))moveStick(e)};
stick.onlostpointercapture=()=>{joy.x=joy.y=0;stick.firstElementChild.style.transform=''};
window.onkeydown=e=>{
  if($('panel').open||e.ctrlKey||e.altKey||e.metaKey)return;
  if(['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
    e.preventDefault();if(!walking)mode(true,false);keys.add(e.code);
  }
};
window.onkeyup=e=>keys.delete(e.code);window.onblur=()=>keys.clear();
function move(dt){
  if(!walking||$('panel').open)return;
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
  let dx=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+joy.x;
  let dy=pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')+joy.y;
  let len=Math.hypot(dx,dy),step=dt*6.8;
  if(len>.1){route=[];target=null}
  else if(route.length){
    const [x,y]=route[route.length-1];dx=x-player.x;dy=y-player.y;len=Math.hypot(dx,dy);
    if(len<=step){step=len;route.pop();if(!route.length)target=null}
  }else{player.phase=0;return}
  if(!len)return;
  player.dir=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up';
  dx*=step/len;dy*=step/len;
  let {x,y}=player;
  if(free(x+dx,y))player.x+=dx;
  if(free(player.x,y+dy))player.y+=dy;
  if(player.x===x&&player.y===y){route=[];target=null}
  player.phase+=dt*12;focusAt(player.x,player.y);
}

