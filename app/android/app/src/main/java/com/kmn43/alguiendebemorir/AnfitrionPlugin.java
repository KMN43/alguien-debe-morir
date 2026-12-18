package com.kmn43.alguiendebemorir;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.FileNotFoundException;
import java.io.InputStream;

/* El móvil anfitrión: arranca ServidorSala y le pasa a la página (anfitrion.html) lo que piden los demás móviles. */
@CapacitorPlugin(name = "Anfitrion")
public class AnfitrionPlugin extends Plugin {
    private ServidorSala servidor;

    @PluginMethod
    public void iniciar(PluginCall call) {
        int puerto = call.getInt("puerto", 8841);
        if (servidor != null) servidor.para();
        servidor = new ServidorSala(puerto, ruta -> {
            try (InputStream in = getContext().getAssets().open("public/juego/" + ruta)) {
                ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] buf = new byte[16384];
                for (int n; (n = in.read(buf)) > 0; ) b.write(buf, 0, n);
                return b.toByteArray();
            } catch (FileNotFoundException e) { return null; }
        }, new ServidorSala.Puente() {
            public void peticion(int id, String ruta, String cuerpo) { JSObject o = new JSObject(); o.put("id", id); o.put("ruta", ruta); o.put("cuerpo", cuerpo); notifyListeners("peticion", o); }
            public void canal(int canal, String ficha, int desde) { JSObject o = new JSObject(); o.put("canal", canal); o.put("t", ficha); o.put("desde", desde); notifyListeners("canal", o); }
            public void cierre(int canal) { JSObject o = new JSObject(); o.put("canal", canal); notifyListeners("cierre", o); }
        });
        try { servidor.arranca(); call.resolve(); }
        catch (Exception e) { servidor = null; call.reject(e instanceof java.net.BindException ? "El puerto " + puerto + " está ocupado." : String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void direcciones(PluginCall call) {
        JSArray a = new JSArray();
        for (String[] d : ServidorSala.direcciones()) { JSObject o = new JSObject(); o.put("nombre", d[0]); o.put("ip", d[1]); a.put(o); }
        JSObject r = new JSObject(); r.put("ips", a); call.resolve(r);
    }

    @PluginMethod
    public void responder(PluginCall call) {
        if (servidor != null) servidor.responde(call.getInt("id", -1), call.getInt("estado", 200), call.getString("json", "{}"));
        call.resolve();
    }

    @PluginMethod
    public void escribir(PluginCall call) {
        if (servidor != null) servidor.escribe(call.getInt("canal", -1), call.getString("texto", ""));
        call.resolve();
    }

    @PluginMethod
    public void cerrar(PluginCall call) {
        if (servidor != null) servidor.cierra(call.getInt("canal", -1));
        call.resolve();
    }

    @PluginMethod
    public void parar(PluginCall call) {
        if (servidor != null) { servidor.para(); servidor = null; }
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() { if (servidor != null) { servidor.para(); servidor = null; } }
}
