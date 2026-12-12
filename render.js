// 总览只绘一次。拉近后逐栋绘制可见范围内的屋面和立面。
const preview=layer(W/2,H/2),mini=$('overview').getContext('2d');
preview.imageSmoothingEnabled=true;preview.scale(.5,.5);preview.drawImage(land.canvas,0,0,W,H);
for(let o of objects){
  if(o.bld){
    const f=o.bld,v=line(f.p);preview.save();preview.translate(0,-3);
    border(preview,v,'#9e513e',4);fill(preview,v,f.art?'#327b62':f.kind==='dormitory'?'#f5ce86':'#eecab0');preview.restore();
  }else preview.drawImage(o.img,o.x,o.y,o.w,o.h);
}
$('mini').onclick=e=>{
  let r=$('overview').getBoundingClientRect();
  if(zoom<1.5)zoom=baseZoom;
  focusAt((e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height);
};
function overview(x,y,w,h){
  mini.drawImage(preview.canvas,0,0,432,230);
  mini.fillStyle='#173d3255';mini.beginPath();mini.rect(0,0,432,230);mini.rect(x/8,y/8,w/8,h/8);mini.fill('evenodd');
  mini.strokeStyle='#273d36';mini.lineWidth=6;mini.strokeRect(x/8,y/8,w/8,h/8);
  mini.strokeStyle='#fffbd4';mini.lineWidth=3;mini.strokeRect(x/8,y/8,w/8,h/8);
  disk(mini,player.x/8,player.y/8,5,5,'#ff521b');mini.stroke();
}
function duck(x,y,s){
  ctx.save();ctx.translate(x,y);ctx.scale(s*.175,.175);
  box(-10,2,18,1,'#b9ffec');box(-7,0,13,3,'#328f94');box(-6,-3,11,5,'#fff8df');
  box(-7,-4,2,3,'#fff8df');box(-4,-2,6,3,'#decfaf');box(2,-7,5,7,'#fffee9');
  box(5,-6,1,1,'#342e32');box(7,-4,3,2,'#ff9d37');ctx.restore();
}
function lakeLife(visible){
  for(let [x,y,a] of water)if(visible(x,y)){
    let z=Math.sin(t*2+a);if(z>.1){ctx.fillStyle='#c0f8e7';ctx.fillRect(x+2*z,y,2*z,.33)}
  }
  for(let [x,y] of [[1046,1237],[964,1176],[1384,1403],[1271,1431],[1169,696],[501,638],[1422,1196],[1880,642]]){
    if(!visible(x,y))continue;
    let a=t/8+x;
    for(let i=0;i<3;i++){
      let u=x+Math.sin(a)*7+i*4,v=y+Math.cos(a)*2+Math.sin(i*4)*1.6;
      if(typeAt(u,v)===220)duck(u,v,Math.sign(Math.cos(a))||1);
    }
  }
}
function lighting(visible,x,y,w,h){
  if(!night)return;
  ctx.fillStyle='#11194499';ctx.fillRect(x-1,y-1,w+2,h+2);
  if(zoom<1)return;
  for(let [u,v] of lights)if(visible(u,v)){
    let glow=ctx.createRadialGradient(u,v,.25,u,v,12);
    glow.addColorStop(0,'#fff6acdc');glow.addColorStop(.18,'#ffc6637a');glow.addColorStop(1,'#ffa44400');
    ctx.fillStyle=glow;ctx.fillRect(u-12,v-12,24,24);ctx.fillStyle='#fffce0';ctx.fillRect(u-.42,v-.42,.84,.87);
  }
}
let speaker=null,until=0;
const bubble=document.createElement('div');bubble.className='pin talk';bubble.hidden=true;
$('markers').append(bubble);
function chat(a){
  speaker=a;until=t+3.3;
  bubble.textContent=pick(night?['路灯亮啦，慢慢走。','今晚去图书馆自习吗？','晚风好舒服。']:['紫荆花开啦！','帮我拍张照吧！','去饭堂吗？','一起去红满堂？','下课啦！']);
}
// 根据当前缩放筛选标注。低倍率优先大片区，近处再显示宿舍门牌和学院。
const signs=ranges.slice(1).map(([name,x,y],i)=>{
  const b=document.createElement('button');b.className='pin';b.textContent=name;
  b.onclick=()=>region(i+1);$('markers').append(b);return [b,x,y];
});
function labelsAt(x0,y0){
  const busy=[];
  function mark(el,x,y,flag,name){
    const sx=Math.round((x-x0)*zoom),sy=Math.round((y-y0)*zoom),rw=name.length*7+18;
    const hide=!labels||!flag||sx<rw||sy<40||sx>sw-rw||sy>sh-8||
      sy<(sw<=820?113:130)&&(sx<(sw<=820?170:245)+rw||sx>sw-(sw<=820?160:210)-rw)||
      sy>sh-86&&Math.abs(sx-sw/2)<235||sx>sw-85-rw&&sy>sh-320||
      sx<190&&sy>sh-212||(Math.abs((player.x-x)*zoom)<rw&&Math.abs((player.y-y)*zoom)<38&&zoom>1)||
      busy.some(([a,b,w])=>Math.abs(sx-a)<rw+w+5&&Math.abs(sy-b)<42);
    if(el.hidden!==hide)el.hidden=hide;
    if(!hide){busy.push([sx,sy,rw]);el.style.transform='translate('+sx+'px,'+sy+'px) translate(-50%,-100%)'}
  }
  for(let [b,x,y] of signs)mark(b,x,y,zoom<.78,b.textContent);
  for(let i=0;i<sites.length;i++){
    const [name,x,y,,,cat,rank,f]=sites[i];
    let ay=y;
    if(f)ay=f.art?Math.min(f.u-f.floors*2.3,f.d-(f.r-f.l)*landmarkArt(f.art).height/landmarkArt(f.art).width):f.u-Math.min(17,f.floors*2.3);
    mark(pins[i],x,ay,zoom>=[.78,1.05,2,3.4][rank],name);
  }
}
// 两点在米制坐标中保存。缩放和平移时只重算显示位置，不改变实际距离。
function measurement(x0,y0){
  if(!measuring||marks.length===0)return;
  const pt=marks.map(([x,y])=>[(x-x0)*zoom,(y-y0)*zoom]);
  ctx.save();ctx.setTransform(ratio,0,0,ratio,0,0);
  if(pt.length===2){
    const [[x,y],[u,v]]=pt;
    const track=line(pt,false);
    border(ctx,track,'#20382f',5);ctx.setLineDash([8,4]);border(ctx,track,'#ffce50',3);ctx.setLineDash([]);
    let dist=Math.hypot(x-u,y-v)/zoom;
    let text=dist>=1000?(dist/1000).toFixed(2)+' 千米':dist.toFixed(1)+' 米';
    const a=(x+u)/2,b=(y+v)/2;
    ctx.fillStyle='#20382f';ctx.fillRect(a-52,b-37,104,29);
    ctx.fillStyle='#fff8dd';ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.fillText(text,a,b-17);
  }
  for(let [x,y] of pt){disk(ctx,x,y,7,7,'#20382f');disk(ctx,x,y,4.5,4.5,'#ffcf51')}
  ctx.restore();
}
function render(now){
  const dt=Math.min(.045,(now-previous)/1000);previous=now;t+=dt;move(dt);
  const w=sw/zoom,h=sh/zoom,x0=camX-w/2,y0=camY-h/2,k=zoom*ratio;
  const visible=(x,y)=>x>x0-16&&x<x0+w+16&&y>y0-16&&y<y0+h+16;
  ctx.setTransform(k,0,0,k,-Math.round(x0*k),-Math.round(y0*k));g=ctx;
  ctx.fillStyle='#bbd3a6';ctx.fillRect(x0-1,y0-1,w+2,h+2);
  if(zoom<.78){
    ctx.drawImage(preview.canvas,0,0,W,H);
  }else{
    ctx.drawImage(land.canvas,0,0,W,H);lakeLife(visible);
    if(target){
      for(let i=0;i<route.length;i+=2)disk(ctx,...route[i],.32,.32,'#dc6529');
      disk(ctx,...target,1.1,.85,'#fff4c7');disk(ctx,...target,.82,.55,'#ea632b');
    }
    let list=objects.filter(o=>o.x<x0+w&&o.y<y0+h&&o.x+o.w>x0&&o.z>y0);
    for(let a of actors){
      let q=(t*a.speed+a.origin)%2,f=q<1?q:2-q,x=a.x+(a.a-a.x)*f,y=a.y+(a.b-a.y)*f;
      a.px=x;a.py=y;
      if(!visible(x,y))continue;
      let dir=Math.abs(a.a-a.x)<Math.abs(a.b-a.y)?(a.b>a.y)===(q<1)?'down':'up':(a.a>a.x)===(q<1)?'right':'left';
      list.push({x,y,z:y,style:a.style,phase:t*8+a.origin,dir});
    }
    list.push({...player,z:player.y});
    list.sort((a,b)=>a.z-b.z);
    for(let o of list){
      if(o.img||o.bld){
        artwork(o);
        if(o.z>player.y&&o.x<player.x+1&&o.x+o.w>player.x-1&&o.y<player.y)ctx.globalAlpha=.46;
        ctx.drawImage(o.img,o.x,o.y,o.w,o.h);ctx.globalAlpha=1;
      }else{
        ctx.save();ctx.translate(o.x,o.y);
        // 人物远景用可辨认的最小图标，拉到近景或量距时按约 1.75 米身高绘制。
        const size=measuring?.074:Math.max(.074,Math.min(.30,(o.style===0?32:24)/(zoom*23)));
        ctx.scale(size,size);drawWalker(ctx,0,0,o.dir,o.phase,o.style);ctx.restore();
      }
    }
    for(let [x,y] of petals)if(visible(x,y)){
      for(let i=0;i<6;i++){
        let q=(i*.2+t*.17+x)%1;
        ctx.fillStyle=i%2?'#ffd6ce':'#ff9ebe';ctx.fillRect(x+Math.sin(q*7+i)*3+q*5-1,y-9+q*12,.46,.35);
      }
    }
  }
  lighting(visible,x0,y0,w,h);
  if(measuring){
    // 量距时直接显示地面边界，避免把屋顶的透视偏移当成真实的楼间距。
    for(let f of buildings)if(f.l<x0+w&&f.r>x0&&f.u<y0+h&&f.d>y0){
      let edge=line(f.p);fill(ctx,edge,'#ffdb5050');border(ctx,edge,'#193927',3/zoom);
      border(ctx,edge,'#fffa92',1.5/zoom);
    }
  }
  if(zoom<2){
    disk(ctx,player.x,player.y,7/zoom,7/zoom,'#fff9df');disk(ctx,player.x,player.y,5/zoom,5/zoom,'#ee6233');
  }else{
    const body=measuring?1.78:Math.max(1.78,Math.min(7.2,33/zoom));
    ctx.save();ctx.translate(player.x,player.y-body-(14+Math.sin(t*4)*2)/zoom);
    const s=Math.max(.21,1.32/zoom);ctx.scale(s,s);
    for(let i=0;i<8;i++){
      box(-7+i,i,15-2*i,1,'#5d3c2a');
      if(i>0&&i<6)box(-5+i,i,11-2*i,1,i===1?'#fff6ae':'#ffaf22');
    }ctx.restore();
  }
  measurement(x0,y0);
  if(!walking)overview(x0,y0,w,h);
  bubble.hidden=!speaker||t>until;
  if(!bubble.hidden)bubble.style.transform='translate('+Math.round((speaker.px-x0)*zoom)+'px,'+Math.round((speaker.py-y0-5.3)*zoom)+'px) translate(-50%,-100%)';
  labelsAt(x0,y0);requestAnimationFrame(render);
}
requestAnimationFrame(render);

