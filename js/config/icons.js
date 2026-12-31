// Пиксельные значки ачивок 12×12. Буква — цвет из COLORS, точка — пусто. Ключ — id ачивки.
const COLORS = {
  k: '#0b0818', w: '#ffffff', a: '#9aa0b5', y: '#ffd23f', o: '#ff9a3c', r: '#ff3b5c', p: '#ff7ac8',
  v: '#b36bff', b: '#31a8ff', c: '#9ff3ff', g: '#5ee05e', d: '#2f8f46', n: '#a0662f', s: '#ffcf9e',
};

const ICONS = {
  royal_cup: [ // кубок с камнем
    '............', '.yyyyyyyyyy.', 'y.ywyyyyyy.y', 'y.ywyrryyy.y', '.yywyrryyyy.', '...yyyyyy...',
    '....yyyy....', '.....yy.....', '.....yy.....', '...yyyyyy...', '..nnnnnnnn..', '............'],
  rapper: [ // микрофон
    '....aaaa....', '...awawaa...', '...aawawa...', '...awawaa...', '...aaaaaa...', '....yyyy....',
    '....kvvk....', '....vvvv....', '.....vv.....', '.....vv.....', '.....vv.....', '............'],
  sleeping_beauty: [ // месяц и Z
    '....yy.ccccc', '..yyy.....c.', '.yyy.....c..', '.yyy....c...', 'yyy.....cccc', 'yyy.........',
    'yyyy........', 'yyyyy.....y.', '.yyyyy..yyy.', '.yyyyyyyyy..', '..yyyyyyy...', '....yyy.....'],
  risen: [ // восход
    '............', '.....y......', '.y...y...y..', '..y.....y...', '....yyyy....', '...yooooy...',
    'yy.ooooooo.y', '..oorrrroo..', '..orrrrrro..', 'vvvvvvvvvvvv', '.vv.vvvv.vv.', '............'],
  night_watch: [ // сова
    '.n........n.', '.nn......nn.', '.nnnnnnnnnn.', 'nwwwnnnnwwwn', 'nwkwnnnnwkwn', 'nwwwnoonwwwn',
    'nnnnnoonnnnn', 'nnssssssssnn', '.nsnssssnsn.', '.nssnssnssn.', '..nnnnnnnn..', '...oo..oo...'],
  fountain: [ // фонтан
    '.....cc.....', '..c..cc..c..', '.c.c.cc.c.c.', 'c..ccbbcc..c', '.....bb.....', '...c.bb.c...',
    '.....bb.....', 'aaaabbbbaaaa', 'abbbbbbbbbba', '.abbbbbbbba.', '..aaaaaaaa..', '............'],
  sober: [ // стакан воды с нимбом
    '...yyyyyy...', '............', '..w......w..', '..w......w..', '..wccccccw..', '..wcbbbbcw..',
    '..wbbbwbbw..', '..wbbbbbbw..', '..wbbwbbbw..', '..wbbbbbbw..', '...wwwwww...', '............'],
  culture_minister: [ // два бокала «дзынь»
    '.....yy.....', 'y....yy....y', 'wwwww..wwwww', 'wyyyw..wyyyw', 'wyyyw..wyyyw', '.wyw....wyw.',
    '..w......w..', '..w......w..', '..w......w..', '.www....www.', '............', '............'],
  oscar: [ // статуэтка
    '.....yy.....', '....yyyy....', '.....yy.....', '...yyyyyy...', '...y.yy.y...', '....yyyy....',
    '.....yy.....', '.....yy.....', '....yyyy....', '...kkkkkk...', '..kkyyyykk..', '..kkkkkkkk..'],
  gibbon: [ // обезьяна
    '....nnnn....', '..nnnnnnnn..', '.nnnnnnnnnn.', 'snnssnnssnns', 'sssskssksssn', 'snsssssssnss',
    '.nsssssssn..', '.nsskkkkssn.', '..nskrrksn..', '..nnssssnn..', '....nnnn....', '............'],
  bottomless: [ // бочка
    '...nnnnnn...', '..nnonnonn..', '.aaaaaaaaaa.', '.nonnonnonn.', 'nnonnonnonnn', 'nnonnonnonnn',
    'nnonnonnonnn', '.nonnonnonn.', '.aaaaaaaaaa.', '..nnonnonn..', '...nnnnnn...', '............'],
  aux_king: [ // наушники с короной
    '...y.yy.y...', '...yyyyyy...', '...vvvvvv...', '..v......v..', '.v........v.', '.v........v.',
    'bbv......vbb', 'bbv......vbb', 'bbv......vbb', 'bb........bb', '............', '............'],
  table_dad: [ // усы и очки
    '............', '...ssssss...', '..ssssssss..', '..kkkssKKk..', '..kwksskwk..', '..ssssssss..',
    '..sssoosss..', 'nnnnnnnnnnnn', 'nnnnnssnnnnn', '.n.sssss.n..', '....ssss....', '............'],
  style_icon: [ // звёздные очки
    '............', '.....w......', '............', 'kkkkkkkkkkkk', 'kpppkkkkpppk', 'kpwpk..kpwpk',
    'kpppk..kpppk', '.kkk....kkk.', '............', '...y....y...', '..yyy.......', '...y........'],
  best_butt: [ // персик
    '......dd....', '.....ngg....', '.....n......', '..ooonoooo..', '.oooopooooo.', 'ooooopoooooo',
    'oooooopooooo', 'oooooopooooo', '.oooopooooo.', '.pooopoooop.', '..pppppppp..', '............'],
  lyalya: [ // бантик
    '............', '............', 'pp........pp', 'pppp....pppp', 'ppwppyyppppp', 'pppppyypppwp',
    'pppp.yy.pppp', 'pp..pppp..pp', '...pp..pp...', '..pp....pp..', '..p......p..', '............'],
  santa: [ // колпак
    '............', '......rrr...', '....rrrrrr..', '...rrrrrrrr.', '...rrwrr.rrr', '..rrrrrr..ww',
    '..rrrrrrr.ww', '.rrrrrrrr...', '.wwwwwwwwww.', 'wwwwwwwwwwww', '.wwwwwwwwww.', '............'],
  snegurochka: [ // снежинка
    '.....cc.....', '..c..cc..c..', '...c.cc.c...', '.c..cccc..c.', '..c..ww..c..', 'ccccwwwwcccc',
    'ccccwwwwcccc', '..c..ww..c..', '.c..cccc..c.', '...c.cc.c...', '..c..cc..c..', '.....cc.....'],
  tree: [ // ёлка
    '.....yy.....', '.....yy.....', '....dggd....', '...dgrggd...', '....ggbg....', '...ggggyg...',
    '..dgbggggd..', '...gggrgg...', '..ggygggbg..', '.dggggggggd.', '.....nn.....', '.....nn.....'],
  grinch: [ // зелёная рожица
    '.....gg.....', '....gg......', '...gggggg...', '..gggggggg..', '.gddggggddg.', '.gyyddddyyg.',
    '.gykyggykyg.', '.ggggddgggg.', '.gdggggggdg.', '..gdddddddg.', '...gggggg...', '............'],
  overstimulated: [ // молния
    '.......yyy..', '......yyy...', '.r...yyy..r.', '....yyy.....', '...yyyyyy...', '.r.yyyyyy.r.',
    '.....yyy....', '....yyy.....', '.r..yy....r.', '...yy.......', '...y........', '............'],
  lost: [ // знак вопроса
    '...vvvvvv...', '..vvvvvvvv..', '..vv....vv..', '..vv....vv..', '........vv..', '......vvv...',
    '.....vv.....', '.....vv.....', '............', '.....vv.....', '.....vv.....', '............'],
  musya: [ // кошка
    '.o........o.', '.oo......oo.', '.opo....opo.', '.oooooooooo.', 'oooooooooooo', 'ooggooooggoo',
    'oogkooookgoo', 'oooooppooooo', 'a.wwwkkwww.a', '.awwwwwwwwa.', '...wwwwww...', '............'],
  unusual: [ // зайка
    '..ww....ww..', '..wpw..wpw..', '..wpw..wpw..', '..wpw..wpw..', '...wwwwww...', '..wwwwwwww..',
    '..wkwwwwkw..', '..wwwppwww..', '..pwwwwwwp..', '...wwvvww...', '....vvvv....', '............'],
};

/** значок ачивки как inline SVG; цвет пикселя берётся из COLORS */
export function achIcon(id) {
  const rects = (ICONS[id] || []).flatMap((row, y) => [...row.toLowerCase()].map((ch, x) =>
    COLORS[ch] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${COLORS[ch]}"/>` : ''));
  return `<svg class="ach" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${rects.join('')}</svg>`;
}
