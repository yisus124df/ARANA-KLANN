# GUIA DE ENSAMBLE - ARANA KLANN V13 (1 cara B.Cu, 88.0 x 32.0 mm, hibrida: THT + 5 SMD en la cara de cobre)

Estandar RAYO V7 llevado al contorno de la KLANN (chasis `cad_export_klann`). Bateria LiPo 3S (9.9 V corte, 11.1 V nominal, 12.6 V llena). Potencia (VBAT, VSW, VM, motores y retorno GND de bateria) a 1.50 mm; carriles norte de 5V y GND logico a 1.00 mm (aprobado: la franja sobre U1/U2 mide 5.46 mm).
Coordenadas en mm desde el centro de la placa (+X hacia el buck y los motores, +Y hacia arriba).

## 1. Fijaciones
| Agujero | Centro (placa) | Diametro | Zona sin cobre |
|---|---|---|---|
| MH1-MH4 (tornillos M2) | (+-32.0, +-13.0) | 2.2 NPTH | D5.6 |
| PIN1-PIN4 (pasadores de acero) | (+-38.0, +-14.0) | 2.4 NPTH | D4.4 |

Los 8 van en `Drill_NPTH.drl`; pads y aros en `Drill_PTH.drl`.

## 2. Mapa de pines del ESP32-C3 SuperMini
| senal | GPIO | destino | nota |
|---|---|---|---|
| SDA | GPIO5 | U3.SDA, J_OLED.SDA | Wire.begin(5, 6) |
| SCL | GPIO6 | U3.SCL, J_OLED.SCL | IMU 0x68, OLED 0x3C, 400 kHz |
| ADC bateria | GPIO4 | R2/R3/C1 | ADC1_CH4. Vbat = analogReadMilliVolts(4) * 5.5455 / 1000 |
| PWMA | GPIO20 | U2.PWMA | LEDC 20 kHz. GPIO20 = U0RXD: la ROM no lo maneja al arrancar |
| AIN2 | GPIO21 | U2.AIN2 | GPIO21 = U0TXD: saca texto de la ROM al arrancar; inofensivo con STBY en bajo |
| AIN1 | GPIO10 | U2.AIN1 |  |
| STBY | GPIO7 | U2.STBY, R1 10k a GND | Ponlo en alto solo despues de configurar los demas pines |
| BIN1 | GPIO3 | U2.BIN1 |  |
| BIN2 | GPIO1 | U2.BIN2 |  |
| PWMB | GPIO0 | U2.PWMB | LEDC 20 kHz |
| (no usados) | GPIO2, GPIO8, GPIO9 | - | Strapping: sin carga. GPIO9 = boton BOOT |

## 3. Bloque para el firmware
```cpp
// ARANA KLANN V13 - mapa de pines y constantes (LiPo 3S)
#define PIN_SDA      5      // I2C compartido: MPU-6050 (0x68) + OLED 0.96" (0x3C), 3.3 V
#define PIN_SCL      6
#define I2C_HZ       400000
#define PIN_VBAT     4      // ADC1_CH4, divisor R2 100k / R3 22k + C1 100 nF (GND en estrella a U1)
#define PIN_PWMA     20     // motor A (J_MOT_L), LEDC
#define PIN_AIN1     10
#define PIN_AIN2     21
#define PIN_PWMB     0      // motor B (J_MOT_R), LEDC
#define PIN_BIN1     3
#define PIN_BIN2     1
#define PIN_STBY     7      // R1 10k a GND: motores apagados durante el arranque
#define PWM_HZ       20000
#define PWM_BITS     10
#define IMU_ADDR     0x68
#define OLED_ADDR    0x3C
#define VBAT_DIV     5.5455f   // (R2 + R3) / R3
#define VBAT_KCAL    1.000f    // = V_multimetro / V_leida (calibrar 1 vez)
#define VBAT_EMPTY   9.90f
#define VBAT_FULL    12.60f
#define MOTOR_VNOM   6.0f      // N20 6 V 30:1 -> duty_max = MOTOR_VNOM / vbat
// GPIO2, GPIO8 y GPIO9 son de strapping: sin conexion. GY-521 INT: sin conectar.
```
Lectura, porcentaje y limite de PWM (llamar cada 50 ms; IIR para que la OLED no parpadee):
```cpp
analogSetPinAttenuation(PIN_VBAT, ADC_11db);   // rango lineal 0-2.5 V
float vbat_f = 0;
float vbat_read() {
  uint32_t mv = 0; for (int i = 0; i < 16; i++) mv += analogReadMilliVolts(PIN_VBAT);
  float vbat = (mv / 16.0f) * 5.545f / 1000.0f * VBAT_KCAL;
  vbat_f = (vbat_f == 0) ? vbat : vbat_f + 0.1f * (vbat - vbat_f);
  return vbat_f;
}
int   vbat_pct(float vbat) { return constrain((vbat - 9.9f) / (12.6f - 9.9f) * 100.0f, 0, 100); }
float duty_max(float vbat) { return min(1.0f, MOTOR_VNOM / vbat); }   // ~48 % a 12.6 V, ~61 % a 9.9 V
```
ADC: 12.6 V -> 2.27 V, 13.1 V -> 2.35 V, 9.9 V -> 1.79 V (todo <= 2.50 V).
Calibracion: con la bateria cargada mide VM en C2+ con el multimetro (motores parados) y pon `VBAT_KCAL = V_multimetro / vbat_read()`.

Lazo PID/LQR: INT del GY-521 sin conectar (los 10 GPIO que no son de strapping estan ocupados). Usa un timer de 500 Hz con `DLPF_CFG = 3` (44 Hz) y lee el bit DATA_RDY (registro 0x3A) por I2C si quieres sincronia exacta. PWM con LEDC a 20 kHz / 10 bits. Sube STBY solo despues de configurar AIN/BIN/PWM.

## 4. Puentes de alambre (cara superior)
| id | red | de | a | x_ini | y_ini | x_fin | y_fin | longitud_mm | orientacion | calibre | pasa_sobre |
|---|---|---|---|---|---|---|---|---|---|---|---|
| W1 | ADC | aro L1 (fin del carril ADC, entre U1 y U2) | aro L2 (sobre U2, junto al carril ADC) | -2.10 | 9.80 | 7.74 | 9.80 | 9.8 | horizontal | AWG 28-30 aislado (ADC, < 1 mA) | GND (bajada a GND_c/OLED, x=3.45); 3V3 (bajada al OLED, x=5.99) |
| W2 | V3V3 | aro L3 (fin del carril 3V3) | aro L4 (bajada 3V3) | 1.00 | 11.19 | 5.99 | 11.19 | 5.0 | horizontal | AWG 26-28 aislado (3V3 logico, ~20 mA) | GND (bajada a GND_c/OLED, x=3.45) |
| W3 | V3V3 | aro L5 (3V3, junto al OLED) | aro L6 (3V3 hacia U2.VCC) | 6.80 | -11.90 | 12.50 | -11.90 | 5.7 | horizontal | AWG 26-28 aislado (3V3 logico, ~5 mA) | GND retorno de bateria 1.5 mm (x=9.0) |

Todos son de senal: VBAT, VSW, VM, 5V, GND y motores van 100 % en cobre. Usa alambre aislado pegado a la placa.

## 5. Lista de materiales
| ref | cant | valor / pieza | Huella / Codigo EasyEDA | LCSC | nota |
|---|---|---|---|---|---|
| U1 | 1 | ESP32-C3 SuperMini (modulo) | 2x HDR-TH_8P-P2.54-V-F, filas a 16.0 mm | C27438 x2 (hembra 1x8) | USB hacia el GY-521 (-X); antena sin cobre debajo. MEDIR la separacion de filas |
| U2 | 1 | Modulo TB6612FNG 2x8 | 2x HDR-TH_8P-P2.54-V-F, filas a 15.24 mm | C27438 x2 (hembra 1x8) | Fila de control hacia U1, fila de motores hacia el buck. VCC = 3.3 V |
| U3 | 1 | GY-521 MPU-6050 (modulo) | HDR-TH_8P-P2.54-V-F (o pines soldados) | C27438 | Montado PLANO al borde. VCC a 5 V (su LDO -> 3.3 V); AD0 al aire = 0x68 |
| U5 | 1 | Modulo buck MP1584EN 22.9x16.6 | 8 pines 2.54 en las esquinas (2 por esquina) | - | AJUSTAR A 5.00 V en banco ANTES de montarlo |
| J_MOT_L | 1 | JST XH 2P vertical (motor izquierdo A1/A2) | CONN-TH_2P-P2.50_B2B-XH-A | C158012 | Borde derecho, enchufe desde arriba |
| J_MOT_R | 1 | JST XH 2P vertical (motor derecho B2/B1) | CONN-TH_2P-P2.50_B2B-XH-A | C158012 | Borde derecho, enchufe desde arriba |
| J_BAT | 1 | 2 pads paso 5.08 para coleta XT30 hembra (AWG 16-18) | HDR-TH_2P-P5.08 (pads D2.3, taladro 1.3) | - (coleta XT30) | LiPo 3S 9.9-12.6 V. - a la izquierda, + a la derecha. Retorno GND en cobre 1.5 mm hasta U2.GND_a |
| J_SW | 1 | Tira macho 1x2 2.54 -> interruptor >= 3 A en el chasis | HDR-TH_2P-P2.54-V-M | C492401 | Corta VBAT antes de F1. Cable AWG 22 |
| F1 | 1 | PTC rearmable 3 A hold / 30 V radial (Bourns MF-R300) | RAD-0.2 (paso 5.08, taladro 1.0) | C3762410 | Entre J_SW y VM |
| C2 | 1 | 220 uF / 25 V electrolitico low-ESR 6.3x11 (Rubycon 25YXJ) | CAP-TH_BD6.3-P2.50-D0.8-FD | C88729 | Bulk de VM en la entrada del buck. + abajo |
| C3 | 1 | 100 nF / 50 V X7R 0805 | C0805 (cara de cobre) | C49678 | Desacople en U2.VM. SMD: entre U2 y U5 hay 1.3 mm, un radial pide 2.6 |
| C4 | 1 | 47 uF / 16 V electrolitico 5x11 (Rubycon 16YXJ) | CAP-TH_BD5.0-P2.54 (abrir patas de 2.0 a 2.54) | C432370 | Riel 5 V en el pin 5V de U1, cuerpo hacia arriba del borde |
| D1 | 1 | 1N5819 Schottky 1 A / 40 V, DE PIE | DO-41 vertical paso 2.54 (D1.0) | C402218 | Banda (K) hacia la izquierda (marca K) |
| R2 | 1 | 100 kohm 1 % 0805 | R0805 (cara de cobre) | C149504 | Divisor alto, desde VM (junto a C2+). SMD: en la esquina no cabe de pie |
| R3 | 1 | 22 kohm 1 % 0805 | R0805 (cara de cobre, bajo U1) | C17560 | Divisor bajo: 12.6 V -> 2.27 V; GND en estrella a U1.GND |
| C1 | 1 | 100 nF / 50 V X7R 0805 | C0805 (cara de cobre, bajo U1) | C49678 | Filtro del ADC junto a GPIO4; GND en estrella a U1.GND |
| J_OLED | 1 | Tira macho 1x4 2.54 | HDR-TH_4P-P2.54-V-M | C492403 | Orden SCL, SDA, GND, 3V3 -> 2 Dupont de 2 vias |
| W1-W3 | 3 | Puentes de alambre aislado (ADC y 3V3 logico, ninguno de potencia) | aros D1.6 / 0.8 mm (L1-L6) | - | Rectos, horizontales, sobre la cara superior |
| R1 | 1 | 10 kohm 1 % 0805 | R0805 (cara de cobre, bajo U1) | C17414 | Pull-down de STBY (GPIO7): motores apagados durante el arranque |
| Motores | 2 | N20 6 V 30:1 + conector XH hembra | - | - | 100 nF ceramico en los bornes de cada motor. PWM <= 50 % con 12.6 V |
| MH1-4 / PIN1-4 | 8 | Tornillos M2 / pasadores D2 del chasis V8 | D2.2 / D2.4 | - | (+-32, +-13) zona sin cobre D5.6; (+-38, +-14) D4.4 |

## 6. Taladros
| diametro_mm | cantidad | elementos |
|---|---|---|
| 0.80 | 10 | C4.+ C4.- C2.- C2.+ L1 L2 L3 L4 L5 L6 |
| 1.00 | 62 | U1.5V U1.GND U1.3V3 U1.GPIO4 U1.GPIO3 U1.GPIO2 U1.GPIO1 U1.GPIO0 U1.GPIO5 U1.GPIO6 U1.GPIO7 U1.GPIO8 U1.GPIO9 U1.GPIO10 U1.GPIO20 U1.GPIO21 U2.PWMA U2.AIN2 U2.AIN1 U2.STBY U2.BIN1 U2.BIN2 U2.PWMB U2.GND_c U2.VM U2.VCC U2.GND_a U2.AO1 U2.AO2 U2.BO2 U2.BO1 U2.GND_b U3.VCC U3.GND U3.SCL U3.SDA U3.XDA U3.XCL U3.AD0 U3.INT U5.OUT-a U5.OUT-b U5.OUT+a U5.OUT+b U5.IN-a U5.IN-b U5.IN+a U5.IN+b J_OLED.SCL J_OLED.SDA J_OLED.GND J_OLED.3V3 J_MOT_R.BO1 J_MOT_R.BO2 J_MOT_L.AO2 J_MOT_L.AO1 D1.K D1.A J_SW.1 J_SW.2 F1.1 F1.2 |
| 1.30 | 2 | J_BAT.- J_BAT.+ |
| 2.20 | 4 | M2(-32,+13) M2(+32,+13) M2(-32,-13) M2(+32,-13) |
| 2.40 | 4 | PIN(-38,+14) PIN(+38,+14) PIN(-38,-14) PIN(+38,-14) |

## 7. Montaje
1. SMD en la cara de cobre, antes que todo: R1 10k, R3 22k y C1 100 nF (bajo U1), C3 100 nF (bajo U2, en VM), R2 100k (junto a C2+).
2. Puentes W1, W2 y W3 (alambre aislado, recto, pegado a la placa).
3. F1 (MF-R300), C4 47 uF (+ a la izquierda, patas abiertas a 2.54), D1 de pie con la banda (K) a la izquierda, C2 220 uF (+ abajo).
4. J_SW, J_OLED, J_MOT_L y J_MOT_R (JST XH).
5. Hembras 1x8 de U1 y U2. U3 (GY-521) PLANO, rigido (cinta doble cara) y con los bordes paralelos a los de la placa.
6. U5 ajustado a 5.00 V en banco ANTES de soldarlo.
7. Coleta XT30 hembra en J_BAT (- izquierda, + derecha). Interruptor >= 3 A en J_SW. Motores N20 con 100 nF en los bornes.

## 8. Prueba sin humo
1. Sin modulos, multimetro: ABIERTO entre VM-GND, V5-GND, 3V3-GND, VBAT-GND y V5-VM.
2. CERRADO (< 1 ohm): J_BAT- con C2-, U2.GND_a y U1.GND; los extremos de cada puente; con J_SW puenteado, J_BAT+ con C2+.
3. Fuente 12 V limitada a 100 mA solo con U5: 4.7-4.8 V en C4 (5.00 V menos D1).
4. Anade U1, U2 y U3: < 150 mA sin motores; SDA y SCL en reposo = 3.3 V (nunca 5 V).
5. Con J_SW abierto y USB conectado: VM = 0 V (D1 bloquea el retorno al buck). Programa siempre con J_SW abierto.
6. Primer arranque de motores con duty_max = 6.0 / vbat.

## 9. Avisos
- SMD que quedan (no caben en THT sin romper reglas): C1, R1, R3 bajo U1; C3 entre U2 y U5 (1.3 mm libres, un radial pide 2.6); R2 en la esquina de C2 (de pie no cabe a 1 mm del borde). C5 se elimina: el modulo TB6612 ya trae sus 10 uF en VM y C2 + C3 cubren el bulk.
- Retorno de bateria: J_BAT- sube en 1.5 mm hasta U2.GND_a y sigue en 1.5 mm hasta U5.IN- y C2-. El GND logico (U1, GY, OLED, R3/C1/R1) vuelve por la bajada de 1.0 mm a J_BAT- (estrella), sin compartir tramo con los motores.
- W3 (3V3 hacia U2.VCC) cruza por encima de ese retorno: es el unico cruce posible porque VCC esta entre VM y GND_a en la fila del TB6612.
- Filas del SuperMini a 16.0 mm y del TB6612 a 15.24 mm: imprime la pagina 3 al 100 % y apoya los modulos reales antes de planchar.
- El USB-C mira hacia el GY-521 (montado plano); el cable entra por encima. La ventana de la antena queda sin cobre.
