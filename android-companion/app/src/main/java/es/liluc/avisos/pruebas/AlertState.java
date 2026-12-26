package es.liluc.avisos.pruebas;

import java.util.*;

final class AlertState {
    record Peer(String id, String name, int unread) {}
    record Alert(String id, String name, int total, boolean urgent) {}
    record Change(Alert alert, boolean fresh) {}
    static boolean validId(String id) { return id != null && id.matches("(?i)[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"); }
    static String safeName(String name) {
        if (name == null) return "Operario";
        String s = name.replaceAll("[\\p{Cc}\\p{Cf}]", " ").trim();
        return s.isEmpty() ? "Operario" : s.substring(0, Math.min(80, s.length()));
    }
    private Map<String,Integer> previous = new HashMap<>();
    private Alert active;
    Change receive(List<Peer> peers) {
        Map<String,Integer> next = new HashMap<>();
        Peer chosen = null, existing = null;
        int total = 0;
        for (Peer p:peers) {
            if (!validId(p.id()) || p.unread() <= 0 || p.unread() > 1000 || next.containsKey(p.id())) continue;
            total += p.unread(); next.put(p.id(),p.unread());
            if (chosen == null && p.unread() > previous.getOrDefault(p.id(),0)) chosen=p;
            if (active != null && active.id().equals(p.id())) existing=p;
        }
        previous=next;
        boolean fresh=chosen!=null;
        if (fresh) active=new Alert(chosen.id(),safeName(chosen.name()),total,false);
        else if (existing != null) active=new Alert(existing.id(),safeName(existing.name()),total,active.urgent());
        else active=null;
        return new Change(active,fresh);
    }
    Alert urgent(boolean urgent) { if(active!=null) active=new Alert(active.id(),active.name(),active.total(),urgent); return active; }
    void dismiss() { active=null; }
    void clear() { active=null; previous.clear(); }
}
