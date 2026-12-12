// 华农校园散步者。用小尺寸像素蒙版拼出发型、五官和衣物，脚底是定位锚点。
(() => {
  'use strict';

  // 发型、发色、上衣、下装、肤色、背包。0 号固定留给戴橙帽的玩家。
  const looks = [
    ['cap', 0, 0, 0, 0, 0], ['bob', 1, 2, 1, 0, 1],
    ['crop', 0, 3, 2, 1, 2], ['bun', 2, 1, 0, 0, 3],
    ['spec', 0, 0, 1, 1, 4], ['tail', 0, 4, 2, 0, 1],
    ['curl', 3, 6, 0, 2, 3], ['cap', 1, 5, 1, 1, 4],
    ['bob', 0, 0, 3, 1, 0], ['tail', 2, 3, 1, 0, 3],
    ['bun', 0, 6, 2, 1, 1], ['crop', 2, 1, 0, 0, 4],
    ['spec', 1, 5, 2, 0, 2], ['curl', 0, 2, 1, 1, 0],
    ['cap', 0, 0, 0, 2, 1], ['bob', 3, 5, 0, 0, 3],
    ['crop', 0, 4, 1, 2, 2]
  ];
  // 每种材质给出亮部、固有色和阴影色，便于替换整套配色。
  const hair = ['66566a 40364b 322b40', 'ac6951 7e493d 57343a',
    'd6986a a76142 713e39', '886878 573f58 3d3045'];
  const skin = ['ffe6bb ffca91 e68a68', 'ffd69d eead75 c47655', 'f1b379 ce895d 99534b'];
  const cloth = ['fffef0 ebeee4 a1bac5', 'ffe084 f6b840 d97832',
    'ffafbb f27483 bc4969', '96e9dd 4fc2b2 347a87', 'b6d9ff 679aea 4061a2',
    'cbb4fb a381d8 705794', '73849e 495775 343756'];
  const pants = ['5276ac 334e82', '404860 2d2e45', 'dcab7b a47557', '718ab6 49597d'];
  const bags = ['ff7350 e94232 a32432', 'ffdc87 e79b49 995242',
    '9bbcf4 537fc8 384983', 'cdd7aa 91ae7b 527663', '908590 5e5668 413a54'];

  const front = [
    '....######....',
    '..##hhhhhH##..',
    '.#hHHhhhhhhh#.',
    '.#hhhhhhhhhhd#',
    '#hhhdhhhdhhdd#',
    '#hhdthhdtthdd#',
    '#hdssdtssssdh#',
    '#hdsksssskshd#',
    '.#tsksssskst#.',
    '..#rssssssr#..',
    '...#tsssst#...',
    '....######....'
  ];
  const profile = [
    '....######....',
    '..##hhhhhh##..',
    '.#hHHhhhhhhh#.',
    '.#hhhhhhhhhh#.',
    '#hhhhhhhdhhdd#',
    '#hhhhhhhdthdd#',
    '#dhhddhdsstd#.',
    '.#ddtsdsssk#..',
    '.#dddttssskS#.',
    '..#ddsrssss#..',
    '...##tssst#...',
    '....######....'
  ];
  const back = [
    '....######....',
    '..##hhhhhh##..',
    '.#hhHHhhhhhh#.',
    '.#hhhhhhhHHh#.',
    '#hhHhhhhhhhhh#',
    '#hhhhhhhhhhhd#',
    '#dhhhhhhhhhdd#',
    '#ddhhhhhhhdhd#',
    '.#dhddhhddd#..',
    '..#ddddddd#...',
    '...##d##d#....',
    '....######....'
  ];
  const caps = [
    ['....######....','..##AAAAaa##..','.#AAaaaaSSaa#.','.#AaaaaaSSaa#.','#aaaaaaaBBBBB#','#BBB####aaaaa#','....#BBBBBBBB#'],
    ['....######....','..##AAAAaa##..','.#AAaaaaaSaa#.','.#AaaaaaSSSa#.','#aaaaaBBBBBBBB#','#BBBBB#aaaaaaa#','.......#######'],
    ['....######....','..##AAAAaa##..','.#AAaaaaaaaa#.','.#Aaaaaaaaaa#.','#aaaaBddBaaaa#','#BBBBaaaaBBBB#','......dd......']
  ];
  const cache = new Map();
  const colors = tuple => tuple.split(' ').map(v => '#' + v);

  // 首次遇到某套造型才绘制，后面的每一帧只需贴一张 20×26 的小图。
  function make(style, dir, step) {
    const tile = document.createElement('canvas');
    tile.width = 20;
    tile.height = 26;
    const g = tile.getContext('2d');
    const [cut, h, c, p, s, b] = looks[style];
    const [H, base, d] = colors(hair[h]);
    const [S, face, t] = colors(skin[s]);
    const [L, shirt, shade] = colors(cloth[c]);
    const [leg, knee] = colors(pants[p]);
    const [zip, bag, pocket] = colors(bags[b]);
    const [A, a, B] = colors(cloth[style === 0 ? 1 : style === 7 ? 3 : 2]);
    const ink = '#28263c';
    const pal = { '#':ink, H, h:base, d, S, s:face, t, k:'#342239', r:'#ed846b', A, a, B };
    const side = dir === 'left' || dir === 'right';
    const rear = dir === 'up';
    const lift = step ? -1 : 0;
    if (dir === 'left') { g.translate(20, 0); g.scale(-1, 1); }
    g.translate(10, 24);
    function rect(x, y, w, height, color) {
      g.fillStyle = color;
      g.fillRect(x, y, w, height);
    }
    function mask(rows, x, y) {
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; ++i) {
          if (row[i] !== '.') rect(i+x, j+y, 1, 1, pal[row[i]]);
        }
      });
    }
    rect(-6, -1, 12, 2, '#28304840');
    rect(-4, -2, 8, 1, '#28304840');
    rect(-4, 1, 8, 1, '#28304840');

    // 双腿分别摆动，侧面通过前后错位表现步幅。
    for (const sign of [-1, 1]) {
      const x = side ? -2 + sign * (step * 3 || 1) : sign * 2 - 2;
      const y = step * sign < 0 ? -2 : 0;
      rect(x, -6, 4, 6+y, ink);
      rect(x+1, -5, 2, 3+y, sign === -1 ? leg : knee);
      rect(x, y-2, side ? 5 : 4, 2, ink);
      rect(x+1, y-2, side ? 3 : 2, 1, rear ? shade : '#fff5dd');
    }
    g.translate(0, lift);
    rect(-4, -12, 8, 8, ink);
    rect(-3, -10, 6, 5, shade);
    rect(-3, -9, 5, 3, shirt);
    rect(-2, -9, 3, 2, L);
    function arm(x, y) {
      rect(x, y, 3, 5, ink);
      rect(x, y+1, 3, 2, shade);
      rect(x, y+1, 2, 1, shirt);
      rect(x+1, y+3, 1, 2, face);
      rect(x+1, y+5, 1, 1, ink);
    }
    if (!side) {
      for (const sign of [-1, 1]) {
        arm(sign < 0 ? -6 : 3, -10 + sign*step);
        rect(sign < 0 ? -4 : 2, -11, 2, 4, pocket);
        rect(sign < 0 ? -3 : 2, -10, 1, 3, bag);
      }
    }
    if (rear || side) {
      const x = side ? -7 : -4, w = side ? 5 : 8;
      rect(x, -11, w, 7, ink);
      rect(x+1, -10, w-2, 5, pocket);
      rect(x+1, -10, w-2, 3, bag);
      rect(x+1, -8, w-3, 1, zip);
      rect(x+1, -6, w-3, 1, bag);
    }
    if (side) arm(-1-step*2, -10);

    // 头发后层与刘海分开画，便于改变发长，同时避免遮住眼睛。
    if (cut === 'tail') {
      const x = side ? -9 : rear ? -2 : -7;
      rect(x, -18, 5, 10, ink);
      rect(x+1, -17, 3, 8, base);
      rect(x+1, -16, 1, 4, H);
    }
    if (cut === 'bob') {
      rect(-6, -16, 12, 7, ink);
      rect(-5, -15, 10, 5, d);
    }
    if (cut === 'bun') {
      const x = side ? -7 : -3;
      rect(x+1, -24, 4, 6, ink);
      rect(x, -23, 6, 4, ink);
      rect(x+1, -23, 4, 4, base);
      rect(x+2, -23, 2, 1, H);
    }
    mask(side ? profile : rear ? back : front, -7, -22);
    if (cut === 'cap') mask(caps[side ? 0 : rear ? 2 : 1], -7, -22);
    if (cut === 'spec' && !rear) {
      rect(-4, -15, 9, 1, ink);
      for (const x of side ? [2] : [-5, 1]) {
        rect(x, -16, 4, 4, ink);
        rect(x+1, -15, 2, 2, '#b3d7de');
        rect(x+1, -15, 1, 1, '#f4fffa');
      }
    }
    if (cut === 'curl') {
      for (const x of [-6, -3, 0, 3]) {
        const y = Math.abs(x+1) < 4 ? -23 : -21;
        rect(x, y, 4, 4, ink);
        rect(x+1, y+1, 3, 4, base);
        rect(x+1, y+1, 2, 1, H);
      }
    }
    if (cut === 'tail' && (rear || side)) {
      const x = side ? -8 : -2;
      rect(x, -17, 4, 2, bag);
      rect(x, -15, 4, 5, d);
      rect(x+1, -15, 2, 4, base);
    }
    return tile;
  }

  window.drawWalker = function drawWalker(ctx, x, y, dir = 'down', phase = 0, style = 0) {
    const step = Math.round(Math.sin(phase));
    style = Math.abs(style | 0) % looks.length;
    const key = style + dir + step;
    if (!cache.has(key)) cache.set(key, make(style, dir, step));
    ctx.drawImage(cache.get(key), Math.round(x)-10, Math.round(y)-24);
  };
})();
