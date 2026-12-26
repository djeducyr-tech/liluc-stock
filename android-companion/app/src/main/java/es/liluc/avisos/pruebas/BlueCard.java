package es.liluc.avisos.pruebas;
import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.*;
import android.widget.*;

final class BlueCard {
    static int dp(Context c,float d){return Math.round(c.getResources().getDisplayMetrics().density*d);}
    static int color(String s){return Color.parseColor(s);}
    static GradientDrawable bg(Context c,String fill,String stroke,int radius){
        GradientDrawable g=new GradientDrawable();g.setColor(color(fill));g.setCornerRadius(dp(c,radius));g.setStroke(dp(c,1),color(stroke));return g;
    }
    static TextView text(Context c,String value,int size,String color,boolean bold){
        TextView t=new TextView(c);t.setText(value);t.setTextSize(size);t.setTextColor(color(color));if(bold)t.setTypeface(Typeface.DEFAULT,Typeface.BOLD);return t;
    }
    static TextView action(Context c,String name,String fill,String edge,Runnable run){
        TextView t=text(c,name,14,"#FFFFFF",true);t.setGravity(Gravity.CENTER);t.setMinHeight(dp(c,48));t.setPadding(dp(c,8),dp(c,10),dp(c,8),dp(c,10));t.setBackground(bg(c,fill,edge,12));t.setClickable(true);t.setFocusable(true);t.setOnClickListener(v->run.run());return t;
    }
    static View create(Context c,AlertState.Alert a,boolean test,Runnable dismiss,Runnable open){
        LinearLayout card=new LinearLayout(c);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(dp(c,14),dp(c,14),dp(c,14),dp(c,14));
        GradientDrawable g=new GradientDrawable(GradientDrawable.Orientation.TL_BR,new int[]{color("#172e4b"),color("#0d213c")});g.setCornerRadius(dp(c,20));g.setStroke(dp(c,1),color(a.urgent()?"#f1a4a0":"#52769d"));card.setBackground(g);card.setElevation(dp(c,6));
        LinearLayout top=new LinearLayout(c);top.setGravity(Gravity.CENTER_VERTICAL);card.addView(top,new LinearLayout.LayoutParams(-1,-2));
        ImageView logo=new ImageView(c);logo.setImageResource(R.drawable.logo);logo.setScaleType(ImageView.ScaleType.FIT_CENTER);top.addView(logo,new LinearLayout.LayoutParams(dp(c,58),dp(c,58)));
        View line=new View(c);line.setBackgroundColor(color("#466185"));LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(dp(c,1),dp(c,92));lp.setMargins(dp(c,12),0,dp(c,12),0);top.addView(line,lp);
        LinearLayout detail=new LinearLayout(c);detail.setOrientation(LinearLayout.VERTICAL);top.addView(detail,new LinearLayout.LayoutParams(0,-2,1));
        LinearLayout brand=new LinearLayout(c);brand.setGravity(Gravity.CENTER_VERTICAL);detail.addView(brand,new LinearLayout.LayoutParams(-1,-2));brand.addView(text(c,"LiLuc",18,"#FFFFFF",true),new LinearLayout.LayoutParams(0,-2,1));brand.addView(text(c,"Ahora",11,"#b2c7df",false));
        TextView label=text(c,test?"Aviso de prueba":a.urgent()?"Mensaje urgente del operario":"Nuevo mensaje del operario",12,"#FFFFFF",true);
        label.setPadding(dp(c,8),dp(c,5),dp(c,8),dp(c,5));label.setBackground(bg(c,a.urgent()?"#a84143":"#155fb6",a.urgent()?"#a84143":"#155fb6",9));
        lp=new LinearLayout.LayoutParams(-2,-2);lp.topMargin=dp(c,6);detail.addView(label,lp);
        TextView sender=text(c,a.name()+(a.total()>1?" · "+a.total()+" sin leer":""),14,"#e5efff",true);sender.setMaxLines(2);lp=new LinearLayout.LayoutParams(-1,-2);lp.topMargin=dp(c,5);detail.addView(sender,lp);
        detail.addView(text(c,test?"Este es el diseño de LiLuc Avisos.":"Tienes una respuesta en comunicación interna.",13,"#d0def0",false));
        LinearLayout row=new LinearLayout(c);lp=new LinearLayout.LayoutParams(-1,-2);lp.topMargin=dp(c,12);card.addView(row,lp);
        row.addView(action(c,"Ahora no","#344966","#577397",dismiss),new LinearLayout.LayoutParams(0,-2,1));
        lp=new LinearLayout.LayoutParams(0,-2,1);lp.leftMargin=dp(c,8);row.addView(action(c,"Ver chat","#0768d8","#398cf1",open),lp);
        return card;
    }
}
