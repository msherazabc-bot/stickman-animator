'use strict';

// The checkpoint is loaded only when a script requests this shot. A classic
// script also works when the editor is opened directly from the filesystem.
let busModelLoad;
function loadBusModel() {
  if (!busModelLoad) busModelLoad = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'models/sketch-rnn-bus.js';
    script.onload = () => {
      try {
        const weights = sketchBusCheckpoint[2].map(encoded => {
          const bytes = Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0));
          return Float32Array.from(new Int16Array(bytes.buffer), value => value * (10 / 32767));
        });
        resolve(weights);
      } catch { reject(Error('Could not read the local bus model.')); }
    };
    script.onerror = () => reject(Error('Keep models/sketch-rnn-bus.js with the editor to generate this shot.'));
    document.head.append(script);
  }).catch(error => { busModelLoad = null; throw error; });
  return busModelLoad;
}

// Decode the SketchRNN LSTM and sample its mixture of correlated Gaussians.
// The five input values are a pen displacement and three pen-state indicators.
async function sampleBusDrawing(weights, seed, current) {
  const [outputKernel, outputBias, penKernel, recurrent, bias] = weights;
  const units = bias.length / 4;
  const hidden = new Float32Array(units), cell = new Float32Array(units);
  const gates = new Float32Array(bias.length), prediction = new Float32Array(outputBias.length);
  const pen = [0,0,1,0,0], strokes = [];
  let x = 0, y = 0, path = [];
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return (seed + .5) / 4294967296;
  }
  function category(offset, count) {
    const logits = prediction.subarray(offset, offset + count);
    const max = Math.max(...logits);
    const probabilities = logits.map(logit => Math.exp((logit - max) / .68));
    let ticket = random() * probabilities.reduce((sum, p) => sum + p, 0);
    for (let i = 0; i < count - 1; i++) if ((ticket -= probabilities[i]) <= 0) return i;
    return count - 1;
  }
  function accumulate(result, input, matrix) {
    for (let row = 0; row < input.length; row++) {
      const value = input[row], base = row * result.length;
      if (value) for (let col = 0; col < result.length; col++) result[col] += value * matrix[base + col];
    }
  }
  const sigmoid = value => 1 / (1 + Math.exp(-value));
  for (let step = 0; step < 151; step++) {
    if (step % 5 === 0) {
      await new Promise(resolve => setTimeout(resolve, 0));
      if (!current()) return null;
    }
    gates.set(bias);
    accumulate(gates, pen, penKernel);
    accumulate(gates, hidden, recurrent);
    for (let i = 0; i < units; i++) {
      cell[i] = sigmoid(gates[i + 2*units] + 1) * cell[i] + sigmoid(gates[i]) * Math.tanh(gates[i + units]);
      hidden[i] = Math.tanh(cell[i]) * sigmoid(gates[i + 3*units]);
    }
    prediction.set(outputBias);
    accumulate(prediction, hidden, outputKernel);
    const mix = category(3, 20), state = category(0, 3);
    if (state === 2) break;
    const radius = Math.sqrt(-2 * Math.log(random()) * .32), angle = random() * 2 * Math.PI;
    const a = radius * Math.cos(angle), b = radius * Math.sin(angle);
    const correlation = Math.tanh(prediction[103 + mix]);
    const dx = prediction[23 + mix] + Math.exp(prediction[63 + mix]) * a;
    const dy = prediction[43 + mix] + Math.exp(prediction[83 + mix]) *
      (correlation * a + Math.sqrt(1 - correlation * correlation) * b);
    if (pen[2]) {
      if (!path.length) path.push([x,y]);
      path.push([x + dx,y + dy]);
    } else if (path.length) { strokes.push(path); path = []; }
    x += dx; y += dy;
    pen.splice(0,5,dx,dy,Number(state === 0),Number(state === 1),0);
  }
  if (path.length) strokes.push(path);
  const points = strokes.flat();
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
  if (!(width > 0 && height > 0)) throw Error('The model returned an empty sketch. Preview again to retry.');
  return strokes.map(line => line.map(([x,y]) =>
    [Math.round(255 * (x-left) / width), Math.round(255 * (y-top) / height)]));
}

const busPaint = {
  blue:'#5586ba', red:'#c84e4c', green:'#56957d', yellow:'#e8b542',
  orange:'#de8c4b', purple:'#8a75ae', white:'#eeece0', black:'#434952'
};
const busLight = {
  dusk:['#273b55','#a78288','#f6bd90','#ffe5ae'],
  morning:['#83bdda','#f2d7b9','#ffe1b2','#fff0ba'],
  day:['#65a7d1','#afd4df','#d5e2d5','#fff0ac'],
  night:['#111c3a','#253151','#46516a','#ebedf7']
};
const busActions = {
  arrive:{label:'arrives at the stop', words:/\b(arriv(?:e[sd]?|ing|al)|(?:pull(?:s|ed|ing)?|roll(?:s|ed|ing)?)\s+(?:up|in|into)|approach(?:es|ed|ing)?|stops|stopping|com(?:es|ing) to a (?:halt|stop))\b/i},
  depart:{label:'pulls away', words:/\b(depart(?:s|ed|ing|ure)?|leav(?:e[sd]?|ing)|driv(?:es?|ing) (?:off|away)|pull(?:s|ed|ing)? (?:out|away))\b/i},
  pass:{label:'passes by', words:/\b(pass(?:es|ed|ing)?|driv(?:es?|ing) (?:past|by)|go(?:es|ing)? (?:past|by))\b/i}
};

function readVehicleIdea(text) {
  const idea = text.trim().replace(/\s+/g,' ');
  if (!idea) throw Error('Type a shot idea, for example “A bus arrives at the stop.”');
  const subject = (idea.split(/\bwhile\b/i)[0].trim() || idea).replace(/\bbus[ -]stop\b/gi,'stop');
  const bus = /\b(bus|coach)\b/i.test(subject), car = /\b(car|sedan|saloon)\b/i.test(subject);
  if (bus === car) throw Error('Choose one vehicle for the shot: a bus or a car.');
  const motions = Object.keys(busActions).filter(action => busActions[action].words.test(idea));
  if (motions.length !== 1) throw Error('Choose one vehicle movement for this shot: arriving, pulling away or passing by.');
  const colour = idea.toLowerCase().match(/\b(blue|red|green|yellow|orange|purple|white|black)\b/)?.[1];
  let light = 'dusk';
  if (/\b(night|nighttime|midnight|moonlight)\b/i.test(idea)) light = 'night';
  else if (/\b(morning|dawn|sunrise)\b/i.test(idea)) light = 'morning';
  else if (/\b(day|daytime|afternoon|midday|noon)\b/i.test(idea)) light = 'day';
  return {idea, vehicle:car?'car':'bus', motion:motions[0], light, ...(colour ? {colour} : {})};
}

async function makeVehicleShot(start, duration, current, direction, figures) {
  const car = direction?.vehicle === 'car';
  let drawing;
  if (car) {
    // Sample the fitted shape reproducibly so editing the dialogue keeps the car.
    let hash = 0;
    for (const letter of direction.idea.toLowerCase()) hash = (Math.imul(hash,31) + letter.charCodeAt(0)) >>> 0;
    const variation = (hash%201-100)/100;
    const roof = carRoofModel.mean.map((value,i)=>Math.round(1000*(value+variation*carRoofModel.axis[i])));
    drawing = {type:'car-profile-v1',roof};
  } else {
    const strokes = await sampleBusDrawing(await loadBusModel(), 73, current);
    if (!strokes) return;
    drawing = {type:'bus-sketch-v1',strokes};
  }
  if (!current()) return;
  const idea = direction?.idea.toLowerCase() || '';
  if (/\bwait(?:ing|s)?\b/.test(idea)) {
    const words = (' '+idea+' ').replace(/[^\p{L}\p{N}]+/gu,' ');
    const named = figures.filter(f=>words.includes(' '+f.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' '));
    drawing.waiting = (named.length ? named : figures).slice(0,2).map(f=>f.id);
  }
  const noun = car?'car':'bus';
  const subject = direction?.colour ? direction.colour[0].toUpperCase()+direction.colour.slice(1)+' '+noun : car?'Car':'Bus';
  const name = direction ? subject+' '+busActions[direction.motion].label+' · '+direction.light : 'Last bus pulls away';
  return {name,start,cutaway:{...drawing,frames:duration,...direction},zoom:1,panX:0,panY:0};
}

async function planVehicleCutaway(plan, fps, current, direction, figures) {
  const duration = 2 * fps, start = plan[1].start;
  const shot = await makeVehicleShot(start,duration,current,direction,figures);
  if (!shot || !current()) return;
  // Make room after the first speaker. All subsequent audio and caption
  // beats use the same shifted clock as the camera.
  for (const line of plan.slice(1)) {
    line.start += duration;
    line.end += duration;
    for (const beat of line.beats) {
      beat.start += duration; beat.end += duration;
      if (beat.recording) {
        beat.recording.cue.start += duration;
        beat.recording.cue.end += duration;
      }
    }
  }
  plan[0].cutawayAfter = shot;
}

const cutawayCanvas = document.createElement('canvas');
function drawVehicleCutaway(target, width, height, shot, position, scene) {
  // Rasterise at the same low resolution for stage, thumbnails and film.
  const h = 320, w = Math.round(h * width / height);
  if (cutawayCanvas.width !== w) cutawayCanvas.width = w;
  if (cutawayCanvas.height !== h) cutawayCanvas.height = h;
  const c = cutawayCanvas.getContext('2d');
  const t = Math.max(0, Math.min(1, (position-shot.start+(shot.cutaway.offset||0)) / Math.max(1,shot.cutaway.frames-1)));
  const sky = c.createLinearGradient(0,0,0,h*.7);
  const light = busLight[shot.cutaway.light ?? 'dusk'];
  sky.addColorStop(0,light[0]); sky.addColorStop(.66,light[1]); sky.addColorStop(1,light[2]);
  c.fillStyle = sky; c.fillRect(0,0,w,h);
  function rect(x,y,width,height,colour) { c.fillStyle = colour; c.fillRect(x,y,width,height); }
  function disc(x,y,r,colour) { c.fillStyle=colour; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); }
  disc(w*.73,65,12,light[3]);
  for (let i = 0; i*20 < w; i++) {
    const roof = 175 - (i*37 % 46);
    rect(i*20,roof,20,198-roof,'#596374');
    for(let j=0;j<3;j++) rect(i*20+4+j*5,roof+8,2,4,'#d6bb99');
  }
  rect(0,185,w,16,'#354956');rect(0,201,w,11,'#d7ab8c');rect(0,212,w,108,'#40515c');
  for(let x=0;x<w;x+=54) rect(x,255,29,2,'#acb1aa');
  rect(0,278,w,4,'#293c49');rect(0,282,w,38,'#a68e83');
  rect(w*.13,148,3,61,'#2b404c');rect(w*.13-9,138,22,18,'#ffe3a1');
  c.fillStyle='#273b48';c.font='bold 7px sans-serif';c.textAlign='center';c.fillText('BUS',w*.13+2,150);

  // Negative travel approaches from offscreen left. Brake to a halt and
  // hold at the marked stop for the last fifth of the arrival shot.
  let travel = t*t;
  if (shot.cutaway.motion === 'arrive') travel = -Math.pow(1-Math.min(1,t/.80), 2);
  else if (shot.cutaway.motion === 'pass') travel = 2*t-1;
  const depth = shot.cutaway.motion === 'pass' ? 0 : Math.abs(travel);
  const car = shot.cutaway.type === 'car-profile-v1';
  const vehicleW = Math.min(w*(car ? .83 : .94),car?170:216) * (1-depth*.24);
  const x = w*.49 + travel*(w*.51+vehicleW*.51), ground = (car?250:236) - depth*20;
  const people = (shot.cutaway.waiting||[]).map(id=>scene.figures.find(f=>f.id===id)).filter(Boolean);
  if (people.length) drawStopCast(c,w,people,position,scene.fps);
  c.fillStyle='#30434d';c.beginPath();c.ellipse(x,ground-1,vehicleW*.48,3,0,0,2*Math.PI);c.fill();
  c.save();
  const scale=vehicleW/200;
  c.translate(x-vehicleW/2,ground-scale*(car?68:78));c.scale(scale,scale);
  c.lineCap='round';c.lineJoin='round';
  const paint=busPaint[shot.cutaway.colour] || (car?'#c84e4c':'#e6ba75');
  const roll=travel*w*.12;
  if(car) drawSedan(c,shot.cutaway.roof,paint,roll);
  else drawTransitBus(c,shot.cutaway.strokes,paint,roll);
  c.restore();
  target.drawImage(cutawayCanvas,0,0,width,height);
}

// Use the scene's own cast, placed in this shot's coordinates on the far pavement.
function drawStopCast(c,w,people,position,fps) {
  const center=w*.54, span=Math.min(w*.67,128);
  const top=107;
  c.fillStyle='#acc6c17a';c.fillRect(center-span/2,top+5,span,89);
  c.fillStyle='#d3e5da';c.fillRect(center-span/2-3,top-1,span+6,2);
  c.fillStyle='#39515c';c.fillRect(center-span/2-4,top,span+8,5);
  for(const x of [center-span/2,center+span/2-2]) c.fillRect(x,top+5,2,207-top-5);
  c.fillRect(center-span*.36,192,2,13);c.fillRect(center+span*.36,192,2,13);
  c.fillStyle='#9e674c';c.fillRect(center-span*.42,189,span*.84,4);
  people.forEach((actor,i)=>{
    const pose={...standingPose(),hipX:0,hipY:0};
    const joints=computeJoints(pose,actor.look);
    const feet=Math.max(joints.ftL.y,joints.ftR.y)+7;
    const scale=80/(feet-joints.headC.y+rigFor(actor.look).headR);
    const x=center+(i-(people.length-1)/2)*Math.min(span*.44,48);
    c.save();c.translate(x,207-feet*scale);c.scale(scale,scale);
    drawFigure(c,pose,actor.color,1,1,visibleFace(actor,Math.floor(position),fps),actor.look);
    c.restore();
  });
}

function vehicleWheel(c,x,y,r,rotation) {
  c.save();c.translate(x,y);c.rotate(rotation);
  function disc(radius,colour){c.fillStyle=colour;c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();}
  disc(r,'#192833');disc(r*.65,'#bbc9cc');disc(r*.47,'#556970');
  c.strokeStyle='#d5dfe0';c.lineWidth=r*.13;
  for(let i=0;i<5;i++){
    c.rotate(Math.PI*2/5);c.beginPath();c.moveTo(0,r*.2);c.lineTo(0,r*.53);c.stroke();
  }
  disc(r*.19,'#d8e0db');c.restore();
}

function vehicleGlass(c) {
  const glass=c.createLinearGradient(0,12,15,49);
  glass.addColorStop(0,'#253d50');glass.addColorStop(.62,'#4e7181');glass.addColorStop(1,'#93afb1');
  return glass;
}

function drawTransitBus(c,strokes,paint,roll) {
  // Use the wheel centres from the generated sketch to fit the axles to a
  // full-size single-deck body. Regularise the glass and door geometry.
  const wheels=[];
  for(const stroke of strokes){
    const ys=stroke.map(p=>p[1]),xs=stroke.map(p=>p[0]);
    if((Math.min(...ys)+Math.max(...ys))/2>155) wheels.push((Math.min(...xs)+Math.max(...xs))*100/255);
  }
  const rear=Math.max(32,Math.min(48,Math.min(48,...wheels)));
  const front=Math.min(145,Math.max(134,...wheels));
  c.fillStyle='#cbd4ca';c.beginPath();c.roundRect(34,1,84,7,3);c.fill();
  c.fillStyle=paint;c.strokeStyle='#253945';c.lineWidth=2;
  c.beginPath();c.moveTo(8,7);c.quadraticCurveTo(5,6,3,14);c.lineTo(2,59);
  c.quadraticCurveTo(2,66,9,66);c.lineTo(191,66);c.quadraticCurveTo(199,65,198,57);
  c.lineTo(195,23);c.quadraticCurveTo(194,7,181,6);c.closePath();c.fill();c.stroke();
  c.fillStyle='#223744';c.fillRect(7,14,177,31);
  const glass=vehicleGlass(c);c.fillStyle=glass;
  for(let i=0;i<6;i++) c.fillRect(8+i*21,17,18.5,24);
  c.fillRect(135,22,20,19);
  c.beginPath();c.moveTo(179,19);c.lineTo(190,19);c.lineTo(194,42);c.lineTo(179,42);c.closePath();c.fill();
  c.fillStyle='#24323b';c.fillRect(127,10,50,10);c.fillStyle='#ffe7a0';
  c.font='bold 7px sans-serif';c.textAlign='center';c.fillText('24  CENTRAL',152,18);
  c.fillStyle='#eaddb8';c.fillRect(5,46,188,2);
  c.fillStyle='#384b56';c.fillRect(3,61,191,4);
  c.fillStyle='#253944';c.fillRect(158,22,20,42);c.fillStyle=glass;
  c.fillRect(160,24,7,33);c.fillRect(169,24,7,33);
  c.fillStyle='#708088';for(let j=0;j<4;j++)c.fillRect(8,50+2*j,13,1);
  c.fillStyle='#f8df9b';c.fillRect(190,52,7,4);
  c.fillStyle='#b74838';c.fillRect(3,49,3,8);
  c.strokeStyle='#293c47';c.lineWidth=2;c.beginPath();c.moveTo(190,19);c.lineTo(198,19);c.lineTo(198,26);c.stroke();
  vehicleWheel(c,rear,66,12,roll);vehicleWheel(c,front,66,12,roll);
}

function drawSedan(c,roof,paint,roll) {
  const roofY=i=>6+roof[i]*.089;
  const roofX=i=>5+i*190/16;
  c.fillStyle=paint;c.strokeStyle='#392d36';c.lineWidth=2;
  c.beginPath();c.moveTo(3,roofY(0)+5);
  for(let i=0;i<16;i++)c.quadraticCurveTo(roofX(i),roofY(i),(roofX(i)+roofX(i+1))/2,(roofY(i)+roofY(i+1))/2);
  c.quadraticCurveTo(195,roofY(16),198,49);c.lineTo(198,55);c.quadraticCurveTo(195,59,185,59);
  c.lineTo(10,59);c.quadraticCurveTo(2,58,2,54);c.closePath();c.fill();c.stroke();
  c.fillStyle=vehicleGlass(c);c.strokeStyle='#263d49';c.lineWidth=1.4;
  c.beginPath();c.moveTo(42,35);c.quadraticCurveTo(61,roofY(6)+1,78,roofY(6)+3);
  c.quadraticCurveTo(91,roofY(8)+1,99,roofY(8)+3);c.lineTo(100,35);c.closePath();c.fill();c.stroke();
  c.beginPath();c.moveTo(105,roofY(9)+3);c.quadraticCurveTo(123,roofY(10)+1,136,roofY(11)+6);
  c.lineTo(155,35);c.lineTo(105,35);c.closePath();c.fill();c.stroke();
  c.fillStyle='#e9b6a3';c.fillRect(29,38,141,1);c.fillStyle='#633e46';c.fillRect(74,41,8,2);c.fillRect(125,41,8,2);
  c.fillStyle='#fce9c0';c.fillRect(183,44,13,4);c.fillStyle='#e48b65';c.fillRect(3,43,8,4);
  c.fillStyle='#434953';c.fillRect(6,55,186,3);
  vehicleWheel(c,42,56,12,roll);vehicleWheel(c,156,56,12,roll);
}
