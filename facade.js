// 直接将每栋楼的米制轮廓逐列扫描，
// 按前后关系绘制屋面和外墙，L、U、Z 形边界和中间凹进的天井都会被保留。
function makeFacade(f) {
  const p=f.p, res=4, pad=2;
  const id=(Number(f.id)||Math.round(p[0][0]*71+p[0][1]*131))>>>0;
  // 楼层、晾衣和屋面细节由建筑编号决定，与绘制顺序无关。
  function hash(n) {
    let t=(id+Math.imul(n,0x9e3779b1))|0;
    t=Math.imul(t^(t>>>16),0x7feb352d);
    t=Math.imul(t^(t>>>15),0x846ca68b);
    return (t^(t>>>16))>>>0;
  }
  const name=f.name||'',clinic=f.kind==='hospital'||/医院|门诊/.test(name);
  const dorm=f.kind==='dormitory'||/宿舍|学生公寓|^(华山|泰山|启林|跃进).{0,2}\d+栋/.test(name);
  const home=dorm||['residential','apartments','house'].includes(f.kind);
  const academic=['university','college','school'].includes(f.kind)||/学院|教学楼|实验/.test(name);
  const floorCount=Math.max(1,Math.min(40,Math.round(+f.floors||(home?6:academic?5:3))));
  const rise=Math.round(floorCount*2.3*res);
  const minX=Math.min(...p.map(a=>a[0])),minY=Math.min(...p.map(a=>a[1]));
  const maxX=Math.max(...p.map(a=>a[0])),maxY=Math.max(...p.map(a=>a[1]));
  const w=Math.max(1,Math.ceil((maxX-minX)*res))+pad*2;
  const h=Math.max(1,Math.ceil((maxY-minY)*res))+rise+pad*2;
  const img=document.createElement('canvas');img.width=w;img.height=h;
  const ctx=img.getContext('2d'),image=ctx.createImageData(w,h),out=new Uint32Array(image.data.buffer);
  // 使用数组调色板，一次性写入画布，避免每画一个瓦片都切换画笔。
  function color(rgb) {
    return (0xff000000|((rgb&255)<<16)|(rgb&0xff00)|(rgb>>16))>>>0;
  }
  const ink=color(0x373540),umber=color(0x64443c),white=color(0xfff1cf),sand=color(0xeac496);
  const frame=color(0x293d48),sill=color(0xf6d7af),brass=color(0xffd779);
  const wallPaint=[
    [0xc65d41,0xe48259,0x974032,0x763936],[0xd38a60,0xffb779,0xb96b4e,0x845249],
    [0xe3aa79,0xffd39b,0xc6845d,0x8f5945],[0xe7c597,0xffe3ac,0xc29673,0x916e5c],
    [0xb65340,0xe16b4b,0x8d3932,0x662d34],[0xecdcc1,0xfff8dc,0xbdbcae,0x7a8680]
  ];
  const variant=hash(1),choice=clinic?5:dorm?[0,1,3,2,0][variant%5]:academic?[4,0,3,1][variant%4]:[1,3,2,0,5][variant%5];
  const [base,lit,half,dark]=wallPaint[choice].map(color);
  const glass=[0x52748a,0x577684,0x497181,0x415670,0x395269,0x628d93,0x51647b,0x456579].map(color);
  const clothes=[0xffbd73,0xffebd2,0xff7a62,0x52aeaf,0x8daccc,0xf1a3a9,0xfcdd81].map(color);
  const shine=color(0x9dc6c8), pot=color(0x649342), glow=color(0xfbe4a6);
  const q=p.map(([x,y])=>[(x-minX)*res+pad,(y-minY)*res+pad]);
  const cuts=Array.from({length:w},()=>[]);
  let maxLength=0,ux=1,uy=0,area=0;
  for(let i=0;i<q.length;i++){
    const [a,b]=q[i],[c,d]=q[(i+1)%q.length];
    area+=a*d-b*c;
  }
  let entrance=0,frontLength=0;
  // 同一条边上的窗和立柱取沿边距离作横坐标，倾斜的楼不会被拉成正面矩形。
  for(let i=0;i<q.length;i++){
    const [a,b]=q[i],[c,d]=q[(i+1)%q.length];
    const dx=c-a,dy=d-b,len=Math.hypot(dx,dy);
    if(len>maxLength){maxLength=len;ux=dx/len;uy=dy/len}
    if(Math.abs(dx)<.001)continue;
    if(area*dx<0&&Math.abs(dx)>frontLength){frontLength=Math.abs(dx);entrance=i}
    const count=Math.max(1,Math.round(len/(dorm?14:home?13:academic?17:15)));
    const start=Math.ceil(Math.min(a,c)-.5),end=Math.ceil(Math.max(a,c)-.5);
    for(let x=start;x<end;x++){
      const t=(x+.5-a)/dx;
      const u=(dx>0?t:1-t)*count;
      cuts[x].push({y:Math.round(b+dy*t),i,count,col:Math.floor(u),
        s:Math.floor((u-Math.floor(u))*14),side:Math.abs(dx)<.38*len,shadow:dy/dx<-.45});
    }
  }
  // 将沿主轴的方向固定为向右或向下，确保屋面条带的光照方向一致。
  if(ux<0){ux=-ux;uy=-uy}
  const roofMask=new Uint16Array(w*h);
  const stripes=academic&&hash(3)%3!==1,balcony=home&&hash(4)%5!==0;
  function facadeColumn(x,c) {
    const {y,i,count,col,s,side}=c;
    const post=c.shadow?half:base,front=c.shadow?base:lit;
    const entry=i===entrance&&col===Math.floor(count/2)&&frontLength>12;
    const stair=(home&&count>5&&col%6===2&&!entry);
    for(let j=0;j<floorCount;j++){
      const y0=Math.round(j*rise/floorCount),y1=Math.round((j+1)*rise/floorCount);
      const rnd=hash(i*971+col*117+j*3571);
      const pane=glass[rnd%8],bottom=j===floorCount-1;
      for(let v=y0;v<y1;v++){
        const row=Math.min(8,v-y0),k=(y+v)*w+x;
        roofMask[k]=0;
        let c0=post;
        if(row===0)c0=stripes?sill:half;
        else if(row===8)c0=dark;
        else if(s===0)c0=front;
        else if(s===13)c0=half;
        if(!side){
          // 单元门、玻璃楼梯间和入口雨棚。
          if(entry&&bottom){
            c0=row===0?white:row===1?lit:row===2?umber:s===0||s===13?sand:
              s<=2||s>=11||s===6?ink:row===6&&(s===5||s===7)?brass:row<5?shine:frame;
          }else if(stair||entry&&academic){
            if(s>=2&&s<=11)c0=row===0||row===5||s===2||s===11||s===6?frame:row===1?shine:pane;
            else c0=s===0?white:half;
          }else if(s>=2&&s<=11){
            if(row===1)c0=dark;
            if(row>=2&&row<=6){
              c0=s===2||s===11||s===7||row===2?frame:row===3?shine:pane;
              if((rnd>>>4)%9===2&&s>2&&s<7&&row>2)c0=row===3?white:glow;
            }
            if(row===7)c0=sill;
            if(balcony&&!bottom){
              if(row===7)c0=front;
              if(row===5||row===6&&s%3===0)c0=frame;
              if((rnd>>>8)%4===1&&row>=4&&row<=6&&s>=4&&s<=8)c0=clothes[(rnd>>>12)%7];
              if((rnd>>>7)%6===3&&row===6&&s>=8)c0=pot;
            }
          }
          if(row===7&&stripes)c0=sand;
        }else if(s>4&&s<9&&row>2&&row<6)c0=frame;
        if(v===0)c0=ink;
        if(v===rise-1)c0=umber;
        out[k]=c0;
      }
    }
  }
  // 从远到近交替覆盖屋顶与竖墙，近处的凹角会遮住后面的墙，避免天井被实心填平。
  for(let x=pad;x<w-pad;x++){
    const cs=cuts[x].sort((a,b)=>a.y-b.y);
    for(let j=0;j+1<cs.length;j+=2){
      const a=cs[j],b=cs[j+1];
      for(let y=a.y;y<b.y;y++)roofMask[y*w+x]=8192;
      facadeColumn(x,b);
    }
  }
  // 到最近屋檐的距离场，用同一方法给任意朝向及轮廓加女儿墙、瓦面和屋脊。
  for(let i=w;i<roofMask.length-w;i++)if(roofMask[i]){
    roofMask[i]=Math.min(roofMask[i-1]+3,roofMask[i-w]+3,roofMask[i-w-1]+4,roofMask[i-w+1]+4);
  }
  for(let i=roofMask.length-w-1;i>=w;i--)if(roofMask[i]){
    roofMask[i]=Math.min(roofMask[i],roofMask[i+1]+3,roofMask[i+w]+3,roofMask[i+w-1]+4,roofMask[i+w+1]+4);
  }
  const tile=!clinic&&((home&&hash(6)%4===0)||(!home&&!academic&&hash(6)%3===0)||/旧址|故居|老楼/.test(name));
  const sheet=tile&&hash(7)%3===0;
  const palette=tile?(sheet?[0x23654f,0x387e5a,0x68a870,0x1f5446,0x87b876]:
    [0xab4e39,0xc96245,0xee905d,0x803c36,0xffb165]):[
      [0xc99673,0xe8b98e,0xf3d1a1,0x9e785e,0xffe7b9],
      [0xb29985,0xd8bda5,0xe6cdb0,0x8b7164,0xffefd4],
      [0x939c9a,0xbec2b2,0xd2d5c4,0x748587,0xf1ebcd],
      [0xad8572,0xd6ab8e,0xe2b89a,0x855f55,0xffdfaa]
    ][clinic?2:hash(8)%4];
  const [seam,roof,light,dim,edge]=palette.map(color);
  const equipment=[];
  // 屋顶格网在建筑的局部坐标系中定义，设备要求四周有足够的真实屋面空间。
  let best=0,center=0,closest=Infinity;
  for(let y=pad;y<h-pad;y++){
    for(let x=pad;x<w-pad;x++){
      const k=y*w+x,d=roofMask[k];
      if(!d)continue;
      const u=Math.floor(ux*x+uy*y+4096),v=Math.floor(ux*y-uy*x+4096);
      const shade=roofMask[k-w-1]>=d;
      let c0;
      if(d<=4)c0=ink;
      else if(d<=7)c0=shade?edge:light;
      else if(d<=11)c0=shade?dim:seam;
      else if(tile){
        const peak=d>=roofMask[k-1]&&d>=roofMask[k+1]&&d>=roofMask[k-w]&&d>=roofMask[k+w];
        const axis=Math.abs(roofMask[k-1]-roofMask[k+1])>Math.abs(roofMask[k-w]-roofMask[k+w]);
        const uv=axis===(Math.abs(ux)>.7)?v:u;
        c0=peak?edge:uv%4===0?dim:uv%4===1?shade?roof:light:shade?seam:roof;
        if(d%21<3&&!peak)c0=shade?dim:seam;
      }else{
        c0=u%22===0||v%17===0?seam:v%17===1?light:roof;
        if(d<=18&&!shade)c0=seam;
        const dist=(x-w/2)**2+(y-(h-rise)/2)**2;
        if(d>best||d===best&&dist<closest){best=d;center=k;closest=dist}
        if(d>=50&&u%42===0&&v%31===0&&hash(k)%5!==0)equipment.push(k);
      }
      out[k]=c0;
    }
  }
  // 低矮通风机、天窗、太阳能集热板和楼梯间，按屋面局部方向排布。
  function unit(k,type) {
    const r=type===0?11:type===1?7:6;
    for(let j=-12;j<=12;j++)for(let i=-15;i<=15;i++){
      const p=k+j*w+i;if(!roofMask[p]||roofMask[p]<10)continue;
      const a=Math.round(i*ux+j*uy),b=Math.round(j*ux-i*uy);
      if(Math.abs(a)>r||Math.abs(b)>6)continue;
      let c0=ink;
      if(Math.abs(a)<r&&Math.abs(b)<6){
        if(type===0)c0=(a+10)%5===0||b===0?shine:b<0?paneBlue:frame;
        else if(type===1)c0=b===-5||a===-r+1?white:b>3?taupe:
          a<0&&a>-5&&b<1&&b>-4?(b%2?dim:seam):light;
        else {
          const d=a*a+b*b;
          c0=d<5?shine:d<13?frame:d<20?half:b===-5?white:sand;
        }
      }
      out[p]=c0;
      if(roofMask[p+3+3*w]>10)out[p+3+3*w]=dim;
    }
  }
  const paneBlue=color(0x48687c),taupe=color(0xa78a74);
  let previous=-w*100;
  for(const k of equipment){
    const dist=(k%w-center%w)**2+(Math.floor(k/w)-Math.floor(center/w))**2;
    if(dist<24*24||k-previous<=w+2&&Math.abs(k%w-previous%w)<3)continue;
    unit(k,hash(k+1)%3);
    previous=k;
  }
  if(best>=36){
    unit(center,1);
    if(clinic){
      const scarlet=color(0xdb432f);
      for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++)
        out[center+j*w+i]=Math.abs(i)<=1||Math.abs(j)<=1?scarlet:white;
    }
  }
  ctx.putImageData(image,0,0);
  return {img,x:minX-pad/res,y:minY-(rise+pad)/res,w:w/res,h:h/res};
}
