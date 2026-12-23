// Open-world game engine. Keeps the existing study data and local save.
const $=id=>document.getElementById(id);
let state=JSON.parse(localStorage.getItem("lawChronicles")||'{"done":[],"xp":0}');
state.done=state.done||[];state.review=state.review||{};state.misses=state.misses||{};state.solved=state.solved||[];state.quests=state.quests||[];state.flags=state.flags||{};state.storyStage=Number.isInteger(state.storyStage)?state.storyStage:0;
const TILE=48,MAP_W=72,MAP_H=54;
const canvas=$("world"),ctx=canvas.getContext("2d"),mini=$("miniMap"),mctx=mini.getContext("2d");
let viewW=800,viewH=600,camera={x:0,y:0},last=0,keys={},near=null,moveTouch={};
const player={x:MAP_W*TILE/2,y:MAP_H*TILE/2+110,dir:"down",walk:0,speed:190};
const buildings=[
{id:"academy",name:"Академия Закона",x:MAP_W*TILE/2-145,y:MAP_H*TILE/2-350,w:290,h:190,color:"#b78e5b",roof:"#6d4650",icon:"🏛️",kind:"academy",label:"Академия"},
{id:"court",name:"Городской суд",x:MAP_W*TILE/2+330,y:MAP_H*TILE/2-290,w:230,h:175,color:"#b9b8a5",roof:"#526778",icon:"⚖️",kind:"court",label:"Суд"},
{id:"police",name:"Управление полиции",x:MAP_W*TILE/2-590,y:MAP_H*TILE/2-120,w:250,h:175,color:"#8299a7",roof:"#3d596d",icon:"🚓",kind:"police",label:"Полиция"},
{id:"prosecutor",name:"Прокуратура",x:MAP_W*TILE/2+350,y:MAP_H*TILE/2+170,w:230,h:165,color:"#c5a66f",roof:"#5e554a",icon:"🔎",kind:"prosecutor",label:"Прокуратура"},
{id:"library",name:"Библиотека Кодекса",x:MAP_W*TILE/2-170,y:MAP_H*TILE/2+360,w:270,h:175,color:"#a98c70",roof:"#65516a",icon:"📚",kind:"library",label:"Библиотека"},
{id:"investigation",name:"Следственный центр",x:MAP_W*TILE/2-600,y:MAP_H*TILE/2+220,w:230,h:170,color:"#879b89",roof:"#526a59",icon:"🧭",kind:"investigation",label:"Следственный центр"},
{id:"guard",name:"Форт национальной гвардии",x:MAP_W*TILE/2+690,y:MAP_H*TILE/2+90,w:270,h:190,color:"#a18f70",roof:"#514b43",icon:"🛡️",kind:"guard",label:"Форт"}
];
const npcs=[
{id:"mentor",name:"Наставник Архива",role:"Проводник академии",x:MAP_W*TILE/2,y:MAP_H*TILE/2-90,emoji:"🧑‍🏫",color:"#d5b66e",text:"Рад знакомству, курсант! В этом городе знания открывают двери. Исследуй здания, разговаривай с жителями и выполняй поручения. Начни с изучения основ правоохранительной деятельности."},
{id:"judge",name:"Судья Мария",role:"Городской суд",x:MAP_W*TILE/2+300,y:MAP_H*TILE/2-40,emoji:"👩‍⚖️",color:"#b9c5d0",text:"В суде решаются дела в установленной процессуальной форме. Загляни в здание суда, чтобы изучить судебную систему и проверить себя."},
{id:"officer",name:"Сотрудник полиции Алексей",role:"Городская стража",x:MAP_W*TILE/2-300,y:MAP_H*TILE/2+20,emoji:"👮",color:"#8bb5d6",text:"Полиция охраняет общественный порядок и обеспечивает безопасность в рамках закона. В управлении есть учебные материалы о полномочиях полиции."},
{id:"prosecutorNpc",name:"Помощник прокурора Елена",role:"Прокуратура",x:MAP_W*TILE/2+300,y:MAP_H*TILE/2+390,emoji:"🧑‍💼",color:"#d6bd8b",text:"Прокуратура осуществляет надзор за соблюдением Конституции и исполнением законов в пределах компетенции. В нашем здании можно изучить соответствующую главу."},
{id:"librarian",name:"Библиотекарь",role:"Библиотека Кодекса",x:MAP_W*TILE/2-20,y:MAP_H*TILE/2+290,emoji:"📚",color:"#c6a9d8",text:"В библиотеке собраны все 96 тем. Можно выбрать любую тему, изучить объяснение и отметить, насколько хорошо ты её усвоил."},
{id:"investigator",name:"Следователь Илья",role:"Следственный центр",x:MAP_W*TILE/2-300,y:MAP_H*TILE/2+330,emoji:"🕵️",color:"#9fc5aa",text:"Здесь изучают дознание, предварительное следствие и общие основы расследования. Я подготовил для тебя учебную ситуацию."},
{id:"guardNpc",name:"Представитель Росгвардии",role:"Форт национальной гвардии",x:MAP_W*TILE/2+650,y:MAP_H*TILE/2+390,emoji:"🛡️",color:"#d6c18a",text:"В форте можно изучить правовой статус, задачи и структуру Росгвардии. Помни: полномочия любого органа ограничены законом."}
];
const streets=[{x:0,y:MAP_H*TILE/2-70,w:MAP_W*TILE,h:140},{x:MAP_W*TILE/2-75,y:0,w:150,h:MAP_H*TILE},{x:MAP_W*TILE/2-720,y:MAP_H*TILE/2+90,w:1440,h:95},{x:MAP_W*TILE/2-720,y:MAP_H*TILE/2-240,w:1440,h:90}];
function save(){try{localStorage.setItem("lawChronicles",JSON.stringify(state))}catch(e){console.warn("Не удалось сохранить прогресс",e)}updateHud();if(typeof updateQuestPanel==="function"&&typeof storyChapters!=="undefined")updateQuestPanel()}
function updateHud(){const xp=state.xp||0,done=state.done.length;$("xp").textContent="✦ "+xp+" XP";$("rank").textContent=xp>=800?"Хранитель Кодекса":xp>=400?"Судья-исследователь":xp>=150?"Знаток закона":"Новичок";$("done").textContent=done+" / "+data.length;$("sideDone").textContent=done+" / "+data.length;$("sideBar").style.width=(done/data.length*100)+"%";$("level").textContent="Уровень "+(1+Math.floor(xp/100))+" · "+$("rank").textContent;$("recentTopics").textContent=done?data.filter(q=>state.done.includes(q[0])).slice(-4).map(q=>"✓ "+q[1]).join("\n"):"Пока нет изученных тем."}
function resize(){const r=canvas.getBoundingClientRect();const d=Math.min(devicePixelRatio||1,2);viewW=r.width;viewH=r.height;canvas.width=Math.floor(r.width*d);canvas.height=Math.floor(r.height*d);ctx.setTransform(d,0,0,d,0,0)}
window.addEventListener("resize",resize);resize();
function hash(x,y){let n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
function isRoad(x,y){return streets.some(s=>x>=s.x&&x<=s.x+s.w&&y>=s.y&&y<=s.y+s.h)}
function blocked(x,y){if(x<25||y<25||x>MAP_W*TILE-25||y>MAP_H*TILE-25)return true;for(const b of buildings)if(x>b.x-18&&x<b.x+b.w+18&&y>b.y-15&&y<b.y+b.h+10)return true;for(let ty=Math.max(2,Math.floor(y/TILE)-1);ty<=Math.min(MAP_H-3,Math.floor(y/TILE)+1);ty++)for(let tx=Math.max(2,Math.floor(x/TILE)-1);tx<=Math.min(MAP_W-3,Math.floor(x/TILE)+1);tx++){if(hash(tx,ty)>.91){let px=tx*TILE+24,py=ty*TILE+24;if(Math.hypot(x-px,y-py)<24)return true}}return false}
function drawTree(x,y){
  // Layered canopy, visible roots and dappled leaf highlights.
  ctx.fillStyle="#17251f";ctx.fillRect(x-7,y+7,14,21);
  ctx.fillStyle="#3d3027";ctx.fillRect(x-5,y+8,10,18);
  ctx.fillStyle="#604633";ctx.fillRect(x-3,y+10,4,14);
  ctx.fillStyle="#253d2d";ctx.fillRect(x-17,y+17,10,4);ctx.fillRect(x+7,y+17,10,4);
  ctx.fillStyle="#243e2d";ctx.fillRect(x-17,y-2,34,20);ctx.fillRect(x-12,y-13,24,24);
  ctx.fillStyle="#315b3b";ctx.fillRect(x-20,y-5,40,15);ctx.fillRect(x-14,y-17,28,12);ctx.fillRect(x-8,y-23,16,8);
  ctx.fillStyle="#47794a";ctx.fillRect(x-14,y-8,28,13);ctx.fillRect(x-9,y-18,18,10);ctx.fillRect(x+8,y-3,8,8);
  ctx.fillStyle="#6b9b58";ctx.fillRect(x-12,y-13,7,5);ctx.fillRect(x+2,y-9,6,4);ctx.fillRect(x-18,y+1,6,4);ctx.fillRect(x+9,y+6,5,4);
  ctx.fillStyle="#9fbd6a";ctx.fillRect(x-7,y-20,4,3);ctx.fillRect(x+5,y-12,3,3);
  ctx.fillStyle="#1d3428";ctx.fillRect(x-18,y+13,36,4);
}
function riverRow(tx){return 14+Math.round(Math.sin(tx*.17)*2+Math.sin(tx*.047)*1.3)}
function pondDistance(tx,ty){return Math.hypot((tx-13)/4.4,(ty-41)/3.2)}
function isPond(tx,ty){return pondDistance(tx,ty)<1}
function isWater(tx,ty){return Math.abs(ty-riverRow(tx))<=1||isPond(tx,ty)}
function drawGroundTile(tx,ty,x,y){
 const h=hash(tx,ty),v=hash(tx+31,ty-17),forest=tx<18,highland=tx>55,bank=Math.abs(ty-riverRow(tx))===2;
 if(isWater(tx,ty)){const pond=isPond(tx,ty),edge=pond?pondDistance(tx,ty)>.78:Math.abs(ty-riverRow(tx))===1;ctx.fillStyle=edge?"#71805f":(pond?"#315f68":"#326d79");ctx.fillRect(x,y,TILE+1,TILE+1);ctx.fillStyle=pond?"#5b9290":"#4d8990";if(h>.35)ctx.fillRect(x+5+(v*18|0),y+9+(h*20|0),17,3);if(v>.76)ctx.fillRect(x+27,y+31,9,2);if(edge){ctx.fillStyle="#a5a078";ctx.fillRect(x,y,TILE,3);if(h>.45){ctx.fillStyle="#66865f";ctx.fillRect(x+8,y+5,7,3)}}return}
 ctx.fillStyle=bank?"#71845a":forest?(h>.5?"#355f43":"#3d6c48"):highland?(h>.5?"#687b55":"#74845b"):(h>.5?"#477d55":"#42764f");ctx.fillRect(x,y,TILE+1,TILE+1);
 if(highland&&v>.62){ctx.fillStyle="#89916b";ctx.fillRect(x+8,y+7,27,8);ctx.fillStyle="#a5a17a";ctx.fillRect(x+13,y+7,15,3)}
 if(v>.62){ctx.fillStyle=forest?"#294d38":"#355f43";ctx.fillRect(x+5+(v*19|0),y+7+(h*21|0),10,5);ctx.fillStyle="#56885a";ctx.fillRect(x+8+(h*17|0),y+9+(v*18|0),5,3)}
 if(hash(tx+7,ty+29)>(forest?.73:.79)){ctx.fillStyle=forest?"#6d9858":"#82a968";ctx.fillRect(x+12,y+30,2,5);ctx.fillRect(x+15,y+27,2,6);ctx.fillRect(x+18,y+31,2,4)}
 const flower=hash(tx-13,ty+41);if(flower>(forest?.975:.965)){const fx=x+12+(flower*23|0),fy=y+12+(h*20|0);ctx.fillStyle="#2e583b";ctx.fillRect(fx,fy+2,2,5);ctx.fillStyle=flower>.985?"#e9c6a4":"#e7d58d";ctx.fillRect(fx-2,fy,3,3);ctx.fillRect(fx+2,fy,3,3);ctx.fillRect(fx,fy-2,3,3);ctx.fillStyle="#f4e7b0";ctx.fillRect(fx,fy,2,2)}
 if(bank&&hash(tx+19,ty+3)>.55){ctx.fillStyle="#a1a078";ctx.fillRect(x+6,y+6,5,4);ctx.fillStyle="#4b744c";ctx.fillRect(x+33,y+34,8,5)}
 if(hash(tx+53,ty-9)>.982){ctx.fillStyle="#35434a";ctx.fillRect(x+31,y+29,8,6);ctx.fillStyle="#718078";ctx.fillRect(x+32,y+28,5,3)}
}
function drawBridge(){
 const cx=MAP_W*TILE/2,ry=riverRow(Math.floor(MAP_W/2))*TILE;
 ctx.fillStyle="#253a3a";ctx.fillRect(cx-82,ry-77,164,154);ctx.fillStyle="#795b3e";ctx.fillRect(cx-76,ry-72,152,144);ctx.fillStyle="#a17a50";ctx.fillRect(cx-70,ry-68,140,136);
 for(let yy=ry-64;yy<ry+68;yy+=14){ctx.fillStyle="#614a38";ctx.fillRect(cx-70,yy,140,3);ctx.fillStyle="#c19a67";ctx.fillRect(cx-68,yy+4,136,2)}
 ctx.fillStyle="#4c4034";ctx.fillRect(cx-78,ry-73,7,146);ctx.fillRect(cx+71,ry-73,7,146);
 for(let yy=ry-65;yy<ry+70;yy+=22){ctx.fillStyle="#d1ad76";ctx.fillRect(cx-80,yy,11,7);ctx.fillRect(cx+69,yy,11,7)}
 ctx.fillStyle="#e1c18b";ctx.fillRect(cx-73,ry-69,4,132);ctx.fillRect(cx+69,ry-69,4,132);
}
function drawHighland(tx,ty){
 const x=tx*TILE-camera.x,y=ty*TILE-camera.y,h=hash(tx+91,ty-33);
 if(tx<57||tx>69||ty<4||ty>49||h<.965||isRoad(tx*TILE+24,ty*TILE+24))return;
 ctx.fillStyle="#344a3d55";ctx.beginPath();ctx.ellipse(x+25,y+40,30,10,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#788765";ctx.fillRect(x+7,y+24,34,13);ctx.fillStyle="#9a9b76";ctx.fillRect(x+13,y+20,23,8);ctx.fillStyle="#b9b08a";ctx.fillRect(x+19,y+17,10,5);
}
function drawBuilding(b){
 const x=Math.round(b.x-camera.x),y=Math.round(b.y-camera.y),w=b.w,h=b.h;
 const palettes={
  academy:{wall:"#b99a70",light:"#d8bc8c",dark:"#796044",stone:"#6e6252",roof:"#704750",tile:"#a66b62",trim:"#e2c99a"},
  court:{wall:"#b9b8a5",light:"#dedbc5",dark:"#777b75",stone:"#77796e",roof:"#526778",tile:"#718b98",trim:"#e3d8b8"},
  police:{wall:"#8299a7",light:"#b2c3c9",dark:"#506b7a",stone:"#53636a",roof:"#3d596d",tile:"#55758a",trim:"#d2dce0"},
  prosecutor:{wall:"#c5a66f",light:"#dfc58e",dark:"#826b49",stone:"#74624b",roof:"#5e554a",tile:"#80705c",trim:"#ead4a2"},
  library:{wall:"#a98c70",light:"#c9aa87",dark:"#705844",stone:"#65574c",roof:"#65516a",tile:"#806b83",trim:"#ddc09a"},
  investigation:{wall:"#879b89",light:"#b5c5a9",dark:"#536d5b",stone:"#596b5d",roof:"#526a59",tile:"#718c70",trim:"#d4d7b4"},
  guard:{wall:"#a18f70",light:"#c6b28b",dark:"#665a49",stone:"#655b4c",roof:"#514b43",tile:"#74695a",trim:"#dfc99a"}
 };
 const p=palettes[b.kind]||palettes.academy;
 // Deep contact shadow, stepped foundation and individual masonry blocks.
 ctx.fillStyle="#101b1bcc";ctx.fillRect(x+10,y+h-1,w,15);
 ctx.fillStyle="#26343a";ctx.fillRect(x-4,y+22,w+8,h-13);
 ctx.fillStyle=p.stone;ctx.fillRect(x-2,y+h-28,w+4,18);
 for(let row=0;row<2;row++)for(let col=-1;col<w/29+1;col++){
  const bx=x+col*29+(row%2?7:0),by=y+h-27+row*9;
  ctx.fillStyle=hash(col+Math.floor(b.x/29),row+Math.floor(b.y/9))>.5?"#ffffff19":"#10182025";
  ctx.fillRect(bx,by,24,5);ctx.fillStyle="#d7c39a30";ctx.fillRect(bx+2,by,17,1);
 }
 // Main plaster facade with a gentle light-to-shadow gradient.
 const wall=ctx.createLinearGradient(x,y+24,x+w,y+h-30);wall.addColorStop(0,p.light);wall.addColorStop(.48,p.wall);wall.addColorStop(1,p.dark);
 ctx.fillStyle=wall;ctx.fillRect(x,y+24,w,h-52);
 // Fine stucco grain and occasional darker repair marks; fixed to building coordinates.
 for(let i=0;i<Math.floor(w*h/190);i++){
  const gx=x+5+hash(i+Math.floor(b.x),Math.floor(b.y)+11)* (w-10);
  const gy=y+31+hash(i+Math.floor(b.y),Math.floor(b.x)+37)*(h-65);
  ctx.fillStyle=i%3===0?"#f5e4bd20":"#332c2520";ctx.fillRect(gx,gy,i%5===0?4:2,2);
 }
 // Corner quoins, vertical pilasters and a projecting cornice.
 ctx.fillStyle=p.dark;
 ctx.fillRect(x+5,y+31,7,h-62);ctx.fillRect(x+w-12,y+31,7,h-62);
 ctx.fillStyle=p.trim;ctx.fillRect(x+13,y+32,3,h-63);ctx.fillRect(x+w-16,y+32,3,h-63);
 ctx.fillStyle="#4a4036";ctx.fillRect(x-8,y+27,w+16,9);
 ctx.fillStyle=p.trim;ctx.fillRect(x-7,y+27,w+14,3);ctx.fillRect(x-4,y+35,w+8,2);
 // Roof silhouette and clipped, individually shaded roof tiles.
 ctx.fillStyle="#202b35";ctx.beginPath();ctx.moveTo(x-18,y+34);ctx.lineTo(x+w/2,y-34);ctx.lineTo(x+w+18,y+34);ctx.closePath();ctx.fill();
 ctx.save();ctx.beginPath();ctx.moveTo(x-12,y+30);ctx.lineTo(x+w/2,y-28);ctx.lineTo(x+w+12,y+30);ctx.closePath();ctx.clip();
 ctx.fillStyle=p.roof;ctx.fillRect(x-20,y-35,w+40,72);
 for(let row=0;row<9;row++){
  const yy=y-27+row*7,spread=Math.max(0,Math.min(w/2+14,(yy-(y-28))*1.12));
  for(let col=-1;col<w/24+2;col++){
   const xx=x+w/2-spread+col*24+(row%2?12:0);
   ctx.fillStyle=(row+col)%3===0?p.tile:(row+col)%3===1?"#ffffff17":"#10182025";
   ctx.fillRect(xx,yy,22,5);ctx.fillStyle="#f1d5a022";ctx.fillRect(xx+2,yy,15,1);
  }
 }
 ctx.restore();
 // Roof edge, fascia boards, end caps and ridge line.
 ctx.strokeStyle="#292d31";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-14,y+31);ctx.lineTo(x+w/2,y-29);ctx.lineTo(x+w+14,y+31);ctx.stroke();
 ctx.strokeStyle=p.trim;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-10,y+29);ctx.lineTo(x+w/2,y-25);ctx.lineTo(x+w+10,y+29);ctx.stroke();
 ctx.fillStyle="#463a36";ctx.fillRect(x-10,y+30,w+20,7);ctx.fillStyle=p.trim;ctx.fillRect(x-8,y+30,w+16,2);
 ctx.fillStyle="#d8bd83";ctx.fillRect(x+w/2-3,y-30,6,6);
 // Recessed windows with stone lintels, wooden frames, shutters and glass reflections.
 const cols=Math.max(2,Math.floor(w/76));
 for(let row=0;row<2;row++)for(let i=0;i<cols;i++){
  const wx=x+20+i*((w-48)/(cols-1)),wy=y+58+row*48;
  ctx.fillStyle="#403b36";ctx.fillRect(wx-4,wy-5,31,38);
  ctx.fillStyle=p.trim;ctx.fillRect(wx-2,wy-3,27,34);
  ctx.fillStyle="#263b49";ctx.fillRect(wx,wy,23,30);
  ctx.fillStyle=row===0?"#e8c98a":"#d6b879";ctx.fillRect(wx+2,wy+2,19,26);
  ctx.fillStyle="#f9e8b6";ctx.fillRect(wx+4,wy+3,6,21);
  ctx.fillStyle="#9c7654";ctx.fillRect(wx+10,wy,2,30);ctx.fillRect(wx,wy+14,23,2);
  ctx.fillStyle="#ffffff55";ctx.fillRect(wx+4,wy+3,2,9);
  ctx.fillStyle=p.dark;ctx.fillRect(wx-5,wy-2,4,31);ctx.fillRect(wx+24,wy-2,4,31);
  ctx.fillStyle=p.trim;ctx.fillRect(wx-5,wy-4,4,3);ctx.fillRect(wx+24,wy-4,4,3);
  ctx.fillStyle="#4b4036";ctx.fillRect(wx-5,wy+30,33,3);
 }
 // Central entrance with carved surround, transom and broad stone steps.
 ctx.fillStyle="#3a302d";ctx.fillRect(x+w/2-25,y+h-64,50,64);
 ctx.fillStyle=p.trim;ctx.fillRect(x+w/2-22,y+h-62,44,4);
 ctx.fillStyle="#604936";ctx.fillRect(x+w/2-18,y+h-57,36,57);
 ctx.fillStyle="#2c3a40";ctx.fillRect(x+w/2-13,y+h-51,26,51);
 ctx.fillStyle="#a17b50";ctx.fillRect(x+w/2-2,y+h-50,3,49);
 ctx.fillStyle="#e9c982";ctx.fillRect(x+w/2+7,y+h-31,4,4);
 ctx.fillStyle="#e7d5ad";ctx.fillRect(x+w/2-13,y+h-58,26,5);
 ctx.fillStyle="#8e8b7b";ctx.fillRect(x+w/2-32,y+h-5,64,7);ctx.fillRect(x+w/2-27,y+h-10,54,5);
 ctx.fillStyle="#d8d0b4";ctx.fillRect(x+w/2-25,y+h-10,50,2);
 // Building-specific sign plaque and emblem.
 ctx.fillStyle="#403b32";ctx.fillRect(x+w/2-31,y+38,62,15);
 ctx.fillStyle=p.trim;ctx.fillRect(x+w/2-29,y+40,58,11);
 ctx.fillStyle="#3d3932";ctx.font="bold 9px Manrope";ctx.textAlign="center";ctx.fillText(b.label,x+w/2,y+49);
 ctx.fillStyle="#f0d99c";ctx.fillRect(x+w/2-4,y+57,8,2);
 // Caption remains outside the building silhouette.
 ctx.fillStyle="#fff0c4";ctx.font="bold 13px Manrope";ctx.textAlign="center";ctx.shadowColor="#111";ctx.shadowBlur=5;ctx.fillText(b.icon+" "+b.label,x+w/2,y+h+23);ctx.shadowBlur=0;ctx.textAlign="left";
}
function drawNpc(n){
 const x=Math.round(n.x-camera.x),y=Math.round(n.y-camera.y);
 ctx.fillStyle="#10171988";ctx.fillRect(x-12,y+15,24,5);
 ctx.fillStyle="#202b35";ctx.fillRect(x-9,y+7,18,19);
 ctx.fillStyle=n.color;ctx.fillRect(x-11,y+5,22,15);
 ctx.fillStyle="#ffffff30";ctx.fillRect(x-8,y+7,5,9);
 ctx.fillStyle="#d7ad82";ctx.fillRect(x-8,y-10,16,16);
 ctx.fillStyle="#2a2527";ctx.fillRect(x-9,y-12,18,5);ctx.fillRect(x-10,y-8,4,5);
 ctx.font="17px sans-serif";ctx.textAlign="center";ctx.fillText(n.emoji,x,y+3);
 ctx.font="bold 10px Manrope";ctx.fillStyle="#fff";ctx.shadowColor="#111";ctx.shadowBlur=4;ctx.fillText(n.name,x,y-23);ctx.shadowBlur=0;ctx.textAlign="left";
}
function drawPlayer(){
 const x=Math.round(player.x-camera.x),y=Math.round(player.y-camera.y);
 const dir=player.dir||"down",moving=!!(keys.ArrowLeft||keys.ArrowRight||keys.ArrowUp||keys.ArrowDown||keys.a||keys.d||keys.w||keys.s||moveTouch.left||moveTouch.right||moveTouch.up||moveTouch.down);
 const phase=player.walk||0,bob=moving?Math.abs(Math.sin(phase*2))*1.6:Math.sin(Date.now()/520)*.55;
 const swing=moving?Math.sin(phase)*3:0;
 const px=(ox,oy,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x+ox),Math.round(y+oy+bob),w,h)};
 // Ground anchor and soft pixel shadow.
 ctx.fillStyle="#10191bb0";ctx.beginPath();ctx.ellipse(x,y+21,15,5,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#26343a";ctx.fillRect(x-10,y+18,20,3);
 // Boots and legs change silhouette with the walking cycle.
 const legA=moving?swing:0,legB=moving?-swing:0;
 if(dir==="up"){
   px(-9,12+legA,7,9,"#29313b");px(2,12+legB,7,9,"#29313b");
   px(-11,-1,22,20,"#31556a");px(-8,1,16,15,"#477c91");
   px(-7,-16,14,16,"#49352f");px(-10,-13,20,9,"#60453a");px(-7,-19,14,6,"#765344");
   px(-12,-4,5,10,"#49352f");px(7,-4,5,10,"#49352f");
   px(-8,-2,16,5,"#b58a54");px(-4,2,8,7,"#263e4d");
 }else if(dir==="left"||dir==="right"){
   const flip=dir==="left"?1:-1;
   px(-8,18+legA,7,9,"#29313b");px(1,18+legB,7,9,"#29313b");
   px(-10,3,20,18,"#31556a");px(-8,4,14,14,"#477c91");
   px(-12,5,5,12,"#d4ad79");px(7,6,5,10,"#31556a");
   px(-8,-14,16,17,"#d9b18a");px(-10,-17,18,8,"#49352f");
   px(flip===1?-10:3,-10,7,6,"#60453a");px(flip===1?-3:2,-7,3,3,"#342b2b");
   px(flip===1?-8:3,-3,3,2,"#f4e5c7");
   px(-11,1,19,4,"#b58a54");px(flip===1?3:-6,8,4,8,"#d9b66f");
 }else{
   px(-9,18+legA,7,9,"#29313b");px(2,18+legB,7,9,"#29313b");
   px(-12,3,24,18,"#31556a");px(-9,5,18,13,"#477c91");
   px(-15,6,5,12,"#d9b18a");px(10,6,5,12,"#d9b18a");
   px(-10,-15,20,19,"#d9b18a");
   px(-11,-18,22,8,"#49352f");px(-12,-12,5,9,"#49352f");px(7,-12,5,9,"#49352f");
   px(-8,-8,5,4,"#60453a");px(3,-8,5,4,"#60453a");
   px(-6,-5,3,3,"#352b2a");px(4,-5,3,3,"#352b2a");
   px(-3,0,6,2,"#9c665d");
   px(-12,2,24,5,"#b58a54");px(-3,7,6,12,"#d9b66f");
   px(-4,9,8,3,"#f0d28b");
 }
 // Small shoulder cape and bright academy clasp, visible from every direction.
 if(dir!=="up"){px(-13,4,4,10,"#263e4d");px(9,4,4,10,"#263e4d");}
 px(-2,3,4,4,"#f0d28b");
}
function render(){ctx.clearRect(0,0,viewW,viewH);let sx=Math.max(0,Math.floor(camera.x/TILE)-1),ex=Math.min(MAP_W,Math.ceil((camera.x+viewW)/TILE)+1),sy=Math.max(0,Math.floor(camera.y/TILE)-1),ey=Math.min(MAP_H,Math.ceil((camera.y+viewH)/TILE)+1);
 for(let ty=sy;ty<ey;ty++)for(let tx=sx;tx<ex;tx++)drawGroundTile(tx,ty,tx*TILE-camera.x,ty*TILE-camera.y);
 // Roads gain darker shoulders, stone edging and a worn centre.
 for(const s of streets){
  const rx=s.x-camera.x,ry=s.y-camera.y;
  ctx.fillStyle="#756b59";ctx.fillRect(rx-4,ry-4,s.w+8,s.h+8);
  ctx.fillStyle="#9a896c";ctx.fillRect(rx,ry,s.w,s.h);
  ctx.fillStyle="#c1ae88";ctx.fillRect(rx+3,ry+3,s.w-6,s.h-6);
  ctx.fillStyle="#b09a73";
  if(s.h>s.w){
   for(let yy=s.y+8;yy<s.y+s.h;yy+=34){ctx.fillStyle="#8e8067";ctx.fillRect(s.x+8-camera.x,yy-camera.y,5,15);ctx.fillRect(s.x+s.w-13-camera.x,yy-camera.y,5,15)}
   ctx.fillStyle="#d0bd96";for(let yy=s.y+12;yy<s.y+s.h;yy+=46)ctx.fillRect(s.x+s.w/2-2-camera.x,yy-camera.y,4,22);
  }else{
   for(let xx=s.x+8;xx<s.x+s.w;xx+=34){ctx.fillStyle="#8e8067";ctx.fillRect(xx-camera.x,s.y+8-camera.y,15,5);ctx.fillRect(xx-camera.x,s.y+s.h-13-camera.y,15,5)}
   ctx.fillStyle="#d0bd96";for(let xx=s.x+12;xx<s.x+s.w;xx+=46)ctx.fillRect(xx-camera.x,s.y+s.h/2-2-camera.y,22,4);
  }
 }
 // Highland outcrops and a timber crossing add a distinct landscape silhouette.
 for(let ty=sy;ty<ey;ty++)for(let tx=sx;tx<ex;tx++)drawHighland(tx,ty);
 drawBridge();
 // Trees and scattered low vegetation, seeded by map tile for stable placement.
 for(let ty=sy;ty<ey;ty++)for(let tx=sx;tx<ex;tx++)if(hash(tx,ty)>(tx<18?.87:.91)&&!isWater(tx,ty)&&!isRoad(tx*TILE+24,ty*TILE+24)){
  const x=tx*TILE+24-camera.x,y=ty*TILE+24-camera.y;
  if(x>-42&&x<viewW+42&&y>-45&&y<viewH+45)drawTree(x,y);
 }
 buildings.forEach(drawBuilding);npcs.forEach(drawNpc);drawPlayer();
 // Subtle atmospheric dusk tint, edge vignette and sparse firefly pixels.
 ctx.fillStyle="#17213b18";ctx.fillRect(0,0,viewW,viewH);
 for(let i=0;i<22;i++){const wx=(i*173+Math.floor(Date.now()/90)*(i%3+1))%(MAP_W*TILE),wy=(i*257+Math.floor(Date.now()/130)*(i%2+1))%(MAP_H*TILE),px=wx-camera.x,py=wy-camera.y;if(px>0&&px<viewW&&py>0&&py<viewH&&!isRoad(wx,wy)){ctx.fillStyle=i%3===0?"#f6d78a55":"#a8e8c344";ctx.fillRect(px,py,2,2)}}
 const vg=ctx.createRadialGradient(viewW/2,viewH/2,Math.min(viewW,viewH)*.2,viewW/2,viewH/2,Math.max(viewW,viewH)*.72);vg.addColorStop(0,"#101a2400");vg.addColorStop(1,"#101a2455");ctx.fillStyle=vg;ctx.fillRect(0,0,viewW,viewH);
 if(near){let x=near.x-camera.x,y=near.y-camera.y;ctx.strokeStyle="#f1d48b";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,32+Math.sin(Date.now()/180)*3,0,Math.PI*2);ctx.stroke()}drawMini()}
function drawMini(){mctx.fillStyle="#345d43";mctx.fillRect(0,0,220,160);mctx.fillStyle="#b6a17b";for(const s of streets)mctx.fillRect(s.x/(MAP_W*TILE)*220,s.y/(MAP_H*TILE)*160,s.w/(MAP_W*TILE)*220,s.h/(MAP_H*TILE)*160);mctx.fillStyle="#d5b77b";for(const b of buildings)mctx.fillRect(b.x/(MAP_W*TILE)*220,b.y/(MAP_H*TILE)*160,b.w/(MAP_W*TILE)*220,b.h/(MAP_H*TILE)*160);mctx.fillStyle="#fff";mctx.beginPath();mctx.arc(player.x/(MAP_W*TILE)*220,player.y/(MAP_H*TILE)*160,3,0,Math.PI*2);mctx.fill()}
function regionAt(){let n=getNearest();return n?.name||"Центральная площадь"}
function frame(t){let dt=Math.min((t-last)/1000||0,.04);last=t;let dx=0,dy=0;if(keys.ArrowLeft||keys.a||moveTouch.left)dx--;if(keys.ArrowRight||keys.d||moveTouch.right)dx++;if(keys.ArrowUp||keys.w||moveTouch.up)dy--;if(keys.ArrowDown||keys.s||moveTouch.down)dy++;if((dx||dy)&&$("interactionPanel").classList.contains("hidden")){let len=Math.hypot(dx,dy);dx/=len;dy/=len;let speed=player.speed*(keys.Shift?1.55:1);let nx=player.x+dx*speed*dt,ny=player.y+dy*speed*dt;if(!blocked(nx,player.y))player.x=nx;if(!blocked(player.x,ny))player.y=ny;player.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up");player.walk+=dt*12}camera.x=Math.max(0,Math.min(MAP_W*TILE-viewW,player.x-viewW/2));camera.y=Math.max(0,Math.min(MAP_H*TILE-viewH,player.y-viewH/2));near=getNearest();$("interactHint").textContent=near?(near.distance<78?"E — взаимодействовать: "+near.name:"Подойди ближе: "+near.name):"Исследуй город и ищи персонажей";$("hudZone").textContent=near?.name||"Центральная площадь";render();requestAnimationFrame(frame)}
function showPanel(html){$("interactionContent").innerHTML=html;$("interactionPanel").classList.remove("hidden")}
function closeInteraction(){$("interactionPanel").classList.add("hidden")}
function npcDialog(n){$("hudTask").textContent="Взаимодействие · "+n.name;let actions='<div class="action-row"><button class="game-btn primary" onclick="startRegionLesson(\''+n.id+'\')">Изучить темы района</button><button class="game-btn" onclick="giveQuest(\''+n.id+'\')">Поручение</button><button class="game-btn" onclick="closeInteraction()">Продолжить прогулку</button></div>';showPanel('<div class="npc-heading"><div class="npc-face">'+n.emoji+'</div><div><h2>'+n.name+'</h2><small>'+n.role+'</small></div></div><p>'+n.text+'</p>'+actions)}
function interact(){if($("interactionPanel").classList.contains("hidden")===false){closeInteraction();return}if(!near||near.distance>82)return;if(near.kind){buildingDialog(near);return}npcDialog(near)}
function buildingDialog(b){let map={academy:["Добро пожаловать в Академию Закона","Здесь начинается твой путь. Изучи основы и получи первое поручение.","Основы"],court:["Городской суд","Изучи судебную систему, судей, инстанции и судебные органы.","Суды"],police:["Управление полиции","Познакомься с задачами и полномочиями полиции и МВД.","МВД и полиция"],prosecutor:["Прокуратура","Изучи прокурорский надзор, систему и функции прокуратуры.","Прокуратура"],library:["Библиотека Кодекса","Здесь хранятся все учебные темы. Выбирай любую и повторяй материал.","ALL"],investigation:["Следственный центр","Изучи органы предварительного расследования, дознание и следствие.","Расследование"],guard:["Форт национальной гвардии","Изучи Росгвардию, её устройство и правовой статус.","Росгвардия"]};let a=map[b.kind];showPanel('<div class="npc-heading"><div class="npc-face">'+b.icon+'</div><div><h2>'+a[0]+'</h2><small>Здание · '+b.name+'</small></div></div><p>'+a[1]+'</p><button class="game-btn primary" onclick="startRegionLesson(\''+a[2]+'\')">Войти и изучать →</button><button class="game-btn" onclick="startBuildingQuiz(\''+a[2]+'\')">Пройти испытание</button>')}
function giveQuest(id){
 if(state.activeQuest?.story){showPanel('<h2>Сначала заверши главу</h2><p>У тебя уже есть основное сюжетное поручение. Закончи его, чтобы не потерять ход расследования.</p><button class="game-btn primary" onclick="startStoryChapter()">Вернуться к делу →</button>');return}
 const npc=npcs.find(n=>n.id===id),chapter=currentChapter();
 const map={mentor:"Основы",judge:"Суды",officer:"МВД и полиция",prosecutorNpc:"Прокуратура",librarian:"ALL",investigator:"Расследование",guardNpc:"Росгвардия"};
 const group=chapter?.npc===id?chapter.group:(map[id]||"ALL");
 const q=data.find(x=>x[3]===group&&!state.done.includes(x[0]))||data.find(x=>x[3]===group);
 if(!q){showPanel("<h2>Поручение выполнено!</h2><p>Ты изучил все темы этого направления. Отличная работа!</p>");return}
 state.activeQuest={id:npc?.name||"Городской архив",question:q[0],group};save();
 showPanel('<h2>Новое поручение</h2><p>'+(npc?.name||"Наставник")+' предлагает изучить тему:</p><div class="answer-content">'+escapeHtml(q[1])+'</div><button class="game-btn primary" onclick="openLesson('+q[0]+')">Принять и изучить →</button>');
}
function startRegionLesson(group){let list=group==="ALL"?data:data.filter(q=>q[3]===group);if(!list.length)list=data;let html='<h2>'+(group==="ALL"?"Библиотека Кодекса":group)+'</h2><p>Выбери тему. Изучение и повторение проходят прямо здесь, не покидая открытый мир.</p><div style="max-height:42vh;overflow:auto">';for(const q of list){html+='<button class="option" onclick="openLesson('+q[0]+')">'+(state.done.includes(q[0])?"✓ ":"")+q[0]+". "+escapeHtml(q[1])+'</button>'}html+='</div>';showPanel(html)}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function practiceCase(q){
 const cases={
 "Основы":"На площади произошёл спор: один участник просит сотрудника органа немедленно решить вопрос, который не относится к его полномочиям. Определи компетентный орган, правовое основание действий и способ обжалования.",
 "Суды":"Две стороны не согласны с решением по делу. Разбери, какой суд рассматривает дело, чем отличаются первая и проверочная инстанции и почему решение должно приниматься независимо.",
 "Конституционный Суд":"Гражданин считает, что применённая в его деле норма противоречит Конституции. Объясни назначение конституционного контроля и какие условия важны для обращения.",
 "Верховный Суд":"После рассмотрения дела участник изучает возможность дальнейшего пересмотра. Разграничь компетенцию Верховного Суда и обычное повторное рассмотрение дела.",
 "Арбитраж":"Две организации спорят об исполнении договора. Определи характер спора, возможную судебную систему и значение доказательств и процессуальных сроков.",
 "Прокуратура":"Поступило обращение о возможном нарушении закона органом власти. Определи задачи прокурорского надзора, пределы полномочий прокурора и возможные меры реагирования.",
 "Расследование":"Получено сообщение о признаках преступления. Объясни, какие решения принимаются в рамках проверки сообщения, чем отличаются дознание и предварительное следствие и почему важна фиксация доказательств.",
 "МВД и полиция":"Гражданин обратился за помощью, а сотрудник полиции должен проверить сообщение. Назови законные цели, пределы полномочий, гарантии прав гражданина и порядок обжалования.",
 "Военная полиция":"Возник вопрос о поддержании правопорядка в воинской части. Определи специальную сферу компетенции военной полиции и отличие её задач от полиции МВД.",
 "Безопасность":"Поступила информация об угрозе безопасности государства. Разграничь компетенцию органов безопасности и иных органов, подчеркни законность и соблюдение прав человека.",
 "Росгвардия":"На охраняемом объекте возникла ситуация, требующая реагирования. Определи задачи Росгвардии, правовые основания действий и пределы применения полномочий."
 };
 return cases[q[3]]||"Представь, что гражданин обратился в компетентный орган. Определи юридически значимые обстоятельства, применимые нормы, полномочия должностного лица, гарантии прав человека и порядок обжалования.";
}
function openLesson(n){
 let q=data.find(x=>x[0]===n);if(!q)return;state.currentTopic=n;
 const answer=q[2]+'\\n\\nКАК РАСКРЫТЬ ОТВЕТ НА ЭКЗАМЕНЕ\\n1. Дай точное определение понятия или назови правовую основу.\\n2. Раскрой основные признаки, задачи и принципы.\\n3. Укажи компетентный орган, его полномочия и установленные законом пределы.\\n4. Объясни гарантии прав граждан, контроль и возможность обжалования.\\n5. Сделай краткий вывод, связав норму права с практической задачей.\\n\\nПРАКТИЧЕСКАЯ СИТУАЦИЯ\\n'+practiceCase(q)+'\\n\\nПлан разбора: установи факты; определи правовой вопрос; найди компетентный орган и применимые нормы; проверь основания и процедуру; укажи гарантии и способ обжалования. Не подменяй факты предположениями.';
 showPanel('<div class="lesson-meta">ТЕМА '+q[0]+' ИЗ '+data.length+' · '+escapeHtml(q[3])+'</div><h2>'+escapeHtml(q[1])+'</h2><p>Полный конспект, структура ответа и учебная практическая ситуация. Сначала попробуй ответить самостоятельно.</p><button class="game-btn primary" id="revealLesson" onclick="document.getElementById(\'lessonAnswer\').classList.remove(\'hidden\');this.classList.add(\'hidden\');document.getElementById(\'lessonRating\').classList.remove(\'hidden\')">Открыть полный разбор ↓</button><div id="lessonAnswer" class="answer-content hidden">'+escapeHtml(answer)+'</div><div id="lessonRating" class="hidden"><p>Насколько хорошо ты понял тему и можешь разобрать ситуацию?</p><button class="game-btn" onclick="rateLesson('+n+',0)">Нужно повторить</button><button class="game-btn" onclick="rateLesson('+n+',1)">Почти понял</button><button class="game-btn primary" onclick="rateLesson('+n+',2)">Усвоил ✓</button></div><button class="game-btn" onclick="startOneQuestion('+n+')">Проверить себя</button><button class="game-btn" onclick="closeInteraction()">Закрыть</button>');
}
function rateLesson(n,r){
 const q=data.find(x=>x[0]===n);
 if(r===2){if(!state.done.includes(n)){state.done.push(n);state.xp+=10}state.review[n]=Date.now()+3*86400000}
 else if(r===1){state.misses[n]=(state.misses[n]||0)+1;state.review[n]=Date.now()+86400000}
 else{state.misses[n]=(state.misses[n]||0)+1;state.review[n]=Date.now()+60000}
 let message=r===2?"+10 XP. Тема освоена.":"Тема осталась в очереди повторения. Сюжетное поручение сохранено.";
 if(state.activeQuest?.question===n&&state.activeQuest.story){
  if(r===2){
   const ch=currentChapter(),remaining=ch?data.filter(x=>x[3]===ch.group&&!state.done.includes(x[0])):[];
   if(!remaining.length){state.storyStage++;state.activeQuest=null;message+=" Глава завершена! Открыта следующая глава."}
   else{state.activeQuest.question=remaining[0][0];message+=" Следующая тема главы: "+remaining[0][1]}
  }
 }else if(state.activeQuest?.question===n&&r===2){state.quests.push(state.activeQuest.id+":"+n);state.activeQuest=null}
 save();
 showPanel('<h2>'+(r===2?"Прогресс сохранён":"Нужно повторить")+'</h2><p>'+escapeHtml(message)+'</p><button class="game-btn primary" onclick="closeInteraction()">Вернуться в мир</button>');
}
let quiz={list:[],pos:0,score:0};
function startBuildingQuiz(group){quiz.list=(group==="ALL"?data:data.filter(q=>q[3]===group)).sort(()=>Math.random()-.5).slice(0,5);if(!quiz.list.length)quiz.list=data.slice(0,5);quiz.pos=0;quiz.score=0;quizShow()}
function startOneQuestion(n){quiz.list=[data.find(q=>q[0]===n)];quiz.pos=0;quiz.score=0;quizShow()}
function quizShow(){let q=quiz.list[quiz.pos];if(!q){showPanel('<h2>Испытание завершено!</h2><p>Результат: '+quiz.score+' из '+quiz.list.length+'. Набрано '+(quiz.score*5)+' XP.</p><button class="game-btn primary" onclick="closeInteraction()">Вернуться в город</button>');return}let others=data.filter(x=>x[0]!==q[0]).sort(()=>Math.random()-.5).slice(0,3);let opts=[{t:q[2],ok:true},...others.map(x=>({t:x[2],ok:false}))].sort(()=>Math.random()-.5);showPanel('<div class="lesson-meta">ИСПЫТАНИЕ '+(quiz.pos+1)+' / '+quiz.list.length+'</div><h2>'+escapeHtml(q[1])+'</h2><p>Выбери верное юридическое положение. После ответа откроется полный разбор.</p>'+opts.map((o,i)=>'<button class="option" onclick="quizAnswer('+i+','+o.ok+')">'+escapeHtml(o.t.slice(0,180))+(o.t.length>180?"…":"")+'</button>').join("")+'<div id="quizFeedback"></div>')}
function quizAnswer(i,ok){document.querySelectorAll(".option").forEach(b=>b.disabled=true);document.querySelectorAll(".option")[i].classList.add(ok?"good":"bad");const q=quiz.list[quiz.pos];if(ok){quiz.score++;if(!state.solved.includes(q[0])){state.solved.push(q[0]);state.xp+=5}state.review[q[0]]=Date.now()+86400000}else{state.misses[q[0]]=(state.misses[q[0]]||0)+1;state.review[q[0]]=Date.now()+60000}save();$("quizFeedback").innerHTML='<p>'+(ok?"Верно! +5 XP.":"Ответ неверный. Ниже правильное объяснение.")+'</p><div class="answer-content">'+escapeHtml(q[2])+'</div><button class="game-btn primary" onclick="quiz.pos++;quizShow()">Следующий вопрос →</button>'}
function toggleHelp(){$("helpContent").classList.toggle("hidden")}
function setMove(dir,on){moveTouch[dir]=on}
window.addEventListener("keydown",e=>{let k=e.key.length===1?e.key.toLowerCase():e.key;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();if(e.key==="Escape"){closeInteraction();return}if(e.repeat)return;keys[k]=true;if(k==="e"||k===" "){interact()}});
window.addEventListener("keyup",e=>{let k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=false});
document.querySelectorAll("[data-move]").forEach(b=>{let d=b.dataset.move;b.addEventListener("pointerdown",e=>{e.preventDefault();setMove(d,true)});["pointerup","pointercancel","pointerleave"].forEach(ev=>b.addEventListener(ev,()=>setMove(d,false)))});
$("touchInteract").addEventListener("pointerdown",e=>{e.preventDefault();interact()});
canvas.addEventListener("pointerdown",e=>{if(!("ontouchstart"in window)) {let r=canvas.getBoundingClientRect(),tx=e.clientX-r.left+camera.x,ty=e.clientY-r.top+camera.y;let target=[...npcs,...buildings].map(o=>({...o,d:Math.hypot(tx-(o.x+(o.w?o.w/2:0)),ty-(o.y+(o.h?o.h/2:0)))})).sort((a,b)=>a.d-b.d)[0];if(target&&target.d<150){let x=target.x+(target.w?target.w/2:0),y=target.y+(target.h?target.h/2:0);let dx=player.x-x,dy=player.y-y,l=Math.hypot(dx,dy)||1;player.x=x+dx/l*65;player.y=y+dy/l*65;}}});
function loopStart(){updateHud();requestAnimationFrame(frame);$("questPanel").innerHTML='<b>Знакомство с академией</b><p>Найди наставника на площади и поговори с ним.</p>'}
loopStart();
// Fix interaction range: measure distance to the nearest point on a building,
// not to its centre (which could be unreachable behind the collision boundary).
function getNearest(){
  let best=null,dist=Infinity;
  for(const o of [...npcs,...buildings]){
    let x,y,d;
    if(o.w&&o.h){x=Math.max(o.x,Math.min(player.x,o.x+o.w));y=Math.max(o.y,Math.min(player.y,o.y+o.h));d=Math.hypot(player.x-x,player.y-y)}
    else{x=o.x;y=o.y;d=Math.hypot(player.x-x,player.y-y)}
    if(d<dist){best=o;dist=d}
  }
  return best?{...best,x:best.w?Math.max(best.x,Math.min(player.x,best.x+best.w)):best.x,y:best.h?Math.max(best.y,Math.min(player.y,best.y+best.h)):best.y,distance:dist}:null;
}
// NPC lesson links now use the actual subject groups rather than NPC IDs.
const storyChapters=[
 {group:"Основы",npc:"mentor",title:"Глава I. Дело начинается",brief:"В Архиве пропал реестр обращений. Наставник просит выяснить, кто и в каких пределах вправе защищать законность.",scene:"Не спеши искать виновного. Сначала выясни, что именно произошло, какие органы существуют и чем различаются их задачи. Законность начинается с компетенции и процедуры."},
 {group:"Суды",npc:"judge",title:"Глава II. Путь к правосудию",brief:"Жители спорят о том, кто вправе разрешить их дело. Судья Мария предлагает восстановить маршрут дела по судебной системе.",scene:"Разберись, какой суд компетентен, что такое звено и инстанция, и почему правосудие нельзя поручить административному органу."},
 {group:"Конституционный Суд",npc:"mentor",title:"Глава III. Проверка основ",brief:"В архиве нашли спор о конституционности нормы. Нужно понять роль конституционного контроля.",scene:"Изучи назначение Конституционного Суда, его компетенцию и юридическое значение решений. Не смешивай конституционный контроль с пересмотром обычного дела."},
 {group:"Верховный Суд",npc:"judge",title:"Глава IV. Высшая инстанция",brief:"В деле обнаружены вопросы единообразия судебной практики. Судья объясняет роль Верховного Суда.",scene:"Сопоставь полномочия Верховного Суда, виды судопроизводства и функции судебных инстанций."},
 {group:"Арбитраж",npc:"librarian",title:"Глава V. Спор в торговом квартале",brief:"Две компании не могут договориться об исполнении договора. Библиотекарь собирает материалы для учебного дела.",scene:"Определи, какие споры рассматривают арбитражные суды, как устроена система и зачем участникам соблюдать процессуальные правила."},
 {group:"Прокуратура",npc:"prosecutorNpc",title:"Глава VI. Законность под надзором",brief:"Поступило обращение о возможном нарушении закона. Помощник прокурора просит изучить надзор и меры реагирования.",scene:"Разграничь надзор, уголовное преследование и участие прокурора в суде. Помни о пределах компетенции."},
 {group:"Расследование",npc:"investigator",title:"Глава VII. Следы и доказательства",brief:"Поступило сообщение о возможном преступлении. Следователь предлагает пройти путь от сообщения до процессуального решения.",scene:"Изучи проверку сообщения, подследственность, дознание и предварительное следствие. Доказательства должны собираться и проверяться законным способом."},
 {group:"МВД и полиция",npc:"officer",title:"Глава VIII. Безопасность города",brief:"Жители сообщают о разных происшествиях. Сотрудник полиции предлагает определить законные задачи и границы полномочий.",scene:"Разбери задачи полиции, права и обязанности сотрудников, основания мер принуждения и гарантии граждан."},
 {group:"Военная полиция",npc:"guardNpc",title:"Глава IX. Военный гарнизон",brief:"В гарнизоне возник вопрос о поддержании воинской дисциплины и правопорядка.",scene:"Изучи особую сферу деятельности военной полиции, её задачи, организацию и отличие от иных органов."},
 {group:"Безопасность",npc:"mentor",title:"Глава X. Рубеж безопасности",brief:"Город получил сообщение о потенциальной угрозе безопасности. Наставник поручает разобраться в системе органов безопасности.",scene:"Разграничь задачи ФСБ, внешней разведки и государственной охраны. Важны законность, контроль и права человека."},
 {group:"Росгвардия",npc:"guardNpc",title:"Глава XI. Последний рубеж",brief:"Финальная проверка посвящена Росгвардии и её месту в системе правоохранительных органов.",scene:"Раскрой задачи, структуру, правовой статус и пределы полномочий Росгвардии. Заверши расследование, сопоставив компетенцию всех изученных органов."}
];
function currentChapter(){return storyChapters[state.storyStage]||null}
function updateQuestPanel(){
 const ch=currentChapter();
 if(!ch){$("questPanel").innerHTML="<b>Кампания завершена ✓</b><p>Ты прошёл все 11 глав и изучил все направления.</p>";$("hudTask").textContent="Сюжет завершён · Хранитель Кодекса";return}
 const total=data.filter(q=>q[3]===ch.group).length,done=data.filter(q=>q[3]===ch.group&&state.done.includes(q[0])).length;
 if(state.activeQuest?.story){const q=data.find(x=>x[0]===state.activeQuest.question);$("questPanel").innerHTML='<b>'+ch.title+'</b><p>Изучи тему: '+(q?q[1]:"следующая тема")+'</p><small>'+done+' / '+total+' тем главы освоено</small>'}
 else if(state.activeQuest){const q=data.find(x=>x[0]===state.activeQuest.question);$("questPanel").innerHTML='<b>Дополнительное поручение</b><p>'+(q?q[1]:"Вернись к персонажу за заданием")+'</p><small>Основная глава: '+ch.title+'</small>'}
 else $("questPanel").innerHTML='<b>'+ch.title+'</b><p>'+ch.brief+'</p><small>'+done+' / '+total+' тем главы освоено · поговори с '+(npcs.find(n=>n.id===ch.npc)?.name||"персонажем")+'</small>';
 $("hudTask").textContent="Сюжет · "+ch.title;
}
function startStoryChapter(){
 const ch=currentChapter();
 if(!ch){showPanel('<h2>Хроники завершены!</h2><p>Ты прошёл все главы и освоил учебные направления. Теперь можно повторять темы, проходить испытания и исследовать город.</p><button class="game-btn primary" onclick="closeInteraction()">Вернуться в город</button>');return}
 const q=data.find(x=>x[3]===ch.group&&!state.done.includes(x[0]));
 if(!q){state.storyStage++;state.activeQuest=null;save();startStoryChapter();return}
 state.activeQuest={id:ch.title,question:q[0],group:ch.group,story:true};save();
 const done=data.filter(x=>x[3]===ch.group&&state.done.includes(x[0])).length,total=data.filter(x=>x[3]===ch.group).length;
 showPanel('<div class="lesson-meta">СЮЖЕТ · ГЛАВА '+(state.storyStage+1)+' / '+storyChapters.length+' · '+done+'/'+total+'</div><h2>'+ch.title+'</h2><p>'+ch.brief+'</p><div class="answer-content">'+escapeHtml(ch.scene)+'\\n\\nТвоя учебная цель: '+escapeHtml(q[1])+'</div><button class="game-btn primary" onclick="openLesson('+q[0]+')">Разобрать дело и изучить тему →</button>');
}
function npcDialog(n){
 const ch=currentChapter();
 if(!ch){showPanel('<div class="terraria-dialog"><div class="terraria-portrait">'+n.emoji+'</div><div class="terraria-talk"><div class="terraria-name">'+escapeHtml(n.name)+' <small>· '+escapeHtml(n.role)+'</small></div><div class="terraria-line">Ты завершил все главы Хроник Правосудия. Спасибо, что помог восстановить Кодекс знаний! Теперь можно повторять билеты и проходить испытания.</div><div class="terraria-actions"><button class="game-btn primary" onclick="startRegionLesson(\'ALL\')">Открыть Кодекс</button><button class="game-btn" onclick="closeInteraction()">До встречи</button></div></div></div>');return}
 $("hudTask").textContent="Сюжет · "+ch.title;
 const isGuide=ch.npc===n.id,groups={mentor:"Основы",judge:"Суды",officer:"МВД и полиция",prosecutorNpc:"Прокуратура",librarian:"ALL",investigator:"Расследование",guardNpc:"Росгвардия"},group=isGuide?ch.group:(groups[n.id]||"ALL");
 const line=isGuide?ch.scene:n.text;
 const actions=(isGuide?'<button class="game-btn primary" onclick="startStoryChapter()">Продолжить сюжет →</button>':'')+'<button class="game-btn" onclick="startRegionLesson(\''+group+'\')">Обсудить учебные темы</button><button class="game-btn" onclick="giveQuest(\''+n.id+'\')">Дополнительное поручение</button><button class="game-btn" onclick="closeInteraction()">До встречи</button>';
 showPanel('<div class="terraria-dialog"><div class="terraria-portrait">'+n.emoji+'</div><div class="terraria-talk"><div class="terraria-name">'+escapeHtml(n.name)+' <small>· '+escapeHtml(n.role)+'</small></div><div class="terraria-line">'+escapeHtml(line)+'</div><div class="terraria-actions">'+actions+'</div></div></div>');
}

// Migrate saves created by the first one-ticket-per-chapter campaign.
const firstIncompleteChapter=storyChapters.findIndex(ch=>data.some(q=>q[3]===ch.group&&!state.done.includes(q[0])));
state.storyStage=firstIncompleteChapter<0?storyChapters.length:firstIncompleteChapter;
if(state.activeQuest?.story&&currentChapter()?.group!==state.activeQuest.group)state.activeQuest=null;
// Restore the current campaign objective when loading an existing save.
updateQuestPanel();
