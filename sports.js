// 场地局部坐标以米为单位，x 沿包围盒长边。所有纹理都由地块自身决定。
const { drawSports, drawField } = (() => {
  const white = '#fff6d8', tau = 2 * Math.PI;

  // 先沿原始地块裁切，之后旋转局部坐标系。避免斜放的球场或不规则农田越界。
  function onSite(g, f, paint) {
    const [cx, cy, w, h, angle] = f.rect;
    if (!(w > 0 && h > 0) || f.p.length < 3) return;
    g.save();
    g.beginPath();
    for (const [x, y] of f.p) g.lineTo(x, y);
    g.closePath();
    g.clip();
    g.translate(cx, cy);
    g.rotate(angle);
    paint(w, h, f);
    g.restore();
  }

  function fill(g, color, x, y, w, h) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }

  function line(g, x1, y1, x2, y2) {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  }

  function arc(g, x, y, r, a = 0, b = tau) {
    g.beginPath();
    g.arc(x, y, r, a, b);
    g.stroke();
  }

  function track(g, w, h) {
    const r = h / 2, d = (w - h) / 2;
    function lap(radius) {
      g.beginPath();
      g.arc(d, 0, radius, -Math.PI/2, Math.PI/2);
      g.arc(-d, 0, radius, Math.PI/2, 1.5*Math.PI);
      g.closePath();
    }
    // OSM 有两块运动场同时标出内圈和外圈，内圈只补草坪。
    lap(r);
    g.fillStyle = '#72b76c';
    g.fill();
    if (w > 145 && w < 156 && h < 70) return;
    const count = h < 55 ? 5 : 8;
    const lane = Math.min(1.22, h * .015);
    const base = r - lane * count;
    g.lineWidth = lane + .04;
    for (let i = 0; i < count; i++) {
      lap(base + (i + .5) * lane);
      g.strokeStyle = i % 2 ? '#cc634c' : '#d86b50';
      g.stroke();
    }
    g.strokeStyle = '#f9d7ac';
    for (let i = 0; i <= count; i++) {
      lap(base + i * lane);
      g.lineWidth = (i === 0 || i === count) ? .32 : .16;
      g.stroke();
    }
    for (const sign of [-1, 1]) {
      g.strokeStyle = white;
      g.lineWidth = .36;
      line(g, sign*d, sign*base, sign*d, sign*r);
      for (let i = 0; i < count; i++) {
        const y = sign * (base + lane*i);
        const x = sign * (-d + i*3.6);
        line(g, x, y, x, y+sign*lane);
        fill(g, '#fff2b0', sign*(d-2), y+sign*.34, .7, sign*lane*.36);
      }
    }
  }

  // 足球场的白线在标准 105×68 米网格上画，再按实测长宽等比例映射各轴。
  function soccer(g, w, h) {
    g.scale(w/112, h/71);
    for (let i = 0; i < 14; ++i)
      fill(g, i%2 ? '#65b369' : '#71be72', -56+i*8, -35.5, 8.06, 71);
    g.strokeStyle = white;
    g.lineWidth = Math.max(.32, 18/w);
    g.strokeRect(-52.5, -34, 105, 68);
    line(g, 0, -34, 0, 34);
    arc(g, 0, 0, 9.15);
    fill(g, white, -.48, -.48, .96, .96);
    for (const sign of [-1, 1]) {
      g.save();
      g.scale(sign, 1);
      g.strokeRect(-52.5, -20.16, 16.5, 40.32);
      g.strokeRect(-52.5, -9.16, 5.5, 18.32);
      arc(g, -41.5, 0, 9.15, -.926, .926);
      fill(g, white, -42, -.5, 1, 1);
      arc(g, -52.5, -34, 1.2, 0, Math.PI/2);
      arc(g, -52.5, 34, 1.2, -Math.PI/2, 0);
      fill(g, '#357766', -55.6, -3.45, 3.1, 7.8);
      g.lineWidth = .22;
      for (let i = -3; i <= 3; ++i) line(g, -55, i, -52.5, i);
      g.lineWidth = .55;
      g.strokeRect(-55, -3.66, 2.5, 7.32);
      g.restore();
    }
  }

  function pool(g, w, h) {
    const lanes = Math.max(2, Math.round(h/2.6));
    const step = h/lanes;
    fill(g, '#50bfca', -w/2, -h/2, w, h);
    for (let i = 0; i < lanes; ++i) {
      const y = -h/2 + step * (i+.5);
      fill(g, '#25889f', -w/2+1.8, y-.12, w-3.6, .24);
      for (const s of [-1,1]) {
        fill(g, '#25889f', s*(w/2-1.8), y-.54, .28, 1.08);
        fill(g, '#def4e4', s*(w/2-.74), y-.4, s*.65, .8);
      }
      for (let j = 0; j < w; j += 2.4) {
        const x = j-w/2;
        fill(g, j<4 || j>w-5 ? '#fa6949' : '#ffe587', x, y-step/2, 1.2, .27);
        fill(g, '#e6faf2', x+1.2, y-step/2, 1.2, .27);
        if ((i+Math.floor(j))%4 === 0) fill(g, '#8adcd8', x, y+.48, 1, .25);
      }
    }
  }

  function court(g, w, h, sport) {
    const basket = sport === 'basketball', tennis = sport === 'tennis';
    const badminton = sport === 'badminton';
    // 有些轮廓是数片相连球场的整个围栏，按常用比赛尺寸估算排布。
    const [length, breadth] = basket ? [28,15] : tennis ? [24,11] : badminton ? [13.4,6.1] : [18,9];
    const cols = Math.max(1, Math.round(w/(length+3)));
    const rows = Math.max(1, Math.round(h/(breadth+2)));
    const dx = w/cols, dy = h/rows;
    fill(g, basket ? '#47988a' : '#418f78', -w/2, -h/2, w, h);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      g.save();
      g.translate(-w/2 + dx*(i+.5), -h/2 + dy*(j+.5));
      g.scale(Math.min(dx*.91, length)/28, Math.min(dy*.91, breadth)/15);
      g.strokeStyle = white;
      g.lineWidth = badminton ? .44 : .25;
      fill(g, basket ? '#ce7654' : tennis ? '#458fae' : '#6aaf93', -14, -7.5, 28, 15);
      g.strokeRect(-14, -7.5, 28, 15);
      line(g, 0,-7.5, 0,7.5);
      if (basket) {
        arc(g, 0, 0, 1.8);
        for (const sign of [-1,1]) {
          g.save();
          g.scale(sign, 1);
          fill(g, '#69a89a', -14, -2.45, 5.8, 4.9);
          g.strokeRect(-14, -2.45, 5.8, 4.9);
          arc(g, -8.2, 0, 1.8);
          arc(g, -12.4, 0, 6.75, -1.36, 1.36);
          for (const s of [-1,1]) line(g, -14, s*6.6, -11, s*6.6);
          fill(g, '#653d39', -14, -.25, 1.4, .5);
          fill(g, white, -13, -1.1, .44, 2.2);
          g.strokeStyle = '#a3372b';
          g.lineWidth = .32;
          arc(g, -12.05, 0, .48);
          g.restore();
        }
      } else {
        const limit = tennis ? 7.5 : badminton ? 4.2 : 4.67;
        if (tennis || badminton) {
          g.strokeRect(-14, -5.65, 28, 11.3);
          if (tennis) line(g, -limit, 0, limit, 0);
          else for (const s of [-1,1]) line(g, s*limit, 0, s*14, 0);
        }
        for (const s of [-1,1]) line(g, s*limit, -7.5, s*limit, 7.5);
        fill(g, '#275969', -.42, -8.1, .84, 16.2);
        fill(g, white, -.34, -8.1, .32, 16.2);
      }
      g.restore();
    }
  }

  function drawSports(g, f) {
    onSite(g, f, (w, h, {kind}) => {
      const sport = f.sport || '';
      if (kind === 'track' || sport.includes('running')) track(g, w, h);
      else if (kind === 'swimming_pool') pool(g, w, h);
      else if (sport.includes('soccer')) soccer(g, w, h);
      else if (['basketball', 'tennis', 'badminton', 'volleyball'].includes(sport)) court(g,w,h,sport);
      else {
        const color = sport === 'athletics' ? '#cb7454' : sport === 'swimming' ? '#d5cfb7' : '#acbf93';
        g.fillStyle = color;
        g.fill();
        g.strokeStyle = '#718a77';
        g.lineWidth = .72;
        g.stroke();
      }
    });
  }

  // 大块苗圃包含数千株作物。每种地类仅生成一幅可无缝平铺的 4 像素/米纹理。
  const textures = new Map();
  function fieldTexture(orchard) {
    if (textures.has(orchard)) return textures.get(orchard);
    const tile = document.createElement('canvas');
    tile.width = 640;
    tile.height = 384;
    const g = tile.getContext('2d');
    let seed = orchard ? 277 : 311;
    const rand = n => Math.floor(((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0)/4294967296)*n);
    const box = (color,x,y,w,h) => fill(g,color,x,y,w,h);
    const crops = [
      ['#736739','#60823d','#92b349','#c2d86b'],
      ['#805e35','#999b38','#cebc4b','#f1dc77'],
      ['#706238','#528442','#80b74d','#b7da67'],
      ['#89593a','#a17944','#b9955a','#dcb975']
    ];
    const trees = [
      ['#315f43','#448044','#73a842','#b8d957'],
      ['#2f6746','#42894b','#70b550','#b0d76a'],
      ['#536738','#718d39','#a5bc4b','#dbde71']
    ];
    box('#baa070',0,0,640,384);
    for (let j = 0; j < 4; ++j) for (let i = 0; i < 4; ++i) {
      const x = 160*i, y = 96*j;
      const kind = rand(9)%4;
      const [earth, base, leaf, light] = crops[kind];
      box('#918053',x+1,y+1,155,91);
      box(orchard ? '#9bb961' : earth,x+3,y+3,154,90);
      if (orchard) {
        const palette = trees[rand(3)];
        const radius = 6 + rand(4);
        for (let b = 0; b < 4; b++) for (let a = 0; a < 7; a++) {
          const u = x+14+a*22+rand(3)-1, v = y+14+b*22+rand(3)-1;
          const r = radius-rand(2), [edge, mid, bright, shine] = palette;
          box('#769845',u-r+2,v-r+6,r*2,r*2-3);
          box('#634230',u-1,v,3,r+2);
          box(edge,u-r,v-r+3,2*r,2*r-5);
          box(edge,u-r+3,v-r,2*r-6,2*r);
          box(mid,u-r+1,v-r+3,2*r-2,2*r-7);
          box(mid,u-r+3,v-r+1,2*r-6,2*r-3);
          box(bright,u-r+2,v-r+3,r+1,r-1);
          box(bright,u-r+4,v-r+1,r-2,r);
          box(shine,u-r+3,v-r+3,3,2);
          box(shine,u+1,v-2,2,2);
          if (rand(4) === 1) box('#ffab44',u-3,v+1,2,2);
        }
      } else {
        for (let b = 0; b < 10; b++) {
          const v = y+3+9*b;
          box(base,x+4,v,152,7);
          box(leaf,x+4,v+1,152,3);
          for (let a = 0; a < 19; a++) {
            const u = x+5+8*a+rand(2);
            box(leaf,u,v+2,5,3+rand(3));
            box(light,u+rand(3),v+1,2+rand(3),2);
            if (kind !== 3) box(base,u+3,v+2,2,2);
          }
        }
      }
      box('#ddc18a',x+157,y,2,96);
      box('#ddc18a',x,y+93,160,2);
    }
    // 每两块田留一条灌溉沟，水面上散落短小反光，交叉路口架小木板。
    for (let y = 0; y < 384; y+=192) {
      box('#886a42',0,y,640,7);
      box('#468988',0,y+1,640,5);
      box('#67b6b0',0,y+2,640,3);
      for (let k=0;k<50;k++) box('#a0dfc4',rand(640),y+2+rand(3),2+rand(6),1);
      for (let x = 160; x < 640; x+=320) {
        box('#754931',x-6,y,12,9);
        for (let k = 0;k<3;k++) box('#deb177',x-5+4*k,y,3,8);
      }
    }
    textures.set(orchard,tile);
    return tile;
  }

  function drawField(g, f) {
    onSite(g, f, (w,h) => {
      g.scale(.25,.25);
      const texture = fieldTexture(f.kind === 'orchard');
      g.imageSmoothingEnabled = false;
      fill(g, g.createPattern(texture,'repeat'), -2*w,-2*h,4*w,4*h);
      g.strokeStyle = '#717f48';
      g.lineWidth = 8;
      g.stroke();
      g.strokeStyle = '#d9bc82';
      g.lineWidth = 5;
      g.stroke();
    });
  }

  return {drawSports, drawField};
})();
