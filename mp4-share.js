'use strict';

const shareDialog=$('mp4Share'), sharePreview=$('mp4SharePreview'), shareCaption=$('mp4Caption');
const animatorLink='https://msherazabc-bot.github.io/stickman-animator/';
let shareFile=null, sharePreviewUrl=null;

function releaseSharePreview(){
  if(!sharePreviewUrl)return;
  sharePreview.pause();sharePreview.removeAttribute('src');sharePreview.load();
  URL.revokeObjectURL(sharePreviewUrl);sharePreviewUrl=null;
}
function canHandOff(data){
  try{return typeof navigator.share==='function' && navigator.canShare?.(data)===true;}
  catch{return false;}
}
function openMp4Share(){
  const ready=!!shareFile, canShare=ready && canHandOff({files:[shareFile]});
  $('mp4ShareFields').hidden=!ready;sharePreview.hidden=!ready;
  $('mp4NativeShare').disabled=!canShare;
  $('mp4ShareHint').textContent=!ready?'Choose a finished MP4 from your device, or export a scene or sequence.':
    canShare?'Choose an app to finish your post. Some apps take only the video. Use Copy caption to paste the text there.':
    'This browser cannot share this video directly. Copy the caption and save the MP4 to post it yourself.';
  $('mp4ShareStatus').textContent='';
  if(!ready)$('mp4ShareStatus').textContent='Choose a finished MP4 from this device.';
  if(ready && !sharePreviewUrl){
    sharePreviewUrl=URL.createObjectURL(shareFile);sharePreview.src=sharePreviewUrl;
  }
  if(!shareDialog.open)shareDialog.showModal();
  $('mp4Choose').hidden=ready;
}
function presentMp4(blob,name,title){
  releaseSharePreview();
  shareFile=new File([blob],name,{type:'video/mp4'});
  shareCaption.value=(title?.trim() || 'My animation')+'\n\nMade with Stickman Animator\n'+animatorLink;
  openMp4Share();
}
$('openMp4Share').onclick=()=>{
  if(shareFile)$('mp4File').click();else openMp4Share();
};
$('mp4ShareClose').onclick=()=>shareDialog.close();
shareDialog.onclose=()=>{
  if(shareDialog.open)return;
  releaseSharePreview();
  if(document.activeElement===document.body){
    const trigger=$('openMp4Share');
    (trigger.getClientRects().length?trigger:$('openTools')).focus({preventScroll:true});
  }
};
$('mp4Choose').onclick=()=>$('mp4File').click();
$('mp4File').onchange=e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  if(!file.size || !(file.type==='video/mp4' || /\.mp4$/i.test(file.name))){
    $('mp4ShareStatus').textContent='Choose a non-empty MP4 video.';return;
  }
  presentMp4(file,file.name,file.name.replace(/\.mp4$/i,''));
};
sharePreview.onerror=()=>{
  if(sharePreview.hasAttribute('src'))$('mp4ShareStatus').textContent='This browser could not preview the video. You can still save the original file.';
};
$('mp4Save').onclick=()=>{
  downloadBlob(shareFile,shareFile.name);$('mp4ShareStatus').textContent='MP4 download requested.';
};
$('mp4Copy').onclick=async()=>{
  const value=shareCaption.value;
  if(!value.trim()){shareCaption.focus();$('mp4ShareStatus').textContent='Enter a caption to copy.';return;}
  try{
    await navigator.clipboard.writeText(value);
    $('mp4ShareStatus').textContent='Caption copied.';
  }catch{
    shareCaption.focus();shareCaption.select();
    $('mp4ShareStatus').textContent='Caption selected. Choose Copy on your device.';
  }
};
async function sharePreparedVideo(){
  const file=shareFile, files={files:[file]}, withText={...files,text:shareCaption.value};
  sharePreview.pause();
  try{
    await navigator.share(shareCaption.value.trim() && canHandOff(withText)?withText:files);
    if(typeof animatorUsage!=='undefined')animatorUsage.count('device-shares');
    if(file===shareFile)$('mp4ShareStatus').textContent='Device share menu opened with your video. Finish posting in the app you choose.';
  }catch(e){
    if(file===shareFile)$('mp4ShareStatus').textContent=e.name==='AbortError'?'Sharing cancelled.':'Sharing unavailable. Use Copy caption and Save MP4.';
  }
}
$('mp4NativeShare').onclick=sharePreparedVideo;

async function finishScene(save){
  if(recordingWebm||sequenceRun)return;
  const button=$(save?'saveVideo':'publishVideo'),label=button.textContent;
  button.textContent='Preparing video…';
  try{await exportScene(null,mp4Mime?'MP4':'WebM',save);}
  finally{button.textContent=label;}
}
$('saveVideo').onclick=()=>finishScene(true);
$('publishVideo').onclick=()=>finishScene(false);
$('publishVideo').disabled=!mp4Mime;$('publishSequence').hidden=!mp4Mime;
if(!mp4Mime)$('publishVideo').title='Sharing a scene requires an MP4-capable browser.';
$('publishSequence').onclick=()=>{if(mp4Mime){$('sequenceFormat').value='MP4';return runSequence(true);}};
