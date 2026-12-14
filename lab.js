let labState={mode:'agc',input:250,temp:25},labInstance=null;
function signalLab(){
 return `<section class="wrap" id="mm-aurora-lab" aria-label="${tr('Circuit simulations','Piirisimulaatiot')}"><div class="mm-scene">    <div class="mm-instrument">
      <div class="mm-data" aria-hidden="true">
        <div class="mm-read"><span id="mm-source">Input</span><strong id="mm-input-value">250 mVpp</strong></div>
        <div class="mm-center" id="mm-center">+6.0 dB</div>
        <div class="mm-read"><span id="mm-dest">Output</span><strong id="mm-output-value">500 mVpp</strong></div>
      </div>
      <div class="mm-display">
        <canvas id="mm-wave" role="img" aria-label="An input signal passes through a variable-gain amplifier. Feedback holds the output near 500 mV peak to peak."></canvas>
        <span class="mm-feedback" id="mm-feedback">${tr("Feedback","Takaisinkytkentä")}</span>
        <div class="mm-scale" hidden id="mm-scale"><span>5 °C</span><span id="mm-model"></span><span>55 °C</span></div>
      </div>
      <div class="mm-controls">
        <div class="mm-projects"><span class="mm-title">${tr("Simulation","Simulaatio")}</span><div class="mm-choices" role="group" aria-label="${tr('Project simulation','Projektisimulaatio')}">
          <button type="button" class="cursor-interaction" aria-pressed="true" data-project="agc" aria-label="AGC">AGC</button>
          <button type="button" class="cursor-interaction" aria-pressed="false" data-project="pt100" aria-label="Pt100">Pt100</button>
          <button type="button" class="cursor-interaction" aria-pressed="false" data-project="ntc" aria-label="NTC">NTC</button>
        </div>
        </div><div class="mm-dial">
          <label for="mm-level" id="mm-label">Input level</label>
          <input class="cursor-interaction" type="range" min="50" max="800" step="5" value="250" id="mm-level">
          <button class="mm-play cursor-interaction" type="button" id="mm-play" aria-label="Play signal sweep" data-tooltip="Play signal sweep">
            <span class="mm-start"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 1L15 8L2 15Z"/></svg></span>
            <span class="mm-pause" hidden><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 1H6V15H2ZM10 1H14V15H10Z"/></svg></span>
          </button>
        </div>
      </div>
      <span class="mm-accessible" id="mm-summary" role="status" aria-live="polite"></span>
    </div></div></section>`;
}
function openSimulation(id){
 if(panel.open)closeModal();
 labInstance?.select(id);
 document.getElementById('mm-aurora-lab').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 document.getElementById('mm-level').focus({preventScroll:true});
}
function mountSignalLab(){
 const host=document.getElementById('mm-aurora-lab');
 const get=id=>host.querySelector('#mm-'+id);
 const palette=getComputedStyle(host.querySelector('.mm-scene'));
 const color=k=>palette.getPropertyValue('--'+k).trim();
 let amber=color('amber'),mint=color('mint'),violet=color('violet');
 const surface=get('wave'),ctx=surface.getContext('2d'),level=get('level'),run=get('play');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const choices=Array.from(host.querySelectorAll('[data-project]'));
 let width=0,height=0,mode=labState.mode,input=labState.input,temp=labState.temp,play=null,frame=0,last=0,elapsed=0,tail=0,notify=0;
 const span=3.4,dt=1/180,size=Math.round(span/dt)+1;
 const samples=new Float64Array(size),regulated=new Float64Array(size);
 let write=0,source=input,db=20*Math.log10(500/input);
 const mix=(a,b,t)=>a+(b-a)*t;
 const smooth=x=>x*x*(3-2*x);
 const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
 // A slow-motion envelope model. Log-level error drives the gain in decibels.
 function feed(voltage){
   source*=Math.exp(Math.log(voltage/source)*(1-Math.exp(-dt/.069)));
   const error=20*Math.log10(500/source)-db;
   db+=error*(1-Math.exp(-dt/.029));
   samples[write]=source;
   regulated[write]=source*10**(db/20);
   write=(write+1)%size;
   elapsed+=dt;
 }
 function prime(){
   source=input;
   db=20*Math.log10(500/source);
   const envelope=[input,Math.min(780,input*2.7),Math.max(60,input*.34),Math.min(780,input*2.3),input,input];
   for(let j=0;j<size;j++){
    const f=j/size*5,i=Math.floor(f);
    feed(mix(envelope[i],envelope[i+1],smooth(f-i)));
   }
 }
 function path(points,tone,weight,glow=0,alpha=1){
   ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=tone;ctx.lineWidth=weight;
   ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
   for(let i=0;i<points.length;i+=2){if(i)ctx.lineTo(points[i],points[i+1]);else ctx.moveTo(points[i],points[i+1])}
   if(glow){ctx.shadowColor=tone;ctx.shadowBlur=glow}
   ctx.stroke();ctx.restore();
 }
 function spark(x,y,r,tone){
   ctx.save();ctx.fillStyle=tone;ctx.shadowColor=tone;ctx.shadowBlur=8;
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#fffcff';ctx.beginPath();ctx.arc(x,y,r*.44,0,Math.PI*2);ctx.fill();ctx.restore();
 }
 function grid(y,d){
   ctx.save();
   const grad=ctx.createLinearGradient(0,0,width,0);
   grad.addColorStop(0,'#e6d6ff07');grad.addColorStop(.42,'#e6d6ff22');grad.addColorStop(.58,'#e6d6ff22');grad.addColorStop(1,'#e6d6ff07');
   ctx.fillStyle=grad;
   const cols=Math.floor(width/12);
   for(let i=0;i<=cols;i++){
    for(let n=-3;n<=3;n++)ctx.fillRect(Math.floor(i/cols*width),Math.floor(y+n*d/3),1.2,1.2);
   }
   ctx.restore();
 }
 function drawAGC(){
   const mid=width*.5,y=height*.386,leg=height*.83,a=clamp(width*.035,14,24);
   const tap=width*(host.clientWidth<=466?.82:.76);
   let tapY=y;
   grid(y,height*.28);
   path([4,y,width-4,y],'#bab6ec',1,0,.2);
   const cycles=clamp(Math.round(width/80),4,10);
   function channel(arr,start,end,tone){
    const pts=[];
    const n=Math.max(180,Math.round((end-start)*1.6));
    for(let k=0;k<=n;k++){
     const t=k/n,j=(write+Math.round(t*(size-1)))%size;
     const gate=smooth(Math.min(1,t*13,(1-t)*13));
     const amp=Math.min(1,arr[j]/800)*height*.335;
     pts.push(mix(start,end,t),y-Math.sin((t-elapsed/span)*cycles*2*Math.PI)*amp*gate);
    }
    if(arr===regulated)tapY=pts[2*Math.round((tap-start)/(end-start)*n)+1];
    path(pts,tone,3.8,13,.22);path(pts,tone,1.75,5);
   }
   channel(samples,5,mid-a*.8,amber);channel(regulated,mid+a,width-5,mint);
   spark(5,y,2.7,amber);spark(width-5,y,2.7,mint);
   const foot=y+a*.42;
   ctx.save();ctx.lineWidth=1.2;ctx.strokeStyle='#c398faad';ctx.beginPath();
   ctx.moveTo(tap,tapY);ctx.lineTo(tap,leg-7);ctx.quadraticCurveTo(tap,leg,tap-7,leg);
   ctx.lineTo(mid+7,leg);ctx.quadraticCurveTo(mid,leg,mid,leg-7);ctx.lineTo(mid,foot+2);ctx.stroke();ctx.restore();
   spark(tap,tapY,2.4,mint);
   path([mid-3,foot+7,mid,foot+2,mid+3,foot+7],violet,1.4);
   ctx.save();ctx.beginPath();ctx.moveTo(mid-a*.8,y-a*.92);ctx.lineTo(mid+a,y);ctx.lineTo(mid-a*.8,y+a*.92);ctx.closePath();
   ctx.fillStyle='#30244c';ctx.fill();ctx.lineJoin='round';ctx.shadowColor='#bc83ff';ctx.shadowBlur=10;
   ctx.lineWidth=1.55;ctx.strokeStyle=violet;ctx.stroke();ctx.restore();
   const gx=mid-a*.23,gy=y;
   path([gx-4,gy+4,gx+4,gy-4,gx+4,gy,gx+4,gy-4,gx,gy-4],violet,1.3);
 }
 const resistance=t=>mode==='pt100'?100+.385*t:10000*Math.exp(3950*(1/(273.15+t)-1/298.15));
 function drawSensor(){
   const lower=resistance(5),upper=resistance(55),v=(temp-5)/50;
   const ys=f=>{
     const z=(resistance(5+50*f)-Math.min(lower,upper))/Math.abs(upper-lower);
     return height*(.684-z*.535);
   };
   const xs=f=>6+(width-12)*f;
   grid(height*.418,height*.26);
   const values=[],lit=[];
   for(let i=0;i<=250;i++){
    let f=i/250;values.push(xs(f),ys(f));
    if(f<v)lit.push(xs(f),ys(f));
   }
   const x=xs(v),y=ys(v);
   lit.push(x,y);
   const gradient=ctx.createLinearGradient(0,0,width,0);
   gradient.addColorStop(0,amber);gradient.addColorStop(.5,violet);gradient.addColorStop(1,mint);
   path(values,'#ab9bd7',1.45,0,.5);path(lit,gradient,2.25);
   path([x,height*.09,x,height*.74],violet,1,0,.6);
   path([xs(0),height*.74,xs(1),height*.74],'#dac8fe',1,0,.2);
   for(let i=0;i<=10;i++)path([xs(i/10),height*.74,xs(i/10),height*.74+(i%5===0?5:3)],violet,1,0,.45);
   spark(x,y,4.4,mint);
 }
 function render(){
   if(!width||!height)return;
   ctx.clearRect(0,0,width,height);
   const agc=mode==='agc',current=agc?input:temp;
   level.value=String(current);
   const fraction=(current-Number(level.min))/(Number(level.max)-Number(level.min));
   level.style.setProperty('--pct',(fraction*100)+'%');
   host.querySelector('.mm-scene').style.setProperty('--lift',fraction);
   let a,b,g;
   if(agc){
    drawAGC();a=Math.round(source)+' mVpp';b=Math.round(regulated[(write+size-1)%size])+' mVpp';
    const gain=Math.abs(db)<.05?0:db;
    g=(gain>0?'+':'')+gain.toFixed(1)+' dB';
   }else{
    drawSensor();a=Number(temp.toFixed(1))+' °C';
    b=mode==='pt100'?(Math.round((resistance(temp)+1e-10)*100)/100).toFixed(2)+' Ω':(resistance(temp)/1000).toFixed(2)+' kΩ';
    g=mode==='pt100'?'Pt100':'NTC';
   }
   get('input-value').textContent=a;get('output-value').textContent=b;get('center').textContent=g;
   level.setAttribute('aria-valuetext',agc?Math.round(input)+tr(' millivolts peak to peak',' millivolttia huipusta huippuun'):temp.toFixed(1)+tr(' degrees Celsius',' celsiusastetta'));
   if(!play&&!frame){
    clearTimeout(notify);
    notify=setTimeout(()=>{get('summary').textContent=agc?tr('Input ','Tulo ')+a+tr(', gain ',', vahvistus ')+g+tr(', output ',', lähtö ')+b:g+' · '+a+tr(', resistance ',', resistanssi ')+b},180);
   }
 }
 function fit(){
   const rect=surface.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,3);
   width=rect.width;height=rect.height;
   surface.width=Math.round(width*d);surface.height=Math.round(height*d);ctx.setTransform(d,0,0,d,0,0);render();
 }
 function stop(){
   play=null;cancelAnimationFrame(frame);frame=0;last=0;tail=0;
   run.querySelector('.mm-start').hidden=false;run.querySelector('.mm-pause').hidden=true;
   const title=mode==='agc'?tr('Play signal sweep','Käynnistä signaalipyyhkäisy'):tr('Play temperature sweep','Käynnistä lämpötilapyyhkäisy');
   run.setAttribute('aria-label',title);run.setAttribute('title',title);
 }
 function start(){
   if(frame)return;
   last=performance.now();
   frame=requestAnimationFrame(advance);
 }
 function advance(now){
   const delta=clamp((now-last)/1000,0,.075);last=now;
   if(play){
     play.time+=delta;
     const end=play.stops.length-1,progress=Math.min(end,play.time/play.duration*end);
     const i=Math.min(end-1,Math.floor(progress)),v=mix(play.stops[i],play.stops[i+1],smooth(progress-i));
     if(mode==='agc')input=v;else temp=v;
     if(progress>=end){
      stop();
      if(mode==='agc'){tail=.51;last=now}
     }
   }
   if(mode==='agc'){
    const n=Math.max(1,Math.round(delta/dt));
    for(let k=0;k<n;k++)feed(input);
   }
   tail=Math.max(0,tail-delta);
   frame=play||tail>0?requestAnimationFrame(advance):0;
   render();
 }
 function select(next){
   mode=next;stop();
   const agc=mode==='agc';
   for(const button of choices)button.setAttribute('aria-pressed',String(button.dataset.project===mode));
   get('source').textContent=agc?tr('Input','Tulo'):tr('Temperature','Lämpötila');
   get('dest').textContent=agc?tr('Output','Lähtö'):tr('Resistance','Resistanssi');
   get('label').textContent=agc?tr('Input level','Tulotaso'):tr('Temperature','Lämpötila');
   level.min=agc?'50':'5';level.max=agc?'800':'55';level.step=agc?'5':'0.5';
   get('feedback').hidden=!agc;get('scale').hidden=agc;
   get('model').textContent=mode==='pt100'?'0.385 Ω / °C':'10 kΩ @ 25 °C · β 3950 K';
   surface.setAttribute('aria-label',lang==='fi'?(agc?'Automaattinen vahvistuksensäätö, esimerkkitavoite 500 mVpp.':mode==='pt100'?'Pt100-anturin resistanssi kasvaa lämpötilan noustessa.':'NTC-termistorin resistanssi pienenee epälineaarisesti lämpötilan noustessa.'):agc?'Variable input, automatic gain control and regulated output. Example target 500 mV peak to peak.':mode==='pt100'?'Linear model. Pt100 resistance increases with temperature from 5 to 55 degrees Celsius.':'Example thermistor model. NTC resistance falls nonlinearly from 5 to 55 degrees Celsius.');
   if(agc)prime();render();
 }
 for(const button of choices)button.addEventListener('click',()=>select(button.dataset.project));
 level.addEventListener('input',()=>{
   if(play)stop();
   if(mode==='agc'){
    input=Number(level.value);
    if(reduce.matches){prime();render()}
    else{tail=1.1;start()}
   }else{temp=Number(level.value);render()}
 });
 run.addEventListener('click',()=>{
   if(play){stop();if(mode==='agc'){tail=.4;start()}render();return}
   play=mode==='agc'?{time:0,duration:4.7,stops:[input,80,745,140,600,input]}:{time:0,duration:4.3,stops:[temp,5,55,temp]};
   run.querySelector('.mm-start').hidden=true;run.querySelector('.mm-pause').hidden=false;
   run.setAttribute('aria-label',tr('Pause sweep','Keskeytä pyyhkäisy'));run.setAttribute('title',tr('Pause sweep','Keskeytä pyyhkäisy'));
   start();
 });
 select(labState.mode);fit();
 const observer=new ResizeObserver(fit);observer.observe(surface);
 // Refresh the trace colors in place. A running sweep and the feedback
 // buffer survive a change of scene or lighting.
 function repaint(){
   amber=color('amber');mint=color('mint');violet=color('violet');
   render();
 }
 labInstance={select,repaint,dispose(){labState={mode,input,temp};stop();clearTimeout(notify);observer.disconnect()}};
}
