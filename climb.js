import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const canvas = document.querySelector("#game-canvas");
const errorPanel = document.querySelector("#error-panel");
const toastEl = document.querySelector("#toast");
const heightEl = document.querySelector("#height");
const checkpointEl = document.querySelector("#checkpoint");
const resetButton = document.querySelector("#reset");
const isTouch = matchMedia("(pointer:coarse)").matches || "ontouchstart" in window;

let scene, camera, renderer, player, clock;
let yaw = Math.PI, pitch = -0.18, verticalVelocity = 0;
let grounded = false, jumpQueued = false, sprintTouch = false;
let checkpoint = new THREE.Vector3(0, 0.02, 0), highestY = 0;
let toastTimer = 0, dayTime = 0.28, gameOver = false;
const platforms = [], movingPlatforms = [], keys = new Set();
const moveInput = {x:0,z:0};
const raycaster = new THREE.Raycaster();
const down = new THREE.Vector3(0,-1,0);
const temp = new THREE.Vector3();
const PLAYER_RADIUS = 0.34, PLAYER_HEIGHT = 1.72, GRAVITY = 19, JUMP_SPEED = 8.7;
const WORLD_LIMIT = 120;

function showToast(message, duration=2200){
  toastEl.textContent = message; toastEl.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>toastEl.classList.remove("show"),duration);
}
function makeMaterial(color, roughness=.82, metalness=.08){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function box(name,x,y,z,w,h,d,material,options={}){
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.name=name; mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true;
  if(options.rotationY) mesh.rotation.y=options.rotationY;
  scene.add(mesh);
  const data={mesh,topOffset:h/2,bottomOffset:-h/2,halfX:w/2,halfZ:d/2,checkpoint:!!options.checkpoint,moving:options.moving||null};
  platforms.push(data);
  if(data.moving) movingPlatforms.push(data);
  return mesh;
}
function createWorld(){
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x8da3b5); scene.fog = new THREE.Fog(0x8da3b5,45,190);
  camera = new THREE.PerspectiveCamera(67,innerWidth/innerHeight,.1,400);
  renderer = new THREE.WebGLRenderer({canvas,antialias:!isTouch,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio,isTouch?1.5:2));
  renderer.setSize(innerWidth,innerHeight,false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
  const hemi = new THREE.HemisphereLight(0xc9e3ff,0x252a30,2.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffedcf,3.2); sun.position.set(-35,65,28); sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-85; sun.shadow.camera.right=85; sun.shadow.camera.top=100; sun.shadow.camera.bottom=-85; scene.add(sun);
  scene.userData.sun=sun; scene.userData.hemi=hemi;

  const concrete=makeMaterial(0x68737b), dark=makeMaterial(0x303a42), light=makeMaterial(0x9aa5ad), rust=makeMaterial(0x795b4b), yellow=makeMaterial(0xc4a65c), glass=new THREE.MeshStandardMaterial({color:0x9ab7c6,metalness:.45,roughness:.22,transparent:true,opacity:.48});
  // Starting rooftop and an original vertical route made from rooftops, containers and cranes.
  box("start-roof",0,-.35,0,15,.7,15,concrete,{checkpoint:true});
  box("building-a",-8,3,-11,9,6,9,dark);
  box("roof-a",-8,1.15,-11,9,.7,9,light,{checkpoint:true});
  box("container-1",1.5,2.65,-13,5,2.5,3,rust);
  box("container-2",8,4.1,-15,5,1.8,4,concrete);
  box("bridge-1",4.2,5.1,-11.8,5.6,.35,1.2,yellow);
  box("roof-b",13,6.05,-7,8,.7,8,dark,{checkpoint:true});
  box("beam-1",15.8,7.1,-1.5,1.1,.3,6,light);
  box("roof-c",16,8.25,5,7,.7,7,concrete);
  box("crane-platform",9,9.35,9,6,.45,6,yellow);
  box("narrow-bridge",2.8,10.25,12,7,.3,1.15,light);
  box("roof-d",-5,11.35,14,8,.7,8,dark,{checkpoint:true});
  box("container-3",-12,12.75,8,4,2.1,4,rust);
  box("moving-a",-14,14.15,0,4,.4,4,yellow,{moving:{axis:"x",range:4,speed:1.15,phase:0}});
  box("roof-e",-7,15.45,-8,8,.7,8,concrete,{checkpoint:true});
  box("beam-2",1,16.45,-12,9,.3,1.05,light);
  box("roof-f",10,17.45,-8,7,.7,7,dark);
  box("moving-b",15,18.55,-1,4,.4,4,yellow,{moving:{axis:"z",range:4,speed:1.0,phase:1.4}});
  box("roof-g",19.65,9,8,9,.7,9,concrete,{checkpoint:true});
  box("crane-top",0,20.55,14,6,.45,6,yellow);
  box("final-beam",-7,21.45,5,1,.3,9,light);
  box("summit",-14,22.65,5,10,1,10,light,{checkpoint:true});

  // Rooftop blocks, air-conditioners and tall industrial silhouettes build the skyline.
  for(let i=0;i<34;i++){
    const x=((i*17)%67)-33, z=((i*29)%73)-36, h=5+(i*7%15), w=3+(i%4);
    if(Math.abs(x)<12 && Math.abs(z)<12) continue;
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),i%3===0?dark:concrete);
    b.position.set(x,h/2-1,z); b.castShadow=true; b.receiveShadow=true; scene.add(b);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.25,.3,w+.25),light); roof.position.set(x,h-.8,z); roof.castShadow=true; scene.add(roof);
  }
  // Decorative crane towers and cables.
  for(const x of [-22,22]){
    const tower= new THREE.Mesh(new THREE.BoxGeometry(.55,30,.55),yellow); tower.position.set(x,18,-12); scene.add(tower);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(15,.45,.45),yellow); arm.position.set(x+7.5,32,-12); scene.add(arm);
    const cable=new THREE.Mesh(new THREE.BoxGeometry(.08,10,.08),dark); cable.position.set(x+12.5,27,-12); scene.add(cable);
  }
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,500),makeMaterial(0x242c32)); ground.rotation.x=-Math.PI/2; ground.position.y=-1.2; ground.receiveShadow=true; scene.add(ground);

  player=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.72,5,10),makeMaterial(0x20262c,.65,.25));
  body.position.y=.87; body.castShadow=true; player.add(body);
  const chest=new THREE.Mesh(new THREE.BoxGeometry(.46,.34,.2),makeMaterial(0xb9c4cc,.5,.3)); chest.position.set(0,1.12,-.28); chest.castShadow=true; player.add(chest);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.23,16,12),makeMaterial(0x9da8b0)); head.position.y=1.58; head.castShadow=true; player.add(head);
  const visor=new THREE.Mesh(new THREE.BoxGeometry(.29,.11,.08),makeMaterial(0x151b20,.25,.6)); visor.position.set(0,1.61,-.2); player.add(visor);
  scene.add(player);
  player.position.copy(checkpoint);
  updateDayNight(0);
}
function updateDayNight(dt){
  dayTime=(dayTime+dt*.004)%1;
  const daylight=.25+.75*(.5+.5*Math.sin(dayTime*Math.PI*2-Math.PI/2));
  const sun=scene.userData.sun, hemi=scene.userData.hemi;
  sun.intensity=.35+2.9*daylight; hemi.intensity=.45+1.5*daylight;
  sun.position.set(Math.cos(dayTime*Math.PI*2)*55,20+65*daylight,Math.sin(dayTime*Math.PI*2)*55);
  const sky=new THREE.Color().setHSL(.58,.22,.075+.42*daylight);
  scene.background.copy(sky); scene.fog.color.copy(sky);
}
function platformTopAt(x,z,fromY,toY){
  let best=null;
  for(const p of platforms){
    const m=p.mesh, px=m.position.x, pz=m.position.z;
    if(x < px-p.halfX-PLAYER_RADIUS || x > px+p.halfX+PLAYER_RADIUS || z < pz-p.halfZ-PLAYER_RADIUS || z > pz+p.halfZ+PLAYER_RADIUS) continue;
    const top=m.position.y+p.topOffset;
    if(fromY>=top-.05 && toY<=top && (!best||top>best.top)) best={top,p};
  }
  return best;
}
function movePlayer(dt){
  const forward=(keys.has("KeyW")||keys.has("ArrowUp")?-1:0)+(keys.has("KeyS")||keys.has("ArrowDown")?1:0)+moveInput.z;
  const side=(keys.has("KeyD")||keys.has("ArrowRight")?1:0)+(keys.has("KeyA")||keys.has("ArrowLeft")?-1:0)+moveInput.x;
  const inputLen=Math.hypot(forward,side);
  let dx=0,dz=0;
  if(inputLen>.01){
    const f=forward/inputLen, s=side/inputLen;
    const angle=yaw;
    dx=(Math.sin(angle)*-f + Math.cos(angle)*s);
    dz=(Math.cos(angle)*-f - Math.sin(angle)*s);
    const speed=(keys.has("ShiftLeft")||keys.has("ShiftRight")||sprintTouch)?9.2:5.7;
    const step=speed*dt;
    const nextX=player.position.x+dx*step, nextZ=player.position.z+dz*step;
    if(!collidesSide(nextX,player.position.y,nextZ)) {player.position.x=nextX;player.position.z=nextZ;}
    player.rotation.y=Math.atan2(dx,dz);
  }
  if(jumpQueued && grounded){verticalVelocity=JUMP_SPEED;grounded=false;}
  jumpQueued=false;
  const oldY=player.position.y;
  verticalVelocity-=GRAVITY*dt;
  let nextY=oldY+verticalVelocity*dt;
  const hit=verticalVelocity<=0?platformTopAt(player.position.x,player.position.z,oldY,nextY):null;
  if(hit){nextY=hit.top;verticalVelocity=0;grounded=true;
    if(hit.p.checkpoint && hit.p!==lastCheckpoint){lastCheckpoint=hit.p;checkpoint.set(player.position.x,hit.top+.02,player.position.z);checkpointEl.textContent="نقطة حفظ · "+Math.round(hit.top)+"m";showToast("تم حفظ نقطة التقدم");}
    if(hit.p.mesh.name==="summit"&&!gameOver){gameOver=true;showToast("وصلت إلى القمة! أحسنت — NWA CLIMB",6000);}
  } else grounded=false;
  player.position.y=nextY;
  if(player.position.y>highestY) highestY=player.position.y;
  heightEl.textContent=Math.max(0,Math.floor(player.position.y))+" m";
  if(player.position.y < -15 || Math.abs(player.position.x)>WORLD_LIMIT || Math.abs(player.position.z)>WORLD_LIMIT){respawn();}
}
let lastCheckpoint=null;
function collidesSide(x,y,z){
  const feet=y, head=y+PLAYER_HEIGHT;
  for(const p of platforms){
    const m=p.mesh;
    if(x < m.position.x-p.halfX-PLAYER_RADIUS || x > m.position.x+p.halfX+PLAYER_RADIUS || z < m.position.z-p.halfZ-PLAYER_RADIUS || z > m.position.z+p.halfZ+PLAYER_RADIUS) continue;
    if(head>m.position.y+p.bottomOffset+.08 && feet<m.position.y+p.topOffset-.08) return true;
  }
  return false;
}
function respawn(){player.position.copy(checkpoint);verticalVelocity=0;grounded=true;showToast("سقطت! رجعت لآخر نقطة حفظ");}
function updateMovingPlatforms(t){
  for(const p of movingPlatforms){
    const m=p.mesh, a=p.moving, offset=Math.sin(t*a.speed+a.phase)*a.range;
    m.position[a.axis==="x"?"x":"z"]=m.userData.base+(offset);
  }
}
function updateCamera(dt){
  const target=new THREE.Vector3(player.position.x,player.position.y+1.25,player.position.z);
  const distance=6.6;
  const horizontal=Math.cos(pitch)*distance;
  const desired=new THREE.Vector3(target.x+Math.sin(yaw)*horizontal,target.y-Math.sin(pitch)*distance,target.z+Math.cos(yaw)*horizontal);
  camera.position.lerp(desired,1-Math.exp(-dt*9));
  camera.lookAt(target);
}
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04), t=clock.elapsedTime;
  updateDayNight(dt); updateMovingPlatforms(t); movePlayer(dt); updateCamera(dt);
  renderer.render(scene,camera);
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);renderer.setPixelRatio(Math.min(devicePixelRatio,isTouch?1.5:2));}
function bindKeyboard(){
  addEventListener("keydown",e=>{keys.add(e.code);if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();if(e.code==="Space")jumpQueued=true;});
  addEventListener("keyup",e=>keys.delete(e.code));
  addEventListener("blur",()=>keys.clear());
  canvas.addEventListener("click",()=>{if(!isTouch&&document.pointerLockElement!==canvas)canvas.requestPointerLock?.();});
  document.addEventListener("mousemove",e=>{if(document.pointerLockElement===canvas){yaw-=e.movementX*.0025;pitch=Math.max(-.75,Math.min(.42,pitch-e.movementY*.002));}});
  resetButton.addEventListener("click",respawn);
}
function bindTouch(){
  const zone=document.querySelector("#stick-zone"),base=document.querySelector("#stick-base"),knob=document.querySelector("#stick-knob");
  let pointer=null,center={x:0,y:0};
  zone.addEventListener("pointerdown",e=>{pointer=e.pointerId;zone.setPointerCapture(pointer);const r=base.getBoundingClientRect();center={x:r.left+r.width/2,y:r.top+r.height/2};updateStick(e);});
  zone.addEventListener("pointermove",e=>{if(e.pointerId===pointer)updateStick(e);});
  function updateStick(e){const dx=e.clientX-center.x,dy=e.clientY-center.y,len=Math.hypot(dx,dy),max=43,k=len>max?max/len:1;knob.style.left="calc(50% + "+dx*k+"px)";knob.style.top="calc(50% + "+dy*k+"px)";moveInput.x=dx*k/max;moveInput.z=dy*k/max;}
  function release(e){if(e.pointerId!==pointer)return;pointer=null;moveInput.x=moveInput.z=0;knob.style.left=knob.style.top="50%";}
  zone.addEventListener("pointerup",release);zone.addEventListener("pointercancel",release);
  const jump=document.querySelector("#jump"),sprint=document.querySelector("#sprint");
  jump.addEventListener("pointerdown",e=>{e.preventDefault();jumpQueued=true;jump.classList.add("active");});
  ["pointerup","pointercancel","pointerleave"].forEach(ev=>jump.addEventListener(ev,()=>jump.classList.remove("active")));
  sprint.addEventListener("pointerdown",e=>{e.preventDefault();sprintTouch=true;sprint.classList.add("active");});
  ["pointerup","pointercancel","pointerleave"].forEach(ev=>sprint.addEventListener(ev,()=>{sprintTouch=false;sprint.classList.remove("active");}));
  const cam=document.querySelector("#camera-zone");let last=null;
  cam.addEventListener("pointerdown",e=>{last={x:e.clientX,y:e.clientY};cam.setPointerCapture(e.pointerId);});
  cam.addEventListener("pointermove",e=>{if(!last)return;const dx=e.clientX-last.x,dy=e.clientY-last.y;last={x:e.clientX,y:e.clientY};yaw-=dx*.006;pitch=Math.max(-.75,Math.min(.42,pitch-dy*.004));});
  ["pointerup","pointercancel"].forEach(ev=>cam.addEventListener(ev,()=>last=null));
}
function start(){
  createWorld();
  for(const p of movingPlatforms)p.mesh.userData.base=p.mesh.position[p.moving.axis==="x"?"x":"z"];
  lastCheckpoint=platforms.find(p=>p.mesh.name==="start-roof");
  bindKeyboard(); if(isTouch)bindTouch();
  clock=new THREE.Clock(); addEventListener("resize",resize); animate();
  showToast("وصل إلى القمة — انتبه للقفزات واحفظ تقدمك");
}
try{start();}catch(error){console.error(error);errorPanel.hidden=false;errorPanel.textContent="تعذر تشغيل عالم 3D.\n"+(error?.stack||error?.message||String(error));}
