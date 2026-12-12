# REPORTE DE VALIDACION - ARANA KLANN V13 (LiPo 3S)

Validador independiente `validar_pcb_klann_v13.py`: lee solo el JSON de EasyEDA, los dos Excellon y el BOM; la netlist esperada, las fijaciones del chasis y las reglas estan escritas a mano dentro del script.

| Estado | Regla | Valor medido |
|---|---|---|
| PASS | netlist = esperada (21 redes) | 21 redes, 71 pads conectados; diferencias: ninguna |
| PASS | GPIO2/8/9 sin conexion (strapping) | U1.GPIO2, U1.GPIO8, U1.GPIO9 |
| PASS | 0 cortocircuitos | 0 |
| PASS | separacion cobre-cobre >= 0.45 mm | 0.450 mm (AIN1 / STBY), resolucion 0.025 mm |
| PASS | plano GND a cobre ajeno >= 0.50 mm | 0.535 mm |
| PASS | cobre a borde >= 1.0 mm | 1.000 mm |
| PASS | zonas libres de tornillos M2 (r >= 2.8) y pasadores (r >= 2.2) | (-32,13) D2.2001480000000004: 3.625 mm; (32,13) D2.2001480000000004: 2.941 mm; (-32,-13) D2.2001480000000004: 5.5 mm; (32,-13) D2.2001480000000004: 2.875 mm; (-38,14) D2.399792: 4.625 mm; (38,14) D2.399792: 4.182 mm; (-38,-14) D2.399792: 5.591 mm; (38,-14) D2.399792: 2.274 mm |
| PASS | ventana de antena sin cobre | x -6.87..-4.11, y +-3.6: 0 px de cobre |
| PASS | 0 redes abiertas SIN uniones internas de modulos (GND 100 % en cobre) | 21 redes, 71 pads; abiertas: 0 |
| PASS | potencia VBAT/VSW/VM/motores = 1.50 mm (todas las pistas) | [1.5] |
| PASS | senal y logica >= 1.00 mm (5V/GND norte a 1.00 aprobado) | [1.0, 1.5] |
| PASS | retorno de bateria en cobre 1.5 mm: J_BAT- -> U2.GND_a -> U5.IN- -> C2- | J_BAT.- -> U2.GND_a -> U5.IN-a -> U5.IN-b -> C2.- |
| PASS | GND estrella: R3-, C1-, R1- a U1.GND por cobre logico, sin tramos del retorno de motores | R3.2, C1.2, R1.2 -> U1.GND |
| PASS | angulos de pista solo 0/45/90/135 grados | [0.0, 45.0, 90.0, 135.0] |
| PASS | 0 uniones en angulo agudo (acid traps) | 0 |
| PASS | plano GND sin astillas de < 0.5 mm de ancho | 0 zonas > 0.15 mm2 (las esquinas de los radios termicos no cuentan) |
| PASS | puentes de alambre <= 3 (solo senal) | 3 |
| PASS | puentes rectos H/V y <= 20 mm | ADC 9.8 mm; V3V3 5.0 mm; V3V3 5.7 mm |
| PASS | 0 puentes de potencia (VBAT/VM/5V/GND/motores) | ADC, V3V3, V3V3 (3V3 logico aprobado) |
| PASS | puentes sobre aros y no sobre modulos | [('ADC', []), ('V3V3', []), ('V3V3', [])] |
| PASS | 0 componentes de la cara superior debajo de modulos | 0 |
| PASS | SMD de la cara de cobre bajo silueta de modulo (permitido) | C3@U2, R3@U1, C1@U1, R1@U1 |
| PASS | 0 choques entre cuerpos THT | 0 |
| PASS | XH de motor en el borde (cuerpo a <= 1 mm del canto) y fuera de tornillos | [('J_MOT_L', 0.85), ('J_MOT_R', 0.85)] |
| PASS | serigrafia: 0 textos solapados | 0 |
| PASS | serigrafia: 0 textos sobre pads/agujeros | 0 |
| PASS | serigrafia: textos dentro de la placa | 0 |
| PASS | etiquetas obligatorias presentes | todas |
| PASS | altura de texto >= 1.0 mm y trazo >= 0.25 mm | texto min 1.00 mm, linea min 0.25 mm |
| PASS | Drill_PTH = pads THT + aros; Drill_NPTH = 4 M2 + 4 pasadores | PTH 74, NPTH 8 |
| PASS | SMD solo donde no cabe THT (C1, C3, R1, R2, R3) | C1, C3, R1, R2, R3 |
| PASS | pads con taladro >= 0.4 mm de anillo | anillo minimo 0.40 mm |
| PASS | IPC-2221: 1.5 mm / 35 um, stall de 2 N20 (3 A) con dT <= 10 C | I10C = 3.21 A, I20C = 4.35 A; VM media 1.69 A, stall 3.00 A + buck 0.19 A |
| PASS | logica 3.3 V: ESP32 -> TB6612 (VIH = 0.7 VCC) | VOH min ~2.64 V >= VIH 2.31 V |
| PASS | ADC 3S: 12.6 V -> <= 2.5 V, factor 5.5455 (R2/R3 leidos del BOM) | R2 100k / R3 22k, factor 5.5455: 12.6 V -> 2.27 V, 9.9 V -> 1.79 V |
| PASS | I2C a 3.3 V (pull-ups del GY-521 a su LDO; OLED a 3V3) | ningun pull-up a 5 V en el bus (verificar con multimetro: SDA/SCL en reposo = 3.3 V) |

Resultado: 36/36 PASS.
