// KLANN V13 - Manual tecnico de armado sincronizado con el visor 3D.
// Ganchos publicos: window.KLANN (API del visor), window.KLANN_PARTS (piezas) y window.__klannGuideTick (bucle).

const STORE_KEY = 'klann_v13_manual_armado';
const SPOKE = '#dbe4f0', CAP = '#fb923c', SMD = '#f59e0b';

// ============================================================ contenido tecnico
// bom: [cantidad, pieza, medida clave, color (clave de grupo 3D o #hex)]
// callouts: [texto, ancla] ancla = clave de grupo (+indice), pata (leg:L1:crk) o referencia de la PCB 3D (pcb:U1)
const PHASES = [
  { name: 'Mecánica', steps: [0, 1] },
  { name: 'Transmisión', steps: [2, 3] },
  { name: 'Patas Klann', steps: [4] },
  { name: 'PCB V13', steps: [5] },
  { name: 'Pruebas 3S', steps: [6, 7] },
];

const STEPS = [
  {
    title: 'Preparación de piezas y motores N20',
    goal: 'Dejar listos los 51 ejes de acero, las piezas impresas y los dos motores con su filtro antirruido.',
    show: ['motores'], hl: ['motores'],
    cam: { pos: [78, 96, 120], tgt: [0, 52, 0] },
    bom: [
      ['×2', 'Motorreductor N20 6 V 30:1', 'Eje D Ø3.0 mm (plano 2.5 mm)', 'motores'],
      ['×6', 'Radio de bicicleta de acero', 'Ø2.0 × 250 mm → 51 ejes', SPOKE],
      ['×2', 'Capacitor cerámico 104', '100 nF / 50 V', SMD],
      ['×2', 'Conector JST-XH-2P hembra + cable', 'Rojo = +, negro = −', '#ebeae4'],
      ['×1', 'Plancha de tapones naranjas', 'Ø5.8 × 2.0 mm, 102 + 42 de repuesto', CAP],
    ],
    steps: [
      'Corta los radios y marca cada grupo con cinta: 3 × 94.3 mm (ejes puente), 4 × 47.0 mm (pines verticales), 4 × 45.8 mm (pivotes O4), 4 × 23.0 mm (cigüeñal O2), 4 × 23.0 mm (pivotes O6), 16 × 11.0 mm (articulaciones A y B) y 16 × 10.5 mm (articulaciones C y D).',
      'Lima en Doble-D solo los 4 ejes de cigüeñal O2: dos caras planas paralelas a 1.50 mm entre caras, en toda su longitud. Son los únicos que van a presión (engranaje 24T y manivelas).',
      'Achaflana los dos extremos de cada eje con lima fina: el tapón naranja entra por ese chaflán.',
      'Repasa a mano, sin taladro, todos los agujeros de giro libre (Ø2.30 mm) con broca de 2.1 mm.',
      'Suelda el capacitor 104 entre los dos bornes de cada N20, con las patas a ≤ 3 mm del cuerpo. Después suelda los cables al JST-XH-2P: rojo al + del motor, negro al −.',
    ],
    stack: null,
    pass: 'Un eje de 11.0 mm entra y gira libre en un eslabón sin forzar. Cada motor gira al tocar sus cables con una pila de 3–4.5 V.',
    alerts: [
      ['crit', 'No mantengas el cautín más de 3 s por borne del N20: el calor deforma el porta-escobillas y el motor queda trabado.'],
      ['tip', 'Separa los tapones de la plancha con cúter: los micro-puentes de 0.45 mm salen limpios y el tapón no se abre.'],
      ['tip', 'Corta los radios con alicate de corte y después lima la punta en plano: la rebaba del corte impide que entre el tapón.'],
    ],
    checks: ['51 ejes cortados y marcados por grupo', '4 ejes O2 limados en Doble-D (1.50 mm)', 'Agujeros Ø2.30 repasados con broca 2.1 mm', 'Capacitor 104 + JST en el motor izquierdo', 'Capacitor 104 + JST en el motor derecho'],
    callouts: [['N20 izquierdo: 104 en bornes', 'motores:0'], ['N20 derecho: 104 en bornes', 'motores:1']],
  },
  {
    title: 'Núcleo central y motores',
    goal: 'Formar el núcleo rígido (base, placa de motores y bandeja) con los dos N20 fijos y coaxiales.',
    show: ['chasis', 'motores'], hl: ['chasis', 'motores'],
    cam: { pos: [140, 110, 150], tgt: [0, 50, 0] },
    bom: [
      ['×1', 'Base del chasis (bahía LiPo)', 'Interior 71 × 23 × 20 mm', 'chasis'],
      ['×1', 'Placa de motores + visor OLED', 'Cunas de N20 en X = 0', 'chasis:1'],
      ['×1', 'Bandeja electrónica', 'Soporte de la PCB V13', 'chasis:2'],
      ['×2', 'Abrazadera N20', 't = 2.6 mm, agujeros M2', '#1e293b'],
      ['×4', 'Tornillo M2 × 6 mm', '2 por abrazadera', '#94a3b8'],
      ['×4', 'Pin vertical de acero', 'Ø2.0 × 47.0 mm (esquinas ±38, ±14)', SPOKE],
    ],
    steps: [
      'Apoya la placa de motores sobre la base del chasis.',
      'Coloca los dos N20 espalda con espalda en sus cunas: motor izquierdo con el eje hacia la izquierda, motor derecho con el eje hacia la derecha. Los cables salen hacia arriba, por el centro.',
      'Pon una abrazadera sobre cada motor y aprieta sus 2 tornillos M2 en cruz, hasta que el motor no gire en la cuna. No aprietes más: la carcasa del N20 se deforma.',
      'Coloca la bandeja electrónica encima y pasa los 4 pines verticales de 47.0 mm por las esquinas, atravesando base, placa y bandeja.',
    ],
    stack: ['Base', 'Placa de motores', 'N20 + abrazadera', 'Bandeja electrónica'],
    pass: 'Mirando desde arriba, los dos ejes de motor quedan en la misma línea. Al empujar un motor con el dedo no se mueve, y los 4 pines quedan al ras en ambas caras.',
    alerts: [
      ['tip', 'Si un motor queda flojo en la cuna, da una vuelta de cinta kapton al cuerpo del N20 antes de cerrar la abrazadera.'],
    ],
    checks: ['Placa de motores asentada en la base', 'Ambos N20 coaxiales, ejes hacia los costados', 'Abrazaderas apretadas en cruz sin deformar', 'Bandeja y 4 pines verticales colocados'],
    callouts: [['Abrazadera M2 ×2', 'motores:0'], ['Ejes hacia los costados', 'motores:1'], ['Bahía LiPo', 'chasis:0']],
  },
  {
    title: 'Tren de engranajes y paredes de celosía',
    goal: 'Instalar la transmisión 16T → 24T (relación 1.5 : 1) de cada lado, entre la pared interior y la exterior.',
    show: ['chasis', 'motores', 'paredes', 'pinon', 'engranajes', 'ejes'], hl: ['pinon', 'engranajes', 'paredes', 'ejes'],
    cam: { pos: [40, 78, -120], tgt: [0, 52, -40] },
    bom: [
      ['×2', 'Piñón 16T', 'm 1.2, agujero D Ø3.12 / 2.62 mm', 'pinon'],
      ['×4', 'Engranaje 24T', 'm 1.2, agujero Doble-D Ø2.12 / 1.62 mm', 'engranajes:1'],
      ['×4', 'Pared de celosía', 't = 2.8 mm, 6 cubos Ø5.8 mm', 'paredes'],
      ['×4', 'Eje cigüeñal O2 Doble-D', 'Ø2.0 × 23.0 mm', SPOKE],
      ['×3', 'Eje puente', 'Ø2.0 × 94.3 mm', SPOKE],
      ['×6', 'Tapón naranja', 'Extremos de los ejes puente', CAP],
    ],
    steps: [
      'Calza cada piñón 16T en el eje del motor, cara plana con cara plana, presionando contra la mesa hasta el tope. Nunca golpees: el impacto daña la caja reductora del N20.',
      'Presenta la pared interior de cada lado con los cubos mirando hacia el núcleo.',
      'Pasa el eje cigüeñal O2 (Doble-D) delantero y el trasero por la pared interior y calza un 24T en cada uno. Los dos 24T engranan con el piñón 16T del mismo lado.',
      'Cierra con la pared exterior, con los cubos hacia fuera, y pasa los 3 ejes puente de 94.3 mm a través del núcleo y de las 4 paredes. Pon un tapón naranja en cada extremo.',
    ],
    stack: ['Núcleo', 'Pared interior', 'Piñón 16T + 2 × 24T', 'Pared exterior', 'Tapón'],
    pass: 'Gira cada 24T 3 vueltas completas a mano: el giro es suave, sin ningún punto duro, y se nota un juego mínimo entre dientes (0.14 mm). Los dos 24T de un lado giran en el mismo sentido.',
    alerts: [
      ['tip', 'Si hay un punto duro, marca el diente con rotulador, gira hasta encontrarlo y retira la rebaba con lija 400. No agrandes el agujero del 24T: el Doble-D debe quedar a presión.'],
    ],
    checks: ['Piñones 16T calzados hasta el tope', '4 engranajes 24T en sus ejes Doble-D', 'Paredes interior y exterior en ambos lados', '3 ejes puente con tapón en ambos extremos', 'Prueba: 3 vueltas suaves por lado'],
    callouts: [['Piñón 16T (a presión)', 'pinon:0'], ['24T trasero', 'engranajes:1'], ['24T delantero', 'engranajes:2'], ['Pared de celosía', 'paredes:0']],
  },
  {
    title: 'Manivelas y sincronización de fase (180°)',
    goal: 'Fijar las 8 manivelas en los ejes O2 con el desfase exacto de 180° entre patas alternas.',
    show: ['chasis', 'motores', 'paredes', 'pinon', 'engranajes', 'ejes', 'manivelas'], hl: ['manivelas'],
    cam: { pos: [0, 62, 200], tgt: [0, 46, 0] },
    bom: [
      ['×8', 'Manivela', '7.45 mm entre centros, Doble-D + avellanado O2', 'manivelas'],
      ['×8', 'Tapón naranja', 'Extremos de los ejes O2 (al ras)', CAP],
    ],
    steps: [
      'Cada eje O2 lleva 2 manivelas: una en el banco interior A (entre el núcleo y la pared interior) y otra en el banco exterior B (fuera de la pared exterior). Entran a presión por el Doble-D.',
      'Eje trasero izquierdo: L1 (banco A) en el grupo 0° y L2 (banco B) en el grupo 180°, es decir, apuntando en sentidos opuestos.',
      'Eje delantero izquierdo: L3 (banco A) en 180° y L4 (banco B) en 0°.',
      'Lado derecho, al revés: R1 180°, R2 0°, R3 0° y R4 180°.',
      'Cierra cada extremo del eje O2 con un tapón naranja: entra a presión en el avellanado y queda al ras de la manivela.',
    ],
    stack: ['Banco A: manivela', 'Pared interior', '24T', 'Pared exterior', 'Banco B: manivela', 'Tapón'],
    pass: 'Con L1 apuntando hacia arriba, L4, R2 y R3 también apuntan hacia arriba, y L2, L3, R1 y R4 apuntan hacia abajo. Compáralo con el visor antes de seguir.',
    alerts: [
      ['crit', 'Si dos manivelas del mismo eje quedan en fase (0° con 0°), la araña cojea y pierde velocidad. Una vez puestas las patas cuesta mucho corregirlo: revísalo aquí.'],
      ['tip', 'Pon un punto de rotulador en la punta de las manivelas del grupo 0°: así ves la fase de un vistazo en todo el montaje.'],
    ],
    checks: ['Lado izquierdo: L1/L4 en 0°, L2/L3 en 180°', 'Lado derecho: R2/R3 en 0°, R1/R4 en 180°', 'Tapones al ras en los 4 ejes O2'],
    callouts: [['L1 trasera · 0°', 'leg:L1:crk'], ['L3 delantera · 180° (desfase 180°)', 'leg:L3:crk']],
  },
  {
    title: 'Ensamblaje de las 8 patas Klann',
    goal: 'Montar los 8 mecanismos de pata (4 por lado) respetando el orden de los 4 planos de cada banco.',
    show: ['chasis', 'motores', 'paredes', 'pinon', 'engranajes', 'ejes', 'manivelas', 'balancines', 'bielas', 'patas', 'pasadores'],
    hl: ['balancines', 'bielas', 'patas', 'pasadores'], fan: true,
    cam: { pos: [175, 120, 170], tgt: [0, 46, 0] },
    bom: [
      ['×8', 'Balancín inferior (plano 1)', '10.70 mm, agujero Ø2.30 libre', 'balancines'],
      ['×8', 'Biela acopladora (plano 2)', 't = 2.6 mm, puntos A–B–C', 'bielas'],
      ['×8', 'Pata Klann (plano 3)', 't = 3.0 mm, 4 rojas (0°) + 4 verdes (180°)', 'patas'],
      ['×8', 'Balancín superior (plano 4)', '17.90 mm, cubo O4 Ø5.8', 'balancines:1'],
      ['×4 + ×4', 'Pivotes O6 / O4', 'Ø2.0 × 23.0 mm / Ø2.0 × 45.8 mm', SPOKE],
      ['×16 + ×16', 'Ejes de articulación', 'A, B: 11.0 mm · C, D: 10.5 mm', SPOKE],
      ['×20', 'Espaciador del kit', 'Ø5.8 × Ø2.3 mm (+6 de repuesto)', '#64748b'],
      ['×88', 'Tapón naranja', 'En cada extremo de eje', CAP],
    ],
    steps: [
      'Balancín inferior: en el pivote O6 (eje de 23.0 mm, pasante), plano 1, junto a la manivela.',
      'Biela acopladora (plano 2): punto A con la manivela y punto B con el balancín inferior, con ejes de 11.0 mm.',
      'Pata (plano 3): punto C con la biela y punto D con el balancín superior, con ejes de 10.5 mm. Alterna colores como en el visor: rojas en el grupo 0° y verdes en el grupo 180°.',
      'Balancín superior (plano 4): en el pivote O4, el eje de 45.8 mm que cruza del banco A al banco B.',
      'Cierra cada eje con un tapón en ambos extremos. Todas las articulaciones son de giro libre (agujeros Ø2.30); solo los tapones van a presión.',
      'Monta primero el banco interior A de cada lado y después el banco exterior B (espejo).',
    ],
    stack: ['Pared', 'P1 manivela / balancín inf.', 'P2 biela', 'P3 pata', 'P4 balancín sup.', 'Tapón'],
    pass: 'Gira cada manivela 360° despacio: ninguna pata choca con otra ni con el chasis, todas las articulaciones giran sin trabarse y siempre hay 4 patas apoyadas a la vez.',
    alerts: [
      ['tip', 'El banco A queda entre el núcleo y la pared interior. Si ya cerraste las paredes, quita los tapones de los 3 ejes puente y separa la pared para tener acceso.'],
      ['tip', 'Si un tapón queda flojo, pon una gota mínima de cianocrilato solo entre el tapón y la punta del eje, nunca en la articulación.'],
    ],
    checks: ['Banco A izquierdo (L1, L3)', 'Banco B izquierdo (L2, L4)', 'Banco A derecho (R1, R3)', 'Banco B derecho (R2, R4)', 'Tapones en todos los ejes', 'Prueba: 360° sin choques en ambos lados'],
    callouts: [['P1 manivela', 'leg:L4:crk'], ['P2 biela', 'leg:L4:coup'], ['P3 pata', 'leg:L4:leg'], ['P4 balancín sup.', 'leg:L4:upR']],
  },
  {
    title: 'Soldadura de la PCB KLANN V13 (LiPo 3S)',
    goal: 'Soldar la PCB V13 en el orden correcto, con todas las polaridades verificadas, antes de montarla.',
    show: ['pcb'], hl: ['pcb'],
    cam: { pos: [0, 178, 44], tgt: [0, 76, 0] },
    bom: [
      ['×1', 'PCB KLANN V13', '88.0 × 32.0 mm, 1 cara B.Cu', 'pcb'],
      ['×5', 'SMD cara de cobre', 'R1 10k, R2 100k, R3 22k, C1 y C3 100 nF', SMD],
      ['×3', 'Puentes de señal W1–W3', 'Alambre aislado AWG 26–30', SPOKE],
      ['×1', 'F1 PTC rearmable', '3 A / 30 V (o fusible aéreo 3 A)', '#facc15'],
      ['×1 + ×1', 'C4 / C2 electrolíticos', '47 µF 16 V / 220 µF 25 V', '#111827'],
      ['×1', 'D1 Schottky', '1N5819, banda = K', '#18181b'],
      ['×4', 'Conectores', 'J_SW, J_OLED, 2 × JST-XH-2P', '#ebeae4'],
      ['×1', 'Buck U5 MP1584', 'Ajustado a 5.00 V', '#047857'],
      ['×1', 'Coleta XT30 hembra', 'AWG 16–18 en J_BAT', '#facc15'],
    ],
    steps: [
      'Cara de cobre: suelda primero los 5 SMD (R1, R3 y C1 bajo U1; C3 bajo U2; R2 junto a C2). Son los más bajos y después quedan tapados por los módulos.',
      'Puentes por la cara superior, rectos y pegados a la placa: W1 (ADC) de (−2.10, +9.80) a (+7.74, +9.80); W2 (3V3) de (+1.00, +11.19) a (+5.99, +11.19); W3 (3V3) de (+6.80, −11.90) a (+12.50, −11.90).',
      'THT de arriba: F1; C4 con el + a la izquierda (patas abiertas a 2.54 mm); D1 de pie con la banda K a la izquierda; C2 con el + abajo; J_SW, J_OLED y los dos JST-XH-2P.',
      'Tiras hembra de U1 (ESP32-C3) y U2 (TB6612). Ajusta U5 (MP1584) a 5.00 V en banco y solo entonces suéldalo.',
      'Coleta XT30 en J_BAT: cable negro (−) en el pad izquierdo y rojo (+) en el derecho.',
    ],
    stack: ['SMD (cobre)', 'Puentes W1–W3', 'THT bajos', 'Conectores', 'Tiras hembra', 'U5 a 5.00 V', 'XT30'],
    pass: 'Revisa con lupa: ningún puente de estaño entre pads vecinos. Con el multímetro en continuidad, 0 pitidos entre VM y GND y entre V5 y GND.',
    alerts: [
      ['crit', 'Ajusta el MP1584 (U5) a 5.00 V en banco ANTES de soldarlo. De fábrica puede sacar hasta 12 V y quemar el ESP32 al instante.'],
      ['crit', 'Polaridad de J_BAT con 3S: − a la izquierda y + a la derecha. Invertida, D1 no protege y se queman C2, U5 y el TB6612.'],
      ['tip', 'Para los SMD 0805: estaña primero un pad, coloca la pieza con pinzas, suelda ese lado y después el otro.'],
    ],
    checks: ['5 SMD en la cara de cobre', 'Puentes W1, W2 y W3', 'F1, C4 (+ izq.), D1 (K izq.), C2 (+ abajo)', 'J_SW, J_OLED y 2 × JST-XH-2P', 'U5 medido a 5.00 V antes de soldar', 'XT30: − izq., + der.'],
    callouts: [['U5 buck: 5.00 V antes de soldar', 'pcb:U4'], ['J_BAT: − izq. / + der.', 'pcb:J_BAT'], ['D1: banda K', 'pcb:D1'], ['U1 ESP32-C3', 'pcb:U1']],
  },
  {
    title: 'Prueba "sin humo" de la PCB (6 puntos)',
    goal: 'Comprobar la placa con multímetro y fuente limitada antes de conectar la LiPo o los motores.',
    show: ['pcb'], hl: ['pcb'],
    cam: { pos: [28, 150, 88], tgt: [0, 76, 0] },
    bom: [
      ['×1', 'Multímetro', 'Continuidad y Vdc', '#94a3b8'],
      ['×1', 'Fuente de laboratorio', '12 V con límite de 100 mA', '#38bdf8'],
      ['×1', 'Cable USB-C', 'Para la prueba de D1', '#e2e8f0'],
    ],
    steps: [
      'Sin módulos, multímetro en continuidad: VM–GND, V5–GND y 3V3–GND deben estar ABIERTOS (sin pitido).',
      'Continuidad (< 1 Ω): J_BAT− con C2−, U2.GND_a y U1.GND (GND en estrella) y los dos aros de cada puente W1, W2 y W3.',
      'Solo con U5 montado: fuente de 12 V limitada a 100 mA en J_BAT. En C4 debes leer 4.7–4.8 V (5.00 V menos la caída de D1).',
      'Coloca U1, U2 y U3, sin motores: el consumo debe ser < 150 mA.',
      'Con J_SW abierto y el USB-C del ESP32 conectado: VM = 0 V (D1 bloquea el retorno hacia el buck).',
      'Bus I2C en reposo: SDA y SCL a 3.3 V, nunca a 5 V.',
    ],
    stack: null,
    pass: 'Los 6 puntos en verde. Si uno falla, desconecta la fuente y revisa ese punto antes de seguir: no pases al paso 8.',
    alerts: [
      ['crit', 'Nunca conectes la LiPo 3S directa hasta pasar los 6 puntos: una LiPo entrega decenas de amperios en un corto.'],
      ['tip', 'Si la fuente entra en límite de corriente en el punto 3, hay un corto o un componente invertido: revisa C4, C2 y D1.'],
    ],
    checks: ['VM–GND, V5–GND y 3V3–GND abiertos', 'GND en estrella y puentes W1–W3 con continuidad', '4.7–4.8 V en C4 con fuente limitada a 100 mA', 'Consumo < 150 mA con U1, U2 y U3', 'USB conectado + J_SW abierto: VM = 0 V', 'SDA y SCL = 3.3 V en reposo'],
    callouts: [['Medir 4.7–4.8 V en C4', 'pcb:U4'], ['VM–GND abierto', 'pcb:J_BAT'], ['SDA/SCL = 3.3 V', 'pcb:U3']],
  },
  {
    title: 'Montaje final y primer encendido (3S)',
    goal: 'Fijar la electrónica al chasis, conectar todo y hacer el primer encendido controlado.',
    show: ['*'], hl: ['pcb', 'lipo', 'oled', 'cap'],
    cam: { pos: [178, 128, 148], tgt: [0, 58, 0] },
    bom: [
      ['×4', 'Tornillo M2', 'Agujeros MH1–MH4 (±32, ±13)', '#94a3b8'],
      ['×4', 'Pasador de acero', 'Agujeros D2.4 mm (±38, ±14)', SPOKE],
      ['×1', 'IMU GY-521 (MPU-6050)', 'Plano, cinta doble cara', '#1d4ed8'],
      ['×1', 'OLED 0.96" I2C (0x3C)', '4 pines: SCL, SDA, GND, 3V3', 'oled'],
      ['×1', 'LiPo 3S + XT30', '9.9–12.6 V', 'lipo'],
    ],
    steps: [
      'Baja la PCB por los 4 pasadores de acero (agujeros D2.4 mm) y fíjala con 4 tornillos M2 en MH1–MH4, sin forzar la placa.',
      'Pega el GY-521 plano sobre la placa con cinta doble cara, con sus bordes paralelos a los ejes X/Y del chasis.',
      'Conecta J_MOT_R (arriba en la PCB, motor derecho) y J_MOT_L (abajo, motor izquierdo).',
      'Conecta la OLED en J_OLED en este orden: SCL, SDA, GND, 3V3. Revisa la serigrafía de tu módulo: algunas OLED traen VCC y GND cruzados.',
      'Conecta el interruptor en J_SW. Conecta la LiPo 3S con J_SW abierto y cierra J_SW con las patas en el aire.',
      'Firmware: VBAT_DIV = 5.5455 (divisor 100k / 22k) y duty_max = 6.0 / vbat, que da ≤ 48–50 % con 12.6 V.',
    ],
    stack: ['Bandeja', 'Pasadores + M2', 'PCB V13', 'Módulos', 'Conectores', 'LiPo'],
    pass: 'Con las patas en el aire, la OLED muestra la tensión de la batería y ambos lados giran hacia delante con duty bajo, sin ruido de engranajes.',
    alerts: [
      ['crit', 'No superes el 50 % de PWM con 3S: el N20 es de 6 V y a 12.6 V con duty mayor se quema el bobinado en segundos.'],
      ['tip', 'Calibra el ADC una vez: mide la LiPo con el multímetro y ajusta VBAT_KCAL = V_multímetro / V_leída.'],
    ],
    checks: ['PCB en 4 pasadores + 4 M2', 'GY-521 plano y paralelo a X/Y', 'J_MOT_R arriba y J_MOT_L abajo', 'OLED: SCL, SDA, GND, 3V3', 'Firmware con factor 5.5455 y duty_max', 'Primer encendido con las patas en el aire'],
    callouts: [['J_MOT_R arriba', 'pcb:J_MOT_B'], ['J_MOT_L abajo', 'pcb:J_MOT_A'], ['OLED 0x3C', 'oled'], ['LiPo 3S (XT30)', 'lipo']],
  },
];

// ============================================================ estado guardado
const blank = () => ({ step: 0, checks: {} });
let saved = blank();
try { saved = Object.assign(blank(), JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); } catch (e) { /* sin almacenamiento */ }
const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(saved)); } catch (e) { /* sin almacenamiento */ } };

// ============================================================ estructura del panel
const panel = document.createElement('aside');
panel.id = 'guide-panel';
panel.innerHTML = `
  <header class="g-head">
    <div class="g-row"><span class="g-kicker">MANUAL DE ARMADO · KLANN V13</span><button id="g-reset" class="g-link" title="Borra el checklist guardado">Reiniciar progreso</button></div>
    <div class="g-phases" id="g-phases"></div>
    <div class="g-title"><span id="g-num"></span><h2 id="g-title"></h2></div>
    <p class="g-goal" id="g-goal"></p>
  </header>
  <div class="g-body" id="g-body"></div>
  <nav class="g-nav">
    <button id="g-prev" class="g-btn">← Anterior</button>
    <span id="g-pos" class="g-pos"></span>
    <button id="g-next" class="g-btn g-primary">Siguiente →</button>
  </nav>`;
document.body.appendChild(panel);

const tools = document.createElement('div');
tools.id = 'guide-tools';
tools.innerHTML = `
  <button id="g-fan" class="g-tool" title="Separa las capas de las piezas del paso">💥 Ver explosión del paso</button>
  <button id="g-ghost" class="g-tool" title="Atenúa todavía más las piezas ya armadas">👁 Rayos X</button>
  <button id="g-callouts" class="g-tool active" title="Etiquetas numeradas sobre el modelo">📍 Etiquetas</button>
  <button id="g-cam" class="g-tool" title="Vuelve al ángulo óptimo del paso">🎯 Centrar vista del paso</button>`;
document.body.appendChild(tools);

const calloutLayer = document.createElement('div');
calloutLayer.id = 'guide-callouts';
document.body.appendChild(calloutLayer);

const phasesEl = panel.querySelector('#g-phases');
phasesEl.innerHTML = PHASES.map((ph, pi) => `
  <div class="g-phase" data-phase="${pi}"><div class="g-phase-name">${ph.name}</div>
    <div class="g-phase-steps">${ph.steps.map(i => `<button data-step="${i}" aria-label="Paso ${i + 1}">${i + 1}</button>`).join('')}</div></div>`).join('');

// ============================================================ grupos 3D
let A = null;
const G = {};                 // grupo -> [Object3D]
const FIT = new Map();        // objeto recolocado cada cuadro -> [eje, signo, plano]
const LEG = {};               // nombre de pata -> rig
const PCBREF = {};            // referencia de la PCB 3D -> Object3D
let groupsReady = false;
const SPRITES = [];           // etiquetas del simulador: se ocultan en la guia
const spriteVis = new Map();
const add = (k, o) => { if (o) (G[k] = G[k] || []).push(o); };

function buildGroups(P) {
  if (groupsReady || !A || !P) return;
  add('chasis', P.baseM); add('chasis', P.deckM); add('chasis', P.trayM);
  add('lipo', P.lipoGrp); add('cap', P.capGrp); add('oled', P.oledGrp); add('pcb', P.pcbRoot);
  for (const it of A.explodeZItems) { FIT.set(it.obj, ['z', 1, 1]); if (it.dzMax === 46) add('pcb', it.obj); }
  for (const it of A.explodeYItems) { FIT.set(it.obj, ['y', it.yS, 1]); add(it.dyMax === 8 ? 'motores' : 'engranajes', it.obj); }
  for (const w of A.wallRigs) { FIT.set(w.mesh, ['y', w.yS, w.bossesInward ? 1 : 2]); add('paredes', w.mesh); }
  for (const g of A.gearRigs) { FIT.set(g.mesh, ['y', g.yS, 1.5]); add(g.mesh.material === A.matPinion ? 'pinon' : 'engranajes', g.mesh); }
  const legPins = new Set();
  for (const lr of A.legRigs) {
    LEG[lr.lname] = lr;
    const out = lr.isA ? -lr.yS : lr.yS;                     // banco A crece hacia el nucleo, B hacia fuera
    [[lr.crk, 1], [lr.lowR, 1], [lr.coup, 2], [lr.leg, 3], [lr.upR, 4]].forEach(([o, pl]) => FIT.set(o, ['y', out, pl]));
    add('manivelas', lr.crk); add('balancines', lr.lowR); add('bielas', lr.coup); add('patas', lr.leg); add('balancines', lr.upR);
    for (const p of Object.values(lr.pins)) { add('pasadores', p); legPins.add(p); FIT.set(p, ['y', out, 0]); }
  }
  for (const n of A.capNodes) if (!legPins.has(n)) add(n.isMesh ? 'chasis' : 'ejes', n);
  const tagged = new Set(Object.values(G).flat());
  for (const c of A.robotRoot.children) if (!tagged.has(c)) add('otros', c);
  A.robotRoot.traverse(o => { const r = o.userData && o.userData.pcbRef; if (r && !PCBREF[r]) PCBREF[r] = o.parent && o.parent !== P.pcbRoot ? o.parent : o; });
  A.robotRoot.traverse(o => { if (o.isSprite) SPRITES.push(o); });
  groupsReady = true;
  if (on) applyStep(true); else render();
}

function groupColor(k) {
  if (!k) return '#94a3b8';
  if (k[0] === '#') return k;
  const [key, idx] = k.split(':');
  const list = G[key] || [];
  const o = list[+idx || 0] || list[0];
  let col = null;
  if (o) o.traverse(m => { if (!col && m.isMesh && m.material && m.material.color) col = (m.userData.gOrig || m.material).color; });
  return col ? '#' + col.getHexString() : '#94a3b8';
}

// ============================================================ materiales: ghost / glow
const ghostCache = new Map(), glowCache = new Map();
let ghostOpacity = 0.16;
function ghostOf(m) {
  let g = ghostCache.get(m);
  if (!g) { g = m.clone(); g.transparent = true; g.depthWrite = false; ghostCache.set(m, g); }
  g.opacity = ghostOpacity; return g;
}
function glowOf(m) {
  let g = glowCache.get(m);
  if (!g) {
    g = m.clone(); g.transparent = false; g.opacity = 1; g.depthWrite = true;
    if (g.emissive) { g.emissive = new A.THREE.Color(0x38bdf8); g.emissiveIntensity = 0.25; }
    glowCache.set(m, g);
  }
  return g;
}
function setLook(o, look) {
  o.traverse(m => {
    if (!m.isMesh || !m.material || Array.isArray(m.material)) return;
    if (!m.userData.gOrig) m.userData.gOrig = m.material;
    const base = m.userData.gOrig;
    m.material = look === 'ghost' ? ghostOf(base) : look === 'glow' ? glowOf(base) : base;
  });
}
function restoreAll() { for (const list of Object.values(G)) for (const o of list) setLook(o, 'orig'); }

// ============================================================ modo guia
let on = false, cur = Math.min(Math.max(saved.step | 0, 0), STEPS.length - 1);
let camAnim = null, stepStart = 0, fan = 0, fanTarget = 0, showCallouts = true, prev = null;

function stepGroups(s) { return s.show.includes('*') ? Object.keys(G) : s.show; }

function applyStep(keepCam) {
  if (!A) return;
  const s = STEPS[cur];
  if (groupsReady) {
    const shown = new Set(stepGroups(s)), hl = new Set(s.hl);
    for (const [k, list] of Object.entries(G)) for (const o of list) setLook(o, !shown.has(k) ? 'orig' : hl.has(k) ? 'glow' : 'ghost');
  }
  if (A.isXray()) A.applyXray(false);
  if (A.getExplode() > 0.05) A.setExplode(0);
  fanTarget = 0; fan = 0;
  stepStart = performance.now();
  if (!keepCam) frameStep();
  buildCallouts();
  render();
  saved.step = cur; save();
}

function frameStep() {
  if (!A) return;
  const T = A.THREE, s = STEPS[cur];
  const t0 = A.controls.target.clone(), t1 = new T.Vector3(...s.cam.tgt);
  const s0 = new T.Spherical().setFromVector3(A.camera.position.clone().sub(t0));
  const s1 = new T.Spherical().setFromVector3(new T.Vector3(...s.cam.pos).sub(t1));
  let dth = s1.theta - s0.theta;
  while (dth > Math.PI) dth -= 2 * Math.PI;
  while (dth < -Math.PI) dth += 2 * Math.PI;
  camAnim = { t0, t1, s0, s1, dth, start: performance.now() };
}

// ---------------- etiquetas 3D numeradas
let callouts = [];
function anchorOf(a) {
  const parts = a.split(':');
  if (parts[0] === 'leg') { const lr = LEG[parts[1]]; return lr ? lr[parts[2]] : null; }
  if (parts[0] === 'pcb' && parts[1]) return PCBREF[parts[1]] || (G.pcb || [])[0];
  const list = G[parts[0]] || [];
  return list[+parts[1] || 0] || list[0] || null;
}
function buildCallouts() {
  calloutLayer.innerHTML = '';
  callouts = STEPS[cur].callouts.map(([txt, a], i) => {
    const el = document.createElement('div');
    el.className = 'g-callout';
    el.innerHTML = `<b>${i + 1}</b><span>${esc(txt)}</span>`;
    calloutLayer.appendChild(el);
    return { el, a };
  });
}
const _v = { box: null, p: null };
function updateCallouts() {
  if (!_v.box) { _v.box = new A.THREE.Box3(); _v.p = new A.THREE.Vector3(); }
  const W = window.innerWidth, H = window.innerHeight;
  for (const c of callouts) {
    const o = groupsReady ? anchorOf(c.a) : null;
    if (!o || !showCallouts || !o.visible) { c.el.style.display = 'none'; continue; }
    _v.box.setFromObject(o); _v.box.getCenter(_v.p);
    _v.p.project(A.camera);
    if (_v.p.z > 1 || _v.p.z < -1) { c.el.style.display = 'none'; continue; }
    c.el.style.display = '';
    const x = Math.max(16, Math.min(W - c.el.offsetWidth + 8, ((_v.p.x + 1) / 2) * W));
    const y = Math.max(16, Math.min(H - 16, ((1 - _v.p.y) / 2) * H));
    c.el.style.transform = `translate(${x}px, ${y}px)`;
  }
}

// ---------------- bucle por cuadro (despues de la cinematica)
window.__klannGuideTick = (dt, now) => {
  if (!on || !groupsReady) return;
  const s = STEPS[cur];
  const shown = new Set(stepGroups(s));
  for (const [k, list] of Object.entries(G)) { const v = shown.has(k); for (const o of list) o.visible = v; }
  A.trailsGroup.visible = false; A.limitGroup.visible = false;
  for (const lr of A.legRigs) lr.ring.visible = false;
  for (const sp of SPRITES) { if (!spriteVis.has(sp)) spriteVis.set(sp, sp.visible); sp.visible = false; }

  // insercion: las piezas nuevas llegan desde 26 mm (explode -> assemble) y "Ver explosion" separa sus capas
  const k = Math.min(1, (performance.now() - stepStart) / 1300);
  const enter = 26 * Math.pow(1 - k, 3);
  fan += (fanTarget - fan) * Math.min(1, dt * 7);
  const hl = new Set(s.hl);
  for (const [key, list] of Object.entries(G)) {
    if (!hl.has(key)) continue;
    for (const o of list) {
      const f = FIT.get(o);
      if (!f) continue;
      const d = (enter + fan * (s.fan ? 6 : 10)) * (s.fan ? Math.max(f[2], 0.5) : 1);
      if (d > 0.01) o.position[f[0]] += f[1] * d;
    }
  }
  const pulse = 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(now / 280));
  for (const m of glowCache.values()) if (m.emissive) m.emissiveIntensity = pulse;

  if (camAnim) {
    const t = Math.min(1, (performance.now() - camAnim.start) / 1100);
    const e = t < 0.5 ? 4 * t ** 3 : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const { s0, s1 } = camAnim;
    A.controls.target.lerpVectors(camAnim.t0, camAnim.t1, e);
    const sp = new A.THREE.Spherical(s0.radius + (s1.radius - s0.radius) * e, s0.phi + (s1.phi - s0.phi) * e, s0.theta + camAnim.dth * e);
    A.camera.position.setFromSpherical(sp).add(A.controls.target);
    if (t >= 1) camAnim = null;
  }
  updateCallouts();
};

function enter() {
  if (on || !A) return;
  on = true; window.__klannGuideOn = true;
  prev = { walking: A.getWalking(), drive: A.getDrive(), xray: A.isXray(), trails: A.trailsGroup.visible, limit: A.limitGroup.visible };
  A.setActiveTab('3d');
  A.setDriveCmd('STOP'); A.setWalking(false);
  document.body.classList.add('guide-on');
  setTabs('guide');
  applyStep(false);
}
function exit(tab) {
  if (!on) return;
  on = false; window.__klannGuideOn = false;
  restoreAll();
  calloutLayer.innerHTML = ''; callouts = [];
  for (const list of Object.values(G)) for (const o of list) o.visible = true;
  for (const [sp, v] of spriteVis) sp.visible = v;
  spriteVis.clear();
  if (prev) {
    A.trailsGroup.visible = prev.trails; A.limitGroup.visible = prev.limit;
    if (A.isXray() !== prev.xray) A.applyXray(prev.xray);
    A.setWalking(prev.walking); A.setDriveCmd(prev.drive);
  }
  const caps = document.getElementById('chk-caps'); if (caps && !caps.checked) A.capNodes.forEach(n => { n.visible = false; });
  const pcbChk = document.getElementById('chk-pcb'); if (pcbChk && !pcbChk.checked && window.KLANN_PARTS) window.KLANN_PARTS.pcbRoot.visible = false;
  document.body.classList.remove('guide-on');
  setTabs(tab);
}
function setTabs(t) {
  document.getElementById('tab-guide').classList.toggle('active', t === 'guide');
  document.getElementById('tab-3d').classList.toggle('active', t === '3d');
  document.getElementById('tab-pcb').classList.toggle('active', t === 'pcb');
}

// ============================================================ render del panel
const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stepDone = (i) => { const c = saved.checks[i] || []; return STEPS[i].checks.length > 0 && STEPS[i].checks.every((_, j) => c[j]); };

function render() {
  const s = STEPS[cur];
  const ck = saved.checks[cur] || [];
  const done = s.checks.filter((_, j) => ck[j]).length;
  panel.querySelector('#g-num').textContent = `PASO ${cur + 1} / ${STEPS.length}`;
  panel.querySelector('#g-title').textContent = s.title;
  panel.querySelector('#g-goal').innerHTML = `<b>Objetivo:</b> ${esc(s.goal)}`;
  panel.querySelector('#g-pos').textContent = `${done}/${s.checks.length} ✓`;
  phasesEl.querySelectorAll('.g-phase').forEach((el, pi) => {
    const ph = PHASES[pi];
    el.classList.toggle('cur', ph.steps.includes(cur));
    el.classList.toggle('done', ph.steps.every(stepDone));
  });
  phasesEl.querySelectorAll('button').forEach(b => {
    const i = +b.dataset.step;
    b.classList.toggle('cur', i === cur); b.classList.toggle('done', stepDone(i));
  });

  const bom = s.bom.map(([q, n, spec, col]) => `
    <tr><td><span class="g-qty">${esc(q)}</span></td>
      <td><i class="g-dot" style="background:${groupColor(col)}"></i></td>
      <td><div class="g-pn">${esc(n)}</div><div class="g-spec">${esc(spec)}</div></td></tr>`).join('');
  const steps = s.steps.map(t => `<li>${esc(t)}</li>`).join('');
  const stack = s.stack ? `<div class="g-stack">${s.stack.map(x => `<span>${esc(x)}</span>`).join('<em>→</em>')}</div>` : '';
  const alerts = s.alerts.map(([t, txt]) => `<div class="g-alert ${t}"><div class="g-alert-h">${t === 'crit' ? '⚠️ CRÍTICO' : '💡 TIP DE ENSAMBLE'}</div>${esc(txt)}</div>`).join('');
  const checks = s.checks.map((c, i) => `<label class="g-check"><input type="checkbox" data-i="${i}" ${ck[i] ? 'checked' : ''}/><span>${esc(c)}</span></label>`).join('');
  const legend = s.callouts.map(([t], i) => `<span class="g-leg"><b>${i + 1}</b>${esc(t)}</span>`).join('');

  panel.querySelector('#g-body').innerHTML = `
    <section><h3>Piezas del paso <small>(BOM)</small></h3><table class="g-bom">${bom}</table></section>
    <section><h3>Instrucciones</h3><ol class="g-steps">${steps}</ol>${stack ? `<h4>Orden de apilamiento en el eje</h4>${stack}` : ''}</section>
    ${legend ? `<section><h3>Etiquetas en el modelo</h3><div class="g-legend">${legend}</div></section>` : ''}
    <section>${alerts}</section>
    <section><div class="g-pass"><div class="g-pass-h">✅ CRITERIO DE PASE</div>${esc(s.pass)}</div></section>
    <section><h3>Checklist <small>${done}/${s.checks.length}</small></h3>${checks}</section>`;
  panel.querySelector('#g-prev').disabled = cur === 0;
  panel.querySelector('#g-next').textContent = cur === STEPS.length - 1 ? '↺ Paso 1' : 'Siguiente →';
  document.getElementById('g-fan').classList.toggle('active', fanTarget > 0.5);
  document.getElementById('g-ghost').classList.toggle('active', ghostOpacity < 0.1);
  document.getElementById('g-callouts').classList.toggle('active', showCallouts);
}

// ============================================================ eventos
panel.addEventListener('change', (e) => {
  const i = e.target.dataset && e.target.dataset.i;
  if (i === undefined) return;
  const a = saved.checks[cur] = saved.checks[cur] || [];
  a[+i] = e.target.checked; save(); render();
});
const go = (i) => { cur = (i + STEPS.length) % STEPS.length; panel.querySelector('#g-body').scrollTop = 0; applyStep(false); };
panel.querySelector('#g-prev').addEventListener('click', () => { if (cur > 0) go(cur - 1); });
panel.querySelector('#g-next').addEventListener('click', () => go(cur + 1));
phasesEl.addEventListener('click', (e) => { const b = e.target.closest('button[data-step]'); if (b) go(+b.dataset.step); });
panel.querySelector('#g-reset').addEventListener('click', () => {
  if (!window.confirm('¿Borrar todas las casillas marcadas y volver al paso 1?')) return;
  saved = blank(); save(); go(0);
});
document.getElementById('g-fan').addEventListener('click', () => { fanTarget = fanTarget > 0.5 ? 0 : 1; render(); });
document.getElementById('g-ghost').addEventListener('click', () => {
  ghostOpacity = ghostOpacity < 0.1 ? 0.16 : 0.05;
  for (const g of ghostCache.values()) g.opacity = ghostOpacity;
  render();
});
document.getElementById('g-callouts').addEventListener('click', () => { showCallouts = !showCallouts; render(); });
document.getElementById('g-cam').addEventListener('click', () => frameStep());
window.addEventListener('keydown', (e) => {
  if (!on || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
  if (e.key === 'ArrowLeft' && cur > 0) { e.preventDefault(); go(cur - 1); }
});

// ============================================================ arranque
function init() {
  A = window.KLANN;
  document.getElementById('tab-guide').addEventListener('click', enter);
  document.getElementById('tab-3d').addEventListener('click', () => exit('3d'));
  document.getElementById('tab-pcb').addEventListener('click', () => exit('pcb'));
  if (window.KLANN_PARTS) buildGroups(window.KLANN_PARTS);
  window.addEventListener('klann-ready', (e) => buildGroups(e.detail));
  render();
  if (location.hash === '#guia') enter();
}
if (window.KLANN) init(); else window.addEventListener('klann-api', init, { once: true });
