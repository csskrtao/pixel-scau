// 精灵坐标为独立的绘画网格，地理尺寸由地图端的楼栋轮廓决定。
// 每种建筑只绘制一次，独立的纹理种子避免改变周围树木和人物的位置。
const renderCampusLandmark = (() => {
  const cache = new Map();
  const coal = '#302f39', wine = '#712e2e', red = '#bc4e39', sun = '#ef8858',
    ivory = '#fff1cc', sand = '#dcb491', taupe = '#9b7869', shadow = '#513b40';
  let state = 1;
  const rng = n => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) % n);
  const rect = (x,y,w,h,c) => box(x-w/2,y,w,h,c);
  // 不规则形状按行填充，斜边不引入半透明的抗锯齿像素。
  function poly(points, color) {
    const yy = points.map(p=>p[1]);
    for(let y=Math.min(...yy); y<Math.max(...yy); y++){
      const xs=[];
      for(let i=0;i<points.length;i++){
        const [a,b]=points[i], [c,d]=points[(i+1)%points.length];
        if((b>y)!==(d>y))xs.push(Math.round(a+(c-a)*(y-b)/(d-b)));
      }
      xs.sort((a,b)=>a-b);
      for(let i=0;i<xs.length;i+=2)box(xs[i],y,xs[i+1]-xs[i]+1,1,color);
    }
  }
  // 尺寸很小的牌匾保留中文，仅在可绘文字的画布上叠印。
  function sign(x,y,label,size=12,dark=true) {
    const w=label.length*size+9;
    rect(x,y,w+2,size+6,coal);rect(x,y+1,w,size+4,'#d39959');
    rect(x,y+2,w-2,size+2,dark?'#34383a':'#ffedbd');
    if(!g.fillText)return;
    g.save();g.font='bold '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=dark?'#ffe39d':'#6a3728';
    g.fillText(label,x,y+Math.round(size/2)+3,w-4);g.restore();
  }
  function flag(x,y,h) {
    box(x-1,y-h,3,h,shadow);box(x-1,y-h,1,h,ivory);
    oval(x,y-h,2,2,'#ffd064');
    for(let i=1;i<=23;i++){
      const dy=Math.round(Math.sin(i*.3)*1.5);
      box(x+i,y-h+3+dy,1,14,i<11?'#e73526':'#be2427');
      box(x+i,y-h+3+dy,1,2,'#f95832');
    }
    box(x+4,y-h+7,3,3,'#ffed79');box(x+5,y-h+6,1,5,'#ffed79');
    for(const [a,b] of [[8,6],[10,7],[10,9],[8,11]]) box(x+a,y-h+b,1,1,'#ffdb6c');
    rect(x,y-3,9,4,shadow);rect(x,y-4,7,3,sand);
  }
  function steps(x,base,w,h) {
    stairs(x,base+1,w,h);
    for(const d of [-1,1]){
      const a=x+d*(w/2+1),b=a+d*Math.floor(h/3);
      stroke(a-1,base-h,b-1,base-3,shadow,4);
      stroke(a,base-h,b,base-3,ivory,2);
      rect(b,base-6,6,7,taupe);rect(b,base-7,6,3,ivory);
    }
  }
  // 红砖分为亮面、背阴面、基础石脚，上檐以下留一段深色反光。
  function wall(x,y,w,h,paint=red) {
    const l=x-w/2;
    rect(x,y,w+4,h+1,shadow);rect(x,y+1,w,h-1,paint);
    for(let j=1;j<h-1;j+=3)for(let i=j%2*3;i<w-6;i+=7){
      const t=rng(10);
      if(t<4)box(l+i,y+j,5,2,t<2?'#ffcc8033':'#4d172629');
    }
    box(l,y+1,2,h-2,'#ffe5a963');box(l+w-4,y+1,4,h-2,'#63263c59');
    rect(x,y+1,w,4,'#41193663');rect(x,y+h-6,w,6,'#5c3737');
    rect(x,y+h-6,w,2,sand);rect(x,y+h-3,w,2,'#926759');
  }
  function pane(l,y,w,h,bright=false) {
    box(l,y,w,h,coal);box(l+1,y+2,w-2,h-3,bright?'#63919b':'#405970');
    box(l+1,y+2,w-2,Math.max(1,Math.floor(h*.32)),bright?'#a3cccb':'#728e99');
    if(w>5)box(l+1,y+2,1,Math.max(2,h-5),bright?'#d7ede3':'#a7c7c3');
    if(w>8)box(l+Math.floor(w/2),y+1,1,h-1,coal);
    if(h>11)box(l+1,y+5,w-2,1,coal);
    box(l,y+h,w,1,bright?ivory:sand);
  }
  function glazing(x,y,w,h,n,m){
    rect(x,y,w+2,h+2,coal);
    const dw=w/n,dh=h/m;
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const a=x-w/2+Math.round(i*dw),b=y+Math.round(j*dh)+1;
      const u=Math.round((i+1)*dw)-Math.round(i*dw)-1;
      const v=Math.round((j+1)*dh)-Math.round(j*dh)-1;
      box(a,b,u,v,['#364858','#446471','#56808b','#77a1a9'][clamp(2-j%3+(i+j)%2,0,3)]);
      box(a,b,u,1,'#bbe2d591');
      if(i%3===0)box(a,b,1,v,'#ffdba339');
    }
    for(let j=1;j<m;j++)rect(x,y+Math.round(j*dh),w,1,'#232e38');
  }
  function pier(x,y,h,w=6,pale=false) {
    rect(x,y,w,h,pale?taupe:wine);rect(x-1,y+1,w-2,h-2,pale?sand:red);
    box(x-w/2,y,2,h-1,pale?ivory:sun);
    for(const yy of [y,y+h-4]){
      rect(x,yy,w+3,4,shadow);rect(x,yy,w+1,3,sand);rect(x,yy,w+1,1,ivory);
    }
  }
  // 双坡歇山瓦面：屋脊两侧是三角斜坡，檐口两端微翘，每一道瓦垄有明暗边。
  function jade(x,y,w,h,hip=.16) {
    const half=Math.floor(w/2),ridge=half-Math.round(w*hip),rise=Math.max(2,Math.round(h*.13));
    for(let j=-half;j<=half;j++){
      const q=Math.abs(j)/half,side=Math.abs(j)>ridge;
      const top=side?Math.round(3*Math.sin(Math.PI*(Math.abs(j)-ridge)/(half-ridge))):0;
      const bottom=h-Math.floor(rise*Math.max(0,(q-.85)/.15)**2);
      const z=x+j;
      box(z,y+top,1,bottom-top+6,'#1e3a39');
      box(z,y+top+2,1,bottom-top-1,side?(j>0?'#1f634d':'#408361'):'#41895a');
      if(j>-half+1&&j<half-1){
        const slope=Math.ceil(Math.max(0,Math.abs(j)-ridge)/(half-ridge)*h);
        const b=Math.max(top+2,slope),t=bottom-b;
        if(t>0)box(z,y+b,1,t,['#1c5749','#3c875f','#67a66a','#367956'][(j+half)%4]);
        for(let l=b+6;l<bottom-4;l+=7)box(z,y+l,1,1,'#193d354a');
        for(let l=top+3;l<slope-3;l+=4)box(z,y+l,1,1,'#103e405e');
      }
      box(z,y+bottom-4,1,2,'#215948');box(z,y+bottom,1,1,j%3?'#6db074':'#d3ca79');
      box(z,y+bottom+2,1,1,ivory);box(z,y+bottom+4,1,1,'#86472e');
    }
    rect(x,y-1,ridge*2,4,'#265140');rect(x,y,ridge*2,1,'#9cc973');
    for(const d of [-1,1]){
      const a=x+ridge*d,b=x+half*d;
      stroke(a,y+1,b,y+h-rise,'#22483e',3);stroke(a,y,b,y+h-rise-1,'#8cbe68');
      for(const [p,q] of [[a,y],[b,y+1],[b,y+h-rise]]){
        box(p-1,q-3,3,5,'#214839');box(p-1,q-3,2,2,'#e1c674');
      }
    }
  }
  function flat(x,y,w,d=12){
    rect(x,y,w+2,d+5,shadow);rect(x,y+1,w,d+1,taupe);rect(x,y+1,w,2,ivory);
    rect(x,y+4,w-6,d-4,'#dab697');rect(x,y+d,w,3,ivory);
    for(let i=-w/2+6;i<w/2-4;i+=16)box(x+i,y+4,1,d-4,'#a077613d');
  }
  function planter(x,y){
    rect(x,y-6,18,7,shadow);rect(x,y-5,16,5,'#af5636');rect(x,y-6,18,2,ivory);
    for(let d=-6;d<8;d+=3){
      oval(x+d,y-9,4,3,'#275444');oval(x+d-1,y-10,3,2,'#63a746');
      box(x+d,y-11-rng(4),2,2,d%2?'#ff9ba1':'#ffc955');
    }
  }
  function admin(x,y) {
    // 主楼以校方图上的中央幕墙为轴，七段立面由后向前叠加。
    wall(x,66,204,124,'#cb5a3e');
    glazing(x,68,48,96,7,12);
    for(let r=0;r<4;r++){
      rect(x,89+r*19,46,4,'#554744');rect(x,89+r*19,46,1,'#ad8e69');
    }
    for(const d of [-1,1]){
      const u=x+d*62;
      rect(u,68,69,11,'#6b3736');
      for(let j=0;j<6;j++){
        const a=x+d*(32+11*j);
        pane(a-4,70,8,8);pane(a-4,84,8,6);
        rect(a,98,9,70,wine);
        for(let row=0;row<5;row++){
          const b=99+row*14;
          pane(a-4,b,8,10,(j+row)%4===0);
          rect(a,b+11,8,2,'#d1a790');
        }
        box(a-6,97,1,70,'#ef9969');
      }
      rect(u,92,69,2,sand);rect(u,93,69,1,ivory);
      for(let i=0;i<3;i++)pier(x+d*(27+i*6),69,24,4,true);
    }
    jade(x,17,206,46,.263);
    // 旗帜位于上层屋脊之侧，保留屋面轮廓。
    flag(x+124,110,101);
    for(const d of [-1,1]){
      const u=x+d*107;
      wall(u,91,56,93,'#a34235');flat(u,83,60,22);
      wall(u,113,49,76,'#cd5b41');
      for(let j=0;j<4;j++){
        const a=u-18+j*12;
        pane(a-4,116,8,6);
        for(let r=0;r<4;r++)pane(a-4,127+r*14,8,10,r%2===0);
        box(a-6,125,1,55,'#ec9561');
      }
      jade(u,98,62,12,.1);
      // 两侧回廊和尽端门楼。
      const m=x+d*116;
      wall(m,168,143,35,'#963f33');
      flat(x+d*146,149,36,21);
      for(let i=0;i<7;i++){
        const a=x+d*(53+i*15);
        pane(a-5,179,11,16);pier(a+d*7,171,27,4,true);
      }
      jade(m,159,149,11,.035);
      const a=x+d*174;
      wall(a,172,46,36);
      rect(a,180,27,19,wine);rect(a,181,25,17,'#d89d67');rect(a,182,23,15,'#ffdfae');
      for(const s of [-1,1])pane(a+s*18-2,180,4,18);
      jade(a,134,53,34,.34);
      planter(x+d*61,211);planter(x+d*147,208);
    }
    // 正门门廊、四根柱子和台阶，保留两侧深色进深。
    rect(x,183,74,27,'#512e2b');glazing(x,187,62,20,8,2);
    for(const a of [-32,-12,12,32])pier(x+a,184,26,6);
    rect(x,181,80,4,sun);rect(x,183,80,1,ivory);
    jade(x,145,94,29,.112);sign(x,176,'华南农业大学',10);
    steps(x,y,72,30);
  }
  function hallArt(x,y) {
    // 以相同角度分段投影弧廊，边缘拱洞自然变窄。
    oval(x,113,130,40,coal);oval(x,111,129,39,taupe);oval(x,110,126,36,ivory);
    oval(x,104,119,34,'#ad9080');oval(x,102,116,34,'#dbbc98');
    oval(x,57,112,25,shadow);oval(x,56,110,23,'#e3c29f');
    for(let i=-7;i<=7;i++){
      const q=i/7;
      oval(x+Math.round(98*q),45+Math.round(q*q*10),13,9,taupe);
      oval(x+Math.round(98*q),43+Math.round(q*q*10),13,9,ivory);
    }
    const project=(t,r=112)=>[x+Math.round(r*Math.sin(t)),Math.round(29*Math.cos(t))];
    for(let i=-112;i<=112;i++){
      const d=Math.round(29*Math.sqrt(1-(i/112)**2));
      box(x+i,56+d,1,45,shadow);box(x+i,98+d,1,4,sand);
    }
    for(let i=-5;i<=5;i++){
      const [a,b]=project((i-.5)*Math.PI/11),[c,d]=project((i+.5)*Math.PI/11);
      if(c-a<6)continue;
      const v=Math.round((b+d)/2);
      glazing((a+c)/2,72+v,c-a-3,26,Math.max(1,Math.round((c-a)/7)),2);
      for(let j=a;j<c;j++){
        const t=(j-a)/(c-a),p=Math.round(b*(1-t)+d*t);
        const e=Math.round(11*Math.sqrt(1-(2*t-1)**2));
        box(j,51+p,1,21-e,ivory);box(j,69+p-e,1,2,taupe);
        box(j,72+p,1,2,ivory);
      }
      pier(a,70+b,32,4,true);
    }
    // 连续高侧窗、薄壳屋顶及径向钢肋。
    for(let i=-95;i<=95;i++){
      const a=Math.sqrt(1-(i/95)**2),b=Math.round(18*a);
      box(x+i,41+b,1,17,coal);box(x+i,55+b,1,3,ivory);
      if(i%8)box(x+i,45+b,1,8,'#455563');else box(x+i,42+b,1,14,sand);
      box(x+i,48+b,1,1,sand);
    }
    oval(x,41,101,21,shadow);oval(x,39,100,20,taupe);
    for(let j=0;j<41;j++){
      const r=Math.round(100*Math.sqrt(1-(j/42)**1.5));
      oval(x,37-j*.74,r,Math.max(2,Math.round(r*.21)),j%6?'#f8e5be':'#f3dcb7');
    }
    for(let i=-4;i<=4;i++)for(let j=0;j<45;j++){
      const a=(i/4)*1.45,d=j/45;
      const u=x+Math.sin(a)*(14+86*Math.sin(d*1.31));
      const v=9+Math.cos(a)*3+(28+Math.cos(a)*17)*d**1.7;
      box(u,v,2,2,taupe);box(u-1,v,1,1,ivory);
    }
    oval(x,10,18,5,shadow);oval(x,8,17,5,ivory);oval(x,6,12,3,'#e8c699');
    for(let i=-115;i<=115;i++){
      const v=109+Math.round(Math.sqrt(1-(i/116)**2)*33);
      if(Math.abs(i)<26)continue;
      box(x+i,v-10,1,2,shadow);box(x+i,v-5,1,1,taupe);
      if(i%8===0)box(x+i,v-11,1,12,shadow);
    }
    sign(x,78,'红满堂',10);steps(x,y,47,14);
  }
  function museum(x,y){
    // 五号楼的传统坡屋顶、夹楼、拱窗和对称山墙。
    wall(x,56,256,94,'#ba4c35');jade(x,10,222,48,.23);
    for(let j=0;j<15;j++){
      const a=x-112+j*16;
      pane(a-6,67,12,20);pane(a-6,102,12,27,true);
      pier(a-8,92,44,5);
    }
    rect(x,90,248,3,ivory);
    for(const d of [-1,1]){
      const a=x+d*120;
      wall(a,79,63,71,'#cb6948');
      for(let j=0;j<3;j++){
        pane(a-25+18*j,88,14,20);pane(a-25+18*j,115,14,20);
      }
      for(const u of [-28,28])pier(a+u,84,62,5,true);
      jade(a,32,73,48,.42);
      poly([[a-32,66],[a,38],[a+32,66]],shadow);
      poly([[a-26,66],[a,42],[a+26,66]],ivory);
      poly([[a-10,62],[a,52],[a+10,62]],wine);
      jade(a,66,77,12,.13);planter(a,152);
    }
    rect(x,107,86,40,shadow);glazing(x,110,76,33,8,3);
    for(const a of [-40,-20,20,40])pier(x+a,105,44,6);
    jade(x,77,108,24,.13);sign(x,102,'校史馆',11);
    steps(x,y,85,25);
  }
  // 现代楼的幕墙和弧形侧厅共用窗带，明暗沿圆柱表面分布。
  function tower(x,top,base,r,levels){
    const gap=(base-top)/levels;
    for(let i=-r;i<=r;i++){
      const q=i/r,v=Math.round(Math.sqrt(1-q*q)*r*.32);
      box(x+i,top+v,1,base-top+1,shadow);
      for(let j=0;j<levels;j++){
        const y=top+v+j*gap;
        box(x+i,y+1,1,gap-2,q<-.76?'#ac523a':q<.3?'#d17450':'#a34237');
        box(x+i,y+3,1,gap*.47,q<-.76?'#5c929e':q<.3?'#436277':'#2c4453');
        if(i%8===0)box(x+i,y+3,1,gap*.47,coal);
        box(x+i,y+gap-3,1,2,q<.35?ivory:sand);
      }
    }
    oval(x,top,r,Math.round(r*.32),shadow);
    oval(x,top-2,r-1,Math.round(r*.32),ivory);oval(x,top-2,r-5,Math.round(r*.24),sand);
  }
  function library(x,y){
    // 北侧阅览区、东侧厚墙体和贯穿门厅的高玻璃中庭。
    wall(x,29,226,104,'#a94637');flat(x,4,234,26);
    for(let i=0;i<13;i++)pane(x-107+i*17,37,11,14);
    wall(x-93,72,126,84);flat(x-93,45,130,25);
    for(let i=0;i<8;i++)for(let j=0;j<4;j++)pane(x-151+i*15,77+j*18,10,13,(i+j)%2===0);
    wall(x+100,53,114,117,'#bc503d');flat(x+100,21,122,32);
    glazing(x+103,61,94,101,9,10);
    for(let j=0;j<5;j++){
      rect(x+103,60+j*20,96,5,wine);rect(x+103,60+j*20,96,2,sun);
    }
    for(const dx of [56,80,102,126,150])pier(x+dx,59,107,5);
    wall(x,60,106,107);flat(x,32,112,28);glazing(x,65,88,92,11,11);
    for(const d of [-1,1]){
      pier(x+d*48,64,101,7,true);
      // 两侧竖向格栅与挑空下部。
      for(let i=0;i<3;i++)rect(x+d*(17+i*9),65,3,88,'#c9b79b');
    }
    sign(x,55,'图书馆',12);flat(x,141,94,8);
    tower(x-121,134,165,41,1);flat(x+112,146,108,17);
    wall(x+112,166,104,18,'#9f3f35');
    for(let i=0;i<9;i++)pane(x+65+i*11,169,7,8);
    glazing(x,154,68,13,8,1);steps(x,y,76,37);
    for(const d of [-1,1])planter(x+d*63,189);
  }
  function teach3(x,y){
    // 三教从上方可见的内庭、采光井和右侧圆筒形楼梯间。
    wall(x-28,34,236,104);flat(x-28,11,240,24);
    wall(x+65,26,69,117,'#aa4137');flat(x+65,7,74,20);
    for(let i=0;i<10;i++)pane(x-136+i*17,42,11,12);
    wall(x-30,72,245,100,'#d07152');flat(x-30,47,251,26);
    rect(x-32,44,103,24,'#5d3f40');rect(x-32,47,97,20,'#96553f');rect(x-32,56,95,10,'#54894e');
    rect(x-31,71,112,7,ivory);
    for(let i=0;i<15;i++){
      const a=x-144+i*16;
      for(let j=0;j<5;j++)pane(a,81+j*17,11,12,(i+j)%3===0);
      if(i%2===0) pier(a-3,75,93,5,true);
    }
    wall(x-30,60,90,115,'#b74434');glazing(x-30,65,83,101,10,11);
    for(let i=-2;i<=2;i++)pier(x-30+i*19,66,105,6);
    flat(x-30,38,94,23);flat(x-30,142,106,8);
    tower(x+106,37,156,48,6);
    sign(x-30,138,'第三教学楼',11);steps(x-30,y,82,21);
    planter(x-96,176);planter(x+36,176);
  }
  function gate(x,y){
    // 六根方柱分出五个门洞。中央门洞从匾额下缘到地面完全透明。
    for(const [dx,w,h] of [[0,96,16],[-64,50,30],[64,50,30],[-106,45,42],[106,45,42]]){
      rect(x+dx,h+10,w,20,shadow);rect(x+dx,h+12,w,15,sand);
      rect(x+dx,h+14,w,7,ivory);rect(x+dx,h+27,w+1,2,ivory);
      for(let a=0;a<w-6;a+=8)box(x+dx-w/2+3+a,h+13,4,2,taupe);
      jade(x+dx,h,w+5,10,.09);
    }
    for(const d of [-1,1]){
      for(const [dx,t] of [[44,6],[86,19],[126,29]]){
        const a=x+d*dx;
        pier(a,t+7,y-t-8,12,true);box(a-4,t+11,3,y-t-14,'#ffebbb');
        rect(a,y-10,18,11,shadow);rect(a,y-9,16,8,sand);
        rect(a,y-8,16,2,ivory);rect(a,t+2,15,7,shadow);rect(a,t+3,13,5,ivory);
        poly([[a-5,t+2],[a,t-5],[a+5,t+2]],shadow);
        poly([[a-3,t+2],[a,t-3],[a+3,t+2]],'#ffdb8d');
      }
    }
    sign(x,30,'华南农业大学',11,false);
  }
  function gym(x,y){
    // 以弧形看台、钢结构和双曲顶棚表现体育馆的跨度。
    tower(x,74,100,128,2);
    for(let i=-141;i<=141;i++){
      const d=i/141,f=Math.sqrt(1-d*d),a=Math.round(46-42*f),b=Math.round(46+47*f);
      box(x+i,a,1,b-a+4,coal);box(x+i,a+2,1,b-a,'#f3e1c4');
      if(i%11===0)box(x+i,a+2,1,b-a,'#bcae9f');
      box(x+i,b-6,1,6,'#c85e3d');box(x+i,b-6,1,1,'#ffb175');
    }
    oval(x,40,102,25,taupe);oval(x,40,99,23,ivory);
    oval(x,40,94,21,'#53707d');oval(x,42,89,18,'#84b3b7');
    for(let i=-4;i<=4;i++){
      const h=Math.round(Math.sqrt(1-(i/5)**2)*19);
      box(x+17*i,41-h,2,h*2,ivory);
    }
    for(let i of [-129,-106,-78,78,106,129]){
      const d=Math.round(Math.sqrt(1-(i/140)**2)*45);
      stroke(x+i,48+d,x+i*1.08,74+d,shadow,5);
      stroke(x+i,47+d,x+i*1.08,73+d,ivory,3);
    }
    glazing(x,99,122,32,16,3);flat(x,95,131,9);
    sign(x,89,'体育馆',12);steps(x,y,107,19);
  }
  function canteen(x,y){
    wall(x-13,29,168,75,'#df9163');flat(x-13,11,174,19);
    for(let i=0;i<11;i++)pane(x-91+15*i,35,11,16,true);
    tower(x+67,30,93,43,3);
    glazing(x-13,64,161,37,20,3);
    for(let i=0;i<17;i++){
      const a=x-100+i*10,c=i%2?'#da5441':ivory;
      box(a,56,10,14,shadow);box(a,57,10,11,c);
      oval(a+5,68,5,3,shadow);oval(a+5,67,4,3,c);
    }
    for(const a of [-95,-53,8,62])pier(x+a,69,37,5,true);
    steps(x-20,y,52,22);
    for(const a of [-97,-72,36,61,86])planter(x+a,110);
  }
  function dorm(x,y){
    wall(x,22,222,112,'#d3815f');flat(x,8,228,15);
    wall(x,22,28,111,'#a64636');
    for(let j=0;j<6;j++){
      const b=27+j*17;
      pane(x-8,b,16,13);
      for(let d of [-1,1])for(let i=0;i<4;i++){
        const a=x+d*(28+i*23);
        pane(a-9,b,18,14,true);
        // 晾晒的床单、衣服与花盆，减少重复楼层的机械感。
        if(!i||rng(6)===1){
          const c=['#9fcece','#f0e3ae','#f59f83','#536da0'][rng(97)%4];
          rect(a,b+5,8,7,c);box(a-6,b+5,12,3,c);
        }
        rect(a,b+13,23,3,sand);rect(a,b+13,23,1,ivory);
        rect(a,b+8,22,1,shadow);
        for(let dx=-10;dx<=10;dx+=5)box(a+dx,b+8,1,5,shadow);
        box(a-11,b-2,2,17,ivory);
      }
    }
    for(const d of [-1,1])flat(x+73*d,3,44,6);
    flat(x,112,32,7);glazing(x,122,21,12,3,1);steps(x,y,24,9);
  }
  function lab(x,y){
    wall(x,37,235,91,'#ce966e');flat(x,18,241,18);
    for(let i=0;i<7;i++){
      const a=x+25+i*13;
      rect(a,18,12,12,coal);rect(a,19,10,9,'#3d647c');rect(a,24,10,1,'#a3c8cc');
    }
    for(const dx of [-86,-58]){
      rect(x+dx,10,23,18,taupe);rect(x+dx,11,21,16,ivory);
      oval(x+dx,11,12,5,shadow);oval(x+dx,10,10,4,'#bfced0');
    }
    for(let j=0;j<5;j++){
      const a=42+j*16;
      glazing(x,a,224,13,28,2);
      rect(x,a+13,239,3,ivory);
    }
    for(let d of [-103,-62,48,95])pier(x+d,37,88,5,true);
    wall(x-10,24,43,103,'#a03a36');flat(x-10,7,48,16);
    glazing(x-10,32,31,89,4,10);
    flat(x-10,104,56,9);steps(x-10,y,46,15);
    for(let d of [-83,74])planter(x+d,129);
  }
  const designs={
    admin:[410,240,admin],museum:[322,174,museum],hall:[270,156,hallArt],
    lib:[344,204,library],teach3:[326,194,teach3],gate:[272,122,gate],
    gym:[300,151,gym],canteen:[234,128,canteen],dorm:[244,144,dorm],lab:[256,142,lab]
  };
  return function landmarkArt(kind){
    if(!cache.has(kind)){
      const [w,h,draw]=designs[kind]||designs.lab;
      state=w*31+h;
      cache.set(kind,sprite(w,h,draw));
    }
    return cache.get(kind);
  };
})();

// 地图层统一从这里取得共享精灵；使用 drawImage 缩放，避免修改缓存本身。
function landmarkArt(kind) {
  return renderCampusLandmark(kind);
}
