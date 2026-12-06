// GENERATED COPY — edit app/shared/ and run npm run sync-shared
import { applySettings, loadSettings } from './a11y-settings.js';
import { openDialog } from './dialog.js';
import { t } from './i18n.js';
import { field, selectField } from './provider-wizard.js';
export function settingsPanel({ onChange = () => {} } = {}) {
  let settings = loadSettings(); const root = document.createElement('div');
  const update=(value,persist=true,render=true)=>{settings=applySettings(value,document.documentElement,persist);onChange(settings,{persist,render,capture:render,syncShared:false});};
  const theme = selectField(root,t('theme'),[['default',t('defaultTheme')],['contrast',t('contrast')],['dark',t('dark')]],settings.theme);
  theme.addEventListener('change',()=>update({...settings,theme:theme.value}));
  for (const id of ['dyslexia','reduceMotion']) {
    const input=field(root,t(id),{type:'checkbox',checked:settings[id]});
    input.addEventListener('change',()=>update({...settings,[id]:input.checked}));
  }
  for (const [id,min,max,step] of [['size',100,200,10],['lineHeight',1.4,2.5,0.05],['letterSpacing',0,0.2,0.01],['wordSpacing',0,0.5,0.05]]) {
    const input=field(root,t(id),{type:'number',value:settings[id],min,max,step});
    input.addEventListener('change',()=>{update({...settings,[id]:input.value});input.value=settings[id];});
  }
  const original=field(root,t('paragraphSpacingOriginal'),{type:'checkbox',checked:settings.paragraphSpacing===null});
  const spacing=field(root,t('paragraphSpacing'),{type:'range',value:settings.paragraphSpacing??1,min:0,max:3,step:0.1,'data-setting':'paragraphSpacing'});
  const output=document.createElement('output');spacing.after(output);
  const describe=()=>{const text=settings.paragraphSpacing===null?t('paragraphSpacingOriginal'):t('spacingValue',{n:settings.paragraphSpacing.toFixed(1)});spacing.setAttribute('aria-valuetext',text);output.textContent=text;original.checked=settings.paragraphSpacing===null;};
  describe();
  original.addEventListener('change',()=>{update({...settings,paragraphSpacing:original.checked?null:spacing.value});describe();});
  spacing.addEventListener('input',()=>{update({...settings,paragraphSpacing:spacing.value},false);spacing.value=settings.paragraphSpacing;describe();});
  spacing.addEventListener('change',()=>{update({...settings,paragraphSpacing:spacing.value},true,false);describe();});
  return openDialog({title:t('settings'),content:root,accept:t('close')});
}
