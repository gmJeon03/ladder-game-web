(() => {
  "use strict";

  const THEMES = {
    "핑크 파스텔": {
      bg: "#FFF7FB", card: "#FFFFFF", text: "#4B4050", muted: "#8B7E91",
      primary: "#FF8FB1", primaryActive: "#FF739F", secondary: "#A9D9FF", secondaryActive: "#8BCBFF",
      accent: "#B9A7FF", border: "#E9DCE8", ladderBg: "#FFFDFE", ladderLine: "#766A7B",
      cards: ["#FFE8F0", "#E8F5FF", "#FFF3D9", "#EAF9EE", "#F0EAFE"],
      confetti: ["#FF8FB1", "#A9D9FF", "#FFD97D", "#9BE7C4", "#B9A7FF", "#FFB38A"]
    },
    "하늘 구름": {
      bg: "#F1F9FF", card: "#FFFFFF", text: "#355064", muted: "#728B9D",
      primary: "#75C9FF", primaryActive: "#56B9F5", secondary: "#A8E5D1", secondaryActive: "#8AD7BE",
      accent: "#C6B8FF", border: "#D6EAF7", ladderBg: "#FBFEFF", ladderLine: "#5F7C8D",
      cards: ["#E1F4FF", "#E9FBFF", "#E8F7F2", "#FFF5D9", "#EEE9FF"],
      confetti: ["#75C9FF", "#A8E5D1", "#FFD77A", "#C6B8FF", "#FFB8D0", "#91D9F8"]
    },
    "민트 숲": {
      bg: "#F3FBF7", card: "#FFFFFF", text: "#38584B", muted: "#728C80",
      primary: "#79D5AE", primaryActive: "#5BC79A", secondary: "#FFD58C", secondaryActive: "#F4C568",
      accent: "#A8D8FF", border: "#D8ECE2", ladderBg: "#FCFFFD", ladderLine: "#5D786C",
      cards: ["#E2F8EE", "#E9F6FF", "#FFF3D8", "#F1EBFF", "#FFE9E2"],
      confetti: ["#79D5AE", "#FFD58C", "#A8D8FF", "#D2B7FF", "#FFB79D", "#A9E7C8"]
    },
    "보라 별빛": {
      bg: "#F8F4FF", card: "#FFFFFF", text: "#514568", muted: "#887C9B",
      primary: "#B79CFF", primaryActive: "#A586F6", secondary: "#FFB7D1", secondaryActive: "#F79CBF",
      accent: "#91D9FF", border: "#E5DCF4", ladderBg: "#FEFCFF", ladderLine: "#75698B",
      cards: ["#EEE7FF", "#FFE9F2", "#E5F5FF", "#FFF2D9", "#E9F8EE"],
      confetti: ["#B79CFF", "#FFB7D1", "#91D9FF", "#FFD47A", "#94E0BE", "#D8B5FF"]
    }
  };

  const SPEEDS = { "느리게": 165, "보통": 105, "빠르게": 62 };
  const PARTICIPANT_ICONS = ["🐰","🐻","🐱","🐶","🐼","🦊","🐸","🐯","🐨","🐹","🐧","🦁","🐵","🐮","🐷","🐣","🦄","🐙","🐳","🦋"];
  const RESULT_ICONS = ["🎁","⭐","🍀","🍭","🎈","💎","🌈","🏆","🍰","🎀"];
  const BGM_TRACKS = [
    ["Arcade Dash", "bgm/01_Arcade_Dash.mp3"],
    ["Pixel Party", "bgm/02_Pixel_Party.mp3"],
    ["Lucky Tension", "bgm/03_Lucky_Tension.mp3"],
    ["Retro Quest", "bgm/04_Retro_Quest.mp3"],
    ["Starry Bonus", "bgm/05_Starry_Bonus.mp3"]
  ];

  const state = {
    screen: "start",
    theme: localStorage.getItem("ladder-theme") || "핑크 파스텔",
    speed: localStorage.getItem("ladder-speed") || "보통",
    sfxEnabled: localStorage.getItem("ladder-sfx") !== "false",
    bgmEnabled: localStorage.getItem("ladder-bgm") !== "false",
    bgmTrack: localStorage.getItem("ladder-track") || "Arcade Dash",
    gameTitle: "",
    count: 0,
    players: [],
    results: [],
    icons: {},
    positions: {},
    usedPositions: new Set(),
    turnPlayers: [],
    currentPlayer: null,
    rows: 30,
    columns: 0,
    ladder: [],
    completed: new Set(),
    revealed: new Set(),
    colors: {},
    activeAnimations: new Map(),
    renderRaf: 0,
    confetti: [],
    confettiRaf: 0,
    transitionLocked: false
  };

  const app = document.getElementById("app");
  const fileInput = document.getElementById("settings-file-input");
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  const bgm = new Audio();
  bgm.loop = true;
  bgm.volume = 0.22;
  bgm.preload = "auto";
  let audioUnlocked = false;
  let audioCtx = null;

  function esc(value) {
    return String(value ?? "").replace(/[&<>'"]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[ch]));
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  function persistPreferences() {
    localStorage.setItem("ladder-theme", state.theme);
    localStorage.setItem("ladder-speed", state.speed);
    localStorage.setItem("ladder-sfx", String(state.sfxEnabled));
    localStorage.setItem("ladder-bgm", String(state.bgmEnabled));
    localStorage.setItem("ladder-track", state.bgmTrack);
  }

  function applyTheme(name) {
    if (!THEMES[name]) name = "핑크 파스텔";
    state.theme = name;
    const t = THEMES[name];
    const root = document.documentElement.style;
    root.setProperty("--bg", t.bg);
    root.setProperty("--card", t.card);
    root.setProperty("--text", t.text);
    root.setProperty("--muted", t.muted);
    root.setProperty("--primary", t.primary);
    root.setProperty("--primary-active", t.primaryActive);
    root.setProperty("--secondary", t.secondary);
    root.setProperty("--secondary-active", t.secondaryActive);
    root.setProperty("--accent", t.accent);
    root.setProperty("--border", t.border);
    root.setProperty("--ladder-bg", t.ladderBg);
    root.setProperty("--ladder-line", t.ladderLine);
    t.cards.forEach((v, i) => root.setProperty(`--card-${i+1}`, v));
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t.bg);
    persistPreferences();
  }

  function currentTrack() {
    return BGM_TRACKS.find(([name]) => name === state.bgmTrack) || BGM_TRACKS[0];
  }

  async function unlockAudio() {
    if (!audioUnlocked) {
      audioUnlocked = true;
      try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === "suspended") await audioCtx.resume();
      } catch (_) {}
    }
    if (state.bgmEnabled) await startBgm();
  }

  async function startBgm() {
    if (!state.bgmEnabled) return;
    const [, src] = currentTrack();
    if (!bgm.src.endsWith(src.replace(/^.*\//, ""))) bgm.src = src;
    try { await bgm.play(); } catch (_) { /* iPad requires a user gesture */ }
  }

  function stopBgm() { bgm.pause(); }

  async function selectBgm(name) {
    if (!BGM_TRACKS.some(([n]) => n === name)) return;
    state.bgmTrack = name;
    state.bgmEnabled = true;
    persistPreferences();
    bgm.pause();
    bgm.currentTime = 0;
    await startBgm();
    updateBottomIcons();
  }

  function tone(freq, duration = 0.06, volume = 0.08) {
    if (!state.sfxEnabled) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioCtx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {}
  }

  function sound(name) {
    if (!state.sfxEnabled) return;
    if (name === "start") { tone(440,.08,.08); setTimeout(()=>tone(660,.09,.08),70); }
    else if (name === "move") tone(880,.035,.05);
    else if (name === "finish") { tone(660,.07,.07); setTimeout(()=>tone(880,.11,.08),70); }
    else if (name === "reveal") { tone(392,.07,.06); setTimeout(()=>tone(523,.08,.07),60); setTimeout(()=>tone(659,.1,.08),125); }
    else if (name === "complete") { [523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,i===3?.2:.09,.07),i*85)); }
    else tone(660,.055,.06);
  }

  function commonSettingsStrip() {
    return `<section class="settings-strip"><div class="settings-row">
      <label class="setting-group">🎨 테마
        <select id="theme-select">${Object.keys(THEMES).map(n=>`<option ${n===state.theme?"selected":""}>${esc(n)}</option>`).join("")}</select>
      </label>
      <label class="setting-group speed">🏃 진행 속도
        <select id="speed-select">${Object.keys(SPEEDS).map(n=>`<option ${n===state.speed?"selected":""}>${esc(n)}</option>`).join("")}</select>
      </label>
      <label class="setting-group bgm">🎵 BGM
        <select id="bgm-select">${BGM_TRACKS.map(([n])=>`<option ${n===state.bgmTrack?"selected":""}>${esc(n)}</option>`).join("")}</select>
      </label>
    </div></section>`;
  }

  function bottomIcons() {
    return `<footer class="start-footer">
      <div class="icon-group">
        <button class="icon-btn" id="fullscreen-btn" aria-label="전체 화면" title="전체 화면">⛶</button>
        <button class="icon-btn ${state.sfxEnabled?"":"muted"}" id="sfx-btn" aria-label="효과음 켜기/끄기" title="효과음 켜기/끄기">${state.sfxEnabled?"🔔":"🔕"}</button>
        <button class="icon-btn ${state.bgmEnabled?"":"muted"}" id="bgm-btn" aria-label="BGM 켜기/끄기" title="BGM 켜기/끄기">${state.bgmEnabled?"🎵":"🔇"}</button>
      </div>
      <div class="icon-group">
        <button class="icon-btn" id="save-btn" aria-label="설정 저장" title="설정 저장">💾</button>
        <button class="icon-btn" id="load-btn" aria-label="설정 불러오기" title="설정 불러오기">📂</button>
      </div>
    </footer>`;
  }

  function bindCommonSettings() {
    document.getElementById("theme-select")?.addEventListener("change", e => {
      captureStartInputs(); applyTheme(e.target.value); renderStart();
    });
    document.getElementById("speed-select")?.addEventListener("change", e => {
      state.speed = e.target.value in SPEEDS ? e.target.value : "보통"; persistPreferences();
    });
    document.getElementById("bgm-select")?.addEventListener("change", async e => { await unlockAudio(); await selectBgm(e.target.value); });
  }

  function bindBottomIcons() {
    document.getElementById("fullscreen-btn")?.addEventListener("click", async () => {
      await unlockAudio();
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
        else toast("iPad에서는 Safari의 ‘홈 화면에 추가’로 앱처럼 전체 화면 사용이 가능합니다.");
      } catch (_) { toast("iPad에서는 홈 화면에 추가한 웹 앱 사용을 권장합니다."); }
    });
    document.getElementById("sfx-btn")?.addEventListener("click", async () => {
      await unlockAudio(); state.sfxEnabled = !state.sfxEnabled; persistPreferences(); sound("select"); updateBottomIcons();
    });
    document.getElementById("bgm-btn")?.addEventListener("click", async () => {
      await unlockAudio(); state.bgmEnabled = !state.bgmEnabled; persistPreferences();
      if (state.bgmEnabled) await startBgm(); else stopBgm(); updateBottomIcons();
    });
    document.getElementById("save-btn")?.addEventListener("click", saveSettings);
    document.getElementById("load-btn")?.addEventListener("click", () => fileInput.click());
  }

  function updateBottomIcons() {
    const sfx = document.getElementById("sfx-btn");
    const bgmBtn = document.getElementById("bgm-btn");
    if (sfx) { sfx.textContent = state.sfxEnabled ? "🔔" : "🔕"; sfx.classList.toggle("muted", !state.sfxEnabled); }
    if (bgmBtn) { bgmBtn.textContent = state.bgmEnabled ? "🎵" : "🔇"; bgmBtn.classList.toggle("muted", !state.bgmEnabled); }
  }

  function captureStartInputs() {
    const title = document.getElementById("game-title");
    const count = document.getElementById("participant-count");
    if (title) state.gameTitle = title.value.trim();
    if (count && /^\d+$/.test(count.value)) state.count = Number(count.value);
  }

  function renderStart() {
    cancelAnimations();
    state.screen = "start";
    app.innerHTML = `<section class="screen">
      <h1 class="hero">🌈 사다리 게임 🌈</h1>
      <p class="subtitle">두근두근, 오늘의 결과를 만나보세요!</p>
      ${commonSettingsStrip()}
      <section class="start-form">
        <label class="form-label" for="game-title">🎀 사다리 게임 이름</label>
        <input id="game-title" class="form-input" autocomplete="off" value="${esc(state.gameTitle)}" />
        <label class="form-label" for="participant-count">🐾 참가 인원</label>
        <input id="participant-count" class="form-input" inputmode="numeric" pattern="[0-9]*" value="${state.count>=2?state.count:""}" />
        <button class="btn center" id="start-ready">✨ 시작 준비</button>
      </section>
      ${bottomIcons()}
    </section>`;
    bindCommonSettings(); bindBottomIcons();
    const countInput = document.getElementById("participant-count");
    countInput.addEventListener("input", () => { countInput.value = countInput.value.replace(/[^0-9]/g, ""); });
    document.getElementById("start-ready").addEventListener("click", async () => {
      await unlockAudio();
      captureStartInputs();
      state.gameTitle = state.gameTitle || "사다리 게임";
      if (!Number.isInteger(state.count) || state.count < 2) return toast("2명 이상의 숫자를 입력해주세요.");
      if (state.players.length !== state.count) { state.players = []; state.results = []; }
      renderNames();
    });
  }

  function renderEntryScreen(type) {
    const isNames = type === "names";
    state.screen = type;
    const values = (isNames ? state.players : state.results).slice(0, state.count);
    while (values.length < state.count) values.push("");
    const icons = isNames ? PARTICIPANT_ICONS : RESULT_ICONS;
    app.innerHTML = `<section class="screen">
      <h1 class="screen-title">${isNames?"🐾 참가자 이름 입력":"🎁 결과 입력"}</h1>
      <p class="screen-subtitle">${isNames?"각 참가자에게 귀여운 친구가 자동으로 배정됩니다.":"결과는 사다리 도착 순간까지 비밀로 가려집니다."}</p>
      <div class="grid-scroll"><div class="entry-grid">
        ${values.map((v,i)=>`<label class="entry-card"><span class="entry-top"><span class="entry-emoji">${icons[i%icons.length]}</span><span>${isNames?"참가자":"결과"} ${i+1}</span></span><input data-index="${i}" value="${esc(v)}" autocomplete="off" /></label>`).join("")}
      </div></div>
      <div class="bottom-bar">
        <button class="btn soft" id="back-btn">← 이전</button>
        <button class="btn secondary" id="save-screen-btn">💾 설정 저장</button>
        <button class="btn" id="next-btn">${isNames?"🎁 결과 입력":"🌟 게임 시작"}</button>
      </div>
    </section>`;
    document.getElementById("back-btn").addEventListener("click", () => { captureEntryValues(isNames); isNames ? renderStart() : renderNames(); });
    document.getElementById("save-screen-btn").addEventListener("click", () => { captureEntryValues(isNames); saveSettings(); });
    document.getElementById("next-btn").addEventListener("click", async () => {
      await unlockAudio();
      if (!captureEntryValues(isNames, true)) return;
      if (isNames) {
        state.icons = Object.fromEntries(state.players.map((n,i)=>[n,PARTICIPANT_ICONS[i%PARTICIPANT_ICONS.length]]));
        renderResults();
      } else startGame();
    });
  }

  function captureEntryValues(isNames, validate=false) {
    const inputs = [...document.querySelectorAll(".entry-card input")];
    const values = inputs.map(i => i.value.trim());
    if (validate) {
      const blank = values.findIndex(v => !v);
      if (blank >= 0) { inputs[blank].focus(); return toast(`${isNames?"참가자":"결과"} ${blank+1}번 입력칸이 비어 있습니다.`), false; }
      if (isNames) {
        const seen = new Map();
        for (let i=0;i<values.length;i++) {
          const key = values[i].toLocaleLowerCase();
          if (seen.has(key)) { inputs[i].focus(); return toast(`참가자 ${i+1}번의 이름이 중복되었습니다.`), false; }
          seen.set(key, i);
        }
      }
    }
    if (isNames) state.players = values; else state.results = values;
    return true;
  }

  function renderNames() { renderEntryScreen("names"); }
  function renderResults() { renderEntryScreen("results"); }

  function startGame() {
    if (state.players.length !== state.count || state.results.length !== state.count || state.players.some(v=>!v) || state.results.some(v=>!v)) return toast("참가자와 결과값을 모두 입력해주세요.");
    state.turnPlayers = shuffle([...state.players]);
    state.positions = {};
    state.usedPositions = new Set();
    state.currentPlayer = null;
    state.completed = new Set();
    state.revealed = new Set();
    state.colors = Object.fromEntries(state.players.map((p,i)=>[p,hsvColor(i,state.count)]));
    state.columns = state.count;
    state.ladder = [];
    renderPositions();
  }

  function renderPositions() {
    state.screen = "positions";
    if (!state.currentPlayer && state.turnPlayers.length) state.currentPlayer = state.turnPlayers.pop();
    if (!state.currentPlayer && !state.turnPlayers.length && Object.keys(state.positions).length === state.count) { generateLadder(); renderLadder(); return; }
    const remaining = state.turnPlayers.length + 1;
    const name = state.currentPlayer;
    app.innerHTML = `<section class="screen">
      <div class="position-info">${state.icons[name] || "🐾"} ${esc(name)}님의 자리 선택 · ${remaining}명 남음</div>
      <div class="position-nav"><button class="btn soft" id="position-back">← 결과 입력으로</button><span>진행 속도: ${esc(state.speed)}</span></div>
      <div class="grid-scroll"><div class="position-grid">
        ${Array.from({length:state.count},(_,i)=>i+1).map(pos=>{
          const selectedName = Object.keys(state.positions).find(p=>state.positions[p]===pos);
          const used = !!selectedName;
          return `<button class="position-card" data-position="${pos}" ${used?"disabled":""} style="background:${used?"#EFE8F5":THEMES[state.theme].cards[(pos-1)%5]}">
            ${used?`<span class="gift">${state.icons[selectedName] || "🐾"}</span><span>${esc(selectedName)}</span>`:`<span class="gift">🎁</span><span>${pos}번</span>`}
          </button>`;
        }).join("")}
      </div></div>
    </section>`;
    document.getElementById("position-back").addEventListener("click", () => {
      if (state.usedPositions.size && !confirm("이전 화면으로 돌아가면 지금까지 선택한 자리가 초기화됩니다. 결과 입력 화면으로 돌아갈까요?")) return;
      state.positions={}; state.usedPositions=new Set(); state.turnPlayers=[]; state.currentPlayer=null; renderResults();
    });
    document.querySelectorAll(".position-card:not(:disabled)").forEach(btn=>btn.addEventListener("click", async () => {
      await unlockAudio();
      if (!state.currentPlayer) return;
      const pos = Number(btn.dataset.position);
      const selected = state.currentPlayer;
      state.positions[selected] = pos;
      state.usedPositions.add(pos);
      state.currentPlayer = null;
      sound("select");
      requestAnimationFrame(renderPositions);
    }));
  }

  function generateLadder() {
    const rows = state.rows = 30;
    const cols = state.columns = state.count;
    state.ladder = Array.from({length:rows},()=>Array(Math.max(cols-1,0)).fill(0));
    if (cols < 2) return;
    let total = Math.floor(rows*(cols-1)*0.25);
    total = Math.max(cols*2, Math.min(total, Math.floor(rows*(cols-1)*0.35)));
    const segCount = cols-1;
    const base = Math.floor(total/segCount), rem = total%segCount;
    const targets = Array.from({length:segCount},(_,i)=>base+(i<rem?1:0));
    for (let col=0;col<segCount;col++) {
      const chosen=[];
      const interval=rows/(targets[col]+1);
      for (let i=0;i<targets[col];i++) {
        const center=(i+1)*interval;
        const candidates=[Math.floor(center)-1,Math.floor(center),Math.floor(center)+1].filter(r=>r>=0&&r<rows&&canPlace(r,col,chosen));
        if (candidates.length) chosen.push(candidates[Math.floor(Math.random()*candidates.length)]);
      }
      while (chosen.length<targets[col]) {
        const avail=[]; for(let r=0;r<rows;r++) if(canPlace(r,col,chosen)) avail.push(r);
        if(!avail.length) break;
        let r;
        if(chosen.length) r=avail.reduce((best,x)=>Math.min(...chosen.map(c=>Math.abs(x-c)))>Math.min(...chosen.map(c=>Math.abs(best-c)))?x:best,avail[0]);
        else r=avail[Math.floor(Math.random()*avail.length)];
        chosen.push(r);
      }
      chosen.forEach(r=>state.ladder[r][col]=1);
    }
    function canPlace(r,c,chosen){
      if(state.ladder[r][c]===1||chosen.includes(r))return false;
      if(r>0&&state.ladder[r-1][c]===1)return false;
      if(r<rows-1&&state.ladder[r+1][c]===1)return false;
      if(c>0&&state.ladder[r][c-1]===1)return false;
      if(c<segCount-1&&state.ladder[r][c+1]===1)return false;
      return true;
    }
  }

  function renderLadder() {
    state.screen="ladder";
    app.innerHTML=`<section class="screen">
      <header class="ladder-header"><h1 class="ladder-title">✨ ${esc(state.gameTitle)} ✨</h1><p id="ladder-guide" class="ladder-guide">캐릭터 이름을 터치하면 출발합니다. 결과 카드는 도착할 때 공개돼요!</p></header>
      <div id="ladder-scroll" class="ladder-scroll"><canvas id="ladder-canvas"></canvas></div>
      <div class="final-result-wrap"><button id="final-result-btn" class="btn" hidden>🎉 최종 결과 보기</button></div>
    </section>`;
    const canvas=document.getElementById("ladder-canvas");
    resizeCanvas();
    window.addEventListener("resize",resizeCanvas,{once:true});
    canvas.addEventListener("pointerdown", handleCanvasClick);
    renderLadderCanvas();
  }

  function canvasGeometry(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssH = Math.max(document.getElementById("ladder-scroll")?.clientHeight || 520, 520);
    const widest = Math.max(...[...state.players,...state.results].map(v=>String(v).length),4);
    const minGap = Math.max(135, Math.min(230, 65 + widest*10));
    const cssW = Math.max(document.getElementById("ladder-scroll")?.clientWidth || 900, 160 + (state.columns-1)*minGap);
    const pixelW = Math.round(cssW*dpr), pixelH = Math.round(cssH*dpr);
    if (canvas._cssW !== cssW || canvas._cssH !== cssH || canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.style.width=cssW+"px"; canvas.style.height=cssH+"px";
      canvas.width=pixelW; canvas.height=pixelH;
      canvas._cssW=cssW; canvas._cssH=cssH;
    }
    const ctx=canvas.getContext("2d"); ctx.setTransform(dpr,0,0,dpr,0,0);
    const startX=80, startY=120, endY=cssH-115, gap=(cssW-160)/Math.max(state.columns-1,1), rowGap=(endY-startY)/(state.rows+1);
    return {ctx,cssW,cssH,startX,startY,endY,gap,rowGap,dpr};
  }

  function resizeCanvas(){ const c=document.getElementById("ladder-canvas"); if(c) renderLadderCanvas(); }

  function roundedRect(ctx,x,y,w,h,r,fill,stroke){
    r=Math.min(r,w/2,h/2); ctx.beginPath(); ctx.roundRect?ctx.roundRect(x,y,w,h,r):(ctx.rect(x,y,w,h)); ctx.fillStyle=fill; ctx.fill(); ctx.strokeStyle=stroke; ctx.lineWidth=2; ctx.stroke();
  }

  function renderLadderCanvas() {
    const canvas=document.getElementById("ladder-canvas"); if(!canvas)return;
    const {ctx,cssW,cssH,startX,startY,endY,gap,rowGap}=canvasGeometry(canvas);
    const theme=THEMES[state.theme]; ctx.clearRect(0,0,cssW,cssH); ctx.fillStyle=theme.ladderBg; ctx.fillRect(0,0,cssW,cssH);
    canvas._clickAreas=[];
    ctx.textAlign="center"; ctx.textBaseline="middle";
    Object.entries(state.positions).forEach(([name,pos])=>{
      const x=startX+(pos-1)*gap, y=startY-69, w=Math.min(Math.max(gap-18,110),180),h=62;
      roundedRect(ctx,x-w/2,y-h/2,w,h,16,theme.cards[(pos-1)%5],theme.border);
      ctx.fillStyle=theme.text; ctx.font="600 17px -apple-system, sans-serif"; ctx.fillText(`${state.icons[name]||"🐾"}  ${ellipsize(name,14)}`,x,y);
      canvas._clickAreas.push({name,x1:x-w/2,y1:y-h/2,x2:x+w/2,y2:y+h/2});
    });
    ctx.strokeStyle=theme.ladderLine;ctx.lineWidth=4;ctx.lineCap="round";
    for(let c=0;c<state.columns;c++){const x=startX+c*gap;line(ctx,x,startY,x,endY);}
    state.ladder.forEach((row,r)=>{const y=startY+(r+1)*rowGap;row.forEach((v,c)=>{if(v)line(ctx,startX+c*gap,y,startX+(c+1)*gap,y);});});
    for(let pos=0;pos<state.columns;pos++){
      const x=startX+pos*gap,y=endY+50,w=Math.min(Math.max(gap-20,110),180),h=58,revealed=state.revealed.has(pos);
      roundedRect(ctx,x-w/2,y-h/2,w,h,15,revealed?"#FFF0B8":"#F2EAFE",theme.border);
      ctx.fillStyle=theme.text;ctx.font="600 17px -apple-system, sans-serif";ctx.fillText(revealed?`🎉 ${ellipsize(state.results[pos],14)}`:"🎁  ???",x,y);
    }
    state.completed.forEach(name=>drawPath(ctx,getPath(state.positions[name]-1),Infinity,state.colors[name]));
    state.activeAnimations.forEach((a,name)=>{
      const pts=a.points, idx=Math.min(a.segmentIndex,pts.length-1), p=Math.max(0,Math.min(a.progress,1));
      drawPath(ctx,pts,idx,state.colors[name]);
      let px=pts[idx][0],py=pts[idx][1];
      if(idx<pts.length-1){const [x1,y1]=pts[idx],[x2,y2]=pts[idx+1],e=p*p*(3-2*p);px=x1+(x2-x1)*e;py=y1+(y2-y1)*e;if(p>0){ctx.strokeStyle=state.colors[name];ctx.lineWidth=6;line(ctx,x1,y1,px,py);}}
      ctx.beginPath();ctx.arc(px,py,20,0,Math.PI*2);ctx.fillStyle="white";ctx.fill();ctx.strokeStyle=state.colors[name];ctx.lineWidth=3;ctx.stroke();ctx.font="24px Apple Color Emoji, sans-serif";ctx.fillText(state.icons[name]||"🐾",px,py+1);
    });
    state.confetti.forEach(p=>{ctx.fillStyle=p.color;ctx.fillRect(p.x-p.size,p.y-p.size/2,p.size*2,p.size);});
    const guide=document.getElementById("ladder-guide"), finalBtn=document.getElementById("final-result-btn");
    if(state.completed.size===state.count&&state.activeAnimations.size===0){if(guide)guide.textContent="🎊 모든 참가자의 사다리 타기가 완료되었습니다! 🎊";if(finalBtn){finalBtn.hidden=false;finalBtn.onclick=renderFinal;}}
  }

  function handleCanvasClick(ev){
    if(state.completed.size===state.count)return;
    const canvas=ev.currentTarget,rect=canvas.getBoundingClientRect();
    const x=(ev.clientX-rect.left)*(canvas.clientWidth/rect.width),y=(ev.clientY-rect.top)*(canvas.clientHeight/rect.height);
    const hit=(canvas._clickAreas||[]).find(a=>x>=a.x1&&x<=a.x2&&y>=a.y1&&y<=a.y2);
    if(!hit||state.completed.has(hit.name)||state.activeAnimations.has(hit.name))return;
    document.getElementById("ladder-guide").textContent=`${hit.name}님의 사다리 타기 진행 중...`;
    animatePlayer(hit.name,state.positions[hit.name]-1);
  }

  function getPath(start){
    const c=document.getElementById("ladder-canvas"),g=canvasGeometry(c);let pos=start,x=g.startX+pos*g.gap;const path=[[x,g.startY]];
    state.ladder.forEach((row,r)=>{const y=g.startY+(r+1)*g.rowGap;path.push([x,y]);if(pos<state.columns-1&&row[pos]===1){pos++;x=g.startX+pos*g.gap;path.push([x,y]);}else if(pos>0&&row[pos-1]===1){pos--;x=g.startX+pos*g.gap;path.push([x,y]);}});path.push([x,g.endY]);return path;
  }

  function animatePlayer(name,startPos){
    sound("start");
    const a={points:getPath(startPos),segmentIndex:0,progress:0,last:performance.now(),lastMove:-1,startPos};state.activeAnimations.set(name,a);
    if(!state.renderRaf) state.renderRaf=requestAnimationFrame(animationLoop);
  }

  function animationLoop(now){
    state.renderRaf=0;let has=false;
    for(const [name,a] of [...state.activeAnimations]){
      const dt=Math.min((now-a.last)/1000,.12);a.last=now;const duration=Math.max(SPEEDS[state.speed]/1000,.035);a.progress+=dt/duration;
      while(a.progress>=1){a.progress-=1;a.segmentIndex++;if(a.segmentIndex>=a.points.length-1){finishPlayer(name,a.startPos);break;}}
      if(!state.activeAnimations.has(name))continue;
      if(a.lastMove!==a.segmentIndex){const p1=a.points[a.segmentIndex],p2=a.points[a.segmentIndex+1];if(Math.abs(p1[1]-p2[1])<.5) sound("move");a.lastMove=a.segmentIndex;}has=true;
    }
    renderLadderCanvas();
    if(has) state.renderRaf=requestAnimationFrame(animationLoop);
  }

  function finishPlayer(name,startPos){
    state.activeAnimations.delete(name);const resultPos=moveLadder(startPos);state.completed.add(name);sound("reveal");
    setTimeout(()=>{state.revealed.add(resultPos);renderLadderCanvas();if(state.completed.size===state.count){sound("complete");startConfetti();}else{sound("finish");const g=document.getElementById("ladder-guide");if(g)g.textContent="다른 참가자의 캐릭터 카드를 터치해주세요.";}},330);
  }

  function moveLadder(start){let pos=start;state.ladder.forEach(row=>{if(pos<state.columns-1&&row[pos]===1)pos++;else if(pos>0&&row[pos-1]===1)pos--;});return pos;}
  function drawPath(ctx,pts,count,color){ctx.strokeStyle=color;ctx.lineWidth=6;ctx.lineCap="round";const max=Math.min(count,pts.length-1);for(let i=0;i<max;i++)line(ctx,...pts[i],...pts[i+1]);}
  function line(ctx,x1,y1,x2,y2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}

  function startConfetti(){
    cancelAnimationFrame(state.confettiRaf);const canvas=document.getElementById("ladder-canvas");if(!canvas)return;const theme=THEMES[state.theme];
    state.confetti=Array.from({length:90},()=>({x:Math.random()*canvas.clientWidth,y:-Math.random()*180,dx:-1.8+Math.random()*3.6,dy:3+Math.random()*4,size:3+Math.random()*5,color:theme.confetti[Math.floor(Math.random()*theme.confetti.length)]}));
    let last=performance.now();function tick(now){const dt=Math.min((now-last)/16.67,3);last=now;state.confetti.forEach(p=>{p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=.08*dt;});state.confetti=state.confetti.filter(p=>p.y<canvas.clientHeight+25);renderLadderCanvas();if(state.confetti.length)state.confettiRaf=requestAnimationFrame(tick);}state.confettiRaf=requestAnimationFrame(tick);
  }

  function renderFinal(){
    cancelAnimations();state.screen="final";const sorted=Object.entries(state.positions).sort((a,b)=>a[1]-b[1]);
    app.innerHTML=`<section class="screen"><div class="result-banner"><canvas class="confetti-layer" id="header-confetti"></canvas><h1>🎉 결과 발표 🎉</h1></div>
      <div class="grid-scroll"><div class="final-grid">${sorted.map(([name,pos],i)=>{const ri=moveLadder(pos-1);return `<article class="final-card"><div class="final-position">🎟️ ${pos}번 자리</div><div class="final-player">${state.icons[name]||"🐾"} ${esc(name)}</div><div class="final-result">🎁<br>${esc(state.results[ri])}</div></article>`;}).join("")}</div></div>
      <div class="bottom-bar"><button class="btn soft" id="final-save">💾 이번 설정 저장</button><button class="btn secondary" id="restart">🌈 다시 하기</button></div></section>`;
    document.getElementById("final-save").onclick=saveSettings;document.getElementById("restart").onclick=()=>{resetCurrentGame();renderStart();};headerConfetti();
  }

  function headerConfetti(){
    const c=document.getElementById("header-confetti");if(!c)return;const dpr=Math.min(devicePixelRatio||1,2),rect=c.getBoundingClientRect();c.width=rect.width*dpr;c.height=rect.height*dpr;const ctx=c.getContext("2d");ctx.scale(dpr,dpr);const theme=THEMES[state.theme];let ps=Array.from({length:60},()=>({x:Math.random()*rect.width,y:-Math.random()*100,dx:-1.2+Math.random()*2.4,dy:2+Math.random()*3,s:3+Math.random()*5,c:theme.confetti[Math.floor(Math.random()*theme.confetti.length)]}));function t(){ctx.clearRect(0,0,rect.width,rect.height);ps.forEach(p=>{p.x+=p.dx;p.y+=p.dy;p.dy+=.06;ctx.fillStyle=p.c;ctx.fillRect(p.x-p.s,p.y-p.s/2,p.s*2,p.s);});ps=ps.filter(p=>p.y<rect.height+15);if(ps.length)requestAnimationFrame(t);}t();
  }

  function resetCurrentGame(){state.gameTitle="";state.count=0;state.players=[];state.results=[];state.icons={};state.positions={};state.usedPositions=new Set();state.turnPlayers=[];state.currentPlayer=null;state.ladder=[];state.columns=0;state.completed=new Set();state.revealed=new Set();state.colors={};cancelAnimations();}
  function cancelAnimations(){if(state.renderRaf)cancelAnimationFrame(state.renderRaf);if(state.confettiRaf)cancelAnimationFrame(state.confettiRaf);state.renderRaf=0;state.confettiRaf=0;state.activeAnimations.clear();state.confetti=[];}

  function buildSettings(){
    if(state.screen==="start")captureStartInputs();
    if(state.screen==="names")captureEntryValues(true);
    if(state.screen==="results")captureEntryValues(false);
    return {version:1,game_title:state.gameTitle,participant_count:state.count,participants:state.players,results:state.results,theme:state.theme,speed:state.speed,celebration_enabled:true,sound_enabled:state.sfxEnabled,bgm_enabled:state.bgmEnabled,bgm_track:state.bgmTrack};
  }

  function saveSettings(){
    const data=buildSettings(),blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="사다리게임_설정.json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),500);toast("설정 파일을 저장했습니다.");
  }

  fileInput.addEventListener("change", async () => {
    const file=fileInput.files?.[0];fileInput.value="";if(!file)return;
    try{const data=JSON.parse(await file.text());loadSettingsData(data);toast("저장된 게임 설정을 불러왔습니다.");renderStart();}catch(_){toast("올바른 JSON 설정 파일이 아닙니다.");}
  });

  function loadSettingsData(data){
    if(!data||typeof data!=="object")throw new Error();const count=Number(data.participant_count||0);if(count!==0&&count<2)throw new Error();
    state.gameTitle=String(data.game_title||"");state.count=Number.isInteger(count)?count:0;state.players=Array.isArray(data.participants)?data.participants.slice(0,state.count).map(String):[];state.results=Array.isArray(data.results)?data.results.slice(0,state.count).map(String):[];
    state.theme=THEMES[data.theme]?data.theme:"핑크 파스텔";state.speed=SPEEDS[data.speed]?data.speed:"보통";state.sfxEnabled=data.sound_enabled!==false;state.bgmEnabled=data.bgm_enabled!==false;state.bgmTrack=BGM_TRACKS.some(([n])=>n===data.bgm_track)?data.bgm_track:BGM_TRACKS[0][0];state.icons=Object.fromEntries(state.players.map((n,i)=>[n,PARTICIPANT_ICONS[i%PARTICIPANT_ICONS.length]]));applyTheme(state.theme);persistPreferences();if(state.bgmEnabled)startBgm();else stopBgm();
  }

  function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function hsvColor(i,n){const h=(i/Math.max(n,1))*360;return `hsl(${h} 68% 50%)`;}
  function ellipsize(s,n){s=String(s);return s.length<=n?s:s.slice(0,n-1)+"…";}

  document.addEventListener("pointerdown", unlockAudio, {once:true, passive:true});
  applyTheme(state.theme);
  renderStart();

  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(()=>{}));
})();
