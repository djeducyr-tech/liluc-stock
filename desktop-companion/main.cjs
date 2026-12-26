'use strict';
const {app, BrowserWindow, ipcMain, Menu, Tray, nativeImage, powerMonitor, screen, session, shell} = require('electron');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {WEB_URL, isTrusted, AlertState} = require('./state.cjs');

const state = new AlertState();
let office = null, toast = null, tray = null, ready = false, quitting = false, paused = false, locked = false, test = false, showingKey = null;
const toastURL = pathToFileURL(join(__dirname,'toast.html')).href;
const icon = () => nativeImage.createFromPath(join(__dirname, 'icon-192.png'));
const foreground = () => office && !office.isDestroyed() && office.isVisible() && office.isFocused() && !office.isMinimized();
const options = preload => ({preload:join(__dirname,preload),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,webviewTag:false});
app.enableSandbox();
if (!app.requestSingleInstanceLock()) { app.quit(); } else {
  app.on('second-instance', () => showOffice());
  app.whenReady().then(start);
}
app.on('before-quit',()=>{quitting=true;state.clear();});
app.on('activate',()=>showOffice());

function showOffice(){
  if(!office || office.isDestroyed())return;
  if(office.isMinimized())office.restore();
  office.show();office.focus();if(process.platform==='darwin')app.focus({steal:true});
}
function hideToast(){
  if(toast && !toast.isDestroyed() && toast.isVisible())toast.hide();
  showingKey=null;
}
function positionToast(){
  if(!toast||toast.isDestroyed())return;
  const d=screen.getDisplayNearestPoint(screen.getCursorScreenPoint()), area=d.workArea;
  const size=toast.getSize();
  toast.setPosition(Math.round(area.x+area.width-size[0]-12),Math.round(area.y+12),false);
}
function refresh(){
  if(!ready||quitting)return;
  if(locked||paused){test=false;hideToast();return;}
  const alert=state.candidate({focused:foreground(),paused,locked});
  const data=test?{test:true,name:'LiLuc',urgent:false}:alert;
  if(!data){hideToast();return;}
  const key=test?'test':data.key;
  // No message body or account credentials are passed into the native overlay.
  toast.webContents.send('liluc:toast-data',{name:data.name,urgent:data.urgent===true,test:test===true});
  if(!toast.isVisible()||showingKey!==key){positionToast();toast.showInactive();}
  showingKey=key;
}
function trustedFrame(event,win) {
  if(!win||win.isDestroyed()||event.sender!==win.webContents)return false;
  const frame=event.senderFrame,main=win.webContents.mainFrame;
  return !!frame&&!!main&&frame.processId===main.processId&&frame.routingId===main.routingId;
}
function fromOffice(event){return trustedFrame(event,office)&&isTrusted(event.senderFrame.url);}
function fromToast(event){return trustedFrame(event,toast)&&event.senderFrame.url===toastURL;}
function trustedExternal(url){
  try{const u=new URL(url);return u.protocol==='https:'&&['www.google.com','maps.google.com','www.waze.com','maps.apple.com'].includes(u.hostname)&&!u.username&&!u.password&&!u.port;}catch{return false;}
}
function safeOpenExternal(url){if(trustedExternal(url))void shell.openExternal(url);}
function reset(){state.clear();test=false;hideToast();}
function setupMenu(){
  const actions=[
    {label:'Mostrar centro de control',accelerator:'CmdOrCtrl+1',click:showOffice},
    {label:'Actualizar LiLuc',click:()=>{if(office&&!office.isDestroyed()){reset();office.webContents.reloadIgnoringCache();showOffice();}}},
    {label:'Probar aviso azul',click:()=>{if(!locked&&!paused){test=true;refresh();}}},
    {label:paused?'Reanudar avisos':'Pausar avisos',click:()=>{paused=!paused;setupMenu();refresh();}},
    {type:'separator'},{label:'Salir de LiLuc Avisos',role:'quit'}
  ];
  const template=[
    {label:'LiLuc Avisos',submenu:actions},
    {label:'Edición',submenu:[{role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},
    {label:'Ventana',submenu:[{role:'minimize'},{role:'zoom'},...(process.platform==='darwin'?[{role:'front'}]:[])]}
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
  tray?.setContextMenu(Menu.buildFromTemplate(actions));
}
async function start(){
  if(!['darwin','win32'].includes(process.platform)){app.quit();return;}
  app.setName('LiLuc Avisos');
  app.dock?.setIcon(icon());
  if(process.platform==='win32')app.setAppUserModelId('com.liluc.avisos.pruebas');
  tray=new Tray(icon().resize({width:process.platform==='darwin'?18:24,height:process.platform==='darwin'?18:24}));
  tray.setToolTip('LiLuc Avisos · Pruebas');
  tray.on('double-click',showOffice);
  const partition='persist:liluc-desktop-pruebas';
  // This companion is for administration and chat, not camera, microphone, or location.
  const s=session.fromPartition(partition);
  const notificationOrigin = new URL(WEB_URL).origin;
  const allowNotification = (wc, permission, origin) => permission === 'notifications' && !!office && !office.isDestroyed() && wc === office.webContents && isTrusted(wc.getURL()) && origin === notificationOrigin;
  s.setPermissionRequestHandler((wc,permission,answer,details)=>{
    let origin = ''; try { if (details?.isMainFrame === true && isTrusted(details.requestingUrl)) origin = new URL(details.requestingUrl).origin; } catch {}
    answer(allowNotification(wc,permission,origin));
  });
  s.setPermissionCheckHandler((wc,permission,origin,details)=>allowNotification(wc,permission,origin) && details?.isMainFrame !== false);
  office=new BrowserWindow({title:'LiLuc · Centro de control',width:1220,height:840,minWidth:750,minHeight:520,show:false,icon:icon(),backgroundColor:'#10151b',
    webPreferences:{...options('preload-web.cjs'),partition,backgroundThrottling:false,spellcheck:false}});
  office.webContents.setWindowOpenHandler(({url,frameName})=>{
    if(isTrusted(url)){
      const u=new URL(url);
      if(u.searchParams.get('control')==='1' && u.searchParams.get('ajuste')==='panoramico3' && ['LiLucControl63','_blank',''].includes(frameName)){
        return {action:'allow',overrideBrowserWindowOptions:{title:'LiLuc · Mapa en directo',width:1500,height:900,minWidth:640,minHeight:420,show:true,resizable:true,maximizable:true,fullscreenable:true,icon:icon(),backgroundColor:'#10151b',webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,webviewTag:false,partition,backgroundThrottling:false}}};
      }
    }
    safeOpenExternal(url);return {action:'deny'};
  });
  office.webContents.on('did-create-window',child=>{
    const wc=child.webContents;
    wc.setWindowOpenHandler(({url})=>{safeOpenExternal(url);return {action:'deny'};});
    wc.on('will-navigate',(e,url)=>{if(!isTrusted(url)){e.preventDefault();safeOpenExternal(url);}});
    wc.on('will-redirect',(e,url)=>{if(!isTrusted(url))e.preventDefault();});
    wc.on('will-attach-webview',e=>e.preventDefault());
  });
  office.webContents.on('will-navigate',(e,url)=>{if(!isTrusted(url)){e.preventDefault();safeOpenExternal(url);}});
  office.webContents.on('will-redirect',(e,url)=>{if(!isTrusted(url))e.preventDefault();});
  office.webContents.on('will-attach-webview',e=>e.preventDefault());
  office.webContents.on('did-start-navigation',(_e,_url,isInPlace,isMainFrame)=>{if(isMainFrame&&!isInPlace)reset();});
  office.webContents.on('render-process-gone',reset);
  office.webContents.on('unresponsive',reset);
  office.on('focus',()=>{test=false;refresh();});
  office.on('blur',refresh);office.on('minimize',refresh);office.on('hide',refresh);
  office.on('close',e=>{if(!quitting){e.preventDefault();office.hide();refresh();}});
  office.once('ready-to-show',showOffice);

  toast=new BrowserWindow({title:'LiLuc · Aviso',width:398,height:210,show:false,frame:false,transparent:true,resizable:false,movable:false,skipTaskbar:true,alwaysOnTop:true,hasShadow:false,fullscreenable:false,minimizable:false,maximizable:false,
    webPreferences:{...options('preload-toast.cjs'),backgroundThrottling:false}});
  toast.setAlwaysOnTop(true,'floating');
  if(process.platform==='darwin'){
    toast.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true,skipTransformProcessType:true});
    toast.setHiddenInMissionControl(true);
  }
  toast.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  toast.webContents.on('will-navigate',e=>e.preventDefault());
  toast.webContents.on('will-attach-webview',e=>e.preventDefault());
  toast.on('close',e=>{if(!quitting){e.preventDefault();test=false;state.dismiss();hideToast();}});
  toast.webContents.on('did-finish-load',()=>{ready=true;refresh();});
  powerMonitor.on('lock-screen',()=>{locked=true;refresh();});
  powerMonitor.on('unlock-screen',()=>{locked=false;refresh();});
  powerMonitor.on('suspend',()=>{locked=true;refresh();});
  powerMonitor.on('resume',()=>{locked=false;refresh();});
  screen.on('display-metrics-changed',()=>{if(toast.isVisible())positionToast();});

  ipcMain.on('liluc:web-snapshot',(e,raw)=>{if(fromOffice(e)){state.receive(raw);refresh();}});
  ipcMain.on('liluc:toast-action',(e,action)=>{
    if(!fromToast(e)||!['chat','dismiss'].includes(action)||!toast.isVisible())return;
    if(test){test=false;hideToast();if(action==='chat')showOffice();return;}
    const item=state.alert;if(!item||showingKey!==item.key||locked||paused)return;
    state.dismiss();hideToast();
    // Closing an alert invokes the existing dismissal without changing read status.
    if(action==='chat')showOffice();
    if(office&&!office.isDestroyed()&&isTrusted(office.webContents.getURL()))
      office.webContents.send('liluc:web-action',{key:item.key,action});
  });
  setInterval(refresh,2000);
  setupMenu();
  await toast.loadFile(join(__dirname,'toast.html'));
  await office.loadURL(WEB_URL).catch(()=>showOffice());
}
