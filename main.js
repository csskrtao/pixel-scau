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
$('stop').innerHTML=icon('close');
document.querySelectorAll('i').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const screenCanvas=$('scene'),ctx=screenCanvas.getContext('2d',{alpha:false});
let sw,sh,ratio,minZoom,maxZoom,zoom,baseZoom,camX=1250,camY=1205,walking=false,night=false,labels=true;
const player={...spawnPoint,dir:'down',phase:0,style:0};
const keys=new Set(),pointers=new Map(),joy={x:0,y:0};
const wasd=['KeyW','KeyA','KeyS','KeyD'];
let shiftHeld=false;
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
// 道路的两个端点和中点都可走时，中间仍可能被楼角切断。按整段检查活动范围。
function clearWalk(x,y,u,v){
  const distance=Math.hypot(u-x,v-y);
  if(distance<=33)return false;
  const steps=Math.ceil(distance*4);
  for(let i=0;i<=steps;i++){
    if(!free(x+(u-x)*i/steps,y+(v-y)*i/steps))return false;
  }
  return true;
}
const walks=[];
for(let r of roads)if(!r.fast)for(let j=1;j<r.p.length;j++){
  let [x,y]=r.p[j-1],[u,v]=r.p[j];
  if(clearWalk(x,y,u,v))walks.push([x,y,u,v]);
}
while(actors.length<71&&walks.length)crowd(...walks.splice(ri(0,walks.length-1),1)[0],1);
const pins=sites.map(([name],i)=>{
  let b=document.createElement('button');b.className='pin';b.hidden=true;b.innerHTML=icon('tags');b.append(name);
  b.onclick=()=>showSite(i);$('markers').append(b);return b;
});
function constrain(){
  let ax=Math.min(W/2,sw/zoom/2),ay=Math.min(H/2,sh/zoom/2);
  camX=clamp(camX,ax,W-ax);camY=clamp(camY,ay,H-ay);
}
// 只在改变倍率或屏幕尺寸时更新比例尺，跟随人物移动不需要重写 DOM。
function updateScale(){
  let unit=[1,2,5,10,20,50,100,200,500,1000].filter(v=>v*zoom<(sw<600?74:110)).pop()||1;
  $('scale').textContent=unit+' 米';$('scale').style.width=unit*zoom+'px';
  $('plus').disabled=zoom>=maxZoom-.001;$('minus').disabled=zoom<=minZoom+.001;
}
function resize(){
  const wasOverview=zoom!==undefined&&zoom===minZoom;
  sw=innerWidth;sh=innerHeight;ratio=Math.min(2,devicePixelRatio||1);
  screenCanvas.width=sw*ratio;screenCanvas.height=sh*ratio;
  ctx.imageSmoothingEnabled=false;
  minZoom=Math.min(sw/W,sh/H)*.98;
  baseZoom=Math.min(13,sw<625?sw/151:Math.min(sw/193,sh/161));maxZoom=32;
  zoom=wasOverview?minZoom:clamp(zoom||baseZoom,minZoom,maxZoom);
  constrain();updateScale();
}
resize();window.addEventListener('resize',resize);
function position(x,y){return [camX+(x-sw/2)/zoom,camY+(y-sh/2)/zoom]}
function magnify(k,x=sw/2,y=sh/2,oldX=x,oldY=y){
  const [a,b]=position(oldX,oldY);zoom=clamp(zoom*k,minZoom,maxZoom);
  // 浏览时让双指之间的地面跟随手势移动，步行时始终看得到主角。
  if(walking)focusAt(player.x,player.y);
  else focusAt(a-(x-sw/2)/zoom,b-(y-sh/2)/zoom);
  updateScale();
}
function focusAt(x,y,scale){
  if(scale!==undefined){zoom=clamp(scale,minZoom,maxZoom);updateScale()}
  camX=x;camY=y;constrain();
}
function mode(on,prompt=true){
  if(measuring)setMeasure(false);
  resetInput();stopJourney();walking=on;
  document.body.classList.toggle('walking',on);
  $('walk').setAttribute('aria-pressed',on);$('browse').setAttribute('aria-pressed',!on);
  $('mini').hidden=on;$('joystick').hidden=!on;
  if(on)focusAt(player.x,player.y,Math.max(zoom,baseZoom,10));
  if(prompt)say(on?'按住 Shift + WASD 加速，也可用方向键、摇杆或点地面移动':'拖动地图浏览，滚轮或双指缩放，点地标查看');
}
function setMeasure(on){
  resetInput();measuring=on;marks=[];
  $('notice').hidden=true;
  $('measure').setAttribute('aria-pressed',on);
  $('markers').hidden=on;
  screenCanvas.style.cursor=on?'crosshair':'';
  if(on)say('点击两个地面位置，测量直线距离');
}
$('measure').onclick=()=>{if(walking)mode(false,false);setMeasure(!measuring)};
$('browse').onclick=()=>mode(false);$('walk').onclick=()=>mode(true);
$('plus').onclick=()=>magnify(1.45);$('minus').onclick=()=>magnify(1/1.45);
$('center').onclick=()=>{focusAt(player.x,player.y,baseZoom);say('已回到橙帽同学身边')};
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
  resetInput();$('panel').querySelector('h2').textContent=title;$('content').innerHTML=html;
  if(!$('panel').open)$('panel').showModal();
  $('panel').scrollTop=0;$('title').focus({preventScroll:true});
}
$('close').onclick=()=>$('panel').close();
$('panel').onclick=e=>{
  // 切换详情会改变弹窗大小，列表点击和键盘触发的点击都不应被当成遮罩点击。
  if(e.target!==$('panel')||!e.detail)return;
  const r=$('panel').getBoundingClientRect();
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
function showSite(i,back){
  let [name,x,y,a,b,cat,rank,f]=sites[i];
  let distance=Math.hypot(player.x-a,player.y-b);
  let size=f?'<p>楼体东西跨度约 '+Math.round(f.r-f.l)+' 米，南北跨度约 '+Math.round(f.d-f.u)+' 米。</p>':'';
  if(geo.approx.includes(name))size+='<small>此处的位置或楼号根据校园图估算。</small>';
  show(name,'<small>'+cat+' · 距小人直线约 '+Math.round(distance)+' 米</small>'+(notes[name]?'<p>'+notes[name]+'</p>':'')+size+
    '<button class="primary" id="routeTo">'+icon('walk')+'步行前往</button>'+
    '<div class="actions"><button class="outline" id="go">传送到这里</button><button class="outline" id="view">在地图上查看</button></div>'+
    (back?'<button id="back">返回地标列表</button>':''));
  if(back)$('back').onclick=back;
  $('routeTo').onclick=()=>{
    $('panel').close();mode(true,false);startJourney(a,b,name);
  };
  $('go').onclick=()=>{
    $('panel').close();stopJourney();if(measuring)setMeasure(false);
    Object.assign(player,{x:a,y:b,dir:'down',phase:0});
    focusAt(a,walking?b:b-12,walking?Math.max(10,baseZoom):baseZoom);say('已到达'+name);
  };
  $('view').onclick=()=>{$('panel').close();mode(false,false);focusAt(x,y,Math.min(13,Math.max(baseZoom,sw/168)))};
}
function region(i){
  const [,x,y,w]=ranges[i];mode(false,false);
  focusAt(x,y,i?Math.min(sw/w,14):minZoom);$('panel').close();$('notice').hidden=true;
}
$('all').onclick=()=>region(0);
// 仅把中文“五号楼”换为阿拉伯数字，避免把“15号楼”误改成“1五号楼”。
function searchKey(text){
  return text.normalize('NFKC').toLowerCase().replace(/[\s·]|宿舍|公寓|区/g,'')
    .replace('五号楼','5号楼').replace(/[飯饭]堂/,'食堂')
    .replace(/^((?:华山|黑山|泰山|启林[南北]?|嵩山|燕山)\d+[ab]?)(?:号楼|号|幢)$/,'$1栋')
    .replace('農業工程實驗樓','农业工程实验楼');
}
const siteIndex=sites.map(([name,,,,,cat],i)=>{
  const key=searchKey(name),aliases=[key];
  if(/^启林[南北]\d/.test(key))aliases.push(key.replace(/^启林[南北]/,'启林'));
  const hall=key.match(/^第([一二三四五六])教学楼$/);
  if(hall)for(const n of [hall[1],'一二三四五六'.indexOf(hall[1])+1]){
    aliases.push(n+'教','教'+n,'第'+n+'教学楼');
  }
  return {name,cat,i,aliases};
});
function findSites(query,cat){
  const q=searchKey(query),dorm=/宿舍|公寓|住宿/.test(query),numeric=/^\d/.test(q);
  const matches=[];
  for(const item of siteIndex){
    if((cat!=='全部'&&cat!==item.cat)||(dorm&&item.cat!=='住宿'))continue;
    let rank=Infinity;
    for(const key of item.aliases){
      const pos=key.indexOf(q);
      if(pos<0||(numeric&&pos>0&&/\d/.test(key[pos-1])))continue;
      // 楼号完整、或仅省略“栋”的匹配排在前面，部分匹配仍能继续浏览。
      rank=Math.min(rank,key===q||key===q+'栋'?0:pos===0?1:2);
    }
    if(q===item.cat)rank=0;
    if(rank!==Infinity)matches.push({item,rank});
  }
  return matches.sort((a,b)=>a.rank-b.rank).map(m=>m.item);
}
function showCatalog(cat='全部',query='',offset=0,selected){
  show('校园地标','<input type="search" id="search" placeholder="搜索楼名、学院、宿舍或片区" aria-label="搜索地标"><div id="regions"></div><div id="categories"></div><div class="list"></div>');
  const regions=$('regions'),cats=$('categories'),out=document.querySelector('.list'),input=$('search');
  input.value=query;
  function button(el,name,fn){let b=document.createElement('button');b.textContent=name;b.onclick=fn;el.append(b);return b}
  ranges.forEach(([name],i)=>button(regions,name,()=>region(i)));
  const update=()=>{
    out.replaceChildren();out.scrollTop=0;
    for(const {name,i} of findSites(input.value,cat)){
      const btn=button(out,name,()=>{
        const scroll=out.scrollTop;
        showSite(i,()=>showCatalog(cat,input.value,scroll,i));
      });
      if(i===selected){btn.focus({preventScroll:true});selected=undefined}
    }
    if(!out.children.length)out.textContent='没有找到匹配的地点';
  };
  for(let k of ['全部','教学','住宿','餐饮','运动','风景','校园']){
    const btn=button(cats,k,()=>{
      cat=k;for(let b of cats.children)b.setAttribute('aria-pressed',b===btn);
      update();
    });
    btn.setAttribute('aria-pressed',k===cat);
  }
  input.oninput=update;
  input.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing)out.querySelector('button')?.click();
  };
  update();out.scrollTop=offset;
  if(selected===undefined&&matchMedia('(pointer:fine)').matches)input.focus();
}
$('catalog').onclick=()=>showCatalog();
$('help').onclick=()=>show('漫游指南','<p><b>自由浏览</b>　拖动、滚轮或双指缩放。点全校总览或小地图定位，点同学对话。</p><p><b>步行探索</b>　点地面或在地标详情选“步行前往”，可查看剩余路程。用方向键、WASD 或摇杆可直接接管，按 Esc 或点路程旁的 × 停止。用 WASD 移动时按住 Shift 可加速至 2 倍，松开恢复原速。建筑仅开放外观。</p><p><b>地标</b>　可搜“启林49栋”“三教”等简称，按回车打开首个结果。太阳切换昼夜，图钉控制标注显隐。</p><p><b>量距</b>　点右侧直尺，再点两个地面位置。点第三次重新量距，按 Esc 退出。黄色线是建筑占地边界，地面坐标以米计，远景人物会放大以便辨认。</p><small>平面按米绘制，北向朝上。依据 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap 贡献者（ODbL）</a> 与 <a href="https://www.scau.edu.cn/17991/list.htm" target="_blank" rel="noopener">校方地图</a>。楼体高度、部分门楼、门牌、路宽、植被和人物为艺术化补绘。无室内地图，请勿用于实际导航。</small>');
// 旅程显示实际折线长度，不把斜走的一格或寻路的加权代价当作一米。
let remainingMeters=0;
function updateRemaining(){
  const text='剩余 '+Math.max(1,Math.ceil(remainingMeters))+' 米';
  if($('remaining').textContent!==text)$('remaining').textContent=text;
}
function stopJourney(){
  route=[];target=null;remainingMeters=0;player.phase=0;
  $('journey').hidden=true;
}
function startJourney(x,y,name='所选位置'){
  stopJourney();$('notice').hidden=true;
  if(!navigate(x,y))return;
  if(!route.length){say('已经在'+name+'附近');return}
  let u=player.x,v=player.y;
  for(let i=route.length-1;i>=0;i--){
    const [a,b]=route[i];remainingMeters+=Math.hypot(a-u,b-v);u=a;v=b;
  }
  $('destination').textContent=name;$('destination').title=name;
  updateRemaining();$('journey').hidden=false;
}
$('stop').onclick=()=>{stopJourney();say('已停止自动步行')};
const coords=()=>{let [[a,b],[c,d]]=[...pointers.values()];return [(a+c)/2,(b+d)/2,Math.hypot(a-c,b-d)]};
screenCanvas.onpointerdown=e=>{
  if(e.button!==0)return;
  screenCanvas.setPointerCapture(e.pointerId);let x=e.clientX,y=e.clientY;
  pointers.set(e.pointerId,[x,y]);
  if(pointers.size===1)drag={x,y,ox:camX,oy:camY,moved:false};
  else{pinch=coords();drag=null}
};
screenCanvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size>=2&&pinch){
    let [x,y,d]=coords();
    if(d>0&&pinch[2]>0)magnify(d/pinch[2],x,y,pinch[0],pinch[1]);
    pinch=[x,y,d];return;
  }
  if(!drag)return;
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>5)drag.moved=true;
  if(drag.moved&&!walking)focusAt(drag.ox-dx/zoom,drag.oy-dy/zoom);
};
function releasePointer(e){
  if(!pointers.delete(e.pointerId))return;
  if(e.type==='pointerup'&&drag&&!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<=5){
    let [x,y]=position(e.clientX,e.clientY);
    const hit=Math.max(.75,8/zoom);
    const who=actors.find(a=>Math.abs(x-a.px)<hit&&y<a.py+.4&&y>a.py-Math.max(1.8,24/zoom));
    if(measuring){
      if(x<0||y<0||x>W||y>H)say('请在地图范围内选点');
      else{
        if(marks.length===2)marks=[];
        marks.push([x,y]);$('notice').hidden=true;
      }
    }else if(who&&zoom>2)chat(who);
    else if(walking)startJourney(x,y);
    else if(zoom<1.8)focusAt(x,y,baseZoom);
  }
  // 两指缩放后重建剩余手指的拖动基准，避免松手误触、跳回缩放前的位置。
  drag=null;pinch=pointers.size>=2?coords():null;
  if(pointers.size===1){
    const [x,y]=pointers.values().next().value;
    drag={x,y,ox:camX,oy:camY,moved:true};
  }
}
screenCanvas.onpointerup=screenCanvas.onpointercancel=screenCanvas.onlostpointercapture=releasePointer;
screenCanvas.onwheel=$('markers').onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0016),e.clientX,e.clientY)};
const stick=$('joystick');
let stickId=null;
function moveStick(e){
  let r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2;
  const radius=r.width*.29,k=Math.max(radius,Math.hypot(x,y));
  joy.x=x/k;joy.y=y/k;
  stick.firstElementChild.style.transform='translate('+joy.x*radius+'px,'+joy.y*radius+'px)';
}
function releaseStick(){
  stickId=null;joy.x=joy.y=0;stick.firstElementChild.style.transform='';
}
function resetInput(){
  // 切换应用或弹窗时可能收不到松开事件，避免恢复后小人一直移动。
  keys.clear();shiftHeld=false;pointers.clear();drag=pinch=null;releaseStick();
}
stick.onpointerdown=e=>{
  if(e.button!==0||stickId!==null)return;
  stickId=e.pointerId;stick.setPointerCapture(stickId);moveStick(e);
};
stick.onpointermove=e=>{if(e.pointerId===stickId)moveStick(e)};
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(e.pointerId===stickId)releaseStick()};
window.onkeydown=e=>{
  if($('panel').open||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Shift'){shiftHeld=true;return}
  if(e.key==='Escape'){
    if(target)$('stop').click();else if(measuring)setMeasure(false);
    return;
  }
  if(wasd.includes(e.code)||['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code)){
    e.preventDefault();if(e.repeat)return;
    if(!walking)mode(true,false);if(target)stopJourney();keys.add(e.code);
    // 从浏览切到步行会清空输入，先按 Shift 再按 W 时要恢复修饰键状态。
    shiftHeld=e.shiftKey;
  }
};
window.onkeyup=e=>{keys.delete(e.code);shiftHeld=e.shiftKey};
window.onblur=resetInput;
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput()});
function face(dx,dy){
  player.dir=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up';
}
function move(dt){
  if(!walking||$('panel').open||dt<=0)return;
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
  let dx=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+joy.x;
  let dy=pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')+joy.y;
  let len=Math.hypot(dx,dy),step=dt*6.8,pace=1;
  if(len>.1){
    if(target)stopJourney();
    // 只加快 WASD 的步长和步频，斜走仍按方向向量的长度归一化。
    if(shiftHeld&&wasd.some(key=>keys.has(key)))pace=2;
    step*=pace;
    face(dx,dy);dx*=step/len;dy*=step/len;
    const {x,y}=player;
    // 手动斜走碰墙时允许沿墙滑动，但不能一步穿过两个障碍之间的角。
    if(free(x+dx,y))player.x+=dx;
    if(free(x,y+dy)&&free(player.x,y+dy))player.y+=dy;
    if(player.x===x&&player.y===y){player.phase=0;return}
  }else if(route.length){
    // 每帧可以跨过短线段的终点，余下的步长继续用于下一段，低帧率下也保持匀速。
    while(step>0&&route.length){
      const [x,y]=route[route.length-1];
      dx=x-player.x;dy=y-player.y;len=Math.hypot(dx,dy);
      if(!len){route.pop();continue}
      face(dx,dy);
      const used=Math.min(step,len);
      if(used===len){player.x=x;player.y=y;route.pop()}
      else{player.x+=dx*used/len;player.y+=dy*used/len}
      remainingMeters-=used;step-=used;
    }
    if(!route.length){
      if(!$('journey').hidden)say('已到达'+$('destination').textContent);
      stopJourney();focusAt(player.x,player.y);return;
    }
    if(!$('journey').hidden)updateRemaining();
  }else{player.phase=0;return}
  player.phase+=dt*12*pace;focusAt(player.x,player.y);
}

