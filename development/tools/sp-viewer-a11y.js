/* Classic EPUB script: no imports, storage, AI or network requests. */
(function(){
  'use strict';
  var canvas=document.getElementById('renderCanvas');if(!canvas)return;
  var lang='en';var originalView=window.setView;
  var strings={en:{language:'Language',keys:'Focus the model with Tab. Arrow keys rotate; + / − zoom; 1–4 change view; R resets; A shows the bond angle; C (compare) and S (symmetry planes) where available; F toggles full screen; P saves a PNG image of the model — may not work inside readers that block downloads (e.g. the eBook Reader). Escape closes help or shows/hides the control panel. Tab leaves the model. Model shortcuts only work while the model has focus and can be switched off below. Screen-reader users: the model is an application region; if arrows are not passed through, switch to focus/forms mode (NVDA: Insert+Space; JAWS: Enter).',shortcuts:'Enable model keyboard shortcuts',pause:'Pause motion',description:'Full text description and diagrams',paused:'Motion paused.',running:'Motion enabled; automatic rotation is off until you select it.',view:'View changed.',rotate:'Rotate model with arrows; plus or minus zooms',roledesc:'3D model',controls:'Accessible model controls'},el:{language:'Γλώσσα',keys:'Με Tab εστιάστε στον καμβά. Τα βέλη περιστρέφουν, + και − αλλάζουν τη μεγέθυνση, 1–4 αλλάζουν όψη και R επαναφέρει την κάμερα. A: γωνία δεσμού· C (σύγκριση) και S (επίπεδα συμμετρίας) όπου υπάρχουν· F: πλήρης οθόνη· P: αποθήκευση εικόνας PNG — μπορεί να μην λειτουργεί μέσα σε αναγνώστες που μπλοκάρουν τις λήψεις (π.χ. στον eBook Reader). Το Escape κλείνει τη βοήθεια ή εμφανίζει/κρύβει τον πίνακα χειριστηρίων. Το Tab βγαίνει από τον καμβά. Με αναγνώστη οθόνης, αν τα βέλη δεν φτάνουν στο μοντέλο, περάστε σε λειτουργία εστίασης (NVDA: Insert+Space· JAWS: Enter).',shortcuts:'Ενεργοποίηση συντομεύσεων του μοντέλου',pause:'Παύση κίνησης',description:'Πλήρης περιγραφή κειμένου και σχήματα',paused:'Η κίνηση τέθηκε σε παύση.',running:'Η κίνηση επιτρέπεται. Η αυτόματη περιστροφή παραμένει ανενεργή μέχρι να την επιλέξετε.',view:'Η όψη άλλαξε.',rotate:'Περιστροφή με βέλη, μεγέθυνση με συν ή πλην',roledesc:'τρισδιάστατο μοντέλο',controls:'Προσβάσιμα χειριστήρια μοντέλου'}};
  function t(id){return strings[lang][id];}
  var mq=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  window.eduMotionPaused=!!(mq&&mq.matches)||document.documentElement.dataset.reducedMotion==='true';
  window.eduShortcutsEnabled=true;
  var status=document.getElementById('viewer-status');var pause=document.getElementById('pause-motion');
  function announce(text){status.textContent=text;}
  // speak=false is used during start-up: nothing is announced without a user action.
  function motion(value,speak){window.eduMotionPaused=value;pause.setAttribute('aria-pressed',String(value));document.documentElement.classList.toggle('edu-reduced-motion',value);if(value)window.autoRotating=false;if(speak!==false)announce(t(value?'paused':'running'));sync();}
  var pausedGroups=[];
  function sync(){var s=window.scene;if(!s)return;s.animationsEnabled=!window.eduMotionPaused;if(window.eduMotionPaused){window.autoRotating=false;(s.animationGroups||[]).forEach(function(g){if(g.isPlaying){g.pause();if(pausedGroups.indexOf(g)<0)pausedGroups.push(g);}});}else{pausedGroups.forEach(function(g){g.play();});pausedGroups=[];}var rotate=document.getElementById('btn-rotate');if(rotate)rotate.setAttribute('aria-pressed',String(!!window.autoRotating));}
  window.eduSyncMotion=sync;
  pause.addEventListener('click',function(){motion(!window.eduMotionPaused);});
  if(mq&&mq.addEventListener)mq.addEventListener('change',function(e){motion(e.matches);});
  new MutationObserver(function(){if(document.documentElement.dataset.reducedMotion==='true')motion(true);}).observe(document.documentElement,{attributes:true,attributeFilter:['data-reduced-motion']});
  document.getElementById('viewer-shortcuts').addEventListener('change',function(e){window.eduShortcutsEnabled=e.target.checked;});
  // Babylon's default canvas arrows are replaced so rotations and opt-out agree.
  canvas.addEventListener('keydown',function(e){
    if(document.activeElement !== canvas || !window.eduShortcutsEnabled || e.altKey || e.ctrlKey || e.metaKey)return;
    var cam=window.cam;if(!cam)return;
    var acted=true;
    if(e.key==='ArrowLeft')cam.alpha-=0.1;
    else if(e.key==='ArrowRight')cam.alpha+=0.1;
    else if(e.key==='ArrowUp')cam.beta=Math.max(0.01,cam.beta-0.1);
    else if(e.key==='ArrowDown')cam.beta=Math.min(Math.PI-0.01,cam.beta+0.1);
    else acted=false;
    if(acted){e.preventDefault();e.stopImmediatePropagation();announce(t('view'));}
  },true);
  // Clearing camera arrow bindings also prevents movement after opt-out.
  function clearCameraKeys(){if(!window.cam)return false;window.cam.keysUp=[];window.cam.keysDown=[];window.cam.keysLeft=[];window.cam.keysRight=[];return true;}
  if(!clearCameraKeys()){var cameraTimer=setInterval(function(){if(clearCameraKeys())clearInterval(cameraTimer);},100);}
  window.setView=function(view){
    if(window.eduMotionPaused&&window.cam){var v={front:[0,Math.PI*0.499],side:[Math.PI*0.5,Math.PI*0.499],top:[0,0.01],iso:[Math.PI*0.25,Math.PI*0.35]}[view];if(v){window.cam.alpha=v[0];window.cam.beta=v[1];}}
    else if(originalView)originalView(view);
    announce(t('view'));
  };
  // Orbital-group and symmetry rows are role=checkbox (set at build time);
  // Space and Enter activate them once, through the row's existing click handler.
  Array.prototype.forEach.call(document.querySelectorAll('[data-edu-toggle]'),function(row){
    row.addEventListener('keydown',function(e){if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.key===' '||e.key==='Enter'||e.key==='Spacebar'){e.preventDefault();row.click();}});
  });
  // Legacy toggles retain their behavior and expose their state to AT.
  ['toggleAngle','toggleCompare','toggleHighContrast','toggleLargeText','toggleAutoRotate','toggleGroup','toggleSym','setAllSym','showAll','hideAll','togglePanel'].forEach(function(name){var fn=window[name];if(typeof fn!=='function')return;window[name]=function(){if(name==='toggleAutoRotate'&&window.eduMotionPaused){announce(t('paused'));return;}var result=fn.apply(this,arguments);refresh();return result;};});
  function refresh(){
    document.querySelectorAll('button').forEach(function(b){var text=b.textContent.toLowerCase();if(b.dataset.toggleControl==='true'||/rotate|contrast|large|angle|compare/.test(text)||b.classList.contains('bg-swatch')){b.dataset.toggleControl='true';b.setAttribute('aria-pressed',String(b.classList.contains('active')));}});
    document.querySelectorAll('[role=checkbox]').forEach(function(b){var switchEl=b.querySelector('.grp-switch,.sym-switch');if(switchEl)b.setAttribute('aria-checked',String(switchEl.classList.contains('on')));});
    var panel=document.getElementById('panel'),panelToggle=document.getElementById('panel-toggle');if(panel&&panelToggle)panelToggle.setAttribute('aria-expanded',String(!panel.classList.contains('collapsed')));
  }
  document.addEventListener('click',refresh);
  // Translate existing control labels while preserving icons and event listeners.
  var labels={'Reset view':'Επαναφορά όψης','Reset':'Επαναφορά','Zoom in':'Μεγέθυνση','Zoom out':'Σμίκρυνση','Front':'Μπροστά','Side':'Πλάγια','Top':'Από πάνω','Iso':'Ισομετρική','Show all':'Εμφάνιση όλων','Hide all':'Απόκρυψη όλων','Auto-rotate':'Αυτόματη περιστροφή','High contrast':'Υψηλή αντίθεση','Large text':'Μεγάλο κείμενο','Brightness':'Φωτεινότητα','Background':'Φόντο','Dark navy':'Σκούρο μπλε','Deep black':'Βαθύ μαύρο','Slate':'Γκρι μπλε','Purple':'Μοβ','Midnight blue':'Μπλε μεσονυκτίου','White':'Λευκό','Light blue':'Ανοιχτό μπλε','Pure dark':'Σκούρο','Close':'Κλείσιμο','Controls':'Χειριστήρια','Accessibility':'Προσβασιμότητα'};
  Object.assign(labels,{'Open 3D full screen':'Άνοιγμα 3D σε πλήρη οθόνη','Rotate':'Περιστροφή','Compare':'Σύγκριση','Contrast':'Αντίθεση','Text':'Μεγάλο κείμενο','Show All':'Εμφάνιση όλων','Hide All':'Απόκρυψη όλων','Opacity':'Αδιαφάνεια','Full screen':'Πλήρης οθόνη','Save image':'Αποθήκευση εικόνας','Book controls':'Χειριστήρια βιβλίου','Background colour':'Χρώμα φόντου','Toggle control panel':'Εμφάνιση/απόκρυψη χειριστηρίων'});
  document.querySelectorAll('button').forEach(function(b){b.type='button';if(!b.getAttribute('aria-label')){var name={'☰':'Controls','×':'Close','+':'Zoom in','−':'Zoom out','F':'Full screen','P':'Save image'}[b.textContent.trim()];if(name)b.setAttribute('aria-label',name);}});
  var translations=[];var walker=document.createTreeWalker(document.body,4);var node;
  while((node=walker.nextNode())){if(node.parentElement.closest('script,style,#viewer-accessibility'))continue;var clean=node.textContent.trim();for(var key in labels)if(clean===key||clean.endsWith(' '+key)){translations.push([node,node.textContent,node.textContent.replace(key,labels[key])]);break;}}
  document.querySelectorAll('[aria-label],[title]').forEach(function(el){['aria-label','title'].forEach(function(attr){var value=el.getAttribute(attr);if(labels[value])translations.push([el,attr,value,labels[value]]);});});
  function language(value,speak){lang=value==='el'?'el':'en';document.documentElement.lang=lang;document.querySelectorAll('[data-v-i18n]').forEach(function(el){el.textContent=t(el.dataset.vI18n);});translations.forEach(function(item){if(item.length===3)item[0].textContent=item[lang==='el'?2:1];else item[0].setAttribute(item[1],item[lang==='el'?3:2]);});canvas.setAttribute('aria-label',t('rotate'));canvas.setAttribute('aria-roledescription',t('roledesc'));document.getElementById('viewer-accessibility').setAttribute('aria-label',t('controls'));if(speak!==false)announce(t(window.eduMotionPaused?'paused':'running'));}
  document.getElementById('viewer-language').addEventListener('change',function(e){language(e.target.value);});
  motion(window.eduMotionPaused,false);language('en',false);refresh();
})();
