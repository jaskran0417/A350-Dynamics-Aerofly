// Verify user-provided original checklist or a complete previously published mod.
// No original or merged checklist is fetched from the website.
import {readChecklist,sha256} from './checklist.mjs?rev=20270101-v121-release';
import {readDirectory,extract} from './archive.mjs?rev=20270101-v121-release';
import {sha256File} from './sha256-file.mjs?rev=20270101-v121-webcrypto';

const TARGET='dlc_aircraft_a350_1000/aircraft/a350_1000/checklist.tmc';
const MAX_PREVIOUS_TME=64*1024*1024;

async function verifyPreviousTme(file,previous,checklist) {
  const metadata=previous.upgradeSource;
  if(!metadata||!Array.isArray(metadata.entries))throw Error('No verified upgrade source is available for this previous release.');
  if(file.size>MAX_PREVIOUS_TME)throw Error('The previous release TME exceeds the supported update size.');
  const dir=await readDirectory(file);
  const expected=new Map(metadata.entries.map(x=>[x.path,x]));
  if(dir.entries.size!==expected.size+1||!dir.entries.has(TARGET))throw Error('The earlier TME has unexpected archive entries. Use an unmodified official A350 Dynamics TME.');
  if(checklist.bytes.length!==metadata.checklistBytes||checklist.sha!==metadata.checklistSha256)throw Error('The previous TME checklist does not match the published release.');
  for(const [path,entry] of dir.entries){
    if(path===TARGET)continue;
    const trusted=expected.get(path);
    if(!trusted||trusted.bytes!==entry.uncompressed)throw Error('The selected TME is not a matching published A350 Dynamics release.');
    if(path.endsWith('/')){
      if(entry.uncompressed!==0||entry.compressed>64||![0,8].includes(entry.method))throw Error('Invalid directory entry in the earlier TME.');
    }else{
      const bytes=await extract(file,dir,path,trusted.bytes);
      if(await sha256(bytes)!==trusted.sha256)throw Error('A previous-version system file was modified: '+path.split('/').pop());
    }
  }
  return true;
}
// Extracted files must match both separately published source fingerprints.
export async function inspectOriginalTmc(file,manifest) {
  if(manifest.schemaVersion!==2||manifest.sourceMode!=='original-dlc-or-tmcs')throw Error('This release requires the complete original A350 DLC.');
  if(!(file instanceof Blob))throw Error('Select an original checklist.tmc or copilot.tmc.');
  const candidates=[
    {kind:'checklist',bytes:manifest.originalBytes,sha:manifest.originalSha256},
    {kind:'copilot',bytes:manifest.copilot.originalBytes,sha:manifest.copilot.originalSha256}
  ].filter(x=>file.size===x.bytes);
  if(!candidates.length)throw Error('The selected TMC does not match either original file for this release.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const sha=await sha256(bytes);
  const match=candidates.find(x=>x.sha===sha);
  if(!match)throw Error('The selected TMC checksum does not match the supported original file.');
  return {kind:match.kind,bytes,sha};
}
export function combineOriginalTmcs(parts,manifest) {
  if(manifest.schemaVersion!==2||manifest.sourceMode!=='original-dlc-or-tmcs')throw Error('Extracted source files are not supported for this release.');
  const c=parts.checklist,p=parts.copilot;
  if(!c||!p||c.kind!=='checklist'||p.kind!=='copilot'||c.bytes.length!==manifest.originalBytes||c.sha!==manifest.originalSha256||
     p.bytes.length!==manifest.copilot.originalBytes||p.sha!==manifest.copilot.originalSha256)throw Error('Both matching original TMC files are required.');
  return {type:'original',sourceMode:'tmcs',bytes:c.bytes,sha:c.sha,copilot:p.bytes,copilotSha:p.sha,version:null,name:'checklist.tmc + copilot.tmc'};
}
export async function inspectInput(file,manifest,catalog,onProgress) {
  if(manifest.schemaVersion===2){
    if(!(file instanceof Blob)||file.size!==manifest.originalDlcBytes){
      if(/\.tmc$/i.test(file?.name||''))throw Error('Select both matching original TMC files (checklist.tmc and copilot.tmc), or the complete original A350 DLC.');
      if(/A350.*ADV|A350.*Dynamics/i.test(file?.name||''))throw Error('Previous A350 Dynamics packages are not supported as source files for this release. Select your original DLC or both original TMC files.');
      throw Error('Select the supported original purchased A350 DLC or both matching original TMC files.');
    }
    if(await sha256File(file,onProgress)!==manifest.originalDlcSha256)throw Error('The original DLC SHA-256 does not match the supported revision. Select the supported untouched purchased A350 DLC. If Aerofly has updated beyond the supported revision, wait for a compatible mod update.');
    const dir=await readDirectory(file);
    const bytes=await extract(file,dir,manifest.targetPath,manifest.originalBytes);
    const copilot=await extract(file,dir,manifest.copilot.targetPath,manifest.copilot.originalBytes);
    const sha=await sha256(bytes),copilotSha=await sha256(copilot);
    if(sha!==manifest.originalSha256||copilotSha!==manifest.copilot.originalSha256)throw Error('Original DLC TMC verification failed.');
    return {type:'original',sourceMode:'dlc',bytes,sha,copilot,copilotSha,version:null,name:file.name||'Original A350 DLC'};
  }
  const c=await readChecklist(file);
  if(c.bytes.length===manifest.originalBytes&&c.sha===manifest.originalSha256){
    return {type:'original',bytes:c.bytes,sha:c.sha,version:null,name:file.name||'Original A350 checklist'};
  }
  // Earlier combined checklist by itself is not accepted: validate the full
  // published TME to prevent misidentifying unrelated or modified checklists.
  if(!/\.(?:tme|zip)$/i.test(file.name||''))throw Error('Use an original stock checklist, original A350 DLC, or a complete earlier A350 Dynamics .tme file.');
  const previous=catalog.releases.filter(r=>r.approved===true&&r.upgradeSource&&r.upgradeSource.checklistSha256===c.sha&&r.upgradeSource.checklistBytes===c.bytes.length);
  if(!previous.length)throw Error('The checklist does not match the supported original DLC or a verified previous A350 Dynamics release.');
  let found=null;
  for(const release of previous){
    try{
      await verifyPreviousTme(file,release,c);
      found=release;
      break;
    }catch(e){
      // When the checklist hash is shared across multiple approved releases,
      // try each exact core fingerprint before rejecting the input.
    }
  }
  if(!found)throw Error('The earlier A350 Dynamics TME failed system-file verification. Select an unmodified public release TME.');
  if(found.version===catalog.latest)throw Error('This TME is already the latest public release ('+catalog.latest+'). No update is required.');
  return {type:'previous',version:found.version,bytes:c.bytes,sha:c.sha,name:file.name||'Previous A350 Dynamics TME'};
}
