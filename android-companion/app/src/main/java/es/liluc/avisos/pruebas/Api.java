package es.liluc.avisos.pruebas;

import org.json.*;
import java.net.*;
import javax.net.ssl.HttpsURLConnection;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

final class Api {
    // Public client key from the existing V64.6 TEST deployment. Never use a service-role key.
    private static final String BASE="https://kwwnoitssrlmwftovunc.supabase.co";
    private static final String KEY="sb_publishable_Hf32nXmaxQzWvFrDOk2fPw_RO3NyRdw";
    static final String WEB="https://djeducyr-tech.github.io/liluc-stock/pruebas-v63/";
    static final class Session {
        final String access, refresh, uid; final long expires;
        Session(JSONObject j) throws JSONException {
            access=j.getString("access_token"); refresh=j.getString("refresh_token");
            uid=j.getJSONObject("user").getString("id");
            expires=System.currentTimeMillis()+Math.max(1,j.optLong("expires_in",3600))*1000;
            if (!AlertState.validId(uid)||access.trim().isEmpty()||refresh.trim().isEmpty()) throw new JSONException("Invalid session");
        }
    }
    static final class Failure extends IOException {
        final int code; Failure(int code) { super("HTTP "+code); this.code=code; }
    }
    private static String request(String path, String token, JSONObject body) throws Exception {
        HttpsURLConnection c=(HttpsURLConnection)new URL(BASE+path).openConnection();
        c.setInstanceFollowRedirects(false); c.setConnectTimeout(10000); c.setReadTimeout(10000);
        c.setRequestProperty("apikey",KEY); c.setRequestProperty("Accept","application/json");
        if(token!=null)c.setRequestProperty("Authorization","Bearer "+token);
        try {
            if(body!=null){
                c.setRequestMethod("POST");c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");
                byte[] b=body.toString().getBytes(StandardCharsets.UTF_8);c.setFixedLengthStreamingMode(b.length);
                try(OutputStream out=c.getOutputStream()){out.write(b);}
            }
            int code=c.getResponseCode();if(code<200||code>=300)throw new Failure(code);
            try(InputStream in=c.getInputStream(); ByteArrayOutputStream out=new ByteArrayOutputStream()){
                byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1){if(out.size()+n>1000000)throw new IOException("Response too large");out.write(b,0,n);}
                return out.toString("UTF-8");
            }
        }finally{c.disconnect();}
    }
    static Session login(String email,String password) throws Exception {
        Session s=new Session(new JSONObject(request("/auth/v1/token?grant_type=password",null,new JSONObject().put("email",email).put("password",password))));
        checkAdmin(s);return s;
    }
    static Session refresh(Session s) throws Exception {
        Session next=new Session(new JSONObject(request("/auth/v1/token?grant_type=refresh_token",null,new JSONObject().put("refresh_token",s.refresh))));
        if(!s.uid.equals(next.uid))throw new Failure(403);
        checkAdmin(next);return next;
    }
    static void checkAdmin(Session s) throws Exception {
        JSONArray p=new JSONArray(request("/rest/v1/profiles?select=role&id=eq."+s.uid,s.access,null));
        if(p.length()!=1||!"admin".equals(p.getJSONObject(0).optString("role")))throw new Failure(403);
    }
    private static JSONObject chat(Session s,JSONObject b) throws Exception {
        JSONObject r=new JSONObject(request("/functions/v1/liluc-push49",s.access,b));
        if(r.has("error"))throw new Failure(403);return r;
    }
    static List<AlertState.Peer> peers(Session s) throws Exception {
        JSONArray data=chat(s,new JSONObject().put("action","chat_peers")).getJSONArray("peers");
        List<AlertState.Peer> items=new ArrayList<>();
        for(int i=0;i<data.length();i++){JSONObject p=data.getJSONObject(i);items.add(new AlertState.Peer(p.optString("id"),p.optString("name"),p.optInt("unread",0)));}
        return items;
    }
    static boolean urgent(Session s,String id) throws Exception {
        if(!AlertState.validId(id))return false;
        JSONArray list=chat(s,new JSONObject().put("action","chat_list").put("peerId",id)).getJSONArray("messages");
        for(int i=0;i<list.length();i++){
            JSONObject m=list.getJSONObject(i);
            if(id.equals(m.optString("sender_id"))&&s.uid.equals(m.optString("recipient_id"))&&m.isNull("read_at"))return m.optBoolean("urgent");
        }
        return false;
    }
}
