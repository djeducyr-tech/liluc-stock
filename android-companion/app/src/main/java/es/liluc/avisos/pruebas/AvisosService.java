package es.liluc.avisos.pruebas;
import android.app.*;
import android.content.*;
import android.media.*;
import android.os.*;
import android.provider.Settings;
import java.util.concurrent.*;
import java.util.*;

public final class AvisosService extends Service {
    private static volatile Api.Session pending;
    private static volatile boolean pendingVibration;
    static volatile boolean active;
    static volatile String status="Detenido";
    static void start(Context c,Api.Session s,boolean vibrate){
        pending=s;pendingVibration=vibrate;
        try{c.startForegroundService(new Intent(c,AvisosService.class));}catch(RuntimeException e){pending=null;throw e;}
    }
    private final Handler main=new Handler(Looper.getMainLooper());
    private ExecutorService io;
    private Overlay overlay;
    private AvisoSound sound;
    private final AlertState state=new AlertState();
    private Api.Session session;
    private boolean running,busy,vibrate;
    private AlertState.Alert shown;
    private int generation;
    private long nextPollAt;
    private final Runnable tick=new Runnable(){public void run(){cycle();if(running)main.postDelayed(this,1000);}};
    private final BroadcastReceiver screen=new BroadcastReceiver(){public void onReceive(Context c,Intent i){
        if(Intent.ACTION_SCREEN_OFF.equals(i.getAction())){generation++;state.dismiss();overlay.hide();shown=null;sound.stop();}
        else nextPollAt=0;
    }};
    @Override public void onCreate(){
        super.onCreate();overlay=new Overlay(this);sound=new AvisoSound(this);io=Executors.newSingleThreadExecutor();
        IntentFilter f=new IntentFilter();f.addAction(Intent.ACTION_SCREEN_OFF);f.addAction(Intent.ACTION_USER_PRESENT);
        if(Build.VERSION.SDK_INT>=33)registerReceiver(screen,f,Context.RECEIVER_NOT_EXPORTED);else registerReceiver(screen,f);
    }
    @Override public int onStartCommand(Intent intent,int flags,int startId){
        if(intent!=null&&"stop".equals(intent.getAction())){stopNow("Detenido");return START_NOT_STICKY;}
        Api.Session incoming=pending;pending=null;
        if(running)return START_NOT_STICKY;
        if(incoming==null){stopSelf();return START_NOT_STICKY;}
        session=incoming;vibrate=pendingVibration;
        NotificationManager nm=getSystemService(NotificationManager.class);
        NotificationChannel ch=new NotificationChannel("monitor","Monitor de avisos LiLuc",NotificationManager.IMPORTANCE_LOW);
        ch.setSound(null,null);ch.enableVibration(false);nm.createNotificationChannel(ch);
        PendingIntent settings=PendingIntent.getActivity(this,1,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stop=PendingIntent.getService(this,2,new Intent(this,AvisosService.class).setAction("stop"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n=new Notification.Builder(this,"monitor").setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("LiLuc Avisos · Pruebas").setContentText("Monitor activo · Pulsa para gestionar o detener").setContentIntent(settings).addAction(0,"Detener",stop).setOngoing(true).setVisibility(Notification.VISIBILITY_SECRET).build();
        try{if(Build.VERSION.SDK_INT>=34)startForeground(64,n,android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);else startForeground(64,n);}
        catch(RuntimeException e){stopNow("No se pudo iniciar el monitor");return START_NOT_STICKY;}
        running=true;active=true;status="Monitor activo";nextPollAt=0;main.post(tick);return START_NOT_STICKY;
    }
    private void cycle(){
        if(!running)return;
        if(!Settings.canDrawOverlays(this)){stopNow("Permiso de ventana flotante retirado");return;}
        if(!overlay.allowed()){overlay.hide();shown=null;sound.stop();return;}
        if(busy||SystemClock.elapsedRealtime()<nextPollAt)return;
        busy=true;int epoch=generation;Api.Session original=session;
        io.execute(()->{
            Api.Session current=original;List<AlertState.Peer> peers=null;boolean auth=false;
            try{
                if(current.expires-System.currentTimeMillis()<120000)current=Api.refresh(current);
                Api.checkAdmin(current);peers=Api.peers(current);
            }catch(Api.Failure e){auth=e.code==401||e.code==403||e.code==400;}
            catch(Exception ignored){}
            final Api.Session updated=current;final List<AlertState.Peer> result=peers;final boolean denied=auth;
            main.post(()->complete(epoch,updated,result,denied));
        });
    }
    private void complete(int epoch,Api.Session updated,List<AlertState.Peer> peers,boolean denied){
        if(!running)return;
        // A refresh can rotate the token even if the screen locked during the request.
        session=updated;busy=false;nextPollAt=SystemClock.elapsedRealtime()+15000;
        if(denied){stopNow("Sesión caducada o no autorizada. Entra de nuevo.");return;}
        if(epoch!=generation||!overlay.allowed())return;
        if(peers==null){status="Sin conexión · reintentando";overlay.hide();shown=null;sound.stop();return;}
        status="Monitor activo";AlertState.Change change=state.receive(peers);
        AlertState.Alert a=change.alert();
        if(a==null){overlay.hide();shown=null;sound.stop();return;}
        if(change.fresh()){
            // Show immediately; then obtain priority through the existing read-only chat API.
            render(a,true);
            Api.Session s=session;busy=true;
            io.execute(()->{
                boolean priority=false;
                try{priority=Api.urgent(s,a.id());}catch(Exception ignored){}
                final boolean urgent=priority;
                main.post(()->{
                    if(!running)return;busy=false;
                    if(epoch==generation&&shown!=null&&shown.id().equals(a.id())&&overlay.allowed()){
                        AlertState.Alert refined=state.urgent(urgent);
                        if(refined!=null){
                            if(!refined.equals(shown))render(refined,false);
                            // Sound once, only when this fresh alert still exists and is visible.
                            // The priority query may fall back to the normal sound on failure.
                            if(shown!=null&&shown.id().equals(a.id()))sound.play(refined.urgent(),false);
                        }
                    }
                });
            });
        }else if(!a.equals(shown))render(a,false);
    }
    private void render(AlertState.Alert a,boolean fresh){
        if(!running||!overlay.allowed())return;
        boolean ok=overlay.show(a,false,()->{state.dismiss();shown=null;sound.stop();overlay.hide();},()->{
            state.dismiss();shown=null;sound.stop();
            // Keep the window visible during this user-initiated launch on modern Android.
            Overlay.openChat(this,a.id());overlay.hide();
        });
        shown=ok?a:null;
        if(ok&&fresh&&vibrate)haptic();
    }
    private void haptic(){
        try{
            AudioManager audio=getSystemService(AudioManager.class);
            NotificationManager nm=getSystemService(NotificationManager.class);
            if(audio.getRingerMode()==AudioManager.RINGER_MODE_SILENT||nm.getCurrentInterruptionFilter()!=NotificationManager.INTERRUPTION_FILTER_ALL)return;
            Vibrator v=Build.VERSION.SDK_INT>=31?getSystemService(VibratorManager.class).getDefaultVibrator():getSystemService(Vibrator.class);
            if(v==null||!v.hasVibrator())return;
            VibrationEffect effect=VibrationEffect.createWaveform(new long[]{0,220,110,220},-1);
            if(Build.VERSION.SDK_INT>=33)v.vibrate(effect,new VibrationAttributes.Builder().setUsage(VibrationAttributes.USAGE_NOTIFICATION).build());
            else v.vibrate(effect,new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
        }catch(RuntimeException ignored){}
    }
    private void stopNow(String message){
        running=false;active=false;status=message;generation++;session=null;pending=null;state.clear();shown=null;
        if(overlay!=null)overlay.hide();if(sound!=null)sound.stop();main.removeCallbacksAndMessages(null);stopForeground(STOP_FOREGROUND_REMOVE);stopSelf();
    }
    @Override public void onDestroy(){
        running=false;active=false;if("Monitor activo".equals(status)||status.startsWith("Sin conexión"))status="Detenido";
        generation++;pending=null;session=null;main.removeCallbacksAndMessages(null);state.clear();if(overlay!=null)overlay.hide();if(sound!=null)sound.stop();if(io!=null)io.shutdownNow();
        try{unregisterReceiver(screen);}catch(RuntimeException ignored){}super.onDestroy();
    }
    @Override public IBinder onBind(Intent intent){return null;}
}
