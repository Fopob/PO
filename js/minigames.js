// World mini-games: self-contained, keyboard- and touch-friendly.
(()=>{
  const $=id=>document.getElementById(id);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const today=()=>new Date().toISOString().slice(0,10);
  let round={items:[],index:0,score:0,locked:false,opened:[],matched:[],timer:null,left:20};
  const cards=[
    ["Законность","Действия органов власти должны иметь правовое основание."],
    ["Независимость суда","Судьи принимают решения независимо и подчиняются Конституции и закону."],
    ["Презумпция невиновности","Виновность устанавливается вступившим в силу приговором суда."],
    ["Прокурорский надзор","Надзор за соблюдением Конституции и исполнением законов."],
    ["Права граждан","Государственные органы обязаны соблюдать и защищать права человека."],
    ["Подследственность","Правила, определяющие, какой орган расследует конкретную категорию дел."]
  ];
  const cases=[
    {q:"Гражданин просит объяснить причину проверки документов. Как поступить сотруднику?",a:["Спокойно разъяснить законное основание и свои полномочия","Отказаться что-либо объяснять","Потребовать выполнить любое распоряжение"],ok:0,why:"Общение должно быть законным, уважительным и понятным; полномочия не бывают произвольными."},
    {q:"В учебной ситуации обнаружена ошибка в оформлении документа. Что правильнее?",a:["Проверить требования и исправить документ установленным порядком","Скрыть ошибку","Игнорировать замечание"],ok:0,why:"Документы оформляются по установленным правилам, а ошибки исправляются прозрачно."},
    {q:"Сторона не согласна с судебным решением. Какой общий правовой путь предусмотрен?",a:["Использовать предусмотренный законом порядок обжалования","Самостоятельно отменить решение","Обратиться к случайному должностному лицу"],ok:0,why:"Несогласие с судебным актом разрешается через предусмотренные процессуальным законом процедуры."},
    {q:"Орган власти получил обращение гражданина. Какой принцип важен при его рассмотрении?",a:["Рассмотреть обращение в установленном порядке и срок","Не регистрировать его","Ответить только устно без проверки"],ok:0,why:"Обращения рассматриваются по установленной процедуре с соблюдением сроков и компетенции."}
  ];
  function panel(html){showPanel('<div class="mini-game">'+html+'</div>')}
  function menu(){
    panel('<div class="mini-kicker">АКТИВНОСТИ ГОРОДА</div><h2>Игры и испытания</h2><p>Короткие учебные мини-игры. За результат начисляется опыт, а прогресс сохраняется.</p><div class="mini-menu"><button class="mini-tile" onclick="worldMini.startBlitz()"><span>⚡</span><b>Правовой блиц</b><small>5 вопросов на время</small></button><button class="mini-tile" onclick="worldMini.startMemory()"><span>🧠</span><b>Пары Кодекса</b><small>Найди 6 совпадающих пар</small></button><button class="mini-tile" onclick="worldMini.startCases()"><span>⚖️</span><b>Разбор ситуации</b><small>Выбери законное решение</small></button></div><p class="mini-note">Совет: мини-игры помогают повторять темы, но не заменяют изучение полного материала.</p>');
  }
  function award(id,points){
    const day= today(); state.minigameRewards=state.minigameRewards||{};
    if(state.minigameRewards[id]===day){save();return 0}
    state.minigameRewards[id]=day;state.xp=(state.xp||0)+points;save();return points;
  }
  function startBlitz(){
    const pool=[...data].sort(()=>Math.random()-.5).slice(0,5);
    round={items:pool,index:0,score:0,locked:false};
    blitzQuestion();
  }
  function blitzQuestion(){
    const q=round.items[round.index];
    if(!q){const got=award("blitz",round.score*6);panel('<div class="mini-kicker">БЛИЦ ЗАВЕРШЁН</div><h2>Результат: '+round.score+' / 5</h2><p>'+ (got?('Начислено +'+got+' XP.'):'Награда за эту игру сегодня уже получена.')+'</p><button class="game-btn primary" onclick="worldMini.menu()">В меню игр</button>');return}
    const opts=[{t:q[2],ok:true},...data.filter(x=>x[0]!==q[0]).sort(()=>Math.random()-.5).slice(0,3).map(x=>({t:x[2],ok:false}))].sort(()=>Math.random()-.5);
    panel('<div class="mini-kicker">ПРАВОВОЙ БЛИЦ · '+(round.index+1)+'/5</div><div class="mini-progress"><i style="width:'+round.index/5*100+'%"></i></div><h2>'+esc(q[1])+'</h2><p>Выбери верное объяснение.</p>'+opts.map((o,i)=>'<button class="option" onclick="worldMini.answerBlitz('+i+','+o.ok+')">'+esc(o.t)+'</button>').join("")+'<div id="miniFeedback"></div>');
  }
  function answerBlitz(i,ok){
    if(round.locked)return;round.locked=true;
    const b=document.querySelectorAll(".mini-game .option")[i];if(b)b.classList.add(ok?"good":"bad");
    if(ok)round.score++;
    $("miniFeedback").innerHTML='<p>'+(ok?'Верно!':'Не совсем — правильный ответ был среди вариантов.')+'</p><button class="game-btn primary" onclick="worldMini.nextBlitz()">Далее →</button>';
  }
  function nextBlitz(){round.index++;round.locked=false;blitzQuestion()}
  function startMemory(){
    const deck=cards.flatMap((c,i)=>[{id:i,label:c[0],type:"term"},{id:i,label:c[1],type:"meaning"}]).sort(()=>Math.random()-.5);
    round={deck,opened:[],matched:[],moves:0,locked:false};
    memoryBoard();
  }
  function memoryBoard(){
    panel('<div class="mini-kicker">ПАРЫ КОДЕКСА</div><h2>Найди соответствия</h2><p>Открой две карточки: термин и его объяснение.</p><div class="memory-grid">'+round.deck.map((c,i)=>'<button class="memory-card '+(round.matched.includes(i)?'matched':'')+'" '+(round.matched.includes(i)?'disabled':'')+' onclick="worldMini.flip('+i+')">'+(round.opened.includes(i)||round.matched.includes(i)?esc(c.label):'§')+'</button>').join("")+'</div><p>Ходы: '+round.moves+' · Найдено пар: '+round.matched.length/2+' / 6</p>');
  }
  function flip(i){
    if(round.locked||round.opened.includes(i)||round.matched.includes(i))return;
    round.opened.push(i);
    if(round.opened.length===2){
      round.moves++;const [a,b]=round.opened;
      if(round.deck[a].id===round.deck[b].id&&round.deck[a].type!==round.deck[b].type){
        round.matched.push(a,b);round.opened=[];
        if(round.matched.length===12){const pts=Math.max(15,60-round.moves*2),got=award("memory",pts);panel('<div class="mini-kicker">ВСЕ ПАРЫ НАЙДЕНЫ</div><h2>Отличная память!</h2><p>Количество ходов: '+round.moves+'. '+(got?'Награда: +'+got+' XP.':'Награда за сегодня уже получена.')+'</p><button class="game-btn primary" onclick="worldMini.menu()">В меню игр</button>');return}
        memoryBoard();return;
      }
      round.locked=true;memoryBoard();
      setTimeout(()=>{round.opened=[];round.locked=false;memoryBoard()},850);return;
    }
    memoryBoard();
  }
  function startCases(){round={items:[...cases].sort(()=>Math.random()-.5),index:0,score:0,locked:false};caseQuestion()}
  function caseQuestion(){
    const c=round.items[round.index];
    if(!c){const got=award("cases",round.score*12);panel('<div class="mini-kicker">РАЗБОР ЗАВЕРШЁН</div><h2>'+round.score+' / 4 верных решений</h2><p>'+(got?'Начислено +'+got+' XP.':'Награда за сегодня уже получена.')+'</p><button class="game-btn primary" onclick="worldMini.menu()">В меню игр</button>');return}
    panel('<div class="mini-kicker">РАЗБОР СИТУАЦИИ · '+(round.index+1)+'/4</div><div class="mini-progress"><i style="width:'+round.index/4*100+'%"></i></div><h2>'+esc(c.q)+'</h2>'+c.a.map((a,i)=>'<button class="option" onclick="worldMini.answerCase('+i+')">'+esc(a)+'</button>').join("")+'<div id="miniFeedback"></div>');
  }
  function answerCase(i){
    if(round.locked)return;round.locked=true;const c=round.items[round.index],ok=i===c.ok;if(ok)round.score++;
    document.querySelectorAll(".mini-game .option")[i]?.classList.add(ok?"good":"bad");
    $("miniFeedback").innerHTML='<p><b>'+(ok?'Верно.':'Подумай ещё раз.')+'</b> '+esc(c.why)+'</p><button class="game-btn primary" onclick="worldMini.nextCase()">Следующая ситуация →</button>';
  }
  function nextCase(){round.index++;round.locked=false;caseQuestion()}
  window.worldMini={menu,startBlitz,answerBlitz,nextBlitz,startMemory,flip,startCases,answerCase,nextCase};
  const styleButton=document.createElement("button");styleButton.className="world-games-button";styleButton.type="button";styleButton.innerHTML="✦ <span>Мини-игры</span>";styleButton.addEventListener("click",menu);
  const attach=()=>{const wrap=$("world")?.parentElement;if(wrap&&!document.querySelector(".world-games-button"))wrap.appendChild(styleButton)};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",attach);else attach();
  // Restore safe defaults if an old save is incomplete.
  state.minigameRewards=state.minigameRewards||{};
})();