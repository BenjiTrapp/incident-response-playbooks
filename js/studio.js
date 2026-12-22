'use strict';

// The workspace shares the controller's editors, project and undo stack.
const offlineExamplesURL = new URL('offline-examples.js', document.currentScript.src);
function initStudio(app) {
  const $ = sel => document.querySelector(sel);
  const el = (parent, tag, text, cls) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    parent.append(node);
    return node;
  };
  function button(parent, label, action, cls) {
    const b = el(parent, 'button', label, cls);
    b.onclick = action;
    return b;
  }
  const dialog = el(document.body, 'dialog', null, 'studio');
  dialog.setAttribute('aria-labelledby','studio-title');
  function open(title, cls = '') {
    dialog.className = 'studio ' + cls;
    dialog.replaceChildren();
    const row = el(dialog,'div',null,'row');
    el(row,'h1',title).id = 'studio-title';
    button(row,'Close',()=>dialog.close());
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function search(parent, placeholder, update) {
    const input = el(parent,'input');
    input.type = 'search';
    input.placeholder = placeholder;
    input.setAttribute('aria-label',placeholder);
    input.oninput = () => update(input.value.trim().toLowerCase());
    input.focus();
    return input;
  }
  function select(parent, label, items, index, change) {
    const field = el(parent,'select');
    field.setAttribute('aria-label',label);
    items.forEach(item=>el(field,'option',item));
    field.selectedIndex = index;
    field.onchange = () => change(field.selectedIndex);
    return field;
  }

  let catalog;
  async function readJSON(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(path + ' (HTTP ' + response.status + ')');
    return response.json();
  }

  async function readCatalog() {
    // Browsers restrict JSON fetches on file://. Load the bundled copy only there.
    if (window.offlineExamples) return window.offlineExamples;
    if (location.protocol === 'file:') {
      return new Promise((resolve, reject) => {
        const script = el(document.head,'script');
        script.onload = () => resolve(window.offlineExamples);
        script.onerror = () => reject(new Error('Offline examples unavailable.'));
        script.src = offlineExamplesURL;
      });
    }
    const manifest = await readJSON('examples/manifest.json');
    return Promise.all(manifest.map(async item => {
      try {
        return {...item, project: await readJSON('examples/' + item.filename)};
      } catch (error) {
        return {...item, error: error.message};
      }
    }));
  }

  let exampleProject;
  function load(item) {
    if (app.isDirty && !confirm('Replace the current project? Save a copy first to keep edits.')) return;
    const project = Storage.deserialize(JSON.stringify(item.project));
    dialog.close();
    app.project = exampleProject = project;
    app._currentFilename = item.filename.replace(/\.json$/,'');
    app._updateFilenameDisplay();
    app._loadProject();
    app._switchTab('impact');
    app._scheduleAutoSave();
    app.setStatus('Loaded: ' + project.name);
  }

  async function library() {
    open('Playbook library');
    const loading = el(dialog,'p','Loading examples…');
    try {
      catalog ??= await readCatalog();
    } catch (error) {
      loading.textContent = 'Could not load examples. ' + error.message;
      return;
    }
    if (!loading.isConnected || !dialog.open) return;
    loading.remove();
    const row = el(dialog,'div',null,'row');
    search(row,'Search scenarios or ATT&CK IDs',render);
    const count = el(row,'small');
    count.setAttribute('role','status');
    const cards = el(dialog,'div',null,'cards');
    function render(query) {
      cards.replaceChildren();
      for (const item of catalog) {
        const match = item.description.toLowerCase().indexOf(query);
        const related = !item.name.toLowerCase().includes(query);
        if (related && match < 0) continue;
        const card = button(cards,null,()=>load(item));
        el(card,'small',item.filename.match(/t\d+/i)?.[0].toUpperCase()+'  ↗');
        el(card,'b',item.name.split(' (T')[0]);
        if (related) {
          const start = Math.max(0, match - 28);
          const end = match + query.length + 36;
          el(card,'p',(start ? '…' : '') + item.description.slice(start,end) +
            (end < item.description.length ? '…' : ''));
        }
        if (!item.project) {
          el(card,'p',item.error);
          card.disabled = true;
          continue;
        }
        const tasks = Object.values(item.project.model.processes);
        el(card,'p',Registry.rootProcesses(item.project)[0].subProcessIds.length+' phases · '+
          tasks.filter(t=>!t.subProcessIds.length).length+' activities');
      }
      count.textContent = cards.childElementCount + (cards.childElementCount === 1 ? ' scenario' : ' scenarios');
      if (!cards.childElementCount) el(cards,'p','No matches. Try T1566 or Phishing.');
    }
    render('');
  }


  const checks = new WeakMap();
  function guide(run=false, rootIndex=0, phaseIndex=0, step=0) {
    const tracking = run === 'project';
    open(run ? 'Response mode' : 'Guided playbook');
    const project = app.project, model = project.model;
    const roots = Registry.rootProcesses(project);
    if (!roots.length) {
      el(dialog,'p','Create a root process in Playbooks or choose an example.');
      button(dialog,'Open library',library,'primary');
      return;
    }
    if (!checks.has(project)) checks.set(project,new Set());
    const done = checks.get(project);
    const isComplete = task => tracking ? task.status === STATUS_ENUM.COMPLETED : done.has(task.id);
    const children = p => (p.subProcessIds||[]).map(id=>model.processes[id]).filter(Boolean);
    const phases = children(roots[rootIndex]);
    if (!phases.length) phases.push(roots[rootIndex]);
    const phase = phases[phaseIndex];
    const tasks = [];
    const visited = new Set();
    function collect(p) {
      if (visited.has(p.id)) return;
      visited.add(p.id);
      const next = children(p);
      if (next.length) next.forEach(collect);
      else tasks.push(p);
    }
    collect(phase);
    const row = el(dialog,'div',null,'row');
    select(row,'Playbook',roots.map(r=>r.name),rootIndex,i=>guide(run,i));
    if (run) select(row,'Tracking mode',['Practice','Project status'],tracking ? 1 : 0,
      i=>guide(i ? 'project' : true,rootIndex,phaseIndex,step));
    button(row,run?'Guided view':'Practice phase',()=>guide(!run,rootIndex,phaseIndex,step),'primary');
    button(row,'Diagram',()=>{
      dialog.close();
      app._switchTab('pb');
      app._selectRootProcess(roots[rootIndex].id);
    });
    if (tracking) el(dialog,'p','Status changes are saved in this project. No external actions are executed.');
    else if (run) el(dialog,'p','Practice checks reset on reload, undo, redo or project change. Use Impact View for simulation and snapshots.');
    const flow = el(dialog,'div',null,'flow');
    const left = el(flow,'section');
    phases.forEach((p,i)=>button(left,(i+1)+'   '+p.name,()=>guide(run,rootIndex,i),i===phaseIndex?'selected':''));
    const currentPhase = left.children[phaseIndex];
    currentPhase.setAttribute('aria-pressed','true');
    currentPhase.scrollIntoView({block:'nearest',inline:'nearest'});
    const center = el(flow,'section');
    el(center,'small','Phase '+(phaseIndex+1)+' / '+phases.length);
    el(center,'h2',phase.name);
    if (phase.notes && phase.subProcessIds?.length) el(center,'p',phase.notes);
    if (!tasks.length) return;
    const roles = t => (t.associatedRoleIds||[]).map(id=>model.roles[id]?.name).filter(Boolean).join(', ') || 'Unassigned';
    if (run) {
      const completed = tasks.filter(isComplete).length;
      el(center,'p',completed+' of '+tasks.length+' completed');
      const progress = el(center,'progress');
      progress.max = tasks.length;
      progress.value = completed;
      progress.setAttribute('aria-label','Phase progress');
    }
    tasks.forEach((t,i)=>{
      const b = button(center,(run && isComplete(t)?'✓ ': (i+1)+'  ')+t.name,()=>{
        guide(run,rootIndex,phaseIndex,i);
        dialog.querySelector('.flow section:last-child').scrollIntoView({block:'nearest'});
      },i===step?'selected':'');
      b.setAttribute('aria-pressed',String(i===step));
      el(b,'small',roles(t) + (tracking && t.status===STATUS_ENUM.IN_PROGRESS ? ' · In progress' : ''));
    });
    const details = el(flow,'section'), t = tasks[step];
    el(details,'small',t.actionType+' · '+roles(t));
    el(details,'h2',t.name);
    el(details,'p',t.notes);
    for (const [label,ids] of [['Input',t.artifactInStateUsedIds],['Output',t.resultArtifactInStateIds]]) {
      el(details,'small',label);
      const states = Object.values(model.artifactStates).filter(s=>s.instanceIds?.some(id=>ids?.includes(id)));
      el(details,'p',states.map(s=>s.artifactName+' · '+s.name).join(', ')||'None specified');
    }
    if (tracking) {
      const values = [STATUS_ENUM.UNSPECIFIED, STATUS_ENUM.IN_PROGRESS, STATUS_ENUM.COMPLETED];
      el(details,'small','Activity status');
      select(details,'Activity status',['Unspecified','In progress','Completed'],values.indexOf(t.status),i=>{
        app._pushUndo();
        t.status = values[i];
        app.pbEditor.render();
        app._syncImpactView();
        app._showNoSelection();
        app._markDirty();
        guide(run,rootIndex,phaseIndex,step);
        dialog.querySelector('[aria-label="Activity status"]').focus();
      });
    } else if (run) button(details,done.has(t.id)?'Reopen activity':'Mark complete',()=>{
      if (done.has(t.id)) done.delete(t.id); else done.add(t.id);
      guide(true,rootIndex,phaseIndex,step);
      dialog.querySelector('.flow section:last-child button').focus();
    },done.has(t.id)?'checked':'primary');
    const sources = (t.relatedReferenceIds || []).map(id=>model.externalReferences[id])
      .filter(ref=>ref?.name && /^https:\/\//i.test(ref.url));
    if (sources.length) {
      const references = el(details,'details');
      el(references,'summary','Response guidance');
      for (const ref of sources) {
        const link = el(references,'a',ref.name);
        link.href = ref.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
    }
  }

  function snapshots() {
    open('Snapshots');
    const snaps = app.project.snapshots || [];
    const row = el(dialog,'div',null,'row');
    button(row,'Capture snapshot',()=>{dialog.close();app._saveSnapshot()},'primary');
    if (app.project.baseline) button(row,'Restore baseline',()=>{dialog.close();app._resetToBaseline()});
    if (!snaps.length) {
      el(dialog,'p','Save a model or simulation state. Compare saved probabilities and activity statuses here.');
      return;
    }
    el(dialog,'p','Compare a saved snapshot with another snapshot or the current model. Unsaved simulation steps are excluded.');
    const controls = el(dialog,'div',null,'row');
    const labels = snaps.map((s,i)=>(i+1)+' · '+s.label);
    const from = select(controls,'From snapshot',labels,snaps.length-1,compare);
    el(controls,'span','→');
    const to = select(controls,'Compare with',[...labels,'Current model'],snaps.length,compare);
    button(controls,'Apply left snapshot',()=>{
      dialog.close();
      app._applySnapshot(snaps[from.selectedIndex]);
    });
    const results = el(dialog,'section');
    function compare() {
      results.replaceChildren();
      const a = snaps[from.selectedIndex], b = snaps[to.selectedIndex] || app._captureCurrentState();
      const model = app.project.model;
      const names = new Map(Object.values(model.processes).map(t=>[t.id,t.name]));
      for (const dm of Object.values(model.dependencyModels)) {
        for (const p of Object.values(dm.paragons)) names.set(p.id,p.description);
      }
      for (const key of ['activityStatuses','paragonProbabilities']) {
        const x = a[key] || {}, y = b[key] || {};
        for (const id of new Set([...Object.keys(x),...Object.keys(y)])) {
          if (x[id]!==y[id]) el(results,'p',(names.get(id)||id)+'   ·   '+(x[id]??'—')+' → '+(y[id]??'—'));
        }
      }
      if (!results.childElementCount) el(results,'p','No differences in activity status or probability.');
    }
    compare();
  }


  // Fit each diagram once on entry, preserving manual zoom on subsequent visits.
  const fitted = new WeakSet();
  function fitDiagram() {
    const editor = {dm: app.dmEditor, pb: app.pbEditor}[app.activeTab];
    if (app.project !== exampleProject || !editor || editor.svg.clientWidth <= 80 || editor.svg.clientHeight <= 80) return;
    const view = app.activeTab === 'dm' ? editor.view :
      app.project.representation.pbViews[editor.currentProcessId];
    if (view && !fitted.has(view) && Object.keys(view.nodePositions || {}).length) {
      editor.fitView();
      fitted.add(view);
    }
  }
  const observer = new MutationObserver(fitDiagram);
  for (const panel of document.querySelectorAll('.view-panel')) {
    observer.observe(panel,{attributes:true, attributeFilter:['class']});
  }
  const nav = $('#studio-nav');
  const icons = {
    menu:'M3 5h18M3 12h18M3 19h18',
    library:'M4 3v18M9 3v18M14 4l6 16',
    dm:'M9 2h6v6H9zM12 8v5M5 16v-3h14v3M2 16h6v6H2zM16 16h6v6h-6z',
    pb:'M3 3h7v7H3zM14 14h7v7h-7zM10 6h8v8',
    guide:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    impact:'M2 12h5l3-9 4 18 3-9h5',
    metrics:'M3 3v18h18M8 16v-4M13 16V6M18 16V9',
    symbiosis:'M10 6H8a6 6 0 0 0 0 12h2M14 6h2a6 6 0 0 1 0 12h-2M7 12h10',
    mitre:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
    run:'M6 3v18l15-9z',
    snapshots:'M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l4 2',
    focus:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
    search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6'
  };
  function link(id,label,action) {
    const b = action ? button(nav,null,action) : document.querySelector('[data-tab="'+id+'"]');
    nav.append(b);
    b.dataset.module = id;
    b.title = label;
    b.setAttribute('aria-label',label);
    b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>';
    el(b,'span',label);
    return b;
  }
  function resize() {
    window.dispatchEvent(new Event('resize'));
    if (app.activeTab==='impact') app.impactView.render();
  }
  const menu = link('menu','Navigation',()=>{
    menu.setAttribute('aria-expanded',String(!nav.classList.toggle('compact')));
    resize();
  });
  menu.className = 'desktop';
  link('search','Search   Ctrl K',palette);
  el(nav,'small','Workspace');
  link('library','Library',library);
  link('dm','Dependency Models');
  link('pb','Playbooks');
  link('guide','Guided view',()=>guide());
  el(nav,'small','Analysis');
  link('impact','Impact View');
  link('metrics','Metrics');
  link('symbiosis','SYMBIOSIS');
  link('mitre','MITRE View');
  el(nav,'small','Response');
  link('run','Response mode',()=>guide(true));
  link('snapshots','Snapshots',snapshots);
  const focus = link('focus','Toggle panels',()=>{
    focus.setAttribute('aria-pressed',document.body.classList.toggle('focus-mode'));
    resize();
  });
  focus.className = 'desktop';
  if (innerWidth<1250) nav.classList.add('compact');
  menu.setAttribute('aria-expanded',String(!nav.classList.contains('compact')));
  nav.querySelector('.active')?.setAttribute('aria-pressed','true');
  function palette() {
    open('Commands','command');
    const input = search(dialog,'Search modules and actions',render);
    const list = el(dialog,'section');
    function render(q) {
      list.replaceChildren();
      const seen = new Set();
      for (const b of document.querySelectorAll('#studio-nav button,.header-toolbar button,#view-toolbar button')) {
        const name = b.textContent.trim();
        if (b.disabled || b.dataset.module==='search' || !name || seen.has(name) ||
            !name.toLowerCase().includes(q) || (innerWidth<=767 && b.classList.contains('desktop'))) continue;
        seen.add(name);
        button(list,name,()=>{dialog.close();b.click()});
      }
      if (!list.childElementCount) el(list,'p','No matching commands.');
    }
    input.onkeydown = e=>{
      if (e.key==='Enter') {e.preventDefault();list.querySelector('button')?.click()}
    };
    render('');
  }
  document.addEventListener('keydown',e=>{
    if (dialog.open || !$('#modal-overlay').classList.contains('hidden') ||
        (HelpPanel._overlay && !HelpPanel._overlay.classList.contains('hidden'))) return;
    if ((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k') {
      e.preventDefault();
      palette();
    }
  },true);
  dialog.addEventListener('keydown',e=>e.stopPropagation());

  const welcome = el($('#dm-view'),'section',null,'welcome');
  el(welcome,'small','RaccoonIR');
  el(welcome,'h1','Start a response plan');
  el(welcome,'p','Explore a scenario, open a saved project or build a dependency model.');
  button(welcome,'Browse library',library,'primary');
  button(welcome,'Open project',()=>$('#btn-open').click());
  button(welcome,'Create model',()=>app._addDependencyModel());
  function updateLayout(tab) {
    welcome.hidden = !!Object.keys(app.project.model.dependencyModels).length;
    const active = nav.querySelector('[data-tab="'+tab+'"]');
    if (active && innerWidth <= 767) active.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  return {library, updateLayout, load};
}
