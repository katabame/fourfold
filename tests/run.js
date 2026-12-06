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
const { FX, MAX, fxFrame, toggleEffects } = await import('../js/fx.js');
const share = await import('../js/share.js');
await import('../js/input.js');
const { fresh, begin, spawn, lock, tick, press, lift, pause, setStart, go, addScore, clearSeedError } = game;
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
try{settings.lang='ja';settings.effects=false;$('seed').value='123456';const sim=()=>{S.mode='ready';S.start=9;begin();let n=0,k=0;while(S.mode==='play'&&n++<40000){if(n%7===0)press(['left','right','cw','ccw'][(k=k*5+3)%4]);if(n%7===3){lift('left');lift('right')}tick();if(settings.effects&&n%10===0)fxFrame(.016)}T(80);return [n,S.score,S.lines,S.board.join('')].join()};
const a=sim();toggleEffects();const b=sim();ok('演出中もルールと結果が同一',a===b,a.slice(0,12));
S.mode='play';S.board.fill(0);for(let y=16;y<20;y++)for(let x=0;x<9;x++)S.board[y*W+x]=2;set(6,1,9,18);lock();T(60);fxFrame(.016);ok('演出中の4行消し',FX.parts.length>50&&FX.parts.length<=MAX&&FX.words.length>0,FX.parts.length);ok('4行消しの光の帯と閃光',FX.beams.length===4&&FX.flash>0&&FX.shake>0,FX.beams.length);for(let i=0;i<120;i++)fxFrame(.016);ok('光の帯と閃光は消える',!FX.beams.length&&FX.flash<.01&&FX.shake<.3,FX.beams.length);{const r=Math.random;Math.random=()=>.1;FX.parts=[];S.mode='over';S.repeat=1;set(0,0,5,1);S.repeat=1;for(let i=0;i<30;i++)fxFrame(.001);Math.random=r;ok('ゲームオーバー後に落下の残光が残らない',!FX.parts.length,FX.parts.length);}
toggleEffects();ok('演出オフで停止',!FX.parts.length&&!FX.beams.length&&!document.documentElement.classList.contains('fx'));}catch(e){out.push('FAIL '+e.stack)}


stage.hidden = true;
const fails = out.filter(s => s.startsWith('FAIL')).length;
$('status')?.remove();
document.title = `${fails ? '失敗' : '成功'} ${out.length - fails}/${out.length}`;
document.body.insertAdjacentHTML('afterbegin', `<h1>${document.title}</h1><pre>${out.map(s => `<span class="${s.slice(0, 4)}">${s.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`)}</span>`).join('\n')}</pre>`);
