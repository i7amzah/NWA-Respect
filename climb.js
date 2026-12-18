
window.dispatchEvent(new Event("nwa:climb-boot-started"));
let THREE;
const $ = (s) => document.querySelector(s);
function withTimeout(promise,milliseconds,label){
  let timer;
  return Promise.race([
    promise,
    new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label+" — انتهت مهلة الانتظار.")),milliseconds);})
  ]).finally(()=>clearTimeout(timer));
}
const canvas=$("#game-canvas"), errorPanel=$("#error-panel"), toastEl=$("#toast");
function reportLoadingProgress(value){window.__nwaLoadingProgress=value;document.getElementById("climb-loading-frame")?.contentWindow?.postMessage({type:"nwa:climb-progress",value},"*");}
reportLoadingProgress(8);
const heightEl=$("#height"), checkpointEl=$("#checkpoint"), resetButton=$("#reset"), resetStartButton=$("#reset-start");
const lobby=$("#lobby"), lobbyMessage=$("#lobby-message"), nameInput=$("#player-name");
const codeInput=$("#room-code-input"), roomStatus=$("#room-status"), raceStartButton=$("#race-start");
const racePanel=$("#race-panel"), raceList=$("#race-list"), isTouch=matchMedia("(pointer:coarse)").matches || "ontouchstart" in window;
const SUPABASE_URL=window.NWA_SUPABASE_URL, SUPABASE_KEY=window.NWA_SUPABASE_PUBLISHABLE_KEY;
let supabase=null, supabaseReady=null, roomChannel=null, roomCode="", isHost=false, playerId="";
let playerName="", raceStartAt=0, raceStarted=false, finishTime=null, raceTimer=0, lastBroadcast=0;
const remotePlayers=new Map(), finishers=new Map();
let scene,camera,renderer,player,clock,audioContext;
let yaw=0,pitch=-.18,verticalVelocity=0,grounded=false,jumpQueued=false,sprintTouch=false;
let checkpoint=null,highestY=0,dayTime=.28,gameOver=false;
let groundedPlatform=null,lastCheckpoint=null;
const platforms=[],movingPlatforms=[],keys=new Set(),moveInput={x:0,z:0};
const PLAYER_RADIUS=.34,PLAYER_HEIGHT=1.72,GRAVITY=18.5,JUMP_SPEED=9.3,WORLD_LIMIT=120;
const PLAYER_ID_KEY="nwa-climb-player-id",PLAYER_NAME_KEY="nwa-climb-player-name";
try{playerId=localStorage.getItem(PLAYER_ID_KEY)||crypto.randomUUID();localStorage.setItem(PLAYER_ID_KEY,playerId);}catch{playerId=crypto.randomUUID();}
try{const saved=localStorage.getItem(PLAYER_NAME_KEY);if(saved)nameInput.value=saved;}catch{}
async function initializeSupabase(){if(supabase)return true;if(!SUPABASE_URL||!SUPABASE_KEY)return false;try{const mod=await withTimeout(import("https://esm.sh/@supabase/supabase-js@2.119.2"),12000,"تحميل خدمة تسجيل الدخول");supabase=mod.createClient(SUPABASE_URL,SUPABASE_KEY,{realtime:{params:{eventsPerSecond:24}}});return true;}catch(e){console.warn("Supabase initialization failed",e);lobbyMessage.textContent="تعذر الاتصال بخدمة التحقق من حساب الإدارة.";return false;}}
const NWA_ADMIN_USER_IDS=new Set(["355c4ab3-3b7e-4d31-a0a4-5dcea8ef8d2c","6db0bfa9-9602-415f-b0da-4bee548b6976"]);
async function authorizeAdmin(){if(!await initializeSupabase())return false;try{const {data,error}=await withTimeout(supabase.auth.getSession(),10000,"التحقق من جلسة الإدارة");return !error&&!!data.session?.user?.id&&NWA_ADMIN_USER_IDS.has(data.session.user.id);}catch(e){console.warn("Admin authorization failed",e);return false;}}

function showToast(message,duration=2300){toastEl.textContent=message;toastEl.classList.add("show");clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toastEl.classList.remove("show"),duration);}
function sound(freq=420,duration=.08,type="sine",volume=.035){
  try{audioContext=audioContext||new (window.AudioContext||window.webkitAudioContext)();if(audioContext.state==="suspended")audioContext.resume();const o=audioContext.createOscillator(),g=audioContext.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(volume,audioContext.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);o.connect(g);g.connect(audioContext.destination);o.start();o.stop(audioContext.currentTime+duration);}catch{}
}
function makeMaterial(color,roughness=.82,metalness=.08){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function box(name,x,y,z,w,h,d,material,options={}){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  const data={mesh,topOffset:h/2,bottomOffset:-h/2,halfX:w/2,halfZ:d/2,checkpoint:!!options.checkpoint,moving:options.moving||null};
  platforms.push(data);if(data.moving)movingPlatforms.push(data);return mesh;
}
function createWorld(){
  scene=new THREE.Scene();scene.background=new THREE.Color(0x8da3b5);scene.fog=new THREE.Fog(0x8da3b5,55,190);
  camera=new THREE.PerspectiveCamera(67,innerWidth/innerHeight,.1,450);
  renderer=new THREE.WebGLRenderer({canvas,antialias:!isTouch,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio,isTouch?1:1.5));renderer.setSize(innerWidth,innerHeight,false);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=true;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  // Adaptive quality: keep visuals sharp while reducing GPU load when frame times rise.
  renderer.domElement.dataset.quality="balanced";
  const hemi=new THREE.HemisphereLight(0xc9e3ff,0x252a30,2);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffedcf,3.2);sun.position.set(-35,65,28);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.camera.left=-75;sun.shadow.camera.right=75;sun.shadow.camera.top=90;sun.shadow.camera.bottom=-75;scene.add(sun);
  scene.userData.sun=sun;scene.userData.hemi=hemi;
  const concrete=makeMaterial(0x68737b),dark=makeMaterial(0x303a42),light=makeMaterial(0x9aa5ad),rust=makeMaterial(0x795b4b),yellow=makeMaterial(0xc4a65c),blue=makeMaterial(0x536b7a),glass=new THREE.MeshStandardMaterial({color:0x9ab7c6,metalness:.45,roughness:.22,transparent:true,opacity:.48});
  // Original vertical rooftop route.
  box("start-roof",0,-.35,0,15,.7,15,concrete,{checkpoint:true});
  box("roof-a",-3,1.15,-3,9,.7,9,light,{checkpoint:true});
  box("container-1",2,2.2,-7,5,2,3,rust);
  box("container-2",7,4.1,-9,5,1.8,4,concrete);
  box("bridge-1",5,5.1,-7,5.6,.35,1.2,yellow);
  box("roof-b",11,6.05,-3,8,.7,8,dark,{checkpoint:true});
  box("beam-1",13,7.1,3,1.1,.3,6,light);
  box("roof-c",10,8.25,8,7,.7,7,concrete);
  box("crane-platform",4,9.35,12,6,.45,6,yellow);
  box("narrow-bridge",-2,10.25,14,7,.3,1.15,light);
  box("roof-d",-7,11.35,10,8,.7,8,dark,{checkpoint:true});
  box("container-3",-11,12.55,4,4,1.8,4,rust);
  box("moving-a",-10,14.15,-2,4,.4,4,yellow,{moving:{axis:"x",range:3.2,speed:1.05,phase:0}});
  box("roof-e",-6,15.45,-7,8,.7,8,concrete,{checkpoint:true});
  box("beam-2",1,16.45,-10,9,.3,1.05,light);
  box("roof-f",8,17.45,-6,7,.7,7,dark);
  box("moving-b",12,18.55,0,4,.4,4,yellow,{moving:{axis:"z",range:3.1,speed:.92,phase:1.4}});
  box("roof-g",9,19.65,6,9,.7,9,concrete,{checkpoint:true});
  box("crane-top",2,20.55,12,6,.45,6,yellow);
  box("final-beam",-5,21.45,8,1,.3,9,light);
  box("summit",-12,22.65,5,10,1,10,light,{checkpoint:true});
  // Side route: a lower, longer alternate way with smaller jumps.
  box("alt-1",-13,3, -4,4,.45,4,blue);
  box("alt-2",-18,5.2,-7,4,.45,4,blue);
  box("alt-3",-19,7.1,-2,4,.45,4,blue);
  box("alt-4",-14,9.1,1,4,.45,4,blue);
  box("alt-5",-10,10.7,5,3,.45,3,blue);
  // Industrial scenery, rooftop machinery, antennas and crane structures.
  for(let i=0;i<42;i++){
    const x=((i*17)%83)-41,z=((i*29)%87)-43,h=5+(i*7%17),w=3+(i%4);
    if(Math.abs(x)<13&&Math.abs(z)<13)continue;
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),i%3===0?dark:concrete);b.position.set(x,h/2-1,z);b.castShadow=false;b.receiveShadow=false;scene.add(b);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.25,.3,w+.25),light);roof.position.set(x,h-.8,z);roof.castShadow=false;roof.receiveShadow=false;scene.add(roof);
    if(i%4===0){const unit=new THREE.Mesh(new THREE.BoxGeometry(1,.7,1),blue);unit.position.set(x,h+.2,z);unit.castShadow=false;unit.receiveShadow=false;scene.add(unit);}
  }
  for(const x of [-25,25]){
    const tower=new THREE.Mesh(new THREE.BoxGeometry(.55,34,.55),yellow);tower.position.set(x,19,-12);scene.add(tower);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(17,.45,.45),yellow);arm.position.set(x+8.5,36,-12);scene.add(arm);
    const cable=new THREE.Mesh(new THREE.BoxGeometry(.08,12,.08),dark);cable.position.set(x+14,30,-12);scene.add(cable);
  }
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,500),makeMaterial(0x242c32));ground.rotation.x=-Math.PI/2;ground.position.y=-1.2;ground.receiveShadow=true;scene.add(ground);
  // Player avatar.
  player=createAvatar(0x20262c,0xb9c4cc);scene.add(player);player.position.copy(checkpoint);
  updateDayNight(0);
}
function createAvatar(bodyColor=0x20262c,chestColor=0xb9c4cc){
  const group=new THREE.Group(),body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.72,5,10),makeMaterial(bodyColor,.65,.25));
  body.position.y=.87;body.castShadow=true;group.add(body);
  const chest=new THREE.Mesh(new THREE.BoxGeometry(.46,.34,.2),makeMaterial(chestColor,.5,.3));chest.position.set(0,1.12,-.28);chest.castShadow=true;group.add(chest);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.23,16,12),makeMaterial(0x9da8b0));head.position.y=1.58;head.castShadow=true;group.add(head);
  const visor=new THREE.Mesh(new THREE.BoxGeometry(.29,.11,.08),makeMaterial(0x151b20,.25,.6));visor.position.set(0,1.61,-.2);group.add(visor);
  return group;
}
function makeNameTag(name){
  const c=document.createElement("canvas");c.width=512;c.height=128;const ctx=c.getContext("2d");
  ctx.fillStyle="rgba(5,9,13,.82)";ctx.beginPath();ctx.roundRect(8,12,496,104,24);ctx.fill();
  ctx.strokeStyle="rgba(220,230,238,.6)";ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle="#f3f6f8";ctx.font="bold 42px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(String(name).slice(0,18),256,66);
  const tex=new THREE.CanvasTexture(c),mat=new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false});
  const sprite=new THREE.Sprite(mat);sprite.scale.set(2.2,.55,1);sprite.position.y=2.35;return sprite;
}
function updateDayNight(dt){
  dayTime=(dayTime+dt*.0035)%1;const daylight=.18+.82*(.5+.5*Math.sin(dayTime*Math.PI*2-Math.PI/2));
  const sun=scene.userData.sun,hemi=scene.userData.hemi;sun.intensity=.3+3*daylight;hemi.intensity=.4+1.55*daylight;
  sun.position.set(Math.cos(dayTime*Math.PI*2)*55,18+68*daylight,Math.sin(dayTime*Math.PI*2)*55);
  const sky=new THREE.Color().setHSL(.58,.22,.055+.46*daylight);scene.background.copy(sky);scene.fog.color.copy(sky);
}
function platformTopAt(x,z,fromY,toY){
  let best=null;
  for(const p of platforms){const m=p.mesh,top=m.position.y+p.topOffset;
    if(x<m.position.x-p.halfX-PLAYER_RADIUS||x>m.position.x+p.halfX+PLAYER_RADIUS||z<m.position.z-p.halfZ-PLAYER_RADIUS||z>m.position.z+p.halfZ+PLAYER_RADIUS)continue;
    if(fromY>=top-.06&&toY<=top&&(!best||top>best.top))best={top,p};
  }return best;
}
function collidesSide(x,y,z){
  const feet=y,head=y+PLAYER_HEIGHT;
  for(const p of platforms){const m=p.mesh;
    if(x<m.position.x-p.halfX-PLAYER_RADIUS||x>m.position.x+p.halfX+PLAYER_RADIUS||z<m.position.z-p.halfZ-PLAYER_RADIUS||z>m.position.z+p.halfZ+PLAYER_RADIUS)continue;
    if(head>m.position.y+p.bottomOffset+.08&&feet<m.position.y+p.topOffset-.08)return true;
  }return false;
}
function movePlayer(dt){
  const forward=(keys.has("KeyW")||keys.has("ArrowUp")?-1:0)+(keys.has("KeyS")||keys.has("ArrowDown")?1:0)+moveInput.z;
  const side=(keys.has("KeyD")||keys.has("ArrowRight")?1:0)+(keys.has("KeyA")||keys.has("ArrowLeft")?-1:0)+moveInput.x;
  const len=Math.hypot(forward,side);
  if(len>.01){
    const f=forward/Math.max(1,len),s=side/Math.max(1,len);
    const dx=Math.sin(yaw)*-f+Math.cos(yaw)*s,dz=-Math.cos(yaw)*-f+Math.sin(yaw)*s;
    const speed=(keys.has("ShiftLeft")||keys.has("ShiftRight")||sprintTouch)?9.4:5.8;
    const step=speed*dt,nx=player.position.x+dx*step,nz=player.position.z+dz*step;
    if(!collidesSide(nx,player.position.y,nz)){player.position.x=nx;player.position.z=nz;}
    player.rotation.y=Math.atan2(dx,-dz);
  }
  if(jumpQueued&&grounded){verticalVelocity=JUMP_SPEED;grounded=false;groundedPlatform=null;sound(540,.11,"triangle");}
  jumpQueued=false;
  const oldY=player.position.y;verticalVelocity-=GRAVITY*dt;let nextY=oldY+verticalVelocity*dt;
  const hit=verticalVelocity<=0?platformTopAt(player.position.x,player.position.z,oldY,nextY):null;
  if(hit){
    nextY=hit.top;verticalVelocity=0;grounded=true;groundedPlatform=hit.p;
    if(hit.p.checkpoint&&hit.p!==lastCheckpoint){lastCheckpoint=hit.p;checkpoint.set(player.position.x,hit.top+.025,player.position.z);checkpointEl.textContent="نقطة حفظ · "+Math.round(hit.top)+"m";showToast("تم حفظ نقطة التقدم");sound(760,.18,"sine");}
    if(hit.p.mesh.name==="summit"&&!gameOver){gameOver=true;showToast("وصلت إلى القمة! أحسنت — NWA CLIMB",6500);sound(880,.4,"triangle");finishRace();}
  }else{grounded=false;groundedPlatform=null;}
  player.position.y=nextY;
  highestY=Math.max(highestY,player.position.y);heightEl.textContent=Math.max(0,Math.floor(player.position.y))+" m";
  if(player.position.y < -15||Math.abs(player.position.x)>WORLD_LIMIT||Math.abs(player.position.z)>WORLD_LIMIT)respawn();
}
function respawn(){player.position.copy(checkpoint);verticalVelocity=0;grounded=true;groundedPlatform=lastCheckpoint;showToast("سقطت! رجعت لآخر نقطة حفظ");sound(180,.2,"sawtooth",.02);}
function updateMovingPlatforms(t){
  for(const p of movingPlatforms){const m=p.mesh,a=p.moving,axis=a.axis==="x"?"x":"z",old=m.position[axis],next=m.userData.base+Math.sin(t*a.speed+a.phase)*a.range;m.position[axis]=next;
    if(grounded&&groundedPlatform===p)player.position[axis]+=next-old;
  }
}
function updateCamera(dt){
  const target=new THREE.Vector3(player.position.x,player.position.y+1.25,player.position.z),distance=camera.userData.distance||6.6,h=Math.cos(pitch)*distance;
  const desired=new THREE.Vector3(target.x+Math.sin(yaw)*h,target.y-Math.sin(pitch)*distance,target.z+Math.cos(yaw)*h);
  camera.position.lerp(desired,1-Math.exp(-dt*9));camera.lookAt(target);
}
function createRemote(id,name){
  if(remotePlayers.has(id))return remotePlayers.get(id);
  const group=createAvatar(0x344b5c,0x9baebb);group.add(makeNameTag(name||"لاعب"));
  scene.add(group);const entry={group,target:new THREE.Vector3(),rotation:0,lastSeen:performance.now(),name:name||"لاعب",finishedAt:null};
  remotePlayers.set(id,entry);return entry;
}
function removeRemote(id){const r=remotePlayers.get(id);if(!r)return;scene.remove(r.group);r.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});remotePlayers.delete(id);}
function applyRemoteState(p){
  if(!p||p.id===playerId||typeof p.x!=="number"||typeof p.y!=="number"||typeof p.z!=="number")return;
  const r=createRemote(p.id,p.name);r.target.set(p.x,p.y,p.z);r.rotation=Number(p.rotation)||0;r.lastSeen=performance.now();r.finishedAt=p.finishedAt||null;
  if(p.finishedAt)finishers.set(p.id,{id:p.id,name:p.name||"لاعب",time:p.finishedAt});
  renderRaceList();
}
function presenceEntries(){
  if(!roomChannel)return[];
  const state=roomChannel.presenceState();return Object.values(state).flat().filter(Boolean);
}
function refreshPresence(){
  const entries=presenceEntries();
  for(const p of entries){if(p.id&&p.id!==playerId)applyRemoteState(p);}
  renderRaceList();
  const someoneStarted=entries.find(p=>p.startedAt);
  if(someoneStarted&&!raceStartAt){raceStartAt=Number(someoneStarted.startedAt);raceStarted=Date.now()>=raceStartAt;}
}
function renderRaceList(){
  if(!roomChannel){racePanel.hidden=true;return;}
  racePanel.hidden=false;const rowMap=new Map();rowMap.set(playerId,{id:playerId,name:playerName,time:finishTime});for(const [id,p] of remotePlayers)rowMap.set(id,{id,name:p.name,time:p.finishedAt});for(const [id,p] of finishers)rowMap.set(id,{id,name:p.name,time:p.time});const rows=Array.from(rowMap.values());
  rows.sort((a,b)=>{if(a.time&&b.time)return a.time-b.time;if(a.time)return -1;if(b.time)return 1;return a.name.localeCompare(b.name);});
  raceList.replaceChildren();
  for(const r of rows){const li=document.createElement("li");li.textContent=r.name+(r.time?" — أنهى السباق":" — متصل");raceList.appendChild(li);}
}
async function updatePresence(){
  if(!roomChannel)return;
  try{await roomChannel.track({id:playerId,name:playerName,x:player.position.x,y:player.position.y,z:player.position.z,rotation:player.rotation.y,startedAt:raceStartAt||null,finishedAt:finishTime});}catch(e){console.warn("Presence update failed",e);}
}
function broadcast(event,payload){
  if(!roomChannel)return;
  roomChannel.send({type:"broadcast",event,payload}).catch?.(e=>console.warn("Broadcast failed",e));
}
function onRaceStart(payload){
  if(!payload||!payload.startedAt)return;raceStartAt=Number(payload.startedAt);raceStarted=false;
  showToast("السباق يبدأ بعد لحظات!",2500);updatePresence();
}
function onFinish(payload){
  if(!payload||!payload.id)return;finishers.set(payload.id,{id:payload.id,name:payload.name||"لاعب",time:Number(payload.time)||Date.now()});
  const r=remotePlayers.get(payload.id);if(r)r.finishedAt=Number(payload.time)||Date.now();renderRaceList();
}
async function connectRoom(code,host){
  if(!supabase&&supabaseReady)await supabaseReady;
  if(!supabase){lobbyMessage.textContent="الاتصال بالغرف غير متاح حاليًا. تحقق من اتصال الإنترنت وإعدادات Supabase.";return false;}
  if(roomChannel)await leaveRoom(false);
  roomCode=code;isHost=host;raceStartAt=0;raceStarted=false;finishTime=null;finishers.clear();
  lobbyMessage.textContent="جارٍ الاتصال بالغرفة...";
  const channel=supabase.channel("nwa-climb-"+code,{config:{broadcast:{self:false},presence:{key:playerId}}});
  channel.on("broadcast",{event:"player-state"},({payload})=>applyRemoteState(payload));
  channel.on("broadcast",{event:"race-start"},({payload})=>onRaceStart(payload));
  channel.on("broadcast",{event:"player-finish"},({payload})=>onFinish(payload));
  channel.on("presence",{event:"sync"},()=>refreshPresence());
  channel.on("presence",{event:"join"},()=>refreshPresence());
  channel.on("presence",{event:"leave"},({leftPresences})=>{for(const p of leftPresences||[])if(p.id)removeRemote(p.id);refreshPresence();});
  roomChannel=channel;
  const result=await new Promise(resolve=>{
    let done=false;const timer=setTimeout(()=>{if(!done){done=true;resolve("TIMEOUT");}},12000);
    channel.subscribe(status=>{if(status==="SUBSCRIBED"&&!done){done=true;clearTimeout(timer);resolve(status);}else if(["CHANNEL_ERROR","TIMED_OUT","CLOSED"].includes(status)&&!done){done=true;clearTimeout(timer);resolve(status);}});
  });
  if(result!=="SUBSCRIBED"){await leaveRoom(false);lobbyMessage.textContent="تعذر الاتصال بالغرفة ("+result+"). حاول مرة ثانية.";return false;}
  await updatePresence();
  if(!host){
    await new Promise(r=>setTimeout(r,1100));
    const peers=presenceEntries().filter(p=>p.id!==playerId);
    if(!peers.length){await leaveRoom(false);lobbyMessage.textContent="ما لقينا غرفة نشطة بهذا الرمز. تأكد من الرمز وأن صاحب الغرفة متصل.";return false;}
  }
  roomStatus.textContent="غرفة "+code;raceStartButton.hidden=!isHost;$("#leave-room").hidden=false;$("#room-code-hud").hidden=false;$("#room-code-hud").textContent="رمز "+code;$("#copy-room-hud").hidden=false;
  $("#room-share").hidden=!isHost;$("#room-code-display").textContent=code;
  lobby.hidden=true;renderRaceList();showToast(host?"تم إنشاء الغرفة. أرسل الرمز لأصدقائك.":"دخلت الغرفة بنجاح.");
  if(isHost)$("#room-share").hidden=false;
  return true;
}
function randomRoomCode(){
  const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let out="";
  const bytes=new Uint8Array(8);crypto.getRandomValues(bytes);for(const b of bytes)out+=chars[b%chars.length];return out;
}
async function createRoom(){
  playerName=(nameInput.value.trim()||"لاعب NWA").slice(0,18);nameInput.value=playerName;
  try{localStorage.setItem(PLAYER_NAME_KEY,playerName);}catch{}
  const code=randomRoomCode();await connectRoom(code,true);
}
async function joinRoom(){
  playerName=(nameInput.value.trim()||"لاعب NWA").slice(0,18);nameInput.value=playerName;
  try{localStorage.setItem(PLAYER_NAME_KEY,playerName);}catch{}
  const code=codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8);
  if(code.length!==8){lobbyMessage.textContent="اكتب رمز الغرفة المكوّن من 8 أحرف.";return;}
  await connectRoom(code,false);
}
function soloPlay(){
  playerName=(nameInput.value.trim()||"لاعب NWA").slice(0,18);
  try{localStorage.setItem(PLAYER_NAME_KEY,playerName);}catch{}
  roomCode="";isHost=false;roomStatus.textContent="فردي";lobby.hidden=true;racePanel.hidden=true;showToast("بدأت المغامرة الفردية.");
}
function startRace(){
  if(!roomChannel||!isHost)return;
  raceStartAt=Date.now()+4000;raceStarted=false;broadcast("race-start",{startedAt:raceStartAt,host:playerId});updatePresence();showToast("استعدوا! يبدأ السباق بعد 4 ثوانٍ.");
}
function finishRace(){
  if(finishTime)return;finishTime=Date.now();finishers.set(playerId,{id:playerId,name:playerName,time:finishTime});
  if(roomChannel){broadcast("player-finish",{id:playerId,name:playerName,time:finishTime});updatePresence();}
  renderRaceList();
}
async function leaveRoom(show=true){
  const old=roomChannel;roomChannel=null;
  if(old){try{await old.untrack();await supabase.removeChannel(old);}catch(e){console.warn("Room leave failed",e);}}
  for(const id of Array.from(remotePlayers.keys()))removeRemote(id);
  roomCode="";isHost=false;raceStartAt=0;raceStarted=false;finishTime=null;finishers.clear();
  roomStatus.textContent="فردي";raceStartButton.hidden=true;$("#leave-room").hidden=true;$("#room-code-hud").hidden=true;$("#copy-room-hud").hidden=true;racePanel.hidden=true;$("#room-share").hidden=true;
  if(show){lobby.hidden=false;lobbyMessage.textContent="غادرت الغرفة. يمكنك إنشاء غرفة جديدة أو اللعب منفردًا.";}
}
function updateOnline(dt){
  const now=performance.now();
  if(roomChannel&&now-lastBroadcast>90){
    lastBroadcast=now;
    broadcast("player-state",{id:playerId,name:playerName,x:player.position.x,y:player.position.y,z:player.position.z,rotation:player.rotation.y,finishedAt:finishTime});
  }
  for(const [id,r] of remotePlayers){
    r.group.position.lerp(r.target,1-Math.exp(-dt*12));r.group.rotation.y=r.rotation;
    if(now-r.lastSeen>9000)removeRemote(id);
  }
  if(roomChannel&&raceStartAt&&!raceStarted&&Date.now()>=raceStartAt){raceStarted=true;showToast("انطلق السباق!");sound(680,.22,"square");}
}
function bindLobby(){
  $("#create-room").addEventListener("click",createRoom);
  $("#join-room").addEventListener("click",joinRoom);
  $("#solo-play").addEventListener("click",soloPlay);
  $("#copy-room").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(roomCode);showToast("تم نسخ رمز الغرفة.");}catch{showToast("انسخ الرمز يدويًا: "+roomCode);}});
  $("#leave-room").addEventListener("click",()=>leaveRoom(true));
  $("#copy-room-hud").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(roomCode);showToast("تم نسخ رمز الغرفة.");}catch{showToast("رمز الغرفة: "+roomCode);}});
  raceStartButton.addEventListener("click",startRace);
  codeInput.addEventListener("input",()=>codeInput.value=codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8));
}
function bindKeyboard(){
  addEventListener("keydown",e=>{keys.add(e.code);if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();if(e.code==="Space")jumpQueued=true;});
  addEventListener("keyup",e=>keys.delete(e.code));addEventListener("blur",()=>keys.clear());
  canvas.addEventListener("click",()=>{if(!isTouch&&document.pointerLockElement!==canvas)canvas.requestPointerLock?.();});
  document.addEventListener("mousemove",e=>{if(document.pointerLockElement===canvas){yaw-=e.movementX*.0025;pitch=Math.max(-.78,Math.min(.45,pitch-e.movementY*.002));}});
  addEventListener("wheel",e=>{camera.userData.distance=Math.max(4.2,Math.min(10,(camera.userData.distance||6.6)+e.deltaY*.006));},{passive:true});
  resetButton.addEventListener("click",respawn);
  resetStartButton.addEventListener("click",()=>{checkpoint.set(0,.02,0);lastCheckpoint=platforms.find(p=>p.mesh.name==="start-roof");checkpointEl.textContent="نقطة البداية";gameOver=false;respawn();});
}
function bindTouch(){
  const zone=$("#stick-zone"),base=$("#stick-base"),knob=$("#stick-knob");let pointer=null,center={x:0,y:0};
  zone.addEventListener("pointerdown",e=>{pointer=e.pointerId;zone.setPointerCapture(pointer);const r=base.getBoundingClientRect();center={x:r.left+r.width/2,y:r.top+r.height/2};updateStick(e);});
  zone.addEventListener("pointermove",e=>{if(e.pointerId===pointer)updateStick(e);});
  function updateStick(e){const dx=e.clientX-center.x,dy=e.clientY-center.y,len=Math.hypot(dx,dy),max=43,k=len>max?max/len:1;knob.style.left="calc(50% + "+dx*k+"px)";knob.style.top="calc(50% + "+dy*k+"px)";moveInput.x=dx*k/max;moveInput.z=dy*k/max;}
  function release(e){if(e.pointerId!==pointer)return;pointer=null;moveInput.x=moveInput.z=0;knob.style.left=knob.style.top="50%";}
  zone.addEventListener("pointerup",release);zone.addEventListener("pointercancel",release);
  const jump=$("#jump"),sprint=$("#sprint");
  jump.addEventListener("pointerdown",e=>{e.preventDefault();jumpQueued=true;jump.classList.add("active");});
  ["pointerup","pointercancel","pointerleave"].forEach(ev=>jump.addEventListener(ev,()=>jump.classList.remove("active")));
  sprint.addEventListener("pointerdown",e=>{e.preventDefault();sprintTouch=true;sprint.classList.add("active");});
  ["pointerup","pointercancel","pointerleave"].forEach(ev=>sprint.addEventListener(ev,()=>{sprintTouch=false;sprint.classList.remove("active");}));
  const cam=$("#camera-zone");let last=null;
  cam.addEventListener("pointerdown",e=>{last={x:e.clientX,y:e.clientY};cam.setPointerCapture(e.pointerId);});
  cam.addEventListener("pointermove",e=>{if(!last)return;const dx=e.clientX-last.x,dy=e.clientY-last.y;last={x:e.clientX,y:e.clientY};yaw-=dx*.006;pitch=Math.max(-.78,Math.min(.45,pitch-dy*.004));});
  ["pointerup","pointercancel"].forEach(ev=>cam.addEventListener(ev,()=>last=null));
}
let adaptivePixelRatio=Math.min(devicePixelRatio,isTouch?1:1.5),qualityFrameCount=0,qualityLastCheck=0,animationFrame=0;
function applyQuality(level){
  const settings=level==="high"?{ratio:Math.min(devicePixelRatio,1.5),shadows:true,map:1024}:level==="low"?{ratio:Math.min(devicePixelRatio,.9),shadows:false,map:512}:{ratio:Math.min(devicePixelRatio,1.2),shadows:true,map:768};
  adaptivePixelRatio=settings.ratio;renderer.setPixelRatio(adaptivePixelRatio);renderer.setSize(innerWidth,innerHeight,false);
  renderer.shadowMap.enabled=settings.shadows;const sun=scene.userData.sun;sun.castShadow=settings.shadows;
  if(settings.shadows){sun.shadow.mapSize.set(settings.map,settings.map);sun.shadow.map?.dispose?.();sun.shadow.map=null;sun.shadow.needsUpdate=true;}
  renderer.domElement.dataset.quality=level;
}
function monitorPerformance(now){
  qualityFrameCount++;if(!qualityLastCheck)qualityLastCheck=now;
  if(now-qualityLastCheck<3500)return;
  const fps=qualityFrameCount*1000/(now-qualityLastCheck);qualityFrameCount=0;qualityLastCheck=now;
  const current=renderer.domElement.dataset.quality||"balanced";
  if(fps<38&&current!=="low")applyQuality("low");
  else if(fps<52&&current==="high")applyQuality("balanced");
  else if(fps>57&&current==="low")applyQuality("balanced");
  else if(fps>58&&current==="balanced")applyQuality("high");
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);renderer.setPixelRatio(adaptivePixelRatio);}
function animate(now=performance.now()){
  animationFrame=requestAnimationFrame(animate);
  if(document.hidden)return;
  const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;
  updateDayNight(dt);updateMovingPlatforms(t);movePlayer(dt);updateCamera(dt);updateOnline(dt);renderer.render(scene,camera);monitorPerformance(now);
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&clock)clock.getDelta();});
function start(){
  checkpoint=new THREE.Vector3(0,.02,0);
  supabaseReady=initializeSupabase();reportLoadingProgress(68);createWorld();applyQuality("balanced");reportLoadingProgress(86);for(const p of movingPlatforms)p.mesh.userData.base=p.mesh.position[p.moving.axis==="x"?"x":"z"];
  lastCheckpoint=platforms.find(p=>p.mesh.name==="start-roof");bindKeyboard();if(isTouch)bindTouch();
  clock=new THREE.Clock();addEventListener("resize",resize);animate();reportLoadingProgress(96);
  showToast("استكشف الطريق، اقفز بدقة، واحفظ تقدمك.");
}
bindLobby();
async function boot(){try{reportLoadingProgress(22);const allowed=await authorizeAdmin();if(!allowed){document.getElementById("climb-loading-frame")?.remove();errorPanel.hidden=false;errorPanel.innerHTML='<div style="max-width:520px;margin:12vh auto;padding:28px;border:1px solid #46515a;border-radius:14px;background:#11171c;color:#f4f6f8;text-align:center;font:16px/2 Arial,sans-serif"><h2>الدخول مخصص لإدارة NWA</h2><p>سجّل الدخول أولًا من لوحة الإدارة، ثم افتح اللعبة من هناك.</p><a href="./admin.html" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#c2cbd2;color:#080a0c;text-decoration:none;font-weight:700">العودة إلى لوحة الإدارة</a></div>';return;}THREE=await withTimeout(import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"),15000,"تحميل مكتبة الرسوم ثلاثية الأبعاد");reportLoadingProgress(58);start();reportLoadingProgress(100);}catch(error){console.error(error);document.getElementById("climb-loading-frame")?.remove();errorPanel.hidden=false;errorPanel.textContent="تعذر تشغيل عالم 3D.\\n"+(error?.stack||error?.message||String(error));reportLoadingProgress(100);}}
boot();