# Cómo funciona el sistema

## Las piezas

```mermaid
flowchart TB
  subgraph fuera["Fuera de casa"]
    M1["Móvil 1<br/>crea la sala"]
    M2["Móvil 2<br/>escanea el QR"]
  end

  subgraph cf["Cloudflare"]
    DNS["DNS y HTTPS<br/>alguiendebemorir.com"]
    T["Túnel kosmodrom"]
  end

  subgraph casa["Casa"]
    MC["Móvil o PC<br/>en el wifi"]
    R["Router<br/>sin puertos abiertos"]
    subgraph pi["Raspberry Pi kosmodrom · Docker"]
      CD["cloudflared<br/>el túnel, lado Pi"]
      subgraph srv["servidor.js · puerto 8841"]
        L["Límite de intentos<br/>por persona"]
        S1["Sala BTGV<br/>partida y bots"]
        S2["Sala MYDB<br/>partida y bots"]
      end
      K["Uptime Kuma<br/>puerto 3001"]
    end
  end

  H["Hostinger<br/>registro del dominio"]
  PC["PC de Jorge<br/>código del juego"]

  M1 -->|"https"| DNS
  M2 -->|"https"| DNS
  DNS --> T
  CD ==>|"la Pi abre la conexión, de dentro afuera"| R
  R ==> T
  CD -->|"http://juego:8841"| L
  MC -->|"http://192.168.1.85:8841"| L
  L --> S1
  L --> S2
  H -.->|"nameservers"| DNS
  PC -.->|"scp y ssh para actualizar"| pi

  classDef rojo fill:#b3261e,stroke:#231a16,color:#fff
  classDef crema fill:#f2e7cc,stroke:#231a16,color:#231a16
  classDef amarillo fill:#e0ae3c,stroke:#231a16,color:#231a16
  class S1,S2 rojo
  class M1,M2,MC,PC,H,R crema
  class DNS,T,CD,L,K amarillo
```

Línea gruesa: el túnel, siempre abierto. Línea de puntos: solo para configurar o actualizar.

## Una partida, paso a paso

```mermaid
sequenceDiagram
  autonumber
  participant A as Móvil 1
  participant B as Móvil 2
  participant C as Cloudflare y túnel
  participant P as servidor.js en la Pi

  A->>C: Crear una sala
  C->>P: pasa la petición
  P-->>A: código BTGV y QR
  A->>P: entra en /BTGV
  B->>P: escanea el QR y entra en /BTGV
  Note over A,P: Todo pasa por Cloudflare y el túnel, ida y vuelta
  P-->>A: conexión abierta para los avisos
  P-->>B: conexión abierta para los avisos
  A->>P: Empezar la partida
  loop Cada noche
    P-->>A: lo que puede ver el jugador 1
    P-->>B: lo que puede ver el jugador 2
    A->>P: su decisión
    B->>P: su decisión
    P->>P: aplica las reglas y juegan los bots
  end
  P-->>A: final de la partida
  P-->>B: final de la partida
  Note over P: Sin nadie conectado, la sala se borra a los 15 minutos
```
