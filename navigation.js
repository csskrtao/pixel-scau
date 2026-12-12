// 以 1 米为网格做加权 A*。路径从终点反向保存，供 move() 逐步取出。
function navigate(x,y){
  route=[];target=null;
  if(!free(x,y)){say('这里走不到，请点旁边的路面');return false}
  const sx=Math.round(player.x),sy=Math.round(player.y);
  const tx=Math.round(x),ty=Math.round(y);
  const start=sy*W+sx,end=ty*W+tx;
  if(start===end)return true;

  // 只为本次到访的 64×64 米区块分配状态，不保留全校的距离、父结点大数组。
  // 高位为累计代价，低三位存进入方向，第 4 位表示已出队。
  const columns=Math.ceil(W/64),tiles=[];
  const offset=(u,v)=>((v&63)<<6)+(u&63);
  function tile(u,v){
    const index=(v>>6)*columns+(u>>6);
    return tiles[index]||(tiles[index]=new Uint32Array(4096));
  }
  const dx=[1,0,-1,0,1,-1,-1,1],dy=[0,1,0,-1,1,1,-1,-1];
  const delta=dx.map((v,i)=>v+dy[i]*W);
  // 优先级为整数，按分数分桶。估价略偏向终点，跨区点击时减少无关搜索。
  const bins=[];
  let first=Infinity,waiting=0;
  function offer(u,v,cost){
    const a=Math.abs(tx-u),b=Math.abs(ty-v);
    const priority=cost+16*Math.max(a,b)+6*Math.min(a,b);
    (bins[priority]||(bins[priority]=[])).push(v*W+u);
    first=Math.min(first,priority);waiting++;
  }
  tile(sx,sy)[offset(sx,sy)]=16;
  offer(sx,sy,1);
  while(waiting){
    while(!bins[first]?.length)first++;
    const p=bins[first].pop();waiting--;
    const u=p%W,v=Math.floor(p/W),block=tile(u,v),i=offset(u,v);
    const state=block[i];
    if(state&8)continue;
    if(p===end){
      for(let q=end;q!==start;){
        const a=q%W,b=Math.floor(q/W);
        route.push([a,b]);
        q-=delta[tile(a,b)[offset(a,b)]&7];
      }
      // 手动控制后起点可能位于网格边缘，先回到当前格中心再走首条边。
      if(sx!==player.x||sy!==player.y)route.push([sx,sy]);
      target=route[0];return true;
    }
    block[i]=state|8;
    for(let d=0;d<8;d++){
      // 碰撞图最外圈已封闭，直接按一维下标读取相邻格，无需重复取整。
      const step=walkCost[p+delta[d]];
      if(step<=1)continue;
      const a=u+dx[d],b=v+dy[d];
      const next=tile(a,b),j=offset(a,b),seen=next[j];
      if(seen&8)continue;
      // 斜走时要求两个侧向格都畅通，禁止从湖岸和墙角之间挤过去。
      if(d>=4&&(walkCost[p+dx[d]]<=1||walkCost[p+dy[d]*W]<=1))continue;
      const turn=p===start||(state&7)===d?0:2;
      const cost=(state>>>4)+(d<4?step:Math.round(step*1.414))+turn;
      if(seen&&cost>=(seen>>>4))continue;
      next[j]=(cost<<4)|d;offer(a,b,cost);
    }
  }
  say('未找到连通步道，可以通过地标传送');
  return false;
}
