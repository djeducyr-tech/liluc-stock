package es.liluc.avisos.pruebas;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.text.InputType;
import android.view.*;
import android.widget.*;
import java.util.concurrent.*;

public final class MainActivity extends Activity {
    private Overlay overlay;
    private AvisoSound sound;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private ExecutorService executor;
    private TextView info,permission,device;
    private EditText email,password;
    private CheckBox vibration;
    private View start,stop;
    private boolean loggingIn;
    private final Runnable refresh=new Runnable(){public void run(){if(!isFinishing()){paint();handler.postDelayed(this,1200);}}};
    @Override public void onCreate(Bundle b){
        super.onCreate(b);getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        overlay=new Overlay(this);sound=new AvisoSound(this);executor=Executors.newSingleThreadExecutor();
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setBackgroundColor(BlueCard.color("#101b2c"));
        LinearLayout outer=new LinearLayout(this);outer.setOrientation(LinearLayout.VERTICAL);outer.setGravity(Gravity.TOP|Gravity.CENTER_HORIZONTAL);outer.setPadding(d(20),d(30),d(20),d(28));scroll.addView(outer);
        LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);outer.addView(layout,new LinearLayout.LayoutParams(Math.min(getResources().getDisplayMetrics().widthPixels-d(40),d(470)),-2));
        LinearLayout title=new LinearLayout(this);title.setGravity(Gravity.CENTER_VERTICAL);layout.addView(title);
        ImageView logo=new ImageView(this);logo.setImageResource(R.drawable.logo);title.addView(logo,new LinearLayout.LayoutParams(d(64),d(64)));
        LinearLayout names=new LinearLayout(this);names.setOrientation(LinearLayout.VERTICAL);names.setPadding(d(12),0,0,0);title.addView(names,new LinearLayout.LayoutParams(0,-2,1));
        names.addView(BlueCard.text(this,"LiLuc Avisos",24,"#ffffff",true));names.addView(BlueCard.text(this,"Android · Pruebas 0.2.0",14,"#b2c7df",false));
        info=BlueCard.text(this,"Detenido",16,"#e5efff",true);add(layout,info,20);
        permission=BlueCard.text(this,"",13,"#b2c7df",false);add(layout,permission,6);
        add(layout,BlueCard.action(this,"Permitir ventanas flotantes","#155fb6","#398cf1",()->{
            startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName())));
        }),10);
        add(layout,BlueCard.action(this,"Probar aviso azul","#344966","#577397",()->{
            if(!overlay.allowed()){say("Activa el permiso de ventanas flotantes primero.");return;}
            overlay.show(new AlertState.Alert("","LiLuc",0,false),true,overlay::hide,()->{Overlay.openChat(this,"");overlay.hide();});handler.postDelayed(overlay::hide,20000);
        }),8);
        CheckBox tone=new CheckBox(this);tone.setText("Sonido exclusivo de LiLuc");tone.setChecked(AvisoSound.enabled(this));add(layout,tone,8);
        tone.setOnCheckedChangeListener((button,checked)->{AvisoSound.setEnabled(this,checked);if(!checked)sound.stop();});
        LinearLayout soundButtons=new LinearLayout(this);
        soundButtons.addView(BlueCard.action(this,"Probar normal","#344966","#577397",()->previewSound(false)),new LinearLayout.LayoutParams(0,-2,1));
        LinearLayout.LayoutParams urgentParams=new LinearLayout.LayoutParams(0,-2,1);urgentParams.leftMargin=d(8);
        soundButtons.addView(BlueCard.action(this,"Probar urgente","#71363d","#b3666a",()->previewSound(true)),urgentParams);
        add(layout,soundButtons,4);
        add(layout,BlueCard.text(this,"Respeta el volumen y No interrumpir. El push de Android sigue sonando por separado.",12,"#b2c7df",false),6);
        TextView heading=BlueCard.text(this,"Activar monitor de administración",17,"#ffffff",true);add(layout,heading,20);
        add(layout,BlueCard.text(this,"Usa tu cuenta de LiLuc Pruebas. No almacenamos contraseña ni sesión en el dispositivo. El monitor continúa activo hasta que lo detengas o Android lo cierre.",13,"#b2c7df",false),6);
        email=new EditText(this);email.setHint("Correo electrónico");email.setSingleLine(true);email.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);email.setSaveEnabled(false);add(layout,email,8);
        password=new EditText(this);password.setHint("Contraseña");password.setSingleLine(true);password.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);password.setSaveEnabled(false);add(layout,password,6);
        vibration=new CheckBox(this);vibration.setText("Vibrar con el aviso azul");vibration.setChecked(true);add(layout,vibration,6);
        device=BlueCard.text(this,"",12,"#b2c7df",false);add(layout,device,2);
        start=BlueCard.action(this,"Activar avisos","#0768d8","#398cf1",this::login);add(layout,start,12);
        stop=BlueCard.action(this,"Detener y cerrar sesión","#344966","#577397",()->{stopService(new Intent(this,AvisosService.class));password.setText("");say("Monitor detenido.");});add(layout,stop,8);
        add(layout,BlueCard.action(this,"Abrir LiLuc Pruebas","#203753","#52769d",()->Overlay.openChat(this,"")),8);
        add(layout,BlueCard.text(this,"El aviso azul solo aparece con la tablet desbloqueada y el monitor activo. Los avisos push existentes siguen funcionando.",12,"#b2c7df",false),15);
        setContentView(scroll);
        Vibrator v=Build.VERSION.SDK_INT>=31?getSystemService(VibratorManager.class).getDefaultVibrator():getSystemService(Vibrator.class);
        if(v==null||!v.hasVibrator()){device.setText("Este dispositivo no informa de un motor de vibración.");vibration.setChecked(false);vibration.setEnabled(false);}
        else device.setText("Vibración disponible; respeta el sonido y No interrumpir del dispositivo.");
    }
    private int d(int n){return BlueCard.dp(this,n);}
    private void add(LinearLayout l,View v,int margin){LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.topMargin=d(margin);l.addView(v,p);}
    private void previewSound(boolean urgent){
        if(!sound.play(urgent,true))say("Comprueba el volumen de notificaciones, el modo Silencio y No interrumpir.");
    }
    private void say(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
    private void paint(){
        info.setText(loggingIn?"Validando cuenta…":AvisosService.status);
        permission.setText(Settings.canDrawOverlays(this)?"Ventanas flotantes: permitidas":"Ventanas flotantes: permiso pendiente");
        boolean enabled=!loggingIn&&!AvisosService.active;
        start.setEnabled(enabled);start.setAlpha(enabled?1f:.45f);email.setEnabled(enabled);password.setEnabled(enabled);
        stop.setEnabled(AvisosService.active);stop.setAlpha(AvisosService.active?1f:.45f);
    }
    private void login(){
        if(loggingIn||AvisosService.active)return;
        if(!Settings.canDrawOverlays(this)){say("Permite las ventanas flotantes primero.");return;}
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},64);say("Permite la notificación de control y vuelve a activar.");return;
        }
        String user=email.getText().toString().trim(),pass=password.getText().toString();
        if(user.isEmpty()||pass.isEmpty()){say("Introduce correo y contraseña de LiLuc Pruebas.");return;}
        password.setText("");loggingIn=true;paint();
        boolean haptic=vibration.isChecked();
        executor.execute(()->{
            Api.Session s=null;String error="No se pudo conectar. Comprueba tu conexión.";
            try{s=Api.login(user,pass);}catch(Api.Failure e){error=e.code==403?"Se requiere una cuenta de administración de Pruebas.":"No se pudo iniciar sesión. Revisa las credenciales.";}catch(Exception ignored){}
            final Api.Session result=s;final String message=error;
            runOnUiThread(()->{
                loggingIn=false;if(isFinishing()||isDestroyed())return;paint();
                if(result==null){say(message);return;}
                if(!hasWindowFocus()||!Settings.canDrawOverlays(this)){say("Vuelve a activar los avisos con la aplicación abierta.");return;}
                try{AvisosService.start(this,result,haptic);say("Iniciando monitor de LiLuc Pruebas.");}catch(RuntimeException ex){say("Android no permitió iniciar el monitor.");}
            });
        });
    }
    @Override public void onResume(){super.onResume();handler.removeCallbacks(refresh);handler.post(refresh);}
    @Override public void onPause(){handler.removeCallbacks(refresh);if(sound!=null)sound.stop();super.onPause();}
    @Override public void onDestroy(){handler.removeCallbacksAndMessages(null);if(overlay!=null)overlay.hide();if(sound!=null)sound.stop();if(executor!=null)executor.shutdownNow();super.onDestroy();}
}
