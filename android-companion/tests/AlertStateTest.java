package es.liluc.avisos.pruebas;
import java.util.List;
public class AlertStateTest {
    static AlertState.Peer one(int n){return new AlertState.Peer("11111111-1111-1111-1111-111111111111","Ricardo",n);}
    static AlertState.Peer two(int n){return new AlertState.Peer("22222222-2222-2222-2222-222222222222","Otro",n);}
    static void check(boolean b){if(!b)throw new AssertionError();}
    public static void main(String[] args){
        AlertState s=new AlertState();
        check(s.receive(List.of()).alert()==null);
        var c=s.receive(List.of(one(7)));check(c.fresh()&&c.alert().total()==7&&c.alert().name().equals("Ricardo"));
        check(s.urgent(true).urgent());
        check(!s.receive(List.of(one(7))).fresh());
        s.dismiss();check(s.receive(List.of(one(7))).alert()==null);
        check(s.receive(List.of(one(6))).alert()==null);
        check(s.receive(List.of(one(8))).fresh());
        c=s.receive(List.of(one(8),two(1)));check(c.fresh()&&c.alert().name().equals("Otro")&&c.alert().total()==9);
        check(s.receive(List.of(one(8),two(0))).alert()==null);
        s.clear();check(s.receive(List.of(one(8))).fresh());
        check(!AlertState.validId("malicious?"));check(AlertState.safeName("Ricardo\u202e").equals("Ricardo"));
        System.out.println("10 checks passed");
    }
}
