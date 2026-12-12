// 所有地图素材都用整数像素绘制。固定随机种子，刷新时花草和树木位置保持不变。
const W=3456,H=1840, TAU=2*Math.PI;
let seed=1909;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.floor(rand()*a.length)], ri=(a,b)=>Math.floor(a+rand()*(b-a+1));
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
function layer(w=W,h=H){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;return ctx;
}
// 手机上控制单张画布的像素总量，降低图形内存占用。地面米制坐标不变。
const groundScale=(Math.min(innerWidth,innerHeight)<=820||navigator.maxTouchPoints>0||navigator.deviceMemory<=4)?1.5:2;
const land=layer(W*groundScale,H*groundScale),mask=layer(),objects=[],lights=[],petals=[],water=[],flowers=[];
let g=land;
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function oval(x,y,w,h,c){
  for(let j=-h;j<=h;j++){
    let r=Math.round(w*Math.sqrt(1-(j/(h+.25))**2));box(x-r,y+j,2*r+1,1,c);
  }
}
function stroke(x,y,u,v,c,width=1){
  let n=Math.max(Math.abs(u-x),Math.abs(v-y),1);
  for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,width,width,c);
}
// 建筑和树按脚底纵坐标排序，角色经过前后时会自然遮挡。
function sprite(w,h,paint){
  let old=g;g=layer(w,h);paint(Math.floor(w/2),h-1);let img=g.canvas;g=old;return img;
}
function place(img,x,y,z=y){
  objects.push({x:x-Math.floor(img.width/2),y:y-img.height+1,z,img});
}
function block(x,y,w,h){mask.fillStyle='#000';mask.fillRect(x,y,w,h)}
function shade(x,y,w,h){oval(x+3,y,w,h,'#24574442')}
const leafSets=[
 ['#225546','#30734b','#418c4b','#66ad4d','#91c951','#c1df65'],
 ['#20534a','#287056','#338962','#54ae67','#7aca68','#b0dd71'],
 ['#384f38','#527039','#71913a','#92b642','#b3d451','#dfea7b'],
 ['#754562','#ac5480','#d96b9c','#ef8ab1','#ffb5ce','#ffe1df'],
 ['#244c45','#296149','#317b4d','#45954d','#69ac4e','#9ac958']
];
// 一朵树冠由多层明暗不同的枝团构成，右下侧留出阴影。
function crown(x,y,r,p,tone=0){
  let h=Math.round(r*.83);
  oval(x,y,r,h,p[0]);oval(x,y-1,r-1,h-1,p[1+tone]);
  oval(x-1,y-2,r-2,h-2,p[2+tone]);oval(x-2,y-4,r-3,Math.max(1,h-4),p[3+tone]);
  for(let i=0;i<r*3;i++){
    const dx=ri(-r,r-1),dy=ri(-h,h);
    if((dx/r)**2+(dy/h)**2>1)continue;
    let col=p[clamp(Math.round(2.7+tone-dy*1.6/h-dx/r+rand()*2.8-1.4),1,5)];
    box(x+dx,y+dy,ri(1,4),2,col);box(x+dx+1,y+dy-1,2,1,col);
    if(p===leafSets[3]&&rand()<.28)box(x+dx,y+dy,1,1,'#fff5d5');
  }
  for(let i=0;i<r/2;i++)box(x+ri(-r*.65,1),y+ri(-h+1,-h*.45),ri(1,3),1,p[4+tone]);
}
function treeArt(k,s){
  let p=leafSets[k],r=s===0?6:s===1?9:12;
  return sprite(6*r+6,7*r+5,(x,y)=>{
    if(s){
      box(x-4,y-30,8,30,'#493d3e');box(x-3,y-21,5,20,'#825542');box(x-2,y-20,2,19,'#b58054');
      for(let d of [-1,1]){
        stroke(x-1,y-10,x+d*r,y-25,'#493d3e',3);stroke(x,y-9,x+d*r,y-24,'#996940');
        stroke(x,y-4,x+d*6,y-1,'#513f38',2);
      }
    }
    let b=y-(s?r*2.25:5);
    for(let [dx,dy,m,t] of [[0,-1.6,1.5,0],[-1.22,-1,1,0],[1.2,-1,1,0],[-1.48,0,.88,0],[1.42,0,1,0],[.35,.1,1.25,0],[-.67,-.05,1.05,0],[.68,-.95,1.05,0],[-.78,-1.36,1.08,1],[0,-2,1,1]]){
      crown(x+dx*r+ri(-2,2),b+dy*r+ri(-3,3),Math.round(m*r),p,t);
    }
    if(s===2)for(let j=0;j<8;j++){
      let dx=ri(-23,22),dy=ri(-18,2);
      crown(x+dx,b+dy,ri(4,6),p,dy<-10?1:0);
    }
  });
}
const forest=leafSets.map((_,k)=>[0,1,2].map(s=>Array.from({length:5},()=>treeArt(k,s))));
function tree(x,y,k=pick([0,0,1,2,4]),s=1){
  shade(x,y,[14,19,25][s],[5,7,9][s]);place(pick(forest[k][s]),x,y);
  block(x-(s?5:10),y-(s?5:6),s?11:21,9);
  if(k===3){
    petals.push([x,y]);
    for(let i=0;i<20;i++)box(x+ri(-24,24),y+ri(-4,11),ri(1,3),1,pick(['#f69bbc','#ffe0de']));
  }
}
function shrub(x,y,k=0){
  shade(x,y,8,3);crown(x,y-5,7,leafSets[k],0);
}
function lamp(x,y){
  shade(x,y,4,2);lights.push([x,y-23]);
  place(sprite(13,32,(u,v)=>{
    box(u-1,v-21,3,22,'#294046');box(u,v-20,1,19,'#779486');
    box(u-3,v-3,7,4,'#37464a');box(u-2,v-5,5,3,'#37464a');
    box(u-4,v-27,9,9,'#253c43');box(u-3,v-26,7,6,'#f3bd62');
    box(u-2,v-26,5,5,'#fff6bd');box(u-5,v-27,11,2,'#365159');
    box(u-3,v-29,7,2,'#365159');box(u-1,v-31,3,3,'#253c43');
  }),x,y);
}
function bench(x,y){
  shade(x,y,17,4);block(x-13,y-6,27,8);
  place(sprite(33,16,(a,b)=>{
    for(let d of [4,26])box(d,2,3,14,'#37494c');
    for(let i of [1,5,10]){box(1,i,31,4,'#724633');box(2,i,29,2,'#cc7541');box(2,i,28,1,'#ffbc65')}
    for(let d of [2,28])box(d,8,3,5,'#37494c');
  }),x,y);
}
function bed(x,y,w,h){
  box(x-2,y-1,w+4,h+4,'#72964e');box(x-1,y-2,w+2,h+3,'#f9e3ad');box(x,y,w,h,'#4a984e');
  for(let i=0;i<w*h/7;i++){
    const u=x+ri(0,w-2),v=y+ri(0,h-2);
    box(u,v,2,2,pick(['#9bd34b','#317348','#5eac48','#a6d44d']));
    if(rand()<.55){box(u,v-1,3,2,pick(['#fff3c1','#ff7858','#ffbb37','#ff90ad']));box(u+1,v-2,1,2,'#ffeb94')}
  }
}
function booth(x,y,color){
  block(x-16,y-15,33,18);shade(x,y,22,6);
  place(sprite(45,41,(a,b)=>{
    box(5,15,35,24,'#673c38');box(7,17,31,12,'#593845');box(6,29,33,9,color);
    box(4,28,37,3,'#ffe1a3');box(8,31,29,2,'#b36e4f');box(13,34,19,3,'#ffecb1');
    for(let j=0;j<5;j++){box(9+j*6,24,4,4,pick(['#e76347','#ffd559','#98c948']));box(10+j*6,23,2,2,'#fff1b2')}
    for(let j=0;j<14;j++){
      let w=12+Math.floor(j*.61);box(a-w-1,j+3,2*w+3,2,'#734739');
      for(let t=0;t<7;t++)box(a-w+t*(2*w+1)/7,j+3,Math.ceil((2*w+1)/7),1,t%2?'#fff0cb':color);
    }
    for(let t=0;t<7;t++){box(1+t*6,17,6,5,'#754138');box(1+t*6,16,6,4,t%2?'#ffe3ae':color)}
  }),x,y);
}

