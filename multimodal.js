/* Self-contained browser media lab; no uploads to a server or model calls. */
const AuraMedia = (() => {
  'use strict';
  const visionSamples = {
    table:{title:'Portfolio statement',task:'Table reading: compare the original with a lower-resolution or thresholded image. Reference cells come from the sample CSV.'},
    chart:{title:'Quarterly asset chart',task:'Chart digitization: read the plotted values and compare against their known source values.',rows:[['Q1',28],['Q2',34],['Q3',31],['Q4',42]]},
    receipt:{title:'Transaction receipt',task:'Key-value extraction: identify the transaction reference, date, amount and status.',rows:[['Reference','DEMO-2408'],['Date','24 Aug 2026'],['Type','Cash deposit'],['Amount','SGD 1,250.00'],['Status','Completed']]},
    risk:{title:'Portfolio risk report',task:'Document layout and captioning: identify the heading, risk rating and evidence without inventing information.',rows:[['Portfolio','Sample account'],['Risk rating','Moderate'],['Equity exposure','60%'],['Cash allocation','15%'],['Report status','Illustrative only']]}
  };
  const voiceSamples = {
    diversification:{title:'Diversification question',file:'voice-diversification.wav',turns:[['Client','What is diversification?'],['Advisor','Diversification spreads investments across different assets.']],keywords:['diversification','investments','assets']},
    risk:{title:'Portfolio risk question',file:'voice-risk.wav',turns:[['Client','What is portfolio risk?'],['Advisor','Risk depends on asset exposure, concentration, debt and cash.']],keywords:['risk','exposure','concentration','debt','cash']},
    goals:{title:'Savings goal question',file:'voice-goals.wav',turns:[['Client','How can I track my savings goal?'],['Advisor','Compare the amount saved with the target.']],keywords:['savings','goal','amount','target']}
  };
  const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;
  const clamp=(x,min=0,max=255)=>Math.min(max,Math.max(min,x));
  function transformPixels(input,width,height,brightness=100,filter='original',threshold=128){
    const result=new Uint8ClampedArray(input.length), levels=new Float32Array(width*height), factor=brightness/100;
    for(let i=0,p=0;i<input.length;i+=4,p++){
      result[i]=clamp(input[i]*factor);result[i+1]=clamp(input[i+1]*factor);result[i+2]=clamp(input[i+2]*factor);result[i+3]=255;
      levels[p]=lum(result[i],result[i+1],result[i+2]);
    }
    if(filter!=='original')for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const p=y*width+x,i=p*4;let v=levels[p];
      if(filter==='binary')v=v>=threshold?255:0;
      if(filter==='edges'){
        const left=levels[y*width+Math.max(0,x-1)],right=levels[y*width+Math.min(width-1,x+1)],top=levels[Math.max(0,y-1)*width+x],bottom=levels[Math.min(height-1,y+1)*width+x];
        v=clamp(Math.hypot(right-left,bottom-top));
      }
      result[i]=result[i+1]=result[i+2]=v;
    }
    return result;
  }
  function imageStats(pixels){
    let sum=0,sq=0,n=pixels.length/4;
    for(let i=0;i<pixels.length;i+=4){const x=lum(pixels[i],pixels[i+1],pixels[i+2]);sum+=x;sq+=x*x;}
    const mean=n?sum/n:0;return {mean,contrast:n?Math.sqrt(Math.max(0,sq/n-mean*mean)):0,pixels:n};
  }
  function audioStats(channels){
    let peak=0,sum=0,n=0;
    for(const channel of channels)for(const value of channel){peak=Math.max(peak,Math.abs(value));sum+=value*value;n++;}
    return {peak,rms:n?Math.sqrt(sum/n):0,samples:n};
  }
  function waveformBins(samples,bins,count=samples.length){
    const out=[];count=Math.min(count,samples.length);
    for(let b=0;b<bins;b++){let lo=0,hi=0;const a=Math.floor(b*count/bins),end=Math.max(a+1,Math.floor((b+1)*count/bins));for(let i=a;i<Math.min(end,count);i++){lo=Math.min(lo,samples[i]);hi=Math.max(hi,samples[i]);}out.push([lo,hi]);}return out;
  }
  return {visionSamples,voiceSamples,transformPixels,imageStats,audioStats,waveformBins};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=AuraMedia;
if(typeof document!=='undefined')(()=>{
  'use strict';
  const {visionSamples,voiceSamples,transformPixels,imageStats,audioStats,waveformBins}=AuraMedia;
  const {esc,table}=window.AuraShowcase;
  const $=id=>document.getElementById(id), html=(id,markup)=>{$(id).innerHTML=markup;};
  const original=$('sample-image'),processed=$('vision-result'),player=$('voice-player');
  const labels=(records)=>Object.entries(records).map(([k,v])=>`<option value="${esc(k)}">${esc(v.title)}</option>`).join('');
  html('vision-sample',labels(visionSamples));html('voice-sample',labels(voiceSamples));
  let media='vision',visionKey='table',audioKey='diversification',audioBuffer=null,audioURL=null,visionToken=0,audioToken=0,voiceLoaded=false;
  const stat=(label,value,detail='')=>`<div class="media-stat"><span>${esc(label)}</span><strong>${esc(value)}</strong>${detail?`<small>${esc(detail)}</small>`:''}</div>`;
  function surface(canvas,w,h){canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);return ctx;}
  function title(ctx,heading,subtitle){ctx.fillStyle='#163e35';ctx.font='bold 26px sans-serif';ctx.fillText(heading,25,40);ctx.font='14px sans-serif';ctx.fillStyle='#5e756b';ctx.fillText(subtitle,25,64);}
  function drawVision(key){
    const item=visionSamples[key];if(!item)return;
    const data=window.AURA_LAB.table;
    const ctx=surface(original,720,key==='table'?410:410);
    if(key==='table'){
      title(ctx,'Simulated portfolio statement','Known sample CSV | SGD');
      const y=80,rowH=28,colW=166;ctx.fillStyle='#dbece2';ctx.fillRect(20,y,680,rowH);ctx.fillStyle='#163e35';ctx.font='bold 13px sans-serif';data.columns_list.forEach((col,i)=>ctx.fillText(col,32+i*colW,y+18));ctx.font='14px sans-serif';
      data.records.forEach((row,r)=>{const top=y+(r+1)*rowH;ctx.fillStyle=r%2?'#fff':'#f4f7f4';ctx.fillRect(20,top,680,rowH);ctx.fillStyle='#18332e';data.columns_list.forEach((col,i)=>ctx.fillText(String(row[col]),32+i*colW,top+18));});
    }else if(key==='chart'){
      title(ctx,'Quarterly asset value','Synthetic bar chart | SGD thousands');const bottom=350,left=90,top=100,max=50;
      ctx.font='13px sans-serif';ctx.textAlign='right';for(let k=0;k<=max;k+=10){const y=bottom-(bottom-top)*k/max;ctx.fillStyle='#687a73';ctx.fillText(String(k),left-10,y+4);ctx.strokeStyle='#dfe7e0';ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(685,y);ctx.stroke();}
      ctx.textAlign='center';item.rows.forEach(([q,n],i)=>{const x=130+i*145,h=(bottom-top)*n/max;ctx.fillStyle=['#23765e','#5c9c86','#80b4a1','#163e35'][i];ctx.fillRect(x,bottom-h,78,h);ctx.fillStyle='#18332e';ctx.font='bold 15px sans-serif';ctx.fillText(String(n),x+39,bottom-h-9);ctx.font='14px sans-serif';ctx.fillText(q,x+39,bottom+23);});ctx.textAlign='left';
    }else{
      title(ctx,key==='receipt'?'Cash deposit receipt':'Portfolio risk report','Fictional document | For demonstration only');
      ctx.fillStyle='#e7f1e9';ctx.fillRect(24,82,672,51);ctx.fillStyle='#163e35';ctx.font='bold 19px sans-serif';ctx.fillText(key==='receipt'?'Transaction summary':'Risk overview - Moderate',42,114);
      item.rows.forEach(([label,value],i)=>{const y=161+i*43;ctx.fillStyle=i%2?'#f2f6f2':'#fff';ctx.fillRect(24,y-25,672,42);ctx.fillStyle='#64776d';ctx.font='14px sans-serif';ctx.fillText(label,42,y);ctx.fillStyle='#163e35';ctx.font='bold 17px sans-serif';ctx.fillText(value,270,y);});
    }
    original.setAttribute('aria-label',item.title+' original synthetic image');
    $('vision-task').textContent=item.task;
    html('vision-reference',key==='table'?table(data.columns_list,data.records.slice(0,5).map(row=>data.columns_list.map(c=>row[c])))+`<p class="small muted">First 5 of ${data.records.length} source rows.</p>`:table(key==='chart'?['Quarter','SGD thousands']:['Field','Source value'],item.rows));
    $('vision-status').textContent='Synthetic sample ready. Adjust the processing controls or load a local image.';
    processVision();
  }
  function processVision(){
    const resolution=Number($('vision-resolution').value), brightness=Number($('vision-brightness').value),filter=$('vision-filter').value,threshold=Number($('vision-threshold').value);
    $('resolution-value').textContent=resolution+'%';$('brightness-value').textContent=brightness+'%';$('threshold-value').textContent=threshold;$('threshold-control').hidden=filter!=='binary';
    const w=Math.max(1,Math.round(original.width*resolution/100)),h=Math.max(1,Math.round(original.height*resolution/100)),ctx=surface(processed,w,h);
    ctx.drawImage(original,0,0,w,h);const image=ctx.getImageData(0,0,w,h);image.data.set(transformPixels(image.data,w,h,brightness,filter,threshold));ctx.putImageData(image,0,0);
    $('vision-original-size').textContent=`${original.width} x ${original.height} px`;$('vision-processed-size').textContent=`${w} x ${h} px`;
    const stats=imageStats(image.data);html('vision-metrics',stat('Resolution',w+' x '+h)+stat('Pixels',stats.pixels.toLocaleString('en-SG'))+stat('Mean brightness',stats.mean.toFixed(1),'0 to 255')+stat('Contrast',stats.contrast.toFixed(1),'Luminance std. deviation'));
  }
  function resetVision(){ $('vision-resolution').value=100;$('vision-brightness').value=100;$('vision-filter').value='original';$('vision-threshold').value=128;processVision(); }
  $('vision-sample').addEventListener('change',()=>{visionToken++;visionKey=$('vision-sample').value;$('vision-file').value='';drawVision(visionKey);});
  for(const id of ['vision-resolution','vision-brightness','vision-filter','vision-threshold'])$(id).addEventListener('input',processVision);
  $('vision-reset').addEventListener('click',resetVision);
  $('vision-file').addEventListener('change',async()=>{
    const file=$('vision-file').files[0];if(!file)return;const token=++visionToken;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024){$('vision-status').textContent='Choose a PNG, JPEG or WebP image under 10 MB.';return;}
    $('vision-status').textContent='Decoding the image locally...';
    try{const bitmap=await createImageBitmap(file);if(token!==visionToken){bitmap.close();return;}const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)),w=Math.max(1,Math.round(bitmap.width*scale)),h=Math.max(1,Math.round(bitmap.height*scale));const ctx=surface(original,w,h);ctx.drawImage(bitmap,0,0,w,h);bitmap.close();visionKey=null;$('vision-sample').selectedIndex=-1;original.setAttribute('aria-label','Locally loaded image');$('vision-task').textContent='No source data is provided for a local file. The browser does not extract its text.';html('vision-reference','');$('vision-status').textContent='Local image loaded'+(scale<1?' and resized to a maximum of 1600px.':'.')+' It has not been uploaded.';resetVision();}catch{if(token===visionToken)$('vision-status').textContent='This image could not be decoded.';}
  });
  function downloadCanvas(canvas,name){const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=name;a.click();}
  $('download-image').addEventListener('click',()=>downloadCanvas(processed,'aura-processed-image.png'));
  $('download-original').addEventListener('click',()=>downloadCanvas(original,'aura-original-image.png'));
  function drawWave(){
    const canvas=$('voice-waveform'),ctx=surface(canvas,800,180),w=canvas.width,h=canvas.height;ctx.fillStyle='#eff5ef';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#cbdcd1';ctx.beginPath();ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.stroke();
    if(!audioBuffer){ctx.fillStyle='#687a73';ctx.font='15px sans-serif';ctx.fillText('No decoded audio yet',20,h/2-12);return;}
    const zoom=Number($('voice-zoom').value),samples=audioBuffer.getChannelData(0),count=Math.ceil(samples.length/zoom),bins=waveformBins(samples,w,count);ctx.strokeStyle='#23765e';ctx.beginPath();bins.forEach(([lo,hi],i)=>{ctx.moveTo(i+.5,h/2-lo*h*.44);ctx.lineTo(i+.5,h/2-hi*h*.44);});ctx.stroke();
    const duration=audioBuffer.duration/zoom,head=Math.max(0,Math.min(w,(player.currentTime||0)/duration*w));ctx.strokeStyle='#a2782d';ctx.beginPath();ctx.moveTo(head,0);ctx.lineTo(head,h);ctx.stroke();$('wave-duration').textContent=duration.toFixed(2)+' s';
  }
  const db=v=>v>0?(20*Math.log10(v)).toFixed(1)+' dBFS':'Silence';
  async function decodeAudio(bytes,token,rate){
    try{const Context=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Context)throw new Error('Unsupported');const decoder=new Context(1,1,rate);const buffer=await decoder.decodeAudioData(bytes);if(token!==audioToken)return;audioBuffer=buffer;
      const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)),stats=audioStats(channels);
      html('voice-metrics',stat('Duration',buffer.duration.toFixed(2)+' s')+stat('Channels',String(buffer.numberOfChannels))+stat('Decoded sample rate',buffer.sampleRate.toLocaleString('en-SG')+' Hz')+stat('Peak level',db(stats.peak))+stat('RMS level',db(stats.rms)));
      $('voice-status').textContent='Decoded audio locally. Waveform shows the first channel; level metrics use all channels.';drawWave();
    }catch{if(token===audioToken){$('voice-status').textContent='Audio playback may work, but waveform decoding is unavailable for this format.';drawWave();}}
  }
  function resetAudio(){player.playbackRate=1;$('voice-speed').value=1;$('speed-value').textContent='1.0x';$('voice-zoom').value=1;drawWave();}
  function showTranscript(key){
    const sample=voiceSamples[key];html('voice-transcript',sample?sample.turns.map(([speaker,line])=>`<div class="transcript-turn"><span>${esc(speaker)}</span><p>${esc(line)}</p></div>`).join('')+'<p class="small muted">Roles are scripted. Both turns use a single synthetic voice; no speaker identification was performed.</p>':'<p class="small muted">No transcript is available for your local audio file; this lab does not run ASR.</p>');
    html('voice-keywords',sample?'<div class="keyword-list">'+sample.keywords.map(k=>`<span>${esc(k)}</span>`).join('')+'</div><p class="small muted">Sample topic keywords from the known script.</p>':'');
    showTtsPreview();
  }
  function clearAudio(){audioBuffer=null;player.pause();if(audioURL){URL.revokeObjectURL(audioURL);audioURL=null;}html('voice-metrics','');$('wave-duration').textContent='-';resetAudio();}
  async function loadSample(key){const sample=voiceSamples[key];if(!sample)return;const token=++audioToken;clearAudio();audioKey=key;voiceLoaded=true;
    player.src=sample.file;$('audio-label').textContent=sample.title;$('voice-download').hidden=false;$('voice-download').href=sample.file;$('voice-download').download=sample.file;showTranscript(key);$('voice-status').textContent='Loading generated WAV sample...';
    try{const res=await fetch(sample.file);if(!res.ok)throw new Error('Unavailable');await decodeAudio(await res.arrayBuffer(),token,8000);}catch{if(token===audioToken)$('voice-status').textContent='Unable to load sample audio. Try the text-to-speech script below.';}
  }
  $('voice-sample').addEventListener('change',()=>{$('voice-file').value='';loadSample($('voice-sample').value);});
  $('voice-file').addEventListener('change',async()=>{
    const f=$('voice-file').files[0];if(!f)return;if(f.size>15*1024*1024||!f.type.startsWith('audio/')){$('voice-status').textContent='Choose a supported audio file under 15 MB.';return;}
    const token=++audioToken;clearAudio();audioKey=null;voiceLoaded=true;$('voice-sample').selectedIndex=-1;audioURL=URL.createObjectURL(f);player.src=audioURL;$('audio-label').textContent=f.name;$('voice-download').hidden=true;showTranscript(null);$('voice-status').textContent='Decoding local audio...';try{await decodeAudio(await f.arrayBuffer(),token,44100);}catch{if(token===audioToken)$('voice-status').textContent='Unable to read this audio file.';}
  });
  $('voice-speed').addEventListener('input',()=>{player.playbackRate=Number($('voice-speed').value);$('speed-value').textContent=player.playbackRate.toFixed(2)+'x';});
  $('voice-zoom').addEventListener('change',drawWave);$('voice-reset').addEventListener('click',resetAudio);player.addEventListener('timeupdate',drawWave);
  const ttsScripts={zh:{lang:'zh-CN',text:'你好。投资组合可以包含现金、股票和债券。'},ms:{lang:'ms-MY',text:'Portfolio boleh mengandungi tunai, saham dan bon.'}};
  function ttsScript(){const key=$('tts-script').value;if(key!=='sample')return ttsScripts[key];const v=voiceSamples[audioKey];return v?{lang:'en-US',text:v.turns.map(t=>t.join(': ')).join(' ')}:null;}
  function showTtsPreview(){const script=ttsScript();$('tts-preview').textContent=script?.text||'Select a built-in sample or language example.';$('play-script').disabled=!script;}
  $('tts-script').addEventListener('change',showTtsPreview);$('tts-rate').addEventListener('input',()=>{$('tts-rate-value').textContent=Number($('tts-rate').value).toFixed(1)+'x';});$('tts-pitch').addEventListener('input',()=>{$('tts-pitch-value').textContent=Number($('tts-pitch').value).toFixed(1);});
  let utteranceToken=0;
  $('play-script').addEventListener('click',()=>{const script=ttsScript(),status=$('speech-status');if(!script||!('speechSynthesis' in window)){status.textContent='Speech synthesis is unavailable in this browser.';return;}player.pause();const token=++utteranceToken;window.speechSynthesis.cancel();const speech=new SpeechSynthesisUtterance(script.text);speech.lang=script.lang;speech.rate=Number($('tts-rate').value);speech.pitch=Number($('tts-pitch').value);const voices=window.speechSynthesis.getVoices();const matching=voices.find(v=>v.localService&&v.lang.toLowerCase()===script.lang.toLowerCase())||voices.find(v=>v.localService&&v.lang.slice(0,2)===script.lang.slice(0,2));if(voices.length&&!matching){status.textContent='No matching local speech voice is installed for this language.';return;}if(matching)speech.voice=matching;speech.onend=()=>{if(token===utteranceToken)status.textContent='Playback finished.';};speech.onerror=()=>{if(token===utteranceToken)status.textContent='Speech playback unavailable; the script remains visible.';};status.textContent='Reading the sample script...';window.speechSynthesis.speak(speech);});
  $('stop-script').addEventListener('click',()=>{utteranceToken++;if('speechSynthesis' in window)window.speechSynthesis.cancel();$('speech-status').textContent='Speech stopped.';});
  document.querySelectorAll('[data-media]').forEach(btn=>btn.addEventListener('click',()=>{media=btn.dataset.media;document.querySelectorAll('[data-media]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.media===media)));$('media-vision').hidden=media!=='vision';$('media-voice').hidden=media!=='voice';if(media==='voice'&&!voiceLoaded)loadSample(audioKey);else if(media==='vision'){player.pause();if('speechSynthesis' in window)window.speechSynthesis.cancel();}}));
  document.querySelectorAll('[data-lab]').forEach(btn=>btn.addEventListener('click',()=>{if(btn.dataset.lab!=='multimodal'){player.pause();if('speechSynthesis' in window)window.speechSynthesis.cancel();}}));
  window.addEventListener('hashchange',()=>{if(!location.hash.startsWith('#playground')){player.pause();if('speechSynthesis' in window)window.speechSynthesis.cancel();}});
  let initialized=false;window.renderAuraMultimodal=()=>{if(!initialized){initialized=true;drawVision(visionKey);}if(media==='voice'&&!voiceLoaded)loadSample(audioKey);};
})();
