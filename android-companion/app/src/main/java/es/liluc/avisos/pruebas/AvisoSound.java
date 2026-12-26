package es.liluc.avisos.pruebas;
import android.app.NotificationManager;
import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;

final class AvisoSound {
    private static final String PREFS="liluc_sound";
    private final Context context;
    private MediaPlayer player;
    AvisoSound(Context c){context=c.getApplicationContext();}
    static boolean enabled(Context c){return c.getSharedPreferences(PREFS,Context.MODE_PRIVATE).getBoolean("enabled",true);}
    static void setEnabled(Context c,boolean enabled){c.getSharedPreferences(PREFS,Context.MODE_PRIVATE).edit().putBoolean("enabled",enabled).apply();}
    static boolean audible(Context c){
        AudioManager a=c.getSystemService(AudioManager.class);
        NotificationManager n=c.getSystemService(NotificationManager.class);
        return a!=null&&n!=null&&a.getRingerMode()==AudioManager.RINGER_MODE_NORMAL
            &&a.getStreamVolume(AudioManager.STREAM_NOTIFICATION)>0
            &&n.getCurrentInterruptionFilter()==NotificationManager.INTERRUPTION_FILTER_ALL;
    }
    boolean play(boolean urgent,boolean preview){
        stop();
        if((!preview&&!enabled(context))||!audible(context))return false;
        try{
            AudioAttributes attrs=new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
            MediaPlayer p=MediaPlayer.create(context,urgent?R.raw.liluc_urgent:R.raw.liluc_normal,attrs,AudioManager.AUDIO_SESSION_ID_GENERATE);
            if(p==null)return false;
            player=p;p.setLooping(false);
            p.setOnCompletionListener(this::dispose);
            p.setOnErrorListener((m,what,extra)->{dispose(m);return true;});
            p.start();return true;
        }catch(RuntimeException ex){stop();return false;}
    }
    private void dispose(MediaPlayer p){
        if(player==p){player=null;try{p.release();}catch(RuntimeException ignored){}}
    }
    void stop(){
        MediaPlayer p=player;player=null;
        if(p!=null){try{p.release();}catch(RuntimeException ignored){}}
    }
}
