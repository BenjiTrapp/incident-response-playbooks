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
async function test(){
 await openPage('/');
 const win=frame.contentWindow;
 let app=win.app;
 check($('.welcome')?.clientWidth>0 && !localStorage.getItem(saved),'empty first start');
 await app.studio.library();
 check(all('.cards button').length===14,'online library');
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
 for(let i=0;i<14;i++){
  await app.studio.library();all('.cards button')[i].click();
  go('guide');check(!!$('.flow h2'),'scenario '+i);closeDialog()
 }
 const autosaveBeforePreview=localStorage.getItem(saved);
 await openPage('/mockups/index.html');await wait(600);
 check(frame.contentWindow.app.activeTab==='impact' && frame.contentWindow.app.project.name.includes('Phishing'),'preview');
 check(localStorage.getItem(saved)===autosaveBeforePreview,'preview storage isolation');
}
test().catch(e=>log.push('FAIL '+e.message+' '+e.stack)).finally(()=>fetch('/report',{method:'POST',body:log.join(', ')}))
