// Latest-release-only browser builder; source requirements come from the release manifest.
import {getReleaseCatalog,readManifest} from './releases.mjs?rev=20270101-source-options';
import {readPatch,reconstruct,sha256,prettyBytes} from './scripts/checklist.mjs?rev=20270101-v121-release';
import {inspectInput,inspectOriginalTmc,combineOriginalTmcs} from './scripts/update-source.mjs?rev=20270101-source-options';
import {assembleMod} from './scripts/archive.mjs?rev=20270101-v121-release';

const $=id=>document.getElementById(id);
const s={manifest:null,catalog:null,source:null,selectedFile:null,parts:{},busy:false,operation:null,result:null};
const supportsTmcs=()=>s.manifest?.sourceMode==='original-dlc-or-tmcs';
const sourcePrompt=()=>supportsTmcs()?'Choose your original A350 DLC or both original TMC files. Files are verified locally and stay on your device.':'Choose your latest original purchased A350 DLC.';
const missingPart=()=>s.parts.checklist?'copilot.tmc':'checklist.tmc';
let toastTimer=null;
function dismissToast(){
  if(toastTimer!==null){clearTimeout(toastTimer);toastTimer=null;}
  $('builder-toast').hidden=true;
}
function showToast(kind,title,message){
  dismissToast();
  const box=$('builder-toast');
  box.dataset.state=kind;
  $('builder-toast-icon').textContent=kind==='error'?'!':kind==='info'?'i':'✓';
  $('builder-toast-title').textContent=title;
  $('builder-toast-message').textContent=message;
  box.hidden=false;
  toastTimer=setTimeout(()=>{box.hidden=true;toastTimer=null;},4800);
}
function picker(state,file,source){
  const target=$('drop-zone');
  target.dataset.state=state;
  const title=$('picker-title'),name=$('picker-file'),hint=$('source-label'),change=$('picker-change'),icon=$('picker-state-icon');
  name.hidden=!(file&&file.name);
  name.textContent=file?.name||'';
  change.hidden=state==='idle'||state==='checking'||state==='building';
  change.textContent=state==='rejected'?'Tap to choose another file':'Tap to change file';
  if(state==='idle'){
    icon.textContent='+';
    title.textContent=supportsTmcs()?'Choose original DLC or TMC files':s.manifest?.schemaVersion!==1?'Choose your latest original purchased A350 DLC':'Choose original checklist, purchased DLC or previous A350 Dynamics TME';
    hint.textContent=supportsTmcs()?'DLC, or checklist.tmc + copilot.tmc':s.manifest?.schemaVersion!==1?'Select dlc_aircraft_a350_1000.tme · verified locally':'Original files and verified previous public builds are supported';
    target.setAttribute('aria-label','Choose your A350 source files');
  }else if(state==='partial'){
    icon.textContent='+';
    title.textContent='Add '+missingPart();
    hint.textContent='One original TMC verified · select the other file';
    change.textContent='Tap to add the remaining file';
    target.setAttribute('aria-label','Add '+missingPart());
  }else if(state==='checking'){
    icon.textContent='…';
    title.textContent='Checking selected file…';
    hint.textContent='Verifying file contents locally';
    target.setAttribute('aria-label','Verifying '+file.name);
  }else if(state==='verified'){
    icon.textContent='✓';
    title.textContent='File accepted — ready to build';
    hint.textContent=(source?.sourceMode==='tmcs'?'Both original TMC files verified':source?.type==='previous'?'Verified previous A350 Dynamics '+source.version:(s.manifest?.schemaVersion===2?'Verified original A350 DLC':'Verified original A350 source'))+' · '+prettyBytes(file.size);
    target.setAttribute('aria-label','Accepted '+file.name+'. Tap to change file');
  }else if(state==='complete'){
    icon.textContent='✓';
    title.textContent='Complete TME ready';
    hint.textContent='Package verified · download below';
    target.setAttribute('aria-label','Verified source. Tap to choose another file.');
  }else if(state==='building'){
    icon.textContent='…';
    title.textContent='Building complete '+s.manifest.version+' TME…';
    hint.textContent='Source verified · '+prettyBytes(file.size);
    target.setAttribute('aria-label','Building from '+file.name);
  }else if(state==='rejected'){
    icon.textContent='!';
    title.textContent='File not accepted';
    hint.textContent=supportsTmcs()?'Choose the original DLC or both matching TMC files':s.manifest?.schemaVersion===2?'Select the latest original purchased A350 DLC':'Select a supported original or previous A350 Dynamics TME';
    target.setAttribute('aria-label','Rejected '+file.name+'. Tap to choose another file');
  }
}

function visible(id,on){$(id).hidden=!on;}
function error(message){$('error').textContent=message;visible('error',!!message);}
function render(){
  const locked=s.busy||!s.manifest;
  $('drop-zone').disabled=locked;
  $('source-input').disabled=locked;
  const button=$('build-button');
  button.disabled=locked||(!s.source&&!s.result);
  if(s.manifest)button.textContent=s.operation==='build'?'Building complete TME…':s.result?'Download '+s.manifest.finalName:'Build '+s.manifest.finalName;
  $('release-select').disabled=true; // latest release only; older releases are informational
}
function reset(clearFile=true){
  s.source=null;s.selectedFile=null;s.result=null;s.parts={};
  visible('result',false);visible('progress-area',false);
  picker('idle');
  if(clearFile)$('source-input').value='';
  error('');
  inspection(null);
  dismissToast();
}
function inspection(state,file,title,description){
  const panel=$('source-inspection');
  if(!file){panel.hidden=true;return;}
  panel.hidden=false;
  panel.dataset.state=state;
  $('source-inspection-mark').textContent=state==='verified'?'✓':state==='rejected'?'!':'…';
  $('source-inspection-status').textContent=title;
  $('source-inspection-name').textContent=file.name||'Selected file';
  $('source-inspection-size').textContent=prettyBytes(file.size);
  $('source-inspection-detail').textContent=description;
}
function progress(value,message){
  visible('progress-area',true);
  $('progress').value=value;
  $('progress-text').textContent=message;
}
async function asset(m,file,bytes,hash){
  const r=await fetch('releases/'+m.version+'/'+file,{cache:'no-store',credentials:'omit'});
  if(!r.ok)throw Error('Required release files could not be loaded. No installation package was generated. Please try again later.');
  const data=new Uint8Array(await r.arrayBuffer());
  if(data.length!==bytes||await sha256(data)!==hash)throw Error('Required release files could not be verified. No installation package was generated. Please try again later.');
  return data;
}
async function checklistForBuild(m,source){
  if(source.type==='previous'){
    if(source.bytes.length===m.outputBytes&&source.sha===m.outputSha256){
      progress(60,'Reusing the verified combined checklist from '+source.version+'…');
      return source.bytes;
    }
    const upgrade=m.upgradePatches?.[source.version];
    if(!upgrade)throw Error('This release changes the checklist, but no verified upgrade patch exists for '+source.version+'. Use your original A350 checklist instead.');
    progress(40,'Applying the approved checklist upgrade from '+source.version+'…');
    const raw=await asset(m,upgrade.file,upgrade.bytes,upgrade.sha256);
    const patch=await readPatch(new Blob([raw]));
    if(patch.verification.originalSha256!==source.sha||
       patch.verification.originalBytes!==source.bytes.length||
       patch.verification.outputSha256!==m.outputSha256||
       patch.verification.outputBytes!==m.outputBytes)throw Error('Checklist upgrade patch is not compatible with this release.');
    return reconstruct(source.bytes,patch,source.sha);
  }
  progress(40,'Reconstructing original plus custom checklist…');
  const raw=await asset(m,m.patchFile,m.patchBytes,m.patchSha256);
  const patch=await readPatch(new Blob([raw]));
  if(patch.verification.originalSha256!==m.originalSha256||
     patch.verification.originalBytes!==m.originalBytes||
     patch.verification.outputSha256!==m.outputSha256||
     patch.verification.outputBytes!==m.outputBytes)throw Error('Original checklist patch does not match this release.');
  return reconstruct(source.bytes,patch,source.sha);
}
async function selectFiles(files){
  if(!files.length||s.busy||!s.manifest||!s.catalog)return;
  const m=s.manifest, first=files[0];
  const extracted=supportsTmcs()&&(files.length>1||/\.tmc$/i.test(first.name||'')||first.size===m.originalBytes||first.size===m.copilot.originalBytes);
  // Preserve a verified partial selection only while the user is supplying the second TMC.
  const parts=extracted&&files.length===1&&!s.source&&!s.result?{...s.parts}:{};
  s.busy=true;s.operation='check';reset();
  s.selectedFile={name:files.map(f=>f.name||'Selected file').join(' + '),size:files.reduce((n,f)=>n+f.size,0)};
  picker('checking',s.selectedFile);render();
  inspection('checking',s.selectedFile,'Checking selected files…','Verifying locally. No selected files are uploaded.');
  try{
    progress(12,'Verifying your selected source locally…');
    let src;
    if(extracted){
      if(files.length>2)throw Error('Select exactly two original TMC files, or one complete DLC.');
      const seen=new Set();
      for(const file of files){
        const part=await inspectOriginalTmc(file,m);
        if(seen.has(part.kind))throw Error('Select one checklist.tmc and one copilot.tmc.');
        seen.add(part.kind);parts[part.kind]=part;
      }
      s.parts=parts;
      s.selectedFile={name:[parts.checklist?'checklist.tmc':null,parts.copilot?'copilot.tmc':null].filter(Boolean).join(' + '),size:Object.values(parts).reduce((n,x)=>n+x.bytes.length,0)};
      if(!parts.checklist||!parts.copilot){
        picker('partial',s.selectedFile);
        inspection('verified',s.selectedFile,'Original TMC verified','Select '+missingPart()+' from the same supported original DLC to continue.');
        $('builder-message').textContent='Add '+missingPart()+' to continue, or select the complete DLC instead.';
        return;
      }
      src=combineOriginalTmcs(parts,m);
    }else{
      if(files.length!==1)throw Error('Select one complete original DLC.');
      src=await inspectInput(first,m,s.catalog,(done,total)=>progress(12+Math.round(58*done/total),'Verifying the complete original DLC locally… '+Math.round(100*done/total)+'%'));
    }
    s.source=src;
    const description=src.sourceMode==='tmcs'?'Both original TMC files verified. Ready to build.':src.type==='previous'?'Previous A350 Dynamics '+src.version+' TME verified.':m.schemaVersion===2?'Original DLC and both TMC files verified. Ready to build.':'Original checklist verified. Ready to build.';
    inspection('verified',s.selectedFile,'Source verified — ready to build',description);
    picker('verified',s.selectedFile,src);
    showToast('success','Source verified','Ready to build the complete TME.');
    $('builder-message').textContent='Source verified. Build the installation file.';
  }catch(e){
    s.parts={};s.source=null;
    inspection('rejected',s.selectedFile,'Source not accepted','Verification failed. Choose the matching original files.');
    picker('rejected',s.selectedFile);
    error(e.message||'Could not verify selected files.');
    showToast('error','Source not accepted',e.message||'Choose the matching original files.');
    $('builder-message').textContent=sourcePrompt();
  }finally{
    s.busy=false;s.operation=null;
    visible('progress-area',false);
    render();
  }
}
async function build(){
  if(!s.source||s.busy||!s.manifest||s.result)return;
  s.busy=true;s.operation='build';s.result=null;picker('building',s.selectedFile);render();error('');visible('result',false);dismissToast();
  try{
    const m=s.manifest,source=s.source;
    progress(15,'Checking latest release resources…');
    const checklist=await checklistForBuild(m,source);
    if(checklist.length!==m.outputBytes||await sha256(checklist)!==m.outputSha256)throw Error('The combined checklist does not match the latest release.');
    let copilot=null;
    if(m.schemaVersion===2){
      progress(60,'Preparing co-pilot settings…');
      const c=m.copilot,raw=await asset(m,c.patchFile,c.patchBytes,c.patchSha256);
      const patch=await readPatch(new Blob([raw]),c.targetPath);
      const v=patch.verification;
      if(v.originalBytes!==c.originalBytes||v.originalSha256!==c.originalSha256||v.outputBytes!==c.outputBytes||v.outputSha256!==c.outputSha256)throw Error('Co-pilot patch does not match this release.');
      copilot=await reconstruct(source.copilot,patch,source.copilotSha,c.targetPath);
    }
    progress(72,'Loading latest aircraft-system core…');
    const core=await asset(m,m.coreFile,m.coreBytes,m.coreSha256);
    progress(85,'Building one complete optional TME…');
    const blob=await assembleMod(core,checklist,m,copilot);
    s.result=blob;
    progress(100,'Complete package verified — download ready.');
    $('result-source-name').textContent=source.name;
    $('result-output-name').textContent=m.finalName;
    $('result-detail').textContent=prettyBytes(blob.size)+' · Complete optional TME';
    $('output-name').textContent=m.finalName;
    visible('result',true);
    picker('complete',s.selectedFile,source);
    $('builder-message').textContent='Your installation file is ready to download.';
    showToast('success','Complete TME ready',m.finalName+' passed package verification. Tap Download.');
  }catch(e){
    s.result=null;
    visible('result',false);
    picker('verified',s.selectedFile,s.source);
    error(e.message||'Build failed. No output was produced.');
    visible('progress-area',false);
    showToast('error','Build failed',e.message||'No output was generated.');
  }finally{s.busy=false;s.operation=null;render();}
}

$('drop-zone').addEventListener('click',()=>$('source-input').click());
$('source-input').addEventListener('change',e=>{
  const files=Array.from(e.target.files||[]);
  e.target.value='';
  selectFiles(files);
});
for(const type of ['dragenter','dragover','dragleave','drop']){
  $('drop-zone').addEventListener(type,e=>{
    e.preventDefault();
    $('drop-zone').classList.toggle('drag',type==='dragenter'||type==='dragover');
    if(type==='drop')selectFiles(Array.from(e.dataTransfer?.files||[]));
  });
}
$('build-button').addEventListener('click',()=>s.result?download():build());
$('builder-toast-close').addEventListener('click',dismissToast);
picker('idle');
function download(){
  if(!s.result||s.busy||!s.manifest)return;
  const filename=s.manifest.finalName;
  const url=URL.createObjectURL(s.result);
  const a=document.createElement('a');
  a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  reset();$('progress').value=0;render();
  showToast('info','Download requested',filename+' — check your browser downloads.');
  $('builder-message').textContent='Download requested for '+filename+'. The original file selection has been cleared.';
  setTimeout(()=>{
    const guide=$('post-download-guide');
    if(guide){guide.textContent='Download requested for '+filename+'. Once Chrome finishes saving it, follow the installation steps below. Replace the previous optional A350 Dynamics TME; do not keep both versions installed.';guide.hidden=false;}
    const destination='#installation/install';
    if(location.hash===destination)window.dispatchEvent(new HashChangeEvent('hashchange'));
    else location.hash=destination;
  },350);
}
(async()=>{
  try{
    const catalog=await getReleaseCatalog();
    const latest=catalog.releases.find(x=>x.version===catalog.latest);
    if(!latest)throw Error('No approved current release.');
    const manifest=await readManifest(latest.version);
    s.catalog=catalog;s.manifest=manifest;
    const select=$('release-select');
    select.replaceChildren();
    const option=document.createElement('option');
    option.value=manifest.version;option.textContent=latest.displayName||manifest.version;
    select.append(option);select.value=manifest.version;
    $('builder-status').textContent='Latest release ready · '+manifest.version;
    $('output-name').textContent=manifest.finalName;
    $('build-button').textContent='Build '+manifest.finalName;
    $('builder-message').textContent=sourcePrompt();
    picker('idle');
  }catch(e){
    error(e.message||'Release information unavailable.');
    $('builder-message').textContent='Unable to load the latest release. No downloads are enabled.';
  }finally{render();}
})();
