import com.kmn43.alguiendebemorir.ServidorSala;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.Base64;

/* Prueba en el ordenador del servidor del móvil anfitrión: el mismo ServidorSala.java, con la sala (sala.js + puente.js)
   corriendo en Node en vez de en la página de la app. Uso: ver prueba.cmd */
public class PruebaServidor {
    public static void main(String[] a) throws Exception {
        Path juego = Paths.get(a[0]); int puerto = Integer.parseInt(a[1]);
        Process node = new ProcessBuilder("node", Paths.get(a[2]).toString()).redirectError(ProcessBuilder.Redirect.INHERIT).start();
        PrintStream aNode = new PrintStream(node.getOutputStream(), true, "UTF-8");
        Base64.Encoder b64 = Base64.getEncoder(); Base64.Decoder de = Base64.getDecoder();
        ServidorSala s = new ServidorSala(puerto, ruta -> {
            if (ruta.equals("vacia.html")) return "<!DOCTYPE html><meta charset=utf-8><title>prueba</title><body>".getBytes(StandardCharsets.UTF_8);
            Path p = juego.resolve(ruta); return Files.exists(p) ? Files.readAllBytes(p) : null;
        }, new ServidorSala.Puente() {
            public synchronized void peticion(int id, String ruta, String cuerpo) { aNode.println("P\t" + id + "\t" + ruta + "\t" + b64.encodeToString(cuerpo.getBytes(StandardCharsets.UTF_8))); }
            public synchronized void canal(int c, String t, int desde) { aNode.println("A\t" + c + "\t" + b64.encodeToString(t.getBytes(StandardCharsets.UTF_8)) + "\t" + desde); }
            public synchronized void cierre(int c) { aNode.println("X\t" + c); }
        });
        s.arranca();
        System.out.println("Servidor del anfitrión en http://localhost:" + puerto + "/vacia.html");
        for (String[] d : ServidorSala.direcciones()) System.out.println("  " + d[0] + " " + d[1]);
        BufferedReader r = new BufferedReader(new InputStreamReader(node.getInputStream(), StandardCharsets.UTF_8));
        for (String l; (l = r.readLine()) != null; ) {
            String[] x = l.split("\t", -1);
            switch (x[0]) {
                case "R": s.responde(Integer.parseInt(x[1]), Integer.parseInt(x[2]), new String(de.decode(x[3]), StandardCharsets.UTF_8)); break;
                case "E": s.escribe(Integer.parseInt(x[1]), new String(de.decode(x[2]), StandardCharsets.UTF_8)); break;
                case "C": s.cierra(Integer.parseInt(x[1])); break;
                default: System.out.println(l);
            }
        }
    }
}
