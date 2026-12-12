// 校园小景，在房屋与树木之间增加车架、书报栏、灌木、石雕与校园路牌。
function placeDetails(){
  const board=sprite(48,38,()=>{
    for(let x of [5,39]){box(x,9,4,29,'#413435');box(x+1,15,2,21,'#9a6842')}
    box(2,6,44,22,'#4c3e31');box(4,7,40,19,'#815c39');
    box(6,9,36,14,'#316b5a');
    for(let x of [8,17,27,34]){
      box(x,11,7,9,pick(['#eefacf','#ffdfa5','#ffd0a5']));box(x+1,12,5,2,'#d07757');box(x+1,15,4,1,'#bda274');
    }
    box(0,4,48,4,'#273f36');box(2,2,44,3,'#46875a');box(4,1,40,2,'#74ae63');
  });
  const bicycle=col=>sprite(38,23,()=>{
    for(let x of [8,29]){
      oval(x,15,7,7,'#374045');oval(x,15,5,5,'#a8cfc5');
      stroke(x,10,x,20,'#edf3cf');stroke(x-5,15,x+5,15,'#edf3cf');
    }
    for(let [x,y,u,v] of [[8,15,14,6],[14,6,19,15],[8,15,19,15],[19,15,25,5],[14,6,25,5],[24,3,29,15]])stroke(x,y,u,v,col,2);
    box(10,4,8,2,'#303539');box(23,2,6,2,'#303539');box(28,3,8,5,'#876246');box(29,3,5,3,'#ffcf78');
  });
  let bikes=['#ffae2e','#19868a','#df684d','#2871a1'].map(bicycle);
  for(let f of buildings){
    let x=f.l+5,y=f.d+3;
    if(f.art||f.r-f.l<24||!green(x,y))continue;
    if(f.kind==='dormitory'||f.kind==='university'){
      for(let i=0;i<4;i++)if(green(x+i*2.4,y)){
        disk(land,x+i*2.4,y,1.6,.5,'#32543955');addArt(pick(bikes),x+i*2.4,y,3.3);
      }
      if(green(f.r-4,y))addArt(board,f.r-4,y,5.2);
    }
  }
  // 花簇用离散点着色，放大后依然保留轮廓。
  const bushes=[0,1,2,3].map(k=>sprite(46,23,(x,y)=>{
    for(let j of [-13,12,0])crown(x+j,y-8,9,leafSets[k===3?1:k]);
    for(let i=0;i<18;i++){
      let a=ri(5,41),b=ri(8,17);box(a,b,2,2,pick(['#ffe981','#ffa365','#ffb6bd','#fff7cd']));
      box(a,b-1,1,1,'#fffcd8');
    }
  }));
  for(let j=0;j<30500;j++){
    let x=ri(240,3270),y=ri(202,1695);
    if(!green(x,y)||!green(x+2,y)||!green(x-2,y)||reserved(x,y))continue;
    if(typeAt(x+5,y)!==100&&typeAt(x-5,y)!==100&&typeAt(x,y+5)!==100&&typeAt(x,y-5)!==100&&rand()<.94)continue;
    addArt(pick(bushes),x,y,ri(3,5));
  }
  for(let d of [-1,1]){
    addArt(board,1250+29*d,1220,5.8);
    for(let i=0;i<4;i++)addArt(bikes[i],1250+d*(48+2.9*i),1220,3.4);
    for(let i=0;i<9;i++){
      addArt(bushes[i%4],1250+d*(15+i*6),1241,ri(3,5));
      addArt(bushes[i%3],1250+d*(15+i*6),1276,ri(3,5));
    }
    for(let i=0;i<6;i++)grove(1250+d*(28+i*9),1141+Math.cos(i)*3,1,ri(9,13));
    for(let i=0;i<9;i++)grove(1250+d*(14+i*8),1101+Math.sin(i)*4,pick([0,1,2]),ri(9,13));
  }
  const bust=sprite(32,54,(x,y)=>{
    box(2,49,28,5,'#514945');box(4,47,24,4,'#c5ab89');box(7,23,18,25,'#ac967b');
    box(8,24,12,23,'#e9dabe');box(10,30,10,7,'#948258');box(11,31,8,1,'#dfc36d');
    box(5,22,22,4,'#766653');box(6,22,20,2,'#f8eace');oval(x,18,9,4,'#2d4842');
    box(12,10,8,10,'#355951');oval(x,8,6,7,'#436c60');oval(x-2,7,4,5,'#779786');
    box(11,5,9,2,'#324941');box(12,7,2,2,'#313f3e');box(17,7,2,2,'#313f3e');
  });
  addArt(bust,1058,1155,4.8);addArt(bust,914,837,4.8);
  // 门柱、图钉与传送点共用校门坐标，避免地图数据更新后错位。
  for(let [name,x,y] of geo.pois){
    if(!['西南门','西校门','北校门','东南门'].includes(name))continue;
    for(let d of [-1,1]){
      const pillar=sprite(20,48,()=>{
        box(3,3,14,43,'#613f32');box(4,5,12,40,'#a95c44');box(5,7,3,36,'#efbe8b');
        for(let j of [6,37,43]){box(1,j,18,4,'#685543');box(1,j,18,2,'#ffe9b2')}
        box(5,1,10,5,'#f2d6a7');box(8,13,5,17,'#ffe9b8');
      });
      addArt(pillar,x+6*d,y,3);
    }
    addArt(board,x+11,y,5);
  }
}

