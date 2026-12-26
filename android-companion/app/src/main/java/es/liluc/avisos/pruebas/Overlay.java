package es.liluc.avisos.pruebas;
import android.app.KeyguardManager;
import android.content.*;
import android.graphics.PixelFormat;
import android.net.Uri;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.*;

final class Overlay {
    private final Context c;
    private final WindowManager wm;
    private View visible;
    Overlay(Context c){this.c=c;wm=c.getSystemService(WindowManager.class);}
    boolean allowed(){
        return Settings.canDrawOverlays(c)&&c.getSystemService(PowerManager.class).isInteractive()&&!c.getSystemService(KeyguardManager.class).isKeyguardLocked();
    }
    void hide(){if(visible!=null){try{wm.removeViewImmediate(visible);}catch(RuntimeException ignored){}visible=null;}}
    boolean show(AlertState.Alert alert,boolean test,Runnable dismiss,Runnable open){
        hide();if(!allowed())return false;
        int margin=BlueCard.dp(c,16);
        int available=c.getResources().getDisplayMetrics().widthPixels-2*margin;
        int width=Math.min(BlueCard.dp(c,398),available);
        if(width<=0)return false;
        WindowManager.LayoutParams p=new WindowManager.LayoutParams(width,-2,WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE|WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,PixelFormat.TRANSLUCENT);
        p.gravity=Gravity.TOP|Gravity.RIGHT;p.x=margin;p.y=margin;
        View card=BlueCard.create(c,alert,test,dismiss,open);
        try{wm.addView(card,p);visible=card;return true;}catch(RuntimeException ex){return false;}
    }
    static void openChat(Context c,String peer){
        Uri.Builder b=Uri.parse(Api.WEB).buildUpon();
        if(AlertState.validId(peer))b.appendQueryParameter("chat",peer);
        Intent i=new Intent(Intent.ACTION_VIEW,b.build()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try{c.startActivity(i);}catch(ActivityNotFoundException ignored){}
    }
}
