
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
function reportLoadingProgress(value){window.__nwaLoadingProgress=value;window.dispatchEvent(new CustomEvent("nwa:climb-progress-local",{detail:{value}}));document.getElementById("climb-loading-frame")?.contentWindow?.postMessage({type:"nwa:climb-progress",value},"*");}
reportLoadingProgress(8);
const heightEl=$("#height"), checkpointEl=$("#checkpoint"), resetButton=$("#reset"), resetStartButton=$("#reset-start");
const lobby=$("#lobby"), lobbyMessage=$("#lobby-message"), nameInput=$("#player-name");
const codeInput=$("#room-code-input"), roomStatus=$("#room-status"), raceStartButton=$("#race-start");
const racePanel=$("#race-panel"), raceList=$("#race-list"), isTouch=false;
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
try{playerId=localStorage.getItem(PLAYER_ID_KEY)||((crypto&&crypto.randomUUID)?crypto.randomUUID():"nwa-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));localStorage.setItem(PLAYER_ID_KEY,playerId);}catch{playerId=(crypto&&crypto.randomUUID)?crypto.randomUUID():"nwa-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);}
try{const saved=localStorage.getItem(PLAYER_NAME_KEY);if(saved)nameInput.value=saved;}catch{}
async function initializeSupabase(){if(supabase)return true;if(!SUPABASE_URL||!SUPABASE_KEY)return false;try{const mod=await withTimeout(import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"),12000,"تحميل خدمة تسجيل الدخول");supabase=mod.createClient(SUPABASE_URL,SUPABASE_KEY,{realtime:{params:{eventsPerSecond:24}}});return true;}catch(e){console.warn("Supabase initialization failed",e);lobbyMessage.textContent="تعذر الاتصال بخدمة التحقق من حساب الإدارة.";return false;}}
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
  // NWA CLIMB: original vertical city course, built around stacked urban objects.
  scene=new THREE.Scene();
  scene.background=new THREE.Color(0x9aaab6);
  scene.fog=new THREE.Fog(0x9aaab6,95,360);
  camera=new THREE.PerspectiveCamera(67,innerWidth/innerHeight,.1,650);
  renderer=new THREE.WebGLRenderer({canvas,antialias:!isTouch,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio,isTouch?1:1.5));
  renderer.setSize(innerWidth,innerHeight,false);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=true;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
  renderer.domElement.dataset.quality="balanced";

  const hemi=new THREE.HemisphereLight(0xd9eaff,0x34343a,2.1);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffe2bd,3.1);
  sun.position.set(-55,105,65);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
  sun.shadow.camera.left=-110;sun.shadow.camera.right=110;sun.shadow.camera.top=140;sun.shadow.camera.bottom=-110;scene.add(sun);
  scene.userData.sun=sun;scene.userData.hemi=hemi;

  const concrete=makeMaterial(0x777d80),pale=makeMaterial(0xb6b5ad),dark=makeMaterial(0x30383d),
    rust=makeMaterial(0x985d42),blue=makeMaterial(0x426d83),red=makeMaterial(0x9d4840),
    yellow=makeMaterial(0xc4a04e),wood=makeMaterial(0x80664a),rubber=makeMaterial(0x17191b),
    glass=new THREE.MeshStandardMaterial({color:0x9fc4d5,metalness:.35,roughness:.18,transparent:true,opacity:.5});
  const detail=(geometry,material,x,y,z,rx=0,ry=0,rz=0)=>{
    const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);
    m.castShadow=false;m.receiveShadow=false;scene.add(m);return m;
  };
  const solid=(name,x,y,z,w,h,d,mat,opts={})=>box(name,x,y,z,w,h,d,mat,opts);
  const building=(x,z,w,d,h,mat)=>{
    // Layered city architecture: facade bands, window grids, corner columns and roof parapets.
    const b=detail(new THREE.BoxGeometry(w,h,d),mat,x,h/2-1,z);
    detail(new THREE.BoxGeometry(w+.55,.34,d+.55),pale,x,h-.9,z);
    const facade=makeMaterial(0x303a40,.55,.28);
    const trim=makeMaterial(0x899397,.58,.22);
    const windowMat=glass;
    const floorCount=Math.max(1,Math.floor((h-3)/3.2));
    for(let floor=0;floor<floorCount;floor++){
      const yy=2+floor*3.2;
      // Front and rear window bays.
      for(let xx=-w/2+1;xx<w/2-.35;xx+=2.2){
        for(const side of [-1,1]){
          detail(new THREE.BoxGeometry(.94,1.28,.075),facade,x+xx,yy,z+side*(d/2+.035));
          detail(new THREE.BoxGeometry(.78,1.08,.045),windowMat,x+xx,yy,z+side*(d/2+.082));
          detail(new THREE.BoxGeometry(.82,.055,.055),trim,x+xx,yy-.66,z+side*(d/2+.09));
        }
      }
      // Side elevations get their own window rhythm, so towers read as buildings from every angle.
      for(let zz=-d/2+1;zz<d/2-.35;zz+=2.2){
        for(const side of [-1,1]){
          detail(new THREE.BoxGeometry(.075,1.28,.94),facade,x+side*(w/2+.035),yy,z+zz);
          detail(new THREE.BoxGeometry(.045,1.08,.78),windowMat,x+side*(w/2+.082),yy,z+zz);
          detail(new THREE.BoxGeometry(.055,.055,.82),trim,x+side*(w/2+.09),yy-.66,z+zz);
        }
      }
      // Continuous concrete floor ledges.
      detail(new THREE.BoxGeometry(w+.16,.09,d+.16),trim,x,yy+1.02,z);
    }
    // Corner pilasters and roof parapet create a finished silhouette.
    for(const sx of [-1,1])for(const sz of [-1,1])
      detail(new THREE.BoxGeometry(.18,h-.8,.18),trim,x+sx*(w/2-.12),h/2-.95,z+sz*(d/2-.12));
    for(const side of [-1,1]){
      detail(new THREE.BoxGeometry(w+.22,.48,.16),facade,x,h-.58,z+side*(d/2-.04));
      detail(new THREE.BoxGeometry(.16,.48,d+.22),facade,x+side*(w/2-.04),h-.58,z);
    }
    // Rooftop plant room and small ventilation stacks.
    detail(new THREE.BoxGeometry(Math.min(3,w*.42),1.05,Math.min(3,d*.42)),facade,x,h+.58,z);
    for(const vx of [-1,1]){
      detail(new THREE.BoxGeometry(.42,.72,.42),trim,x+vx*Math.min(w*.31,2.2),h+.42,z);
    }
    return b;
  };
  const crate=(x,y,z,w=2.2,h=1.6,d=2,mat=wood)=>{
    solid("stacked-crate",x,y,z,w,h,d,mat);
    for(let xx=-w/2+.22;xx<w/2;xx+=.55)
      detail(new THREE.BoxGeometry(.07,h-.12,d+.025),dark,x+xx,y,z);
    detail(new THREE.BoxGeometry(w+.04,.08,d+.04),pale,x,y+h/2-.08,z);
  };
  const barrel=(x,y,z,mat=red)=>{
    detail(new THREE.CylinderGeometry(.42,.42,1.05,12),mat,x,y,z);
    detail(new THREE.TorusGeometry(.43,.045,6,16),dark,x,y-.28,z,Math.PI/2);
    detail(new THREE.TorusGeometry(.43,.045,6,16),dark,x,y+.28,z,Math.PI/2);
  };
  const aircon=(x,y,z)=>{
    solid("air-conditioning-unit",x,y,z,1.45,.85,.9,pale);
    detail(new THREE.CylinderGeometry(.29,.29,.1,16),dark,x,y,z-.47,Math.PI/2);
    detail(new THREE.CylinderGeometry(.23,.23,.12,12),blue,x,y,z-.54,Math.PI/2);
  };
  const car=(x,y,z,color=red)=>{
    const paint=makeMaterial(color,.48,.28),trim=makeMaterial(0x171d22,.62,.2);
    const lamp=makeMaterial(0xe7e0bd,.3,.2);
    detail(new THREE.BoxGeometry(3.45,.72,1.62),paint,x,y+.55,z);
    detail(new THREE.BoxGeometry(1.82,.68,1.38),glass,x-.12,y+1.19,z);
    detail(new THREE.BoxGeometry(3.55,.13,1.72),trim,x,y+.25,z);
    detail(new THREE.BoxGeometry(2.5,.13,.08),trim,x,y+.91,z-.82);
    detail(new THREE.BoxGeometry(.7,.22,.08),lamp,x-1.48,y+.62,z-.84);
    detail(new THREE.BoxGeometry(.7,.22,.08),red,x+1.48,y+.62,z-.84);
    detail(new THREE.BoxGeometry(1.15,.22,.06),trim,x,y+.47,z-.86);
    for(const wx of [-1.08,1.08])for(const wz of [-.79,.79]){
      detail(new THREE.CylinderGeometry(.34,.34,.2,16),rubber,x+wx,y+.32,z+wz,0,0,Math.PI/2);
      detail(new THREE.CylinderGeometry(.15,.15,.205,12),pale,x+wx,y+.32,z+wz,0,0,Math.PI/2);
    }
    for(const side of [-1,1])for(const wx of [-.62,.52])
      detail(new THREE.BoxGeometry(.72,.43,.035),glass,x+wx,y+1.2,z+side*.704);
  };
  const checkpointRoof=(name,x,y,z,w=7,d=7)=>{
    return solid(name,x,y-.25,z,w,.5,d,concrete,{checkpoint:true});
  };

  // Ground-level city blocks surrounding the climb.
  solid("city-ground",0,-1.45,0,280,1,280,makeMaterial(0x30383b));
  for(let i=0;i<58;i++){
    const angle=i*2.399,rad=36+(i%7)*9,x=Math.cos(angle)*rad,z=Math.sin(angle)*rad;
    const w=7+(i%4)*2,d=7+((i*3)%5)*2,h=12+(i*13%48);
    building(x,z,w,d,h,i%4===0?dark:i%4===1?blue:concrete);
  }
  // Tall tower silhouettes, water tanks, antennae and construction cranes.
  for(let i=0;i<12;i++){
    const x=((i*31)%150)-75,z=((i*47)%150)-75,h=48+(i*17%65),w=8+(i%3)*3;
    building(x,z,w,w,h,i%2?dark:concrete);
    detail(new THREE.CylinderGeometry(1.7,1.9,4,12),dark,x,h+1,z);
    detail(new THREE.CylinderGeometry(.12,.12,10,8),yellow,x+2,h+7,z);
  }
  for(const x of [-42,42]){
    detail(new THREE.BoxGeometry(1,42,1),yellow,x,42,-35);
    detail(new THREE.BoxGeometry(27,.7,.7),yellow,x+13,62,-35);
    detail(new THREE.BoxGeometry(.12,17,.12),dark,x+24,53,-35);
  }

  // A long, twisting route made from rooftops and recognizable oversized city objects.
  checkpointRoof("start-roof",0,0,0,14,14);
  solid("first-step",-2,1.1,-3,3,.35,3,yellow);
  solid("first-container",-3,1.25,-5,6,1.3,4,rust);
  for(let rib=-2.65;rib<=2.66;rib+=.34){
    detail(new THREE.BoxGeometry(.075,1.18,.09),dark,-3+rib,1.25,-2.96);
    detail(new THREE.BoxGeometry(.075,1.18,.09),dark,-3+rib,1.25,-7.04);
  }
  for(const cx of [-5.86,-.14])for(const cz of [-6.86,-3.14]){
    detail(new THREE.BoxGeometry(.18,1.38,.18),pale,cx,1.25,cz);
    detail(new THREE.BoxGeometry(.2,.16,.2),yellow,cx,.58,cz);
    detail(new THREE.BoxGeometry(.2,.16,.2),yellow,cx,1.92,cz);
  }
  detail(new THREE.BoxGeometry(2.85,.12,.06),dark,-3,1.25,-7.09);
  for(const dx of [-1.35,1.35]){
    detail(new THREE.BoxGeometry(.055,1.02,.07),pale,-3+dx,1.25,-7.1);
    for(const yy of [.86,1.25,1.64])detail(new THREE.BoxGeometry(.12,.07,.08),yellow,-3+dx,yy,-7.15);
  }
  solid("container-top",-3,2.95,-5,5.2,.3,3.3,blue,{checkpoint:true});
  crate(1,3.8,-8,2.2,1.6,2,wood);
  solid("loading-dock",4,4.65,-9,5,.45,5,pale);
  car(4,4.9,-9,0x6e7880);
  solid("bus-roof",9,6.55,-5,7,.5,4,blue,{checkpoint:true});
  solid("bus-body",9,5.05,-5,7,2.6,4,blue);
  for(let x=6.4;x<=11.7;x+=1.75)detail(new THREE.BoxGeometry(1.35,1.05,.08),glass,x,6.05,-7.04);
  solid("scaffold-step",13,8.15,1,3,.35,4,yellow);
  solid("scaffold-step-2",10,9.8,5,3,.35,3,yellow);
  checkpointRoof("tower-roof",5,11.6,9,8,8);
  aircon(3,12.45,8);aircon(7,12.45,10);
  solid("billboard-step",2,12.7,10,3,.35,3,yellow);
  solid("billboard-base",-1,13.75,12,5,.5,4,dark);
  solid("billboard-platform",-1,14.8,12,3.5,.35,3,yellow);
  detail(new THREE.BoxGeometry(4.8,3,.25),red,-1,17,13.8);
  detail(new THREE.BoxGeometry(.18,2,.18),dark,-2.8,15.1,12);
  detail(new THREE.BoxGeometry(.18,2,.18),dark,.8,15.1,12);
  crate(-6,16.1,10,2.2,1.8,2.2,rust);
  solid("narrow-beam",-10,17.35,7,7,.28,1.05,yellow);
  checkpointRoof("warehouse-roof",-14,18.9,2,8,8);
  barrel(-15,19.85,0);barrel(-12,19.85,4,blue);
  solid("warehouse-ledge",-12,21.1,-5,4,.35,4,pale);
  car(-12,21.3,-5,0x9b5548);
  solid("crane-platform",-7,23.35,-10,5,.4,5,yellow);
  solid("moving-a",-1,25.3,-12,3.6,.38,3.6,yellow,{moving:{axis:"x",range:2.8,speed:1.05,phase:0}});
  solid("high-rise-roof",5,27.2,-9,8,.55,8,dark,{checkpoint:true});
  crate(8,28.55,-12,2.4,2,2.2,wood);
  solid("steel-beam",12,29.9,-7,7,.3,1,pale);
  checkpointRoof("water-tower-roof",15,32.1,-1,7,7);
  detail(new THREE.CylinderGeometry(1.7,1.9,3.2,16),blue,15,34.2,-1);
  detail(new THREE.CylinderGeometry(.13,.13,4,8),dark,15,37.8,-1);
  solid("moving-b",10,35.4,6,3.5,.38,3.5,red,{moving:{axis:"z",range:3,speed:.9,phase:1.2}});
  solid("roof-jump",4,37.1,10,6,.5,6,concrete);
  solid("stacked-pallet",-2,39.05,13,4,.35,4,wood);
  for(let i=0;i<3;i++)detail(new THREE.BoxGeometry(3,.22,3),wood,-2,39.35+i*.25,13);
  checkpointRoof("upper-roof",-9,41.4,10,8,8);
  car(-9,41.65,10,0x3d6477);
  solid("girder",-14,43.6,5,7,.3,1, yellow);
  solid("moving-c",-18,45.45,0,3.5,.4,3.5,blue,{moving:{axis:"x",range:3.2,speed:1.1,phase:2}});
  checkpointRoof("sky-bridge",-14,47.4,-7,7,7);
  solid("antenna-base",-9,49.2,-11,4,.35,4,dark);
  detail(new THREE.CylinderGeometry(.16,.16,8,8),yellow,-9,53.3,-11);
  solid("final-crane",-3,51.3,-15,5,.4,5,yellow);
  solid("moving-d",3,53.15,-12,3.4,.4,3.4,red,{moving:{axis:"z",range:3.4,speed:.82,phase:.5}});
  checkpointRoof("summit-approach",9,55.2,-7,8,8);
  crate(11,56.65,-10,2.2,2,2,wood);
  solid("summit-beam",14,58.1,-3,6,.3,1.1,pale);
  solid("midway-summit",18,60.2,3,12,.8,12,pale,{checkpoint:true});
  // Upper ascent: five original high-altitude districts spread across the full 1000-meter climb.
  // Each landing is a real collision platform; checkpoints are spaced throughout the route.
  const upperMaterials=[rust,blue,concrete,dark,yellow];
  const upperNames=["رافعات الميناء","أبراج السحاب","منطقة الإنشاءات","الجسور العالية","القمة العليا"];
  for(let zone=0;zone<5;zone++){
    const baseY=62+zone*188;
    const towerX=zone%2===0?34:-34,towerZ=zone%2===0?-24:26;
    building(towerX,towerZ,10,10,baseY+28,zone%2?dark:blue);
    detail(new THREE.CylinderGeometry(2.8,3.4,2.2,16),yellow,towerX,baseY+29,towerZ);
    detail(new THREE.CylinderGeometry(.16,.16,13,8),pale,towerX,baseY+36,towerZ);
    // Large silhouettes and suspended cross-beams give every district a distinct skyline.
    for(let j=0;j<3;j++){
      const side=j-1,beamY=baseY+7+j*7;
      detail(new THREE.BoxGeometry(18,.42,.48),upperMaterials[zone],towerX+side*4,beamY,towerZ+11);
      detail(new THREE.BoxGeometry(.35,5,.35),yellow,towerX+side*4,beamY-2.5,towerZ+11);
    }
    for(let j=0;j<4;j++){
      const bx=towerX+(j%2?1:-1)*(11+j*2),bz=towerZ+(j<2?-1:1)*(10+j);
      detail(new THREE.CylinderGeometry(1.35,1.6,2.6,14),j%2?blue:rust,bx,baseY+4+j*5,bz);
      detail(new THREE.TorusGeometry(1.5,.09,8,20),pale,bx,baseY+4.9+j*5,bz,Math.PI/2);
    }
  }
  let previousX=18,previousZ=3;
  for(let i=0;i<521;i++){
    const topY=62.2+i*1.8;
    const angle=i*.47;
    const x=18+Math.sin(angle)*4.2;
    const z=3+Math.cos(angle)*4.2;
    const zone=Math.min(4,Math.floor(i/105));
    const checkpointStep=i>0&&i%12===0;
    const movingStep=!checkpointStep&&i%11===7;
    const kind=i%35;
    let width=checkpointStep?5.4:3.15;
    let depth=checkpointStep?5.4:3.15;
    let routeMaterial=checkpointStep?yellow:upperMaterials[zone];
    const options={checkpoint:checkpointStep};
    if(movingStep)options.moving={axis:i%2?"x":"z",range:1.05,speed:.78,phase:i*.31};
    // Rotate through distinct climb obstacles while keeping every landing collision-safe.
    if(!checkpointStep && (kind===2||kind===3||kind===4||kind===5)){width=5.8;depth=3.5;routeMaterial=kind%2?rust:blue;}
    if(!checkpointStep && (kind===10||kind===11)){width=4.8;depth=2.15;routeMaterial=dark;}
    if(!checkpointStep && kind===18){width=5.2;depth=3.1;routeMaterial=wood;}
    if(!checkpointStep && kind===25){width=3.8;depth=3.8;routeMaterial=yellow;}
    solid(checkpointStep?"upper-checkpoint-"+i:"upper-route-"+i,x,topY-.18,z,width,.36,depth,routeMaterial,options);

    // Shipping containers: ribbed sides and corner posts, with wide tops for precision jumps.
    if(!checkpointStep && [2,3,4,5].includes(kind)){
      const sideMat=makeMaterial(kind%2?0x8e503d:0x315d73);
      for(let rib=-2.5;rib<=2.5;rib+=.42)
        detail(new THREE.BoxGeometry(.075,1.05,.075),sideMat,x+rib,topY-.88,z+1.72);
      for(const cx of [-2.75,2.75])for(const cz of [-1.62,1.62])
        detail(new THREE.BoxGeometry(.16,1.25,.16),pale,x+cx,topY-.82,z+cz);
    }
    // Narrow steel plates and suspended bridge rails.
    if(!checkpointStep && [10,11,12,13].includes(kind)){
      for(const side of [-1,1]){
        detail(new THREE.BoxGeometry(.1,.72,.1),yellow,x+side*(width/2-.12),topY+.34,z);
        detail(new THREE.BoxGeometry(.12,.1,depth),pale,x+side*(width/2-.12),topY+.72,z);
      }
      if(kind===12||kind===13)
        for(let cable=-1.5;cable<=1.5;cable+=1.5)
          detail(new THREE.BoxGeometry(.07,.07,depth+.8),dark,x+cable,topY+1.05,z);
    }
    // Cars and buses perched on rooftops; their upper surfaces remain the jump platforms.
    if(!checkpointStep && kind===18){
      detail(new THREE.BoxGeometry(3.7,.72,2.05),red,x,topY+.48,z);
      detail(new THREE.BoxGeometry(1.85,.68,1.72),glass,x-.1,topY+1.12,z);
      for(const wx of [-1.15,1.15])for(const wz of [-.96,.96])
        detail(new THREE.CylinderGeometry(.32,.32,.18,14),rubber,x+wx,topY+.3,z+wz,0,0,Math.PI/2);
    }
    if(!checkpointStep && kind===19){
      detail(new THREE.BoxGeometry(5.3,1.65,2.35),blue,x,topY+.98,z);
      for(let wx=-1.9;wx<=1.91;wx+=1.25)
        detail(new THREE.BoxGeometry(1,.9,.08),glass,x+wx,topY+1.15,z-1.2);
    }
    // Scaffold frames and crane-like crossbars.
    if(!checkpointStep && [7,8,22,23].includes(kind)){
      for(const side of [-1,1]){
        detail(new THREE.BoxGeometry(.13,2.4,.13),yellow,x+side*1.55,topY+1.2,z);
        detail(new THREE.BoxGeometry(3.2,.13,.13),yellow,x,topY+2.35,z);
        detail(new THREE.BoxGeometry(.1,2.2,.1),dark,x+side*1.55,topY+1.2,z+.55);
      }
      detail(new THREE.BoxGeometry(3.2,.1,.1),pale,x,topY+.72,z);
    }
    // Barrels and stacked crates decorate selected landings without blocking the route.
    if(!checkpointStep && [15,16,28,29].includes(kind)){
      crate(x+1.45,topY+.95,z+.7,1.05,1.25,1.05,wood);
      detail(new THREE.CylinderGeometry(.32,.32,.82,12),rust,x-1.25,topY+.6,z+.55);
      detail(new THREE.TorusGeometry(.33,.04,6,14),yellow,x-1.25,topY+.62,z+.55,Math.PI/2);
    }
    // Crane arms and moving lift platforms.
    if(!checkpointStep && [31,32].includes(kind)){
      detail(new THREE.BoxGeometry(4.8,.18,.18),yellow,x,topY+2.15,z);
      detail(new THREE.BoxGeometry(.12,2,.12),dark,x+2.2,topY+1.15,z);
      detail(new THREE.BoxGeometry(.08,1.2,.08),pale,x+2.2,topY+.55,z);
    }
    // Guard rails on selected safe landings.
    if(i%6===3){
      detail(new THREE.BoxGeometry(2.8,.12,.12),pale,x,topY+.62,z-1.35);
      detail(new THREE.BoxGeometry(.12,.9,.12),dark,x-1.3,topY+.42,z-1.35);
      detail(new THREE.BoxGeometry(.12,.9,.12),dark,x+1.3,topY+.42,z-1.35);
    }
    previousX=x;previousZ=z;
  }
  // A broad final summit deck above the five upper districts.
  solid("summit",18,999.6,3,15,.8,15,pale,{checkpoint:true});
  detail(new THREE.CylinderGeometry(3.4,4.2,1.2,24),yellow,18,1000.6,3);
  detail(new THREE.CylinderGeometry(.18,.18,9,10),pale,18,1005.4,3);
  detail(new THREE.TorusGeometry(2.8,.13,10,28),yellow,18,1002.6,3,Math.PI/2);

  // Rooftop clutter: pipes, vents, pallets and safety rails make the route feel inhabited.
  for(let i=0;i<34;i++){
    const x=((i*19)%54)-27,z=((i*23)%48)-24,y=1.2+(i%9)*6.2;
    if((x> -18&&x<20&&z> -17&&z<17)||y>59)continue;
    if(i%3===0)aircon(x,y,z);
    else if(i%3===1)barrel(x,y,z,i%2?red:blue);
    else crate(x,y,z,1.5,1.2,1.5,wood);
  }
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(420,420),makeMaterial(0x242a2e));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.94;ground.receiveShadow=true;scene.add(ground);

  player=createAvatar(0x20262c,0xb9c4cc);scene.add(player);player.position.copy(checkpoint);
  updateDayNight(0);
}
function createAvatar(){
  // Detailed original human climber: natural proportions, layered clothing and a readable face.
  const root=new THREE.Group();
  const material=(color,roughness=.78,metalness=.015)=>makeMaterial(color,roughness,metalness);
  const shirt=material(0x34794f),shirtShade=material(0x245d3a),shirtLight=material(0x57966b),
    pants=material(0x252a30),pantsLight=material(0x343b42),skin=material(0xc99170),
    skinLight=material(0xd9a486),skinShade=material(0xa96f55),hair=material(0x171719),
    hairLight=material(0x29292b),shoe=material(0x202327),sole=material(0xd5d7d8),
    eye=material(0x171515),white=material(0xf0e9df),brow=material(0x29201c);
  const part=(parent,geometry,mat,x,y,z,scale=null)=>{
    const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(x,y,z);
    if(scale)mesh.scale.set(scale[0],scale[1],scale[2]);
    mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const capsule=(parent,topRadius,bottomRadius,length,mat,x,y,z,radial=12)=>{
    return part(parent,new THREE.CylinderGeometry(topRadius,bottomRadius,length,radial),mat,x,y,z);
  };

  // Pelvis and fitted green T-shirt, with a natural shoulder line.
  part(root,new THREE.SphereGeometry(.235,16,12),pants,0,.79,0,[1,.72,.82]);
  const torso=part(root,new THREE.CylinderGeometry(.255,.225,.55,16),shirt,0,1.12,0,[1.12,1,.78]);
  part(root,new THREE.SphereGeometry(.255,16,10),shirt,0,1.36,0,[1.18,.58,.78]);
  part(root,new THREE.CylinderGeometry(.105,.11,.13,12),skin,0,1.48,0);
  // Shirt collar, hem, seams and a small chest pocket.
  part(root,new THREE.TorusGeometry(.105,.018,8,20),shirtShade,0,1.47,0);
  part(root,new THREE.BoxGeometry(.46,.035,.012),shirtShade,0,.855,-.198);
  part(root,new THREE.BoxGeometry(.105,.13,.018),shirtLight,.125,1.22,-.205);
  part(root,new THREE.BoxGeometry(.115,.012,.02),shirtShade,.125,1.285,-.215);
  for(const side of [-1,1]){
    part(root,new THREE.BoxGeometry(.018,.36,.018),shirtShade,side*.215,1.12,-.19);
  }

  // Head, ears and jaw; the face points toward the camera (-Z).
  const head=new THREE.Group();head.position.set(0,1.66,0);root.add(head);
  part(head,new THREE.SphereGeometry(.205,20,16),skinLight,0,0,0,[.91,1.16,.88]);
  part(head,new THREE.SphereGeometry(.145,16,10),skin,0,-.105,-.015,[.94,.62,.88]);
  for(const side of [-1,1]){
    part(head,new THREE.SphereGeometry(.052,12,10),skin,side*.194,-.005,0,[.58,.82,.48]);
    part(head,new THREE.SphereGeometry(.025,10,8),skinShade,side*.205,-.005,-.005);
  }
  // Short dark hair with a shaped fringe and side locks.
  part(head,new THREE.SphereGeometry(.211,18,12,0,Math.PI*2,0,Math.PI*.53),hair,0,.09,.012,[1.02,.92,1]);
  part(head,new THREE.SphereGeometry(.145,14,9),hairLight,-.065,.15,-.105,[.92,.44,.55]);
  part(head,new THREE.SphereGeometry(.12,14,9),hair,.075,.14,-.105,[.92,.4,.55]);
  part(head,new THREE.SphereGeometry(.07,12,8),hair,0,.205,.055,[1.5,.7,1]);
  for(const side of [-1,1]){
    part(head,new THREE.SphereGeometry(.025,10,8),brow,side*.078,.018,-.181,[1.5,.55,.6]);
    part(head,new THREE.SphereGeometry(.018,10,8),white,side*.074,-.027,-.187,[1,.9,.55]);
    part(head,new THREE.SphereGeometry(.009,8,6),eye,side*.074,-.028,-.197);
  }
  part(head,new THREE.SphereGeometry(.025,10,8),skin,0,-.055,-.194,[.72,.78,.85]);
  part(head,new THREE.BoxGeometry(.052,.009,.012),skinShade,0,-.105,-.183);

  // Arms with shoulder pivots, sleeves, forearms and hands.
  const pivots={};
  for(const side of [-1,1]){
    const arm=new THREE.Group();arm.position.set(side*.285,1.34,0);root.add(arm);
    pivots[side<0?"leftArm":"rightArm"]=arm;
    part(arm,new THREE.SphereGeometry(.125,12,10),shirt,0,-.035,0,[.92,1,.9]);
    capsule(arm,.105,.09,.235,shirt,0,-.16,0);
    part(arm,new THREE.TorusGeometry(.085,.012,6,14),shirtShade,0,-.275,0,[1,1,.85]);
    capsule(arm,.073,.064,.28,skin,0,-.42,0);
    part(arm,new THREE.SphereGeometry(.067,12,10),skin,0,-.575,-.005,[.92,1,.8]);
    // Fingertips give the hands a more human silhouette.
    for(let finger=-1;finger<=1;finger++)
      part(arm,new THREE.SphereGeometry(.018,8,6),skin, finger*.027,-.625,-.025,[.8,1.5,.8]);

    const leg=new THREE.Group();leg.position.set(side*.13,.78,0);root.add(leg);
    pivots[side<0?"leftLeg":"rightLeg"]=leg;
    part(leg,new THREE.SphereGeometry(.125,12,10),pants,0,-.075,0,[1,.9,.92]);
    capsule(leg,.12,.105,.32,pants,0,-.235,0);
    part(leg,new THREE.SphereGeometry(.105,12,10),pantsLight,0,-.42,0,[1,.72,.92]);
    capsule(leg,.087,.078,.31,pants,0,-.56,0);
    part(leg,new THREE.BoxGeometry(.19,.13,.32),shoe,0,-.755,-.055);
    part(leg,new THREE.BoxGeometry(.195,.035,.33),sole,0,-.824,-.055);
    part(leg,new THREE.BoxGeometry(.12,.045,.012),pantsLight,0,-.69,-.218);
    // Side seam and pocket details on the trousers.
    part(leg,new THREE.BoxGeometry(.012,.22,.014),pantsLight,side*.105,-.25,-.105);
  }
  root.userData.rig={pivots,head,torso,phase:0};
  return root;
}
function animateAvatar(avatar,dt,moving=false,sprinting=false,jumping=false){
  const rig=avatar?.userData?.rig;if(!rig)return;
  rig.phase=(rig.phase||0)+dt*(sprinting?13:moving?9:2.2);
  const wave=Math.sin(rig.phase);
  const swing=moving?wave*(sprinting?.68:.48):0;
  const lift=jumping?-.42:0;
  // Alternating arm/leg stride, gentle body bounce and a small forward running lean.
  rig.pivots.leftArm.rotation.x=-swing*.9+lift;
  rig.pivots.rightArm.rotation.x=swing*.9+lift;
  rig.pivots.leftArm.rotation.z=moving?-.035:0;
  rig.pivots.rightArm.rotation.z=moving? .035:0;
  rig.pivots.leftLeg.rotation.x=swing;
  rig.pivots.rightLeg.rotation.x=-swing;
  if(rig.torso){
    rig.torso.rotation.x=moving?-.055:0;
    rig.torso.position.y=1.12+(moving?Math.abs(wave)*(sprinting?.035:.022):0)+(jumping?.025:0);
  }
  if(rig.head){
    rig.head.rotation.z=moving?Math.sin(rig.phase*.5)*.018:0;
    rig.head.rotation.x=moving?-.025:0;
  }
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
    // WASD is camera-relative: W forward, S backward, A left, D right.
    const dx=Math.sin(yaw)*f+Math.cos(yaw)*s,dz=Math.cos(yaw)*f-Math.sin(yaw)*s;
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
  const movingNow=(keys.has("KeyW")||keys.has("KeyA")||keys.has("KeyS")||keys.has("KeyD")||Math.abs(moveInput.x)+Math.abs(moveInput.z)>.1);
  animateAvatar(player,dt,movingNow,keys.has("ShiftLeft")||keys.has("ShiftRight")||sprintTouch,!grounded);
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
function removeRemote(id){const r=remotePlayers.get(id);if(!r)return;scene.remove(r.group);r.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});remotePlayers.delete(id);renderHostPlayers();}
function applyRemoteState(p){
  if(!p||p.id===multiplayerSocket?.id||typeof p.x!=="number"||typeof p.y!=="number"||typeof p.z!=="number")return;
  const r=createRemote(p.id,p.name);r.target.set(p.x,p.y,p.z);r.rotation=Number(p.rotation)||0;r.lastSeen=performance.now();r.finishedAt=p.finishedAt||null;
  if(p.finishedAt)finishers.set(p.id,{id:p.id,name:p.name||"لاعب",time:p.finishedAt});
  renderRaceList();renderHostPlayers();
}
function presenceEntries(){return [...remotePlayers.values()];}
function refreshPresence(){renderRaceList();}
function renderRaceList(){
  if(!multiplayerSocket||!roomCode){racePanel.hidden=true;return;}
  racePanel.hidden=false;const rows=[{id:playerId,name:playerName,time:finishTime},...Array.from(remotePlayers,([id,p])=>({id,name:p.name,time:p.finishedAt}))];
  rows.sort((a,b)=>a.time&&b.time?a.time-b.time:a.time?-1:b.time?1:a.name.localeCompare(b.name));
  raceList.replaceChildren();for(const r of rows){const li=document.createElement("li");li.textContent=r.name+(r.time?" — أنهى السباق":" — متصل");raceList.appendChild(li);}
}
let multiplayerSocket=null, roomPassword="", streamerMode=false, preventPush=true;
function setLobbyError(message){lobbyMessage.textContent=message;}
function socketEmitWait(event,payload,successEvent,timeoutMs=12000){
  return new Promise(resolve=>{
    let settled=false;
    const finish=value=>{if(settled)return;settled=true;clearTimeout(timer);multiplayerSocket.off(successEvent,onSuccess);multiplayerSocket.off("room-error",onError);resolve(value);};
    const onSuccess=data=>finish({ok:true,data});
    const onError=data=>finish({ok:false,error:data?.message||"تعذر تنفيذ الطلب."});
    const timer=setTimeout(()=>finish({ok:false,error:"انتهت مهلة الاتصال بالسيرفر. حاول مرة ثانية."}),timeoutMs);
    multiplayerSocket.once(successEvent,onSuccess);multiplayerSocket.once("room-error",onError);
    multiplayerSocket.emit(event,payload);
  });
}
async function ensureMultiplayerSocket(){
  if(multiplayerSocket?.connected)return true;
  try{
    const {io}=await withTimeout(import("https://cdn.socket.io/4.8.1/socket.io.esm.min.js"),12000,"تحميل اتصال اللعب الجماعي");
    if(!multiplayerSocket){
      multiplayerSocket=io("https://nwa-respect.onrender.com",{transports:["websocket","polling"],timeout:12000,reconnection:true});
      multiplayerSocket.on("player-state",applyRemoteState);
      multiplayerSocket.on("race-start",onRaceStart);
      multiplayerSocket.on("player-finish",onFinish);
      multiplayerSocket.on("host-changed",p=>{isHost=p.hostId===multiplayerSocket.id;syncHostPanel();});
      multiplayerSocket.on("room-settings",p=>{streamerMode=!!p.streamerMode;preventPush=p.preventPush!==false;syncHostSettings();});
      multiplayerSocket.on("host-action-ok",p=>{if(p.action==="password-changed")showToast("تم تغيير كلمة مرور الغرفة.");});
      multiplayerSocket.on("player-joined",p=>applyRemoteState({...p,x:0,y:0,z:0}));
      multiplayerSocket.on("player-left",p=>{removeRemote(p.id);renderRaceList();});
      multiplayerSocket.on("room-state",state=>{for(const p of state.players||[])if(p.id!==multiplayerSocket.id)applyRemoteState({...p,x:p.x||0,y:p.y||0,z:p.z||0});});
      multiplayerSocket.on("room-count",p=>showToast("اللاعبون في الغرفة: "+p.players));
      multiplayerSocket.on("room-closed",p=>{showToast(p.message||"تم إغلاق الغرفة.");leaveRoom(true);});
      multiplayerSocket.on("room-kicked",p=>{showToast(p.message||"تم إخراجك.");leaveRoom(true);});
      multiplayerSocket.on("room-error",p=>setLobbyError(p.message||"حدث خطأ في الغرفة."));
      multiplayerSocket.on("connect",()=>{});
      multiplayerSocket.on("disconnect",()=>{if(roomCode)showToast("انقطع الاتصال بالسيرفر، جارٍ إعادة المحاولة.");});
    }
    if(!multiplayerSocket.connected)await withTimeout(new Promise((resolve,reject)=>{multiplayerSocket.once("connect",resolve);multiplayerSocket.once("connect_error",reject);multiplayerSocket.connect();}),15000,"الاتصال بسيرفر اللعب الجماعي");
    return true;
  }catch(e){console.warn("Multiplayer connection failed",e);setLobbyError("تعذر الاتصال بسيرفر اللعب الجماعي. انتظر قليلاً ثم حاول مجدداً.");return false;}
}
async function connectRoom(name,password,host){
  if(!await ensureMultiplayerSocket())return false;
  if(roomCode)await leaveRoom(false);
  playerName=(nameInput.value.trim()||"لاعب NWA").slice(0,18);nameInput.value=playerName;
  roomCode=name;roomPassword=password;isHost=host;raceStartAt=0;raceStarted=false;finishTime=null;finishers.clear();
  setLobbyError(host?"جارٍ إنشاء الغرفة...":"جارٍ التحقق من اسم الغرفة وكلمة المرور...");
  const result=await socketEmitWait(host?"create-room":"join-room",{name,password,playerName,visibility:"private",hideOwnName:$("#hide-own-name").checked,capacity:12},"room-joined");
  if(!result.ok){roomCode="";setLobbyError(result.error);return false;}
  const data=result.data||{};isHost=!!data.isHost;
  for(const p of data.players||[])if(p.id!==multiplayerSocket.id)applyRemoteState({...p,x:0,y:0,z:0});
  roomStatus.textContent="غرفة "+name;raceStartButton.hidden=!isHost;$("#leave-room").hidden=false;
  $("#host-panel").hidden=!isHost;syncHostPanel();streamerMode=false;preventPush=true;syncHostSettings();$("#room-code-hud").hidden=true;$("#copy-room-hud").hidden=true;
  $("#room-share").hidden=!isHost;$("#room-code-display").textContent=name;
  lobby.hidden=true;renderRaceList();showToast(host?"تم إنشاء الغرفة الخاصة. شارك الاسم وكلمة المرور مع أصدقائك.":"دخلت الغرفة بنجاح.");
  return true;
}
async function createRoom(){
  const name=prompt("اكتب اسم الغرفة (3 أحرف على الأقل):");if(name===null)return;
  const password=prompt("ضع كلمة مرور للغرفة (8 أحرف على الأقل):");if(password===null)return;
  if(password.length<8){setLobbyError("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");return;}
  try{localStorage.setItem(PLAYER_NAME_KEY,(nameInput.value.trim()||"لاعب NWA").slice(0,18));}catch{}
  await connectRoom(name.trim(),password,true);
}
async function joinRoom(){
  const name=codeInput.value.trim(),password=$("#room-password-input").value;
  if(name.length<3){setLobbyError("اكتب اسم الغرفة بشكل صحيح.");return;}
  if(!password){setLobbyError("اكتب كلمة مرور الغرفة.");return;}
  try{localStorage.setItem(PLAYER_NAME_KEY,(nameInput.value.trim()||"لاعب NWA").slice(0,18));}catch{}
  await connectRoom(name,password,false);
}
function soloPlay(){
  playerName=(nameInput.value.trim()||"لاعب NWA").slice(0,18);
  try{localStorage.setItem(PLAYER_NAME_KEY,playerName);}catch{}
  roomCode="";isHost=false;roomStatus.textContent="فردي";lobby.hidden=true;racePanel.hidden=true;$("#host-panel").hidden=true;raceStartButton.hidden=true;showToast("بدأت المغامرة الفردية.");
}
function startRace(){
  if(!multiplayerSocket||!roomCode||!isHost)return;
  raceStartAt=Date.now()+4000;raceStarted=false;multiplayerSocket.emit("start-race",{startedAt:raceStartAt});showToast("استعدوا للسباق!");
}
function finishRace(){
  if(finishTime)return;finishTime=Date.now();finishers.set(playerId,{id:playerId,name:playerName,time:finishTime});
  if(multiplayerSocket&&roomCode)multiplayerSocket.emit("player-finish",{name:playerName,time:finishTime});renderRaceList();
}
async function leaveRoom(show=true){
  if(multiplayerSocket&&roomCode)multiplayerSocket.emit("leave-room");
  for(const id of Array.from(remotePlayers.keys()))removeRemote(id);
  roomCode="";roomPassword="";isHost=false;raceStartAt=0;raceStarted=false;finishTime=null;finishers.clear();
  roomStatus.textContent="فردي";raceStartButton.hidden=true;$("#leave-room").hidden=true;$("#host-panel").hidden=true;$("#room-code-hud").hidden=true;$("#copy-room-hud").hidden=true;racePanel.hidden=true;$("#room-share").hidden=true;
  if(show){lobby.hidden=false;setLobbyError("غادرت الغرفة. يمكنك إنشاء غرفة جديدة أو اللعب منفرداً.");}
}
function updateOnline(dt){
  const now=performance.now();
  if(multiplayerSocket?.connected&&roomCode&&now-lastBroadcast>80){
    lastBroadcast=now;
    multiplayerSocket.volatile.emit("player-input",{x:0,z:0,xPos:player.position.x,yPos:player.position.y,zPos:player.position.z,rotation:player.rotation.y});
  }
  for(const [id,r] of remotePlayers){r.group.position.lerp(r.target,1-Math.exp(-dt*12));r.group.rotation.y=r.rotation;if(now-r.lastSeen>15000)removeRemote(id);}
  if(roomCode&&raceStartAt&&!raceStarted&&Date.now()>=raceStartAt){raceStarted=true;showToast("انطلق السباق!");sound(680,.22,"square");}
}
function bindLobby(){
  $("#create-room").addEventListener("click",createRoom);
  $("#join-room").addEventListener("click",joinRoom);
  $("#solo-play").addEventListener("click",soloPlay);
  $("#copy-room").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(roomCode);showToast("تم نسخ اسم الغرفة.");}catch{showToast("اسم الغرفة: "+roomCode);}});
  $("#leave-room").addEventListener("click",()=>leaveRoom(true));
  $("#host-panel-toggle").addEventListener("click",()=>{const panel=$("#host-panel");panel.classList.toggle("collapsed");$("#host-panel-toggle").textContent=panel.classList.contains("collapsed")?"إظهار":"إخفاء";});
  $("#streamer-mode").addEventListener("change",e=>{streamerMode=e.target.checked;multiplayerSocket?.emit("host-settings",{streamerMode});});
  
  $("#change-room-password").addEventListener("click",()=>{const password=prompt("اكتب كلمة المرور الجديدة (8 أحرف على الأقل):");if(password===null)return;if(password.length<8){showToast("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");return;}multiplayerSocket?.emit("change-room-password",{password});});
  $("#close-room").addEventListener("click",()=>{if(confirm("هل تريد إغلاق الغرفة وإخراج جميع اللاعبين؟"))multiplayerSocket?.emit("close-room");});
  $("#copy-room-hud").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(roomCode);showToast("اسم الغرفة: "+roomCode);}catch{showToast("اسم الغرفة: "+roomCode);}});
  raceStartButton.addEventListener("click",startRace);
}
function onRaceStart(payload){raceStartAt=Number(payload?.startedAt)||Date.now()+4000;raceStarted=false;finishTime=null;finishers.clear();showToast("السباق يبدأ بعد لحظات!");}
function onFinish(payload){if(!payload?.id)return;const time=Number(payload.time)||Date.now();finishers.set(payload.id,{id:payload.id,name:payload.name||"لاعب",time});if(payload.id===multiplayerSocket?.id)finishTime=time;const remote=remotePlayers.get(payload.id);if(remote)remote.finishedAt=time;renderRaceList();showToast((payload.name||"لاعب")+" وصل إلى القمة!");}
function syncHostSettings(){const a=$("#streamer-mode");if(a)a.checked=streamerMode;}
function syncHostPanel(){const panel=$("#host-panel");panel.hidden=!roomCode||!isHost;raceStartButton.hidden=!roomCode||!isHost;if(!panel.hidden)renderHostPlayers();}
function renderHostPlayers(){const list=$("#host-player-list");if(!list)return;list.replaceChildren();const players=[{id:multiplayerSocket?.id,name:playerName},...Array.from(remotePlayers,([id,p])=>({id,name:p.name}))];for(const p of players){const row=document.createElement("div");row.className="host-player-row";const label=document.createElement("span");label.textContent=p.name||"لاعب";row.append(label);if(p.id&&p.id!==multiplayerSocket?.id){for(const action of ["kick-player","ban-player"]){const btn=document.createElement("button");btn.type="button";btn.textContent=action==="kick-player"?"طرد":"حظر";btn.addEventListener("click",()=>{if(confirm(action==="kick-player"?"طرد هذا اللاعب؟":"حظر هذا اللاعب من الغرفة؟"))multiplayerSocket.emit(action,{playerId:p.id});});row.append(btn);}}list.append(row);}}
function bindKeyboard(){
  addEventListener("keydown",e=>{keys.add(e.code);if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD","KeyR"].includes(e.code))e.preventDefault();if(e.code==="Space")jumpQueued=true;if(e.code==="KeyR"&&!e.repeat)respawn();});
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
  reportLoadingProgress(68);createWorld();applyQuality("balanced");reportLoadingProgress(86);for(const p of movingPlatforms)p.mesh.userData.base=p.mesh.position[p.moving.axis==="x"?"x":"z"];
  lastCheckpoint=platforms.find(p=>p.mesh.name==="start-roof");bindKeyboard();if(isTouch)bindTouch();
  clock=new THREE.Clock();addEventListener("resize",resize);animate();reportLoadingProgress(96);
  showToast("استكشف الطريق، اقفز بدقة، واحفظ تقدمك.");
}
bindLobby();
async function boot(){try{if(matchMedia("(pointer: coarse)").matches||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)){document.getElementById("climb-loading-frame")?.remove();errorPanel.hidden=false;errorPanel.textContent="NWA CLIMB متاحة حالياً على الكمبيوتر واللابتوب فقط. دعم الجوال غير مفعّل حالياً.";return;}reportLoadingProgress(22);THREE=await withTimeout(import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"),15000,"تحميل مكتبة الرسوم ثلاثية الأبعاد");reportLoadingProgress(58);start();reportLoadingProgress(100);}catch(error){console.error(error);document.getElementById("climb-loading-frame")?.remove();errorPanel.hidden=false;errorPanel.textContent="تعذر تشغيل عالم 3D.\\n"+(error?.stack||error?.message||String(error));reportLoadingProgress(100);}}
boot();