// Served only in a fresh test profile by workspace.py.
const log=[], frame=document.querySelector('#frame');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const check=(x,msg)=>{if(!x)throw Error(msg);log.push(msg)}
const openPage=url=>new Promise(r=>{frame.onload=r;frame.src=url});
const $=sel=>frame.contentDocument.querySelector(sel);
const all=sel=>[...frame.contentDocument.querySelectorAll(sel)];
const go=key=>$('[data-module="'+key+'"]').click();
const closeDialog=()=>$('dialog').close();
const saved='raccoon-ir-autosave';
async function checkArtex(app, offline=false) {
 await app.studio.library();
 const input=$('dialog input');
 for (const term of ['ARTEX','NemesIIS','CVE-2026-142748']) {
  input.value=term;input.dispatchEvent(new Event('input'));
  check(all('.cards button').length===1 && $('.cards button').textContent.includes('ARTEX'),term);
 }
 $('.cards button').click();
 check(app.project.name.includes('ARTEX') && app.activeTab==='impact',offline?'offline ARTEX':'online ARTEX');
 if (offline) return;
 const iv=app.impactView;
 const model=app.project.model;
 const root=model.processes[iv.selectedRootProcessId];
 check($('#view-toolbar select').value===root.id,'selected ARTEX diagram');
 check(root.subProcessIds.length===8,'response phases');
 const steps=root.subProcessIds.flatMap(id=>model.processes[id].subProcessIds);
 check(steps.length>=30 && steps.every(id=>{
  const task=model.processes[id];
  return task.notes && task.associatedRoleIds.every(r=>model.roles[r]) && task.associatedRoleIds.length &&
    task.resultArtifactInStateIds.length && task.artifactInStateUsedIds.length;
 }),'task ownership and evidence');
 go('run');
 check($('.flow section:last-child').textContent.includes('ARTEX'),'ARTEX triage');
 check(!!$('.flow details a[href^="https://www.microsoft.com/"]'),'incident guidance');
 all('.flow section:first-child button').at(-1).click();
 all('.flow section:nth-child(2) button').at(-1).click();
 check($('.flow section:last-child').textContent.includes('Closure report'),'closure handoff');
 closeDialog();
 go('mitre');
 const codes=all('#mitre-content a').map(a=>a.textContent);
 check(['T1190','T1505.003','T1552.001','D3-CRO','D3-ST','D3-SU'].every(id=>codes.includes(id)),'ARTEX mappings');
 go('symbiosis');
 check($('#symbiosis-content').textContent.includes('containment'),'measurement goals');
 go('metrics');
 check($('#metrics-content').textContent.includes('IIS'),'IIS dependencies');
 go('impact');
 await wait(60);
 const pages=$('#impact-pages');
 const seen=new Set();
 for(let i=0;i<steps.length;i++){
  for(const id of Object.keys(iv._actNodes)) seen.add(id);
  if(pages.lastElementChild.disabled) break;
  pages.lastElementChild.click();
 }
 check(!pages.hidden && steps.every(id=>seen.has(id)),'all ARTEX activities reachable');
 pages.firstElementChild.click();
 check(!iv._actNodes[steps.at(-1)],'previous activities');
 iv.setSimMode('step');
 for(const id of iv._stepQueue){
  iv.stepNext();
  if(!iv._actNodes[id]) throw Error('Step out of view '+id);
 }
 const last=steps.at(-1);
 check(iv._stepQueue.at(-1)===last && !!iv._actNodes[last],'final activity visible');
 check(Object.keys(iv._simOverrides).length>=6,'simulated recovery');
 frame.contentWindow.dispatchEvent(new Event('beforeprint'));
 check($('#print-pb-container').textContent.includes('Closure report [approved]'),'printable evidence');
 check(steps.every(id=>$('#print-impact-container [data-act-id="'+id+'"]')),'printable impact pages');
 check(!!iv._actNodes[last],'restore page after printing');
 iv.jumpToStep(0);
 check(!!iv._actNodes[root.subProcessIds[0]],'return to triage');
 iv.setSimMode('step');
}
async function test(){
 await openPage('/');
 const win=frame.contentWindow;
 let app=win.app;
 check($('.welcome')?.clientWidth>0 && !localStorage.getItem(saved),'empty first start');
 await app.studio.library();
 const librarySize=all('.cards button').length;
 check(librarySize===(await (await fetch('/examples/manifest.json')).json()).length,'online library');
 $('dialog input').value='T1566';$('dialog input').dispatchEvent(new Event('input'));
 check(all('.cards button').length===2 && all('.cards button').every(b=>b.textContent.includes('T1566')),'search');
 $('.cards button').click();
 check(app.activeTab==='impact' && app.project.name.includes('Phishing'),'example');
 for(const tab of ['dm','pb','metrics','symbiosis','mitre','impact']){
  go(tab);await wait(30);
  check($('.view-panel.active').id===tab+'-view' && $('.tab.active').dataset.tab===tab,tab);
 }
 app.impactView.setSimMode('step');app.impactView.stepNext();
 check(app.impactView._stepIndex===0,'simulation');
 go('snapshots');$('dialog .primary').click();$('#modal-ok').click();
 go('snapshots');check(app.project.snapshots.length===1 && !!$('dialog select'),'snapshot');
 check($('dialog section').textContent.includes('→'),'snapshot comparison '+$('dialog section').textContent);
 closeDialog();
 go('focus');check($('#model-explorer').clientWidth===0,'focus mode');go('focus');
 go('run');$('.flow section:last-child button').click();
 check($('.checked') && $('progress').value===1,'practice');
 const change=(label,index)=>{
  const field=$('[aria-label="'+label+'"]');
  field.selectedIndex=index;field.dispatchEvent(new Event('change'));
 };
 change('Tracking mode',1);
 check($('progress').value===0,'practice isolated');
 change('Activity status',2);
 check($('progress').value===1 && app.isDirty,'tracked status');
 closeDialog();
 $('#btn-undo').click();go('run');change('Tracking mode',1);
 check($('progress').value===0,'undo status');closeDialog();
 $('#btn-redo').click();go('run');change('Tracking mode',1);
 check($('progress').value===1,'redo status');closeDialog();
 win.document.dispatchEvent(new win.KeyboardEvent('keydown',{key:'k',ctrlKey:true,bubbles:true}));
 check($('dialog.command[open]'),'commands');closeDialog();
 go('dm');app.dmEditor.view.zoom=1.23;app._markDirty();await wait(1800);
 check(JSON.parse(localStorage.getItem(saved)).name===app.project.name,'autosave');
 await openPage('/?reload');
 app=frame.contentWindow.app;
 check(app.project.name.includes('Phishing') && app.dmEditor.zoom===1.23,'restore and zoom');
 go('run');change('Tracking mode',1);
 check($('progress').value===1,'saved activity');closeDialog();
 app.isDirty=true;frame.contentWindow.confirm=()=>false;
 await app.studio.library();all('.cards button')[1].click();
 check(app.project.name.includes('Phishing'),'cancel replace');closeDialog();
 app.isDirty=false;
 $('#btn-new').click();check($('.welcome').clientWidth>0,'new project');
 $('.welcome button:last-child').click();$('#modal-ok').click();
 check($('.welcome').hidden,'create model');
 $('#btn-undo').click();check(!$('.welcome').hidden,'undo');
 $('#btn-redo').click();check($('.welcome').hidden,'redo');
 app.isDirty=false;frame.width='390';await wait(90);
 go('pb');check($('#canvas-area').clientWidth>=370 && $('#canvas-area').clientHeight>=200,'mobile canvas');
 go('run');check($('dialog').scrollWidth<=$('dialog').clientWidth,'mobile dialog');closeDialog();
 for(let i=0;i<librarySize;i++){
  await app.studio.library();all('.cards button')[i].click();
  go('guide');check(!!$('.flow h2'),'scenario '+i);closeDialog()
 }
 frame.width='1480';await wait(90);
 await checkArtex(app);
 const autosaveBeforePreview=localStorage.getItem(saved);
 await openPage('/mockups/index.html');await wait(600);
 check(frame.contentWindow.app.activeTab==='impact' && frame.contentWindow.app.project.name.includes('Phishing'),'preview');
 await checkArtex(frame.contentWindow.app,true);
 check(localStorage.getItem(saved)===autosaveBeforePreview,'preview storage isolation');
}
test().catch(e=>log.push('FAIL '+e.message+' '+e.stack)).finally(()=>fetch('/report',{method:'POST',body:log.join(', ')}))
