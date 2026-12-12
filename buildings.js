// 参考华农校庆手绘地图的建筑轮廓，以绿色琉璃瓦、红砖和浅色石材区分年代。
const ink='#3d3b43', cream='#ffebc1', stone='#cbac92', brick='#b34f40';
function roof(x,y,w,h){
  let l=x-w/2;
  for(let i=0;i<h;i++){
    let d=Math.floor((h-i)*.78);
    box(l+d,y+i,w-d*2,1,'#204641');
    box(l+d+2,y+i,w-d*2-4,1,i<h-4?'#358562':'#24614f');
    for(let j=d+3;j<w-d-2;j+=1){
      if(j%4===0)box(l+j,y+i,1,1,i<h-4?'#54aa72':'#367e57');
      if(j%4===3)box(l+j,y+i,1,1,'#286856');
    }
  }
  box(l,y+h-1,w,3,'#193d3e');box(l-2,y+h-2,w+4,2,'#73b86c');
  box(l-1,y+h,w+2,1,'#ffe3a9');box(l-1,y+h+1,w+2,2,'#653b37');
  let m=Math.floor(h*.78);box(l+m-3,y-2,w-m*2+6,3,'#194940');
  box(l+m-3,y-2,w-m*2+6,1,'#86bf6d');
  for(let d of [-1,1]){
    let u=x+d*(w/2-m);
    stroke(u,y,x+d*(w/2),y+h-2,'#225347',3);
    stroke(u,y-1,x+d*(w/2),y+h-3,'#80bd74',1);
    for(let [a,b] of [[u,y-2],[x+d*(w/2),y+h-2]]){
      box(a-2,b-3,4,4,'#214740');box(a-1,b-3,2,2,'#f4c366');
    }
  }
}
function glass(l,t,w,h){
  box(l-1,t-1,w+2,h+3,'#843d36');box(l,t,w,h,ink);
  box(l+1,t+2,w-2,h-3,'#467184');box(l+1,t+2,w-2,Math.round(h*.35),'#6e9b9f');
  box(l+1,t+2,1,Math.round(h*.42),'#b7dad1');box(l-1,t+h,w+2,1,cream);
  if(w>6)box(l+Math.floor(w/2),t,1,h,ink);
}
function wing(x,y,w,h,rows,cols,paint='#d2684f'){
  const l=x-w/2,t=y-h;
  box(l-2,t-1,w+4,h+2,ink);box(l,t,w,h,paint);
  for(let i=0;i<w*h/55;i++)box(l+ri(1,w-4),t+ri(1,h-2),3,1,'#752f322e');
  box(l,t,w,4,'#924636');box(l,t+4,w,2,cream);box(l,y-5,w,5,'#91504a');
  box(l,y-5,w,2,cream);box(l,t,2,h,cream);box(l+w-3,t,2,h,stone);
  let a=(w-6)/cols,b=(h-11)/rows;
  for(let i=0;i<cols;i++){
    for(let j=0;j<rows;j++)glass(l+3+i*a+a*.22,t+8+b*j,Math.floor(a*.6),Math.floor(b*.7));
    if(i)box(l+2+i*a,t+6,2,h-11,'#ee9069');
  }
}
function stairs(x,y,w,h){
  for(let i=0;i<h;i++){
    let a=w/2+Math.floor(i/3);
    box(x-a-2,y-h+i,2*a+4,1,'#7a6460');
    box(x-a,y-h+i,2*a,1,['#fff3d1','#d4c4b0','#ac9181'][i%3]);
  }
}
function building(type,x,y){
  const big=type==='admin',lib=type==='lib',w=big?236:lib?192:142,h=big?146:lib?108:92;
  block(x-w/2+4,y-h+14,w-8,h-15);shade(x,y-5,w*.53,14);
  place(sprite(w+24,h+18,(u,v)=>{
    if(big){
      wing(u,v-23,152,89,5,12);roof(u,v-141,168,29);
      box(u-25,v-108,50,82,ink);box(u-23,v-106,46,77,'#466474');
      for(let j=0;j<8;j++){
        box(u-22,v-104+j*10,44,3,'#7ba2a3');
        box(u-22,v-98+j*10,44,2,'#263947');
        for(let i=0;i<7;i++)box(u-19+i*6,v-106+j*10,1,10,'#303842');
      }
      for(let d of [-1,1]){
        wing(u+68*d,v-14,48,62,3,4);roof(u+68*d,v-91,58,15);
        wing(u+96*d,v-10,34,32,1,2);roof(u+96*d,v-57,44,15);
        for(let i=0;i<3;i++){
          let a=u+(30+i*10)*d;
          box(a-3,v-86,6,64,'#993e38');box(a-3,v-86,4,64,'#e87a54');box(a-3,v-86,1,64,'#ffb073');
          box(a-4,v-86,8,3,cream);box(a-4,v-25,8,4,stone);
        }
      }
      box(u-35,v-37,70,23,ink);
      for(let i=0;i<6;i++)glass(u-30+i*10,v-33,9,17);
      for(let d of [-29,-12,12,29]){box(u+d-2,v-37,5,24,'#a04835');box(u+d-2,v-36,2,22,'#fa8452');box(u+d-3,v-17,7,4,cream)}
      roof(u,v-52,78,14);stairs(u,v,64,13);
    }else if(lib){
      for(let d of [-1,1]){
        wing(u+60*d,v-12,66,64,4,5);
        box(u+60*d-35,v-87,70,13,ink);box(u+60*d-34,v-86,68,9,'#e7ccb2');box(u+60*d-34,v-77,68,3,cream);
      }
      wing(u,v-11,74,81,4,5);box(u-41,v-102,82,14,ink);box(u-40,v-101,80,12,cream);
      box(u-26,v-76,52,64,ink);
      for(let j=0;j<4;j++)for(let i=0;i<5;i++)glass(u-24+10*i,v-73+j*15,9,13);
      box(u-37,v-86,74,7,'#fcdfa8');
      for(let i of [-30,30])box(u+i-2,v-81,5,70,cream);
      stairs(u,v,76,11);
    }else{
      wing(u,v-10,126,44,2,10);roof(u,v-82,142,28);
      box(u-17,v-40,34,31,'#703a34');glass(u-11,v-32,22,22);
      for(let d of [-17,17])box(u+d-2,v-36,5,25,cream);
      roof(u,v-49,48,12);stairs(u,v,40,10);
    }
  }),x,y);
}
function hall(x,y){
  shade(x,y-4,73,15);block(x-64,y-80,128,79);
  place(sprite(154,110,(u,v)=>{
    oval(u,v-19,69,16,ink);oval(u,v-20,68,15,'#e4cdab');
    for(let i=-60;i<=60;i++){
      let d=Math.floor(Math.sqrt(3600-i*i)*.21);
      box(u+i,v-54+d,1,32,'#644342');box(u+i,v-22+d,1,4,'#a28a78');
    }
    for(let i=-54;i<=54;i+=18){
      let b=v-23+Math.floor(Math.sqrt(3600-i*i)*.21);
      oval(u+i,b-20,10,11,cream);oval(u+i,b-19,8,9,'#493a40');glass(u+i-7,b-19,15,18);
      box(u+i-10,b-18,3,21,'#f8deb2');box(u+i-11,b-2,5,4,'#b5967e');
    }
    oval(u,v-54,67,16,ink);oval(u,v-56,67,15,cream);oval(u,v-58,63,14,'#ae8971');
    for(let i=0;i<29;i++)oval(u,v-58-i,Math.round(62-i*1.56),Math.round(13-i*.31),i%5?'#fbe2b8':'#efd2a6');
    for(let i=-3;i<=3;i++)stroke(u+i*5,v-84,u+i*18,v-46-i*i*.6,'#cbac90',2);
    oval(u,v-87,19,6,ink);oval(u,v-89,17,5,'#cc8061');oval(u,v-91,12,3,'#ffedca');
    stairs(u,v,33,10);
  }),x,y);
}
// 浅色平屋顶和连续横窗用于教学区，区别于旧校舍。
function teaching(x,y){
  block(x-74,y-81,148,80);shade(x,y,80,10);
  place(sprite(174,100,(u,v)=>{
    wing(u,v-7,148,66,4,12,'#df9369');
    box(u-78,v-89,156,18,ink);box(u-76,v-88,152,14,'#d5b698');
    box(u-76,v-87,152,2,cream);box(u-76,v-76,152,5,cream);
    for(let i=0;i<4;i++)box(u-74,v-55+i*14,148,2,cream);
    for(let a of [-55,55]){box(u+a,v-70,5,62,stone);box(u+a,v-70,3,61,cream)}
    wing(u,v-7,36,77,4,2,'#a95144');
    box(u-21,v-92,42,11,ink);box(u-20,v-91,40,9,cream);
    box(u-24,v-26,48,6,ink);box(u-23,v-25,46,4,cream);stairs(u,v,40,7);
  }),x,y);
}
function pavilion(x,y){
  block(x-24,y-31,49,31);shade(x,y,35,8);
  place(sprite(78,73,(u,v)=>{
    oval(u,v-6,30,6,ink);oval(u,v-8,30,6,cream);
    for(let i of [-23,-13,13,23]){box(u+i-2,v-36,5,29,'#773635');box(u+i-2,v-36,3,27,'#eb6843')}
    box(u-25,v-35,50,6,'#973830');roof(u,v-54,68,17);roof(u,v-65,36,11);
    box(u-1,v-72,3,7,'#e8ab45');stairs(u,v,22,6);
  }),x,y);
}

