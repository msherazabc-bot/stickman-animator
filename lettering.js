'use strict';

// Single-line print alphabet. Each pair is (column,row) on a ten-row grid.
// A space starts a separate stroke. Row 7 is the baseline, 8 and 9 are descenders.
const chalkGlyphs={
  A:'073067 1555',B:'070040516253443404 34546566574707',C:'615040201001020516274756',
  D:'070030516264564707',E:'60000767 0434',F:'600007 0444',
  G:'61504020100102051627475666646434',H:'0007 6067 0464',I:'0040 2027 0747',
  J:'2060645546261706',K:'0007 600467',L:'000767',M:'0700336067',N:'07006760',
  O:'2040516264564727160502011020',P:'0700405162534404',Q:'2040516264564727160502011020 4468',
  R:'0700405162534404 3467',S:'61504020100112235465665647271706',T:'0060 3037',
  U:'00051627475660',V:'002760',W:'0017354760',X:'0067 6007',Y:'003460 3437',Z:'00600767',
  a:'5243221304152637465452 5357',b:'0007 04233344554637271706',
  c:'532312030515263746',d:'5057 53432213041526374655',e:'045443332313040515263746',
  f:'4140302127 0343',g:'53432213041526374653 525748392918',h:'0007 0523334457',
  i:'2327 2021',j:'333738291908 3031',k:'0007 53053657',l:'101627',
  m:'0307 0423333447 3453636477',n:'0307 0423334457',o:'23334354554637271605041323',
  p:'0309 04233344554637271605',q:'5359 53432213041526374654',r:'0307 04233343',
  s:'5333231304143545564637271706',t:'20263747 0343',u:'03051627374653 5357',
  v:'032753',w:'0317354763',x:'0357 5307',y:'032753 532918',z:'03530757',
  '0':'2040516264564727160502011020 1651','1':'02202027 0747','2':'01102040516253066707',
  '3':'0110204051524333 435465665647271706','4':'5057 500464','5':'600003334454655647271706',
  '6':'5140201102051627475665544434241505','7':'006027','8':'20405152432312011020 234354655646271605041323',
  '9':'544424130201102040516264554627','!':'2024 2627','?':'011020405152433424 2627',
  '.':'1617',',':'2618',':':'2223 2627',';':'2223 2618',"'":'2022','"':'1012 3032',
  '-':'0444','+':'0464 3137','=':'0363 0565','/':'6007','(':'301102051738',')':'103142453718',
  '&':'66531302011020313204151627374664','#':'2127 5157 0363 0565',
  '%':'6007 1020211110 4555564645','@':'5654625140201001020516274756 5343221304152637465456'
};

// Keep the original ABC artwork for older saved scenes and their baked hand poses.
function chalkTrace(strokes,baselines){
  const segments=[];let length=0,previous;
  for(const stroke of strokes){
    for(const [i,to] of stroke.entries()){
      const span=previous?Math.hypot(to[0]-previous[0],to[1]-previous[1]):0;
      if(span){segments.push({from:previous,to,start:length,length:span,ink:i>0});length+=span;}
      previous=to;
    }
  }
  return {segments,length,baselines};
}

const chalkTextCache=new Map();
function boardTextTrace(message){
  if(chalkTextCache.has(message))return chalkTextCache.get(message);
  if(!message.trim())throw Error('Type a message in Board text first.');
  // Multiple words can wrap onto separate ruled lines. A long word can wrap too.
  const aliases={'’':"'",'‘':"'",'“':'"','”':'"','–':'-','—':'-'};
  const words=message.trim().split(/\s+/).map(word=>Array.from(word,char=>{
    const data=chalkGlyphs[aliases[char]??char];
    if(!data)throw Error('“'+char+'” has no chalk stroke yet. Use English letters, numbers or common punctuation.');
    const strokes=data.split(' ').map(path=>path.match(/../g).map(pair=>[Number(pair[0]),Number(pair[1])]));
    return {strokes,width:Math.max(...strokes.flat().map(p=>p[0]))+2};
  }));
  const available=133,longest=Math.max(...words.map(word=>word.reduce((sum,g)=>sum+g.width,0)));
  for(let scale=5;scale>=2.5;scale-=.25){
    const advance=scale*.8;
    if(longest*advance>available && longest*2<=available)continue;
    const lines=[[]];let used=0;
    function wrap(){lines.push([]);used=0;}
    for(const word of words){
      const width=word.reduce((sum,g)=>sum+g.width,0);
      if(used && (used+3+width)*advance>available)wrap();
      else if(used)used+=3;
      for(const glyph of word){
        if(used && (used+glyph.width)*advance>available)wrap();
        lines.at(-1).push({glyph,x:used});used+=glyph.width;
      }
    }
    if((9+11*(lines.length-1))*scale>98)continue;
    const strokes=[],baselines=[];
    const top=4-(9+11*(lines.length-1))*scale/2;
    for(const [i,line] of lines.entries()){
      const y=top+11*i*scale;baselines.push(y+7*scale);
      // Centre short lines on the board. Keep longer lines inside the writer's reach.
      const last=line.at(-1),width=(last.x+last.glyph.width)*advance;
      const left=Math.min(-width/2,56-width);
      for(const {glyph,x} of line)for(const path of glyph.strokes)
        strokes.push(path.map(([gx,gy])=>[left+(x+gx)*advance,y+gy*scale]));
    }
    const trace=chalkTrace(strokes,baselines);
    trace.strokeWidth=scale*.67;
    if(chalkTextCache.size>=48)chalkTextCache.delete(chalkTextCache.keys().next().value);
    chalkTextCache.set(message,trace);return trace;
  }
  throw Error('Shorten the message so the letters fit on the chalkboard.');
}
