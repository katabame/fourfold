// ブラウザで tests/index.html を開くと実行する。ゲームの画面部品は ../index.html から読み込む
const page = new DOMParser().parseFromString(await (await fetch('../index.html')).text(), 'text/html');
const stage = page.querySelector('.stage');
const sheet = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '../css/style.css' });
document.head.append(sheet);
document.body.append(page.getElementById('sky'), page.getElementById('sparks'), stage);

const { $, store } = await import('../js/util.js');
const { W } = await import('../js/rules.js');
const { valid } = await import('../js/seed.js');
const { settings } = await import('../js/settings.js');
const game = await import('../js/game.js');
const { localize } = await import('../js/i18n.js');
const { render } = await import('../js/ui.js');
const { mini: mini_ } = await import('../js/draw.js');
const { FX, MAX, fxFrame, toggleEffects } = await import('../js/fx.js');
const share = await import('../js/share.js');
await import('../js/input.js');
const { fresh, begin, spawn, lock, tick, press, lift, pause, setStart, setRule, go, addScore, clearSeedError } = game;
game.load();
localize();
render();

const out = [], ok = (n, v, x = '') => out.push((v ? 'PASS ' : 'FAIL ') + n + ' ' + x);
const T = n => { while (n--) tick(); };
// ゲームの状態は game.js が持つので、常に最新の値を見る
const S = new Proxy({}, { get: (_, k) => game.S[k], set: (_, k, v) => (game.S[k] = v, true) });
const set = (t, r, x, y) => { S.piece = { t, r, x, y }; S.fall = S.soft = S.repeat = S.hover = 0; };
try{settings.muted=true;begin();
T(96);ok('初回静止96',S.piece.y===0);T(1);ok('その後落下',S.piece.y===1);
S.board.fill(0);set(0,0,5,5);press('left');T(1);ok('1押し1マス',S.piece.x===4);T(15);ok('15F不動',S.piece.x===4);T(1);ok('16Fで連続',S.piece.x===3);T(5);ok('5F不動',S.piece.x===3);T(1);ok('6F毎',S.piece.x===2);T(12);ok('壁で溜め満タン',game.das===16,game.das);
S.piece=null;S.wait=10;lift('left');press('right');T(9);ok('待ち中は溜め保持',game.das===16,game.das);T(1);ok('出現',!!S.piece);set(0,0,5,5);T(1);ok('溜め引き継ぎ',S.piece.x===6);lift('right');
set(0,0,5,5);press('down');T(1);T(2);ok('速い落下1段目',S.piece.y===6,S.piece.y);T(2);ok('2F毎',S.piece.y===7);press('left');T(1);ok('下中は横移動不可',S.piece.x===5);lift('left');lift('down');T(1);
S.board.fill(0);S.score=0;set(6,0,5,15);press('down');let n=0;while(S.piece&&n++<99)tick();ok('落下点4',S.score===4,S.score);ok('最下段待ち10',S.wait===10);lift('down');T(10);
ok('固定後は押し直し',S.piece&&!S.repeat);
for(const [sc,soft,p] of [[0,5,4],[40,5,4],[0,12,11],[99,2,1],[9,10,3],[95,10,5],[1234509,10,3]])ok(`ソフトドロップ点はNES版の計算 下2桁${sc%100} ${soft-1}段→${p}点`,game.softPoints(soft,sc)===p,game.softPoints(soft,sc));
for(const [r,y,w] of [[0,17,12],[2,19,10],[0,18,10],[0,14,12],[0,13,14]]){S.board.fill(0);set(0,r,5,y);lock();ok(`待ちは回転の中心の段で決まる T向き${r} 中心${y}段目→${w}F`,S.wait===w,S.wait);}S.piece=null;S.wait=0;T(1);
S.board.fill(0);for(let y=16;y<20;y++)for(let x=0;x<9;x++)S.board[y*W+x]=2;S.board[150]=3;S.score=0;S.lines=8;S.goal=10;S.level=0;set(6,1,9,18);lock();n=0;while(S.clearing.length&&n++<99)tick();ok('消去17-20F',n>=17&&n<=20,n);ok('消去後レベルで2400',S.score===2400&&S.level===1&&S.lines===12,S.score);ok('段が落ちる',S.board[190]===3&&S.board.filter(Boolean).length===1);
for(const [s,g] of [[0,10],[5,60],[9,100],[12,100],[16,110],[18,130],[19,140]])ok('初回昇格'+s,fresh(s).goal===g);
S.score=999990;addScore(50);ok('カンスト',S.score===999999);
set(0,0,5,5);const b=S.piece.y;dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));T(1);ok('Space無効',S.piece.y===b);
for(let t=0;t<7;t++){set(t,0,5,8);press('cw');T(1);const m=S.piece.r;press('ccw');T(1);ok('回転'+t,S.piece.r===0&&(t===3||m===1))}
pause();const y=S.piece.y;T(200);ok('一時停止',S.piece.y===y&&S.mode==='pause');pause();
{const lv=S.level,sc=S.score,st=S.start;S.score=1234;pause();setStart(5);ok('一時停止中のレベル選択はプレイに影響しない',S.mode==='pause'&&S.start===st+5&&S.level===lv&&S.score===1234&&!$('step').hidden);$('again').click();ok('最初からで選んだレベルで開始',S.mode==='play'&&S.level===st+5&&S.score===0,S.level);}
ok('プレイ中は共有ボタンなし',$('share').hidden);
{const us=e=>{const c=getComputedStyle(e);return c.userSelect||c.webkitUserSelect};ok('画面の文字は選択できない',us(document.querySelector('.machine'))==='none'&&us($('score'))==='none',us($('score')));ok('シード欄と今回のシードは選択できる',us($('seed'))!=='none'&&us($('used'))!=='none',us($('seed'))+'/'+us($('used')));
getSelection().selectAllChildren($('score'));$('pad').firstElementChild.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:1}));lift('left');ok('操作ボタンで選択が外れる',getSelection().isCollapsed||!getSelection().rangeCount);}
{const ss=n=>n.dispatchEvent(new Event('selectstart',{bubbles:true,cancelable:true}));ok('画面の文字では選択が始まらない',!ss($('score').firstChild||$('score'))&&!ss(document.querySelector('.pad button')));ok('今回のシードは選択を始められる',ss($('used')));
ok('ページ全体の文字が選択できない',getComputedStyle(document.body).webkitUserSelect==='none'&&getComputedStyle(document.querySelector('h1')).webkitUserSelect==='none',getComputedStyle(document.body).webkitUserSelect);
getSelection().selectAllChildren(document.querySelector('h1'));await new Promise(r=>setTimeout(r,50));ok('選ばれた文字はすぐ外れる',getSelection().isCollapsed||!getSelection().rangeCount);}
S.level=29;n=0;while(S.mode==='play'&&n++<90000)tick();ok('幕',S.mode==='curtain');T(80);ok('ゲームオーバー',S.mode==='over');
{ok('ゲームオーバーで共有ボタン',!$('share').hidden);const b=await share.prepare().blob;const v=new DataView(await b.arrayBuffer());const iw=v.getUint32(16),ih=v.getUint32(20);ok('結果画像は1200×675のPNG',b.type==='image/png'&&iw===1200&&ih===675,iw+'x'+ih);
{const px=()=>[...share.paint().getContext('2d').getImageData(1130,200,1,1).data].slice(0,3).join();const sc=S.score,before=px();S.score=999999;const after=px(),mm=share.message();S.score=sc;ok('MAXOUTで投稿文にも入る',mm.includes('MAXOUT')&&!share.message().includes('MAXOUT'),mm);ok('MAXOUTで札が出る',after==='255,216,74'&&before!==after,before+' → '+after);}ok('最長I待ちを記録',S.longest>=S.drought&&S.longest>0,S.longest+'/'+S.drought);ok('結果画像は使い回す',share.prepare().blob===share.prepare().blob);const m=share.message();ok('投稿文に点数とシードとURL',m.includes(String(S.score))&&m.includes(S.seed)&&m.includes(share.SITE),m);}setStart(99);go();ok('レベル19開始',S.mode==='play'&&S.level===19&&S.score===0);

const seq=(s,slow,n=200)=>{$('seed').value=s;S.mode='ready';begin();let a='';for(let i=0;i<n;i++){a+='TJZOSLI'[S.piece.t];if(slow){S.piece.x=3+i%3;press('cw');T(i%5)}S.board.fill(0);S.mode='play';spawn()}return a};
for(const [s,e] of [["101010", "ZJOTLTZJLZJSZISIJOLITJSILZJILITSISZOITIZSZJLLTIOZJZSZISIJZTIZJTSOJSJISJOOTSJTOTZSZTZSLTZTOTSIZJZIJIL"], ["123456", "ZTZIJIJOZTSOSZJZOSLIOIJIJSTZSTTJISSTOIZJITJOZJITSOSZSJLTISJOITTLSLJTZTZOZSLJTJZSLTSOTLOJLSJSJTJILOJS"], ["87AB12", "OZIJSOTZSJTSTJZLOLJOJISOZOIOZJITILSSJZLOIJSTITLSOJILTSOOLZOOIJOZLTLSISIJIJTOLSIJILSLOLJLTOSOSLOIZSIS"], ["133702", "OJSTZSIOLSIJTSZILJZJJLZLISISJTLZTSZTJOJOSJSZLITJOIOTITILTOSTJSZTSOOIOJSIITLJOZSIOJOTZTLJLIOJLITSSLSLIJIIOLOISLZJLIJJTIZIJOJISLTIJTOTZIOILSTTLTZIZJSOLOZOZOLOTZTZOTZOSIOTJJTSIZSOLTOLIZSOZOTZISLJTSZLOISO"]])for(const slow of [0,1])ok('練習用ROMの正解データ '+s+' '+e.length+'手'+(slow?' 操作あり':''),seq(s,slow,e.length)===e);
ok('表記ゆれ',seq('87ab12')===seq('８７ＡＢ１２'));ok('空欄は毎回別',seq('')!==seq('')&&valid(S.seed),S.seed);
const q=seq('');ok('表示シードで再現',seq(S.seed)===q);
for(const b of ['12345','GGGGGG','0000FF','000155']){S.mode='ready';$('seed').value=b;begin();ok('不正シード拒否 '+b,S.mode==='ready'&&!$('used').hidden,$('used').textContent)}
$('seed').value='123456';$('seed').dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',key:'Enter',bubbles:true}));ok('Enterで開始',S.mode==='play'&&S.seed==='123456');
{const first=s=>{const a=[S.piece.t];for(let i=0;i<5;i++){S.board.fill(0);spawn();a.push(S.piece.t)}return a.map(i=>'TJZOSLI'[i]).join('')};
$('seed').value='';S.mode='ready';begin();const old=S.seed;pause();ok('一時停止中もシード欄を表示',!$('seedrow').hidden&&$('used').textContent.includes(old));
$('seed').value='87ab12';$('again').click();ok('一時停止から指定シードで新規ゲーム',S.mode==='play'&&S.seed==='87AB12'&&first()==='OZIJSO');
pause();$('seed').value='';$('again').click();ok('一時停止から空欄ならランダム',S.mode==='play'&&valid(S.seed)&&S.seed!=='87AB12');
pause();$('seed').value='123456';$('seed').dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',key:'Enter',bubbles:true}));ok('一時停止中のシード欄でEnterなら新規ゲーム',S.mode==='play'&&S.seed==='123456'&&S.score===0);
pause();const sc=S.score;$('seed').value='0000AB';$('again').click();ok('一時停止中の不正シードは止まったまま',S.mode==='pause'&&S.seed==='123456'&&$('used').textContent.includes('0000'));
$('seed').value='';clearSeedError();pause(false);}

const jp=()=>{const o=[];const w=document.createTreeWalker(document.querySelector('.stage'),4);while(w.nextNode())o.push(w.currentNode.data);document.querySelectorAll('.stage *').forEach(e=>['aria-label','title','placeholder'].forEach(a=>o.push(e.getAttribute(a)||'')));return o.filter(s=>/[ぁ-んァ-ヶ一-龠]/.test(s)&&!/^日本/.test(s))};
const ja0=(()=>{settings.lang='ja';localize();S.mode='ready';render();return document.querySelector('.stage').innerText})();
$('lang').click();for(const m of ['ready','play','pause','over']){S.mode=m;S.record=true;render();ok('英語に日本語残りなし '+m,!jp().length,jp().join('/'))}
for(const b of ['12','0000FF']){S.mode='ready';$('seed').value=b;begin();ok('英語エラー',!jp().length,$('used').textContent)}
clearSeedError();S.mode='ready';$('lang').click();ok('日本語に戻る',document.querySelector('.stage').innerText===ja0&&store.get('lang','')==='ja');
}catch(e){out.push('FAIL '+e.stack)}
// 曲
try{const {TRACKS}=await import('../js/audio.js');
for(const tr of TRACKS){let b=0,bars=0,ok_=true;for(const [,n] of tr.song){b+=n;if(b===8){b=0;bars++}else if(b>8)ok_=false}ok('曲 '+tr.name+' は小節がそろい、根音の数と合う',ok_&&b===0&&bars===tr.roots.length,bars+'/'+tr.roots.length);}
ok('曲は4種類以上',TRACKS.length>=4&&new Set(TRACKS.map(t=>t.name)).size===TRACKS.length);
const t0=settings.track;$('track').click();ok('曲のボタンで次の曲',settings.track===(t0+1)%TRACKS.length&&store.get('track',-1)===settings.track&&$('track').textContent.includes(TRACKS[settings.track].name),$('track').textContent);
for(let i=1;i<TRACKS.length;i++)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyN'}));ok('Nキーで一周して戻る',settings.track===t0,settings.track);
}catch(e){out.push('FAIL '+e.stack)}
// モダンモード
try{settings.lang='ja';settings.effects=false;S.mode='ready';setStart(-99);
const vis=e=>e.offsetParent!==null||getComputedStyle(e).display!=='none'&&e.getClientRects().length>0;
ok('最初はクラシック',S.rule==='classic'&&!document.documentElement.classList.contains('modern')&&!vis($('hold')));
$('modern').click();ok('モダンを選ぶと開始レベルは1から',S.rule==='modern'&&settings.rule==='modern'&&S.start===1&&store.get('rule','')==='modern',S.start);
ok('モダンの画面部品',document.documentElement.classList.contains('modern')&&vis($('hold'))&&vis($('spins'))&&!vis($('drought'))&&$('modern').getAttribute('aria-pressed')==='true',$('modern').getAttribute('aria-pressed'));
ok('モダンの操作ボタンは7個',[...$('pad').children].filter(b=>getComputedStyle(b).display!=='none').length===7||getComputedStyle($('pad')).display==='none');
setStart(99);ok('モダンの開始レベルは15まで',S.start===15);setStart(-99);
const M=(t,r,x,y)=>{S.piece={t,r,x,y,m:1};S.fall=S.lockt=S.resets=S.twist=0;S.lowest=y;};
const tap=(k,n=1)=>{press(k);T(n);lift(k)};
$('seed').value='123456';begin();
{const a=[];for(let i=0;i<70;i++){a.push(S.piece.t);S.board.fill(0);spawn();}const bags=[];for(let i=0;i<70;i+=7)bags.push(a.slice(i,i+7).sort().join(''));ok('7種類で1袋の抽選',bags.every(b=>b==='0123456'),bags.join('/'));
$('seed').value='123456';begin();const b=[];for(let i=0;i<70;i++){b.push(S.piece.t);S.board.fill(0);spawn();}ok('同じシードなら同じ順番',a.join('')===b.join(''));
$('seed').value='123457';begin();const c=[];for(let i=0;i<70;i++){c.push(S.piece.t);S.board.fill(0);spawn();}ok('シードが違えば別の順番',a.join('')!==c.join(''));
ok('5個先まで見える',S.queue.length===5&&S.next===S.queue[0]);}
$('seed').value='';begin();ok('最初のブロックも静止しない',S.hover===0);{const y=S.piece.y;T(61);ok('レベル1は約1秒で1段',S.piece.y===y+1,S.piece.y);}
S.board.fill(0);S.score=0;M(0,0,4,0);tap('hard');ok('ハードドロップで即固定',S.piece&&S.piece.y===0&&S.board[19*W+3]&&S.board[19*W+5]&&S.board[18*W+4],S.board.slice(170).join(''));ok('ハードドロップは1段2点',S.score===38,S.score);ok('待たずに次が出る',!!S.piece&&S.wait===0);
{S.board.fill(0);S.hold=-1;S.swapped=false;const ink=()=>{const c=$('hold');return c.width&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v)};mini_($('hold'));const t=S.piece.t,n=S.queue[0];tap('hold');ok('ホールドした直後に枠へ描かれる',ink());ok('ホールドで次のブロックに替わる',S.hold===t&&S.piece.t===n&&S.swapped,S.hold+'/'+S.piece.t);const u=S.piece.t;tap('hold');ok('1個につきホールドは1回',S.piece.t===u&&S.hold===t);tap('hard');T(1);const v=S.piece.t;tap('hold');ok('固定後はホールドと入れ替え',S.piece.t===t&&S.hold===v,S.piece.t+'/'+S.hold);}
S.board.fill(0);M(0,0,4,19);T(29);ok('接地しても29フレームは固定しない',S.piece.y===19&&!S.board.some(Boolean));T(1);ok('30フレームで固定',S.board[19*W+4]&&S.piece.y===0);
S.board.fill(0);M(0,0,4,19);T(20);tap('left');T(20);ok('動かすと固定までの猶予が戻る',S.piece.y===19&&S.lockt===21,S.lockt);
S.board.fill(0);M(0,0,4,19);for(let i=0;i<15;i++)tap(i%2?'right':'left');ok('15回までは延ばせる',S.piece.y===19&&S.resets===14,S.resets);tap('right');ok('猶予を延ばせるのは15回まで',S.board.some(Boolean)&&S.piece.y===0,S.resets);
S.board.fill(0);M(0,0,4,10);press('down');T(4);ok('速く落とすと20倍の速さ',S.piece.y===11,S.piece.y);press('left');T(1);ok('速く落としながら横に動ける',S.piece.x===3);lift('left');lift('down');
S.board.fill(0);M(0,0,4,5);press('left');T(1);ok('モダンの横移動 1押し1マス',S.piece.x===3);T(10);ok('10フレーム溜める',S.piece.x===2,S.piece.x);T(2);ok('以後2フレームごと',S.piece.x===1,S.piece.x);lift('left');
S.board.fill(0);M(6,3,0,10);tap('cw');ok('壁際のIは壁蹴りで回る',S.piece.r===0&&S.piece.x===1,JSON.stringify(S.piece));
S.board.fill(0);M(0,0,0,10);tap('cw');tap('cw');tap('ccw');ok('T も回せる',S.piece.r===1);
{S.board.fill(0);M(0,0,4,4);ok('着地点の影',game.ghost().y===19&&game.ghost().x===4);}
// Tスピンダブル: 下2段に T の形の穴を作り、回して入れる
{S.board.fill(0);for(let x=0;x<W;x++){if(x!==4)S.board[19*W+x]=2;if(x<3||x>5)S.board[18*W+x]=2;}S.board[17*W+3]=2;S.score=0;S.level=1;S.b2b=false;S.combo=-1;S.spins=0;
M(0,1,4,18);tap('cw');ok('Tが穴の形に回る',S.piece.r===2&&S.piece.y===18,JSON.stringify(S.piece));tap('hard');let n=0;while(S.clearing.length&&n++<99)tick();
ok('Tスピンダブルは1200点',S.score===1200&&S.spins===1&&S.b2b,S.score);
// 回さずに落としただけではTスピンにならない
S.board.fill(0);for(let x=0;x<W;x++){if(x!==4)S.board[19*W+x]=2;if(x<3||x>5)S.board[18*W+x]=2;}S.board[17*W]=2;S.score=0;S.b2b=false;S.combo=-1;M(0,2,4,10);tap('hard');n=0;while(S.clearing.length&&n++<99)tick();ok('回していなければ普通の2ライン',S.score===300+16&&S.spins===1&&!S.b2b,[S.score,S.level,S.spins,S.b2b,S.combo].join());}
// 4ライン消しの連続: 2回目は1.5倍とコンボ1
{const quad=()=>{S.board.fill(0);for(let y=16;y<20;y++)for(let x=0;x<9;x++)S.board[y*W+x]=2;S.board[15*W]=3;M(6,1,8,10);tap('hard');let n=0;while(S.clearing.length&&n++<99)tick();T(1)};
S.score=0;S.level=1;S.lines=0;S.goal=10;S.b2b=false;S.combo=-1;quad();const a=S.score;quad();ok('4ライン800点、続けると1.5倍とコンボ',a===800+14&&S.score-a===1200+50+14&&S.maxcombo>=1,a+' '+(S.score-a));}
{S.board.fill(0);for(let x=0;x<6;x++)S.board[19*W+x]=2;S.score=0;S.level=1;S.combo=-1;S.b2b=false;M(6,0,7,10);tap('hard');let n=0;while(S.clearing.length&&n++<99)tick();ok('全消しの加点',S.score===100+800+18&&S.board.every(v=>!v),S.score);T(1);}
S.score=999990;addScore(50);ok('モダンは得点の上限なし',S.score===1000040&&store.get('best-modern',0)===S.score&&store.get('best',0)!==S.score,store.get('best',0));
{S.board.fill(0);M(0,0,4,0);S.board[1*W+4]=2;tap('hard');ok('盤の上端より上で固定したら終了',S.mode==='curtain',S.mode);T(80);ok('モダンのゲームオーバー',S.mode==='over'&&!$('share').hidden);
const m=share.message();ok('投稿文にモダンと入る',m.includes('(モダン)')&&!m.includes('MAXOUT'),m);const b=await share.prepare().blob;ok('モダンの結果画像',b.type==='image/png'&&b.size>1000);}
{$('classic').click();ok('ゲームオーバー後のルール選択は次のゲームから',S.rule==='modern'&&settings.rule==='classic'&&document.documentElement.classList.contains('modern'));$('modern').click();go();ok('もう一度でモダン',S.mode==='play'&&S.rule==='modern'&&S.level===1);
S.board.fill(0);for(let x=0;x<W;x++)S.board[0*W+x]=x===4?0:2;for(let y=1;y<20;y++)S.board[y*W+4]=2;S.piece=null;S.wait=1;T(1);ok('出現位置が塞がれたら終了',S.mode==='curtain');T(80);}
{const jp=()=>{const o=[];const w=document.createTreeWalker(document.querySelector('.stage'),4);while(w.nextNode())o.push(w.currentNode.data);document.querySelectorAll('.stage *').forEach(e=>['aria-label','title','placeholder'].forEach(a=>o.push(e.getAttribute(a)||'')));return o.filter(s=>/[ぁ-んァ-ヶ一-龠]/.test(s)&&!/^日本/.test(s))};
$('lang').click();for(const m of ['ready','play','pause','over']){S.mode=m;render();ok('モダンの英語に日本語残りなし '+m,!jp().length,jp().join('/'))}ok('英語の投稿文',share.message().includes('(Modern)'));$('lang').click();}
{press('hold');S.mode='ready';setRule('classic');$('seed').value='';begin();const t=S.piece.t;tap('hold');tap('hard');ok('クラシックではホールドとハードドロップは効かない',S.piece&&S.piece.t===t&&S.piece.y<3&&S.hold===-1,JSON.stringify(S.piece));}
}catch(e){out.push('FAIL '+e.stack)}
// ローグライクモード
try{settings.lang='ja';settings.effects=false;S.mode='ready';$('rogue').click();
const root=document.documentElement,shown=e=>getComputedStyle(e).display!=='none'&&e.getClientRects().length>0;
const {STAGES,PERKS}=await import('../js/rules.js');
const M=(t,r,x,y)=>{S.piece={t,r,x,y,m:1};S.fall=S.lockt=S.resets=S.twist=0;S.lowest=y;};
const tap=(k,n=1)=>{press(k);T(n);lift(k)};
const drain=()=>{let n=0;while(S.clearing.length&&n++<99)tick()};
// 一番下の段を1マス残して埋め、Iを縦にしてその穴へ落とす
const line=()=>{for(let x=0;x<W;x++)S.board[19*W+x]=x===9?0:2;M(6,1,8,10);press('down');let n=0;while(S.mode==='play'&&S.board[19*W+9]===0&&n++<200)T(1);lift('down');drain()};
ok('ローグライクを選べる',S.rule==='rogue'&&root.classList.contains('rogue')&&$('step').hidden&&$('rogue').getAttribute('aria-pressed')==='true');
$('seed').value='123456';begin();
ok('ステージ1から',S.stage===1&&S.level===1&&$('stage').textContent==='1/10'&&$('quota').textContent==='0/4'&&$('left').textContent==='18',$('stage').textContent+' '+$('quota').textContent+' '+$('left').textContent);
ok('最初は操作の強化なし',!shown($('hold'))&&![...$('pad').children].some(b=>b.dataset.k==='hard'&&getComputedStyle(b).display!=='none')&&S.peek===1&&!game.ghost());
{S.board.fill(0);M(0,0,4,5);const t=S.piece.t;tap('hold');tap('hard');ok('ホールドとハードドロップは効かない',S.piece.t===t&&S.piece.y<8&&S.hold===-1,JSON.stringify(S.piece));}
{S.board.fill(0);M(6,3,0,10);tap('cw');ok('壁蹴りなしでは壁際で回らない',S.piece.r===3,S.piece.r);}
{const a=[];for(let i=0;i<28;i++){a.push(S.piece.t);S.board.fill(0);spawn();}const bags=[0,7,14,21].map(i=>a.slice(i,i+7).sort().join(''));ok('最初は袋なしの抽選',bags.some(b=>b!=='0123456'),a.join(''));}
S.board.fill(0);S.used=0;S.got=3;line();
ok('ノルマを満たすとステージクリア',S.mode==='pick'&&S.offers.length===3&&new Set(S.offers).size===3&&!$('panel').hidden,S.mode+' '+S.got);
ok('強化の候補が画面に出る',$('offers').children.length===3&&shown($('offers'))&&!shown($('go'))&&$('head').textContent.includes('1'),$('head').textContent);
S.offers=['hold','hard','ghost'];render();$('offers').children[0].click();
ok('強化を選ぶと次のステージ',S.mode==='play'&&S.stage===2&&S.perks.includes('hold')&&S.used===0&&S.got===0&&$('quota').textContent==='0/6',S.stage);
{S.board.fill(0);M(0,0,4,5);const t=S.piece.t;tap('hold');ok('取ったホールドが使える',S.hold===t&&shown($('hold')),S.hold);}
S.board.fill(0);S.got=5;line();S.offers=['ghost','kick','bag'];render();dispatchEvent(new KeyboardEvent('keydown',{code:'Digit2'}));ok('数字キーで選べる',S.stage===3&&S.perks.includes('kick'),S.mode+' '+S.stage);
{S.board.fill(0);M(6,3,0,10);tap('cw');ok('壁蹴りを取ると壁際で回る',S.piece.r===0&&S.piece.x===1);}
S.board.fill(0);S.used=game.budget()-1;S.got=0;M(3,0,0,15);press('down');T(60);lift('down');ok('置ける数を使い切ると終了',S.mode==='curtain',S.mode+' '+S.used);T(80);
S.mode='ready';$('seed').value='123456';begin();S.charm=1;S.board.fill(0);S.used=game.budget()-1;M(3,0,0,15);press('down');T(60);lift('down');
ok('お守りで盤を空にしてやり直す',S.mode==='play'&&S.charm===0&&S.used===0&&!S.board.some(Boolean),S.mode+' '+S.charm+' '+S.used);
{S.mode='pick';S.board.fill(0);for(let i=0;i<W;i++){S.board[19*W+i]=2;S.board[14*W+i]=2;}S.offers=['sweep'];game.choose(0);ok('片付けで下4段が消える',S.board.slice(15*W,18*W).every(v=>!v)&&S.board.slice(19*W).every(v=>!v)&&S.board.slice(18*W,19*W).every(v=>v===2),S.board.join(''));
S.mode='pick';S.offers=['spare'];game.choose(0);ok('予備で置ける数が6増える',game.budget()===STAGES[S.stage-1].pieces+6,game.budget());
S.mode='pick';S.offers=['peek'];game.choose(0);ok('先読みで次が3個',S.peek===3);}
{S.mode='pick';S.stage=4;S.board.fill(0);S.offers=['grace'];game.choose(0);const rows=[16,17,18,19].map(y=>S.board.slice(y*W,y*W+W));ok('ステージ5は邪魔な段が4段',S.stage===5&&rows.every(r=>r.filter(v=>v===4).length===9&&r.includes(0)),rows.map(r=>r.join('')).join('/'));}
{S.mode='pick';S.stage=9;S.board.fill(0);S.offers=['slow'];game.choose(0);S.board.fill(0);S.used=7;M(3,0,0,15);press('down');let n=0;while(S.used===7&&n++<99)T(1);lift('down');ok('ステージ10は8個ごとに1段せり上がる',S.board.slice(19*W).filter(v=>v===4).length===9,S.board.slice(19*W).join(''));
S.got=STAGES[9].lines-1;S.board.fill(0);line();ok('10ステージを越えるとクリア',S.mode==='over'&&S.won&&$('head').textContent==='全ステージクリア！',S.mode+' '+$('head').textContent);
const m=share.message();ok('投稿文にローグライクとクリア',m.includes('(ローグライク)')&&m.includes('全10ステージクリア'),m);const b=await share.prepare().blob;ok('ローグライクの結果画像',b.type==='image/png'&&b.size>1000);
ok('ハイスコアはルールごと',store.get('best-rogue',0)===game.best,store.get('best-rogue',0)+'/'+game.best);}
{const jp=()=>{const o=[];const w=document.createTreeWalker(document.querySelector('.stage'),4);while(w.nextNode())o.push(w.currentNode.data);document.querySelectorAll('.stage *').forEach(e=>['aria-label','title','placeholder'].forEach(a=>o.push(e.getAttribute(a)||'')));return o.filter(s=>/[ぁ-んァ-ヶ一-龠]/.test(s)&&!/^日本/.test(s))};
$('lang').click();for(const m of ['ready','play','pause','over','pick']){S.mode=m;if(m==='pick')S.offers=PERKS.slice(0,3).map(p=>p.id);render();ok('ローグライクの英語に日本語残りなし '+m,!jp().length,jp().join('/'))}
for(const p of PERKS){S.mode='pick';S.offers=[p.id];render();ok('強化の英訳 '+p.id,!jp().length,jp().join('/'))}
S.won=false;S.mode='over';ok('英語の投稿文',share.message().includes('(Roguelike)'));$('lang').click();}
S.mode='ready';setRule('classic');
}catch(e){out.push('FAIL '+e.stack)}
// アセンション
try{settings.lang='ja';S.mode='ready';setRule('rogue');const {STAGES,ASCENSIONS}=await import('../js/rules.js');
const M=(t,r,x,y)=>{S.piece={t,r,x,y,m:1};S.fall=S.lockt=S.resets=S.twist=0;S.lowest=y;};
const line=()=>{for(let x=0;x<W;x++)S.board[19*W+x]=x===9?0:2;M(6,1,8,10);press('down');let n=0;while(S.mode==='play'&&S.board[19*W+9]===0&&n++<200)T(1);lift('down');let k=0;while(S.clearing.length&&k++<99)tick()};
const win=()=>{S.mode='pick';S.stage=9;S.offers=['spare'];game.choose(0);S.board.fill(0);S.got=game.quota()-1;line()};
store.set('ascension-max',0);settings.ascension=0;render();ok('アセンションは解放前は選べない',$('step').hidden&&game.unlocked()===0);
$('seed').value='123456';begin();win();ok('ステージ10を越えるとアセンション1が解放',S.won&&S.opened===1&&game.unlocked()===1&&settings.ascension===1&&$('msg').textContent.includes('アセンション 1'),$('msg').textContent);
S.mode='ready';render();ok('解放後はアセンションを選べる',!$('step').hidden&&$('from').textContent.includes('アセンション 1')&&$('ascnote').textContent.includes(ASCENSIONS[0]),$('from').textContent);
$('plus').click();ok('解放した段階より上は選べない',settings.ascension===1);$('minus').click();ok('0にも戻せる',settings.ascension===0&&$('ascnote').hidden);$('plus').click();
$('seed').value='123456';begin();ok('選んだ段階で始まる',S.asc===1&&!$('ascrow').hidden&&$('asc').textContent==='1');
win();ok('最高段階を越えると次が解放',game.unlocked()===2&&S.opened===2);
{const m=share.message();ok('投稿文にアセンション',m.includes('アセンション1'),m);}
// 段階ごとの変化
store.set('ascension-max',10);settings.ascension=10;$('seed').value='123456';begin();
ok('アセンション10: 置ける数とノルマ',game.budget()===STAGES[0].pieces-3&&game.quota()===STAGES[0].lines+2,game.budget()+'/'+game.quota());
ok('アセンション6: ステージ1が邪魔な段2段から',[18,19].every(y=>S.board.slice(y*W,y*W+W).filter(v=>v===4).length===9)&&!S.board.slice(17*W,18*W).some(Boolean));
S.board.fill(0);S.got=game.quota()-1;line();ok('アセンション4と8: 候補は2つでお守りなし',S.mode==='pick'&&S.offers.length===2&&!S.offers.includes('charm'),S.offers.join());
{S.mode='pick';S.stage=4;S.offers=['slow'];game.choose(0);const junk=S.board.filter(v=>v===4).length;ok('アセンション1: ステージ5の邪魔な段は6段',junk>=6*9&&S.stage===5,junk);}
{settings.lang='en';localize();const jp=()=>{const o=[];const w=document.createTreeWalker(document.querySelector('.stage'),4);while(w.nextNode())o.push(w.currentNode.data);document.querySelectorAll('.stage *').forEach(e=>['aria-label','title','placeholder'].forEach(a=>o.push(e.getAttribute(a)||'')));return o.filter(s=>/[ぁ-んァ-ヶ一-龠]/.test(s)&&!/^日本/.test(s))};
for(let a=1;a<=10;a++){settings.ascension=a;S.mode='ready';render();ok('アセンション'+a+'の英訳',!jp().length,jp().join('/'))}S.mode='over';S.opened=3;render();ok('解放の英訳',!jp().length,jp().join('/'));S.opened=0;settings.lang='ja';localize();}
store.set('ascension-max',0);settings.ascension=0;S.mode='ready';setRule('classic');
}catch(e){out.push('FAIL '+e.stack)}
try{settings.lang='ja';settings.effects=false;$('seed').value='123456';const sim=()=>{S.mode='ready';S.start=9;begin();let n=0,k=0;while(S.mode==='play'&&n++<40000){if(n%7===0)press(['left','right','cw','ccw'][(k=k*5+3)%4]);if(n%7===3){lift('left');lift('right')}tick();if(settings.effects&&n%10===0)fxFrame(.016)}T(80);return [n,S.score,S.lines,S.board.join('')].join()};
const a=sim();toggleEffects();const b=sim();ok('演出中もルールと結果が同一',a===b,a.slice(0,12));toggleEffects();S.mode='ready';setRule('modern');{const a=sim();toggleEffects();const b=sim();ok('モダンも演出中にルールと結果が同一',a===b&&S.rule==='modern',a.slice(0,12));toggleEffects();}S.mode='ready';setRule('rogue');{const a=sim();toggleEffects();const b=sim();ok('ローグライクも演出中にルールと結果が同一',a===b&&S.rule==='rogue',a.slice(0,12));toggleEffects();}S.mode='ready';setRule('classic');toggleEffects();
S.mode='play';S.board.fill(0);for(let y=16;y<20;y++)for(let x=0;x<9;x++)S.board[y*W+x]=2;set(6,1,9,18);lock();T(60);fxFrame(.016);ok('演出中の4行消し',FX.parts.length>50&&FX.parts.length<=MAX&&FX.words.length>0,FX.parts.length);ok('4行消しの光の帯と閃光',FX.beams.length===4&&FX.flash>0&&FX.shake>0,FX.beams.length);for(let i=0;i<120;i++)fxFrame(.016);ok('光の帯と閃光は消える',!FX.beams.length&&FX.flash<.01&&FX.shake<.3,FX.beams.length);{const r=Math.random;Math.random=()=>.1;FX.parts=[];S.mode='over';S.repeat=1;set(0,0,5,1);S.repeat=1;for(let i=0;i<30;i++)fxFrame(.001);Math.random=r;ok('ゲームオーバー後に落下の残光が残らない',!FX.parts.length,FX.parts.length);}
toggleEffects();ok('演出オフで停止',!FX.parts.length&&!FX.beams.length&&!document.documentElement.classList.contains('fx'));}catch(e){out.push('FAIL '+e.stack)}


stage.hidden = true;
const fails = out.filter(s => s.startsWith('FAIL')).length;
$('status')?.remove();
document.title = `${fails ? '失敗' : '成功'} ${out.length - fails}/${out.length}`;
document.body.insertAdjacentHTML('afterbegin', `<h1>${document.title}</h1><pre>${out.map(s => `<span class="${s.slice(0, 4)}">${s.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`)}</span>`).join('\n')}</pre>`);
