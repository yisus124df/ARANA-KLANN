/**
 * KLANN V8 — MOTOR DE SIMULACIÓN ELÉCTRICA Y ELECTROMECÁNICA ELEMENTO POR ELEMENTO
 * Ecuaciones diferenciales en tiempo real acopladas a la cinemática 3D de la Araña Klann V8:
 *   1. LiPo Tattu 3S 550mAh 95C (curva no lineal 12.6V->9.9V + R_int = 45 mOhm -> voltage sag)
 *   2. SW1 + Bulk C2 (470 uF, ESR 0.12 Ohm) + C3 (100 nF) -> inrush real + rizado PWM VM
 *   3. Buck Mini360 (5.0V, eta=88%) + D1 1N5819 (bloqueo inverso USB-C) + LDO ESP32-C3 (3.3V + brownout < 2.7V)
 *   4. Divisor R2 (100k) / R3 (27k) + C1 (100 nF, tau = 2.13 ms) -> GPIO4 ADC 12 bits (0-4095)
 *   5. TB6612FNG (R_DS(on)=0.5 Ohm, T_j termica) + R1 (10k STBY pull-down) + 2x N20 DC ODE (Ra, La, Ke, Kt)
 *   6. Bus I2C 400 kHz (GPIO6/7): MPU-6050 (0x68) + OLED SSD1306 (0x3C, consumo dinamico por pixeles)
 */

export class KlannPCBSimulator {
  constructor() {
    // Physical constants
    this.R_INT_LIPO = 0.045;      // 45 mOhm LiPo 3S 550mAh 95C
    this.R_SW1      = 0.030;      // 30 mOhm switch contact resistance
    this.C2_VAL     = 470e-6;     // 470 uF bulk cap
    this.C2_ESR     = 0.12;       // 0.12 Ohm ESR
    this.C3_VAL     = 100e-9;     // 100 nF ceramic VM
    this.BUCK_ETA   = 0.88;       // Mini360 efficiency ~88%
    this.R2_OHM     = 100e3;      // 100 kOhm upper divider
    this.R3_OHM     = 27e3;       // 27 kOhm lower divider
    this.C1_ADC     = 100e-9;     // 100 nF ADC filter -> tau = 2.126 ms
    this.TAU_ADC    = ((100e3 * 27e3) / (100e3 + 27e3)) * 100e-9;
    this.R_STBY     = 10e3;       // 10 kOhm pull-down
    this.RDS_ON_TB  = 0.50;       // TB6612FNG high+low H-bridge R_DS(on)
    this.R_MOT_A    = 13.2;       // 12V N20 armature resistance (stall ~0.82A @ 11.1V)
    this.L_MOT_A    = 0.0022;     // 2.2 mH armature inductance
    this.KE_MOT     = 0.0068;     // V / (rad/s) back-EMF constant (at motor shaft ~1400 rad/s)
    this.KT_MOT     = 0.0068;     // N*m / A torque constant
    this.J_MOT      = 1.8e-6;     // Rotor + gearbox reflected inertia
    this.B_MOT      = 1.2e-6;     // Viscous friction
    this.T_AMB      = 25.0;       // Ambient 25 °C

    // Interactive Fault / Control State
    this.faults = {
      sw1On: true,
      noC2: false,
      stall: false,
      lowBatt: false,
      usbConnected: false,
      noMotorCaps: false,
    };

    // Dynamic Electrical State Variables (ODE)
    this.soc = 0.72;              // 0..1 (~11.80 V nominal)
    this.vOc = 11.80;             // Open-circuit 3S voltage
    this.vBat = 11.80;            // Loaded battery terminal voltage
    this.vM = 11.78;              // Main bus VM (after SW1 & C2)
    this.vMRipple = 0.02;         // Peak-to-peak switching ripple on VM
    this.vC2 = 11.78;             // Capacitor C2 internal voltage
    this.iInrush = 0.0;           // Instantaneous inrush current into C2
    this.iBat = 0.05;             // Total battery current (A)
    this.v5Buck = 5.00;           // Mini360 output
    this.i5Buck = 0.06;           // Buck output current
    this.iBuckIn = 0.03;          // Buck input current from VM
    this.v5Mcu = 4.68;            // ESP32-C3 5V pin (after D1 or from USB-C)
    this.iD1 = 0.06;              // Current through Schottky D1 (0 when USB blocks!)
    this.vfD1 = 0.32;             // Forward drop of 1N5819
    this.d1ReverseBlocked = false;
    this.v3v3 = 3.30;             // ESP32-C3 LDO 3.3V output
    this.i3v3 = 0.058;            // Total 3.3V load (ESP32 + MPU + OLED + TB logic)
    this.iOledMa = 14.0;          // Dynamic OLED current (mA)
    this.brownout = false;
    this.brownoutTimer = 0.0;
    this.lowBattCutoff = false;
    this.stbyHigh = true;

    // ADC RC Filter state
    this.vAdc = 11.78 * (27 / 127);
    this.adcRaw12 = Math.round((this.vAdc / 3.10) * 4095);
    this.vBatMeasured = 11.78;

    // Dual N20 Electromechanical ODE state
    this.motA = { i: 0.0, omega: 0.0, duty: 0.0, vEff: 0.0, pDiss: 0.0, brake: false };
    this.motB = { i: 0.0, omega: 0.0, duty: 0.0, vEff: 0.0, pDiss: 0.0, brake: false };

    // Thermal states (°C)
    this.tempTB   = 27.5;
    this.tempBuck = 29.0;
    this.tempD1   = 26.5;
    this.tempMcu  = 33.0;
    this.tempMotA = 27.0;
    this.tempMotB = 27.0;

    // EMI & I2C Bus State
    this.emiNoiseMv = 14.0;
    this.i2cClockKhz = 400;
    this.i2cOk = true;
    this.i2cFrames = [];
    this._i2cAccum = 0;
    this._simTime = 0;

    // 4-Channel Oscilloscope Ring Buffer (400 samples)
    this.SCOPE_LEN = 360;
    this.scope = {
      vm:    new Float32Array(this.SCOPE_LEN).fill(11.8),
      v5:    new Float32Array(this.SCOPE_LEN).fill(4.7),
      v33:   new Float32Array(this.SCOPE_LEN).fill(3.3),
      iA:    new Float32Array(this.SCOPE_LEN).fill(0.0),
      iB:    new Float32Array(this.SCOPE_LEN).fill(0.0),
      pwm:   new Float32Array(this.SCOPE_LEN).fill(0.0),
      vadc:  new Float32Array(this.SCOPE_LEN).fill(2.5),
      idx:   0,
      paused: false,
    };

    this._prevSw1 = true;
    this._prevVSlider = 11.80;
    this.selectedRef = "U2"; // Default inspected component
    this.layout = null;      // Loaded from /pcb/pcb_layout_live.json
  }

  /** Realistic non-linear 3S LiPo open-circuit voltage curve (SoC in [0, 1]) */
  socToVoc(soc) {
    const s = Math.max(0, Math.min(1, soc));
    // 3S Tattu 550mAh curve: flat plateau around 11.2-11.6V, steep knee below 15% and above 90%
    const vCell = 3.25 + 0.55 * s + 0.28 * Math.pow(s, 3) + 0.12 * Math.tanh((s - 0.12) * 8.0);
    return Math.max(9.60, Math.min(12.60, 3.0 * vCell));
  }

  setBatteryVoltageManual(vTarget) {
    this._prevVSlider = vTarget;
    this.vOc = Math.max(9.60, Math.min(12.60, vTarget));
    // Approximate inverse SoC
    this.soc = Math.max(0, Math.min(1, (this.vOc - 9.85) / (12.60 - 9.85)));
    if (vTarget > 10.05) this.faults.lowBatt = false;
  }

  triggerFault(name, value) {
    if (name === "sw1On") {
      const wasOff = !this.faults.sw1On;
      this.faults.sw1On = value;
      if (wasOff && value) {
        // Real inrush spike when closing SW1 into discharged C2!
        const rTot = this.R_INT_LIPO + this.R_SW1 + (this.faults.noC2 ? 0.40 : this.C2_ESR);
        const dv = Math.max(0, this.vOc - this.vC2);
        this.iInrush = Math.min(18.0, dv / rTot);
      }
    } else if (name === "lowBatt") {
      this.faults.lowBatt = value;
      if (value) {
        this.vOc = 9.75;
        this.soc = 0.02;
      } else {
        this.vOc = Math.max(11.40, this._prevVSlider);
        this.soc = (this.vOc - 9.85) / (12.60 - 9.85);
      }
    } else {
      this.faults[name] = value;
    }
  }

  /**
   * Advances all electrical & electromechanical ODEs by `dtFrame` seconds using sub-steps.
   * Returns live electrical feedback for the 3D Klann robot & OLED!
   */
  step(dtFrame, pwmCmdL, pwmCmdR, pitchDeg, rollDeg, oledLitRatio = 0.22) {
    const dt = Math.min(0.04, Math.max(0.001, dtFrame));
    const SUB = 10;
    const h = dt / SUB;

    // Slight realistic battery discharge from 550 mAh capacity (accelerated 1x real time)
    if (this.faults.sw1On && !this.faults.lowBatt) {
      const dAh = (this.iBat * dt) / 3600.0;
      this.soc = Math.max(0.0, this.soc - dAh / 0.550);
    }

    const vOcEff = this.faults.lowBatt ? 9.72 : this.vOc;

    // Dynamic OLED current (8 mA base + up to 18 mA proportional to lit pixels)
    this.iOledMa = this.v3v3 > 2.75 ? (7.5 + oledLitRatio * 22.0) : 0.0;

    for (let s = 0; s < SUB; s++) {
      this._simTime += h;

      // 1) Inrush & Bulk Capacitor C2 + C3 dynamics on VM
      const cEff = this.faults.noC2 ? this.C3_VAL : (this.C2_VAL + this.C3_VAL);
      const rSrc = this.R_INT_LIPO + this.R_SW1;

      // Determine STBY state (pulled LOW by R1=10k if brownout, lowBatt cutoff, or MCU off!)
      this.lowBattCutoff = (this.vBatMeasured <= 9.95) || this.faults.lowBatt;
      const mcuAlive = (this.v3v3 >= 2.70) && (this.brownoutTimer <= 0);
      this.stbyHigh = mcuAlive && !this.lowBattCutoff && ((Math.abs(pwmCmdL) + Math.abs(pwmCmdR)) > 1 || this.faults.stall);

      // Duty cycle [-1..+1]
      const dA = this.stbyHigh ? (pwmCmdL / 255.0) : 0.0;
      const dB = this.stbyHigh ? (pwmCmdR / 255.0) : 0.0;

      // 2) Electromechanical ODE for Motor A (Left) & Motor B (Right) — Exact Unconditionally Stable Exponential Integrator!
      const stepMotor = (m, duty) => {
        m.duty = duty;
        m.brake = this.stbyHigh && Math.abs(duty) < 0.02;
        const vApp = this.faults.sw1On ? (duty * this.vM) : 0.0;
        m.vEff = vApp;
        const rTotal = this.R_MOT_A + this.RDS_ON_TB;

        // Armature electrical ODE: L dI/dt + I*R = V_eff - Ke*omega -> exact exponential step (stable for tau_e = 0.16 ms!)
        const tauE = this.L_MOT_A / rTotal;
        const iInf = (vApp - this.KE_MOT * m.omega) / rTotal;
        const alphaE = 1.0 - Math.exp(-h / tauE);
        m.i += (iInf - m.i) * alphaE;
        m.i = Math.max(-1.6, Math.min(1.6, m.i));

        // Mechanical ODE: J dW/dt + B_eff*W = Kt*I - tau_load (locked rotor when stall active!)
        if (this.faults.stall) {
          m.omega *= Math.exp(-h * 80.0);
        } else {
          const gaitRipple = 1.0 + 0.18 * Math.sin(this._simTime * 18.0);
          const bEff = this.B_MOT + (m.brake ? 0.006 : 0.0);
          const tauM = this.J_MOT / bEff;
          const tLoad = Math.abs(vApp) > 0.2 ? (Math.sign(m.omega || duty) * 0.00055 * gaitRipple) : 0.0;
          const wInf = (this.KT_MOT * m.i - tLoad) / bEff;
          const alphaM = 1.0 - Math.exp(-h / tauM);
          m.omega += (wInf - m.omega) * alphaM;
          m.omega = Math.max(-2200, Math.min(2200, m.omega));
        }
        m.pDiss = (m.i * m.i) * this.R_MOT_A;
      };
      stepMotor(this.motA, dA);
      stepMotor(this.motB, dB);

      // Average motor supply current drawn from VM (PWM switching reflection)
      const iMotA_vm = Math.abs(this.motA.duty) * Math.abs(this.motA.i);
      const iMotB_vm = Math.abs(this.motB.duty) * Math.abs(this.motB.i);
      const iMotTot = iMotA_vm + iMotB_vm;

      // Switching ripple on VM (dramatically amplified when C2 470 uF is removed!)
      const pwmWave = Math.sin(this._simTime * 2 * Math.PI * 180.0); // Aliased 20kHz envelope for scope visibility
      const rippleAmp = this.faults.noC2
        ? (0.18 + iMotTot * 2.85 + (this.faults.stall ? 1.85 : 0.0))
        : (0.012 + iMotTot * 0.055);
      this.vMRipple = rippleAmp * 2.0;

      // 3) 3.3V Logic Load -> D1 (1N5819) -> Buck Mini360 (5.0V)
      const iEspMa = mcuAlive ? 38.0 : 4.0;
      const iMpuMa = this.v3v3 > 2.75 ? 3.8 : 0.0;
      const iTbLogicMa = this.v3v3 > 2.75 ? 2.2 : 0.0;
      const iStbyPullMa = this.stbyHigh ? (this.v3v3 / this.R_STBY) * 1000.0 : 0.0;
      this.i3v3 = (iEspMa + iMpuMa + iTbLogicMa + this.iOledMa + iStbyPullMa) / 1000.0;

      // Buck Mini360 regulation from VM
      if (this.faults.sw1On && this.vM > 5.45) {
        this.v5Buck = 5.00 - Math.max(0, (rippleAmp > 1.2 ? (rippleAmp - 1.2) * 0.55 : 0));
      } else if (this.faults.sw1On && this.vM > 1.0) {
        this.v5Buck = Math.max(0, this.vM - 0.55);
      } else {
        this.v5Buck = 0.0;
      }

      // Schottky D1 (1N5819) + USB-C Simultaneous Connection Reverse-Blocking Physics!
      const vUsb = this.faults.usbConnected ? 5.05 : 0.0;
      const vfEst = 0.28 + 0.16 * this.i3v3;
      const vAfterD1 = Math.max(0, this.v5Buck - vfEst);
      if (this.faults.usbConnected && vUsb >= vAfterD1) {
        // D1 is reverse-biased -> ZERO reverse current into Mini360!
        this.d1ReverseBlocked = true;
        this.iD1 = 0.0;
        this.vfD1 = 0.0;
        this.v5Mcu = vUsb;
        this.i5Buck = 0.004; // Mini360 quiescent only
      } else {
        this.d1ReverseBlocked = false;
        this.iD1 = (this.v5Buck > 0.35) ? this.i3v3 : 0.0;
        this.vfD1 = (this.iD1 > 0.001) ? (0.28 + 0.16 * this.iD1) : 0.0;
        this.v5Mcu = Math.max(0, this.v5Buck - this.vfD1);
        this.i5Buck = this.iD1 + (this.v5Buck > 1.0 ? 0.004 : 0.0);
      }

      // Buck input current reflected to VM
      this.iBuckIn = (this.faults.sw1On && this.vM > 1.2)
        ? ((this.v5Buck * this.i5Buck) / (this.BUCK_ETA * Math.max(1.2, this.vM)))
        : 0.0;

      // ESP32-C3 Internal 3.3V LDO + Brownout Detector (< 2.70 V)
      const vDropLdo = 0.35;
      const sagWithoutC2 = (this.faults.noC2 && !this.faults.usbConnected && (iMotTot > 0.28 || this.faults.stall))
        ? Math.max(0, (iMotTot - 0.22) * 2.1 + (this.faults.stall ? 1.15 : 0.0))
        : 0.0;
      this.v3v3 = Math.max(0.0, Math.min(3.30, (this.v5Mcu - sagWithoutC2) - vDropLdo));
      if (this.v3v3 < 2.70 && (this.faults.sw1On || this.faults.usbConnected)) {
        this.brownout = true;
        this.brownoutTimer = 0.45; // 450 ms MCU brownout reset hold
      } else {
        this.brownoutTimer = Math.max(0.0, this.brownoutTimer - h);
        this.brownout = this.brownoutTimer > 0.0;
      }

      // 4) Main Bus VM & C2 Bulk Capacitor Node Equation
      const iDiv = this.faults.sw1On ? (this.vM / (this.R2_OHM + this.R3_OHM)) : 0.0;
      const iLoadVm = iMotTot + this.iBuckIn + iDiv;

      if (this.faults.sw1On) {
        // Inrush decays exponentially with tau = (R_src + ESR)*C2
        const tauInr = Math.max(0.0005, (rSrc + this.C2_ESR) * cEff);
        this.iInrush *= Math.exp(-h / (tauInr * 12.0));
        this.iBat = iLoadVm + this.iInrush;
        this.vBat = Math.max(0, vOcEff - this.iBat * this.R_INT_LIPO);
        const vVmMean = Math.max(0, this.vBat - this.iBat * this.R_SW1);
        const tauC2 = Math.max(0.0008, (rSrc + this.C2_ESR) * cEff * 8.0);
        this.vC2 += (vVmMean - this.vC2) * (1.0 - Math.exp(-h / tauC2));
        this.vM = Math.max(0, this.vC2 + rippleAmp * pwmWave);
      } else {
        this.iInrush = 0.0;
        this.iBat = 0.0;
        this.vBat = vOcEff;
        // Bleed C2 through R2+R3 (127 kOhm) + Buck quiescent (~1.5 kOhm equiv)
        this.vC2 *= Math.exp(-h / (this.faults.noC2 ? 0.002 : 0.25));
        this.vM = this.vC2;
      }

      // 5) Voltage Divider R2 (100k) / R3 (27k) + RC Filter C1 (100 nF) -> GPIO4 (exact exponential step, tau = 2.13 ms)
      const vDivTarget = this.vM * (this.R3_OHM / (this.R2_OHM + this.R3_OHM));
      this.vAdc += (vDivTarget - this.vAdc) * (1.0 - Math.exp(-h / this.TAU_ADC));

      // 6) EMI brush noise model (suppressed by 100nF motor terminal caps)
      const emiTarget = iMotTot * (this.faults.noMotorCaps ? 260.0 : 18.0) + 5.0;
      this.emiNoiseMv += (emiTarget - this.emiNoiseMv) * Math.min(1, h * 25.0);

      // 7) Thermal ODEs (°C)
      const pTB = (this.motA.i ** 2 + this.motB.i ** 2) * this.RDS_ON_TB + this.v3v3 * 0.0022;
      const tTBTarget = this.T_AMB + pTB * 68.0;
      this.tempTB += (tTBTarget - this.tempTB) * Math.min(1, h * 0.85);

      const pBuckLoss = Math.max(0, this.vM * this.iBuckIn - this.v5Buck * this.i5Buck);
      this.tempBuck += ((this.T_AMB + pBuckLoss * 85.0) - this.tempBuck) * Math.min(1, h * 0.6);

      const pD1 = this.vfD1 * this.iD1;
      this.tempD1 += ((this.T_AMB + pD1 * 90.0) - this.tempD1) * Math.min(1, h * 0.7);

      const pLdoMcu = Math.max(0, (this.v5Mcu - this.v3v3) * this.i3v3) + this.v3v3 * 0.038;
      this.tempMcu += ((this.T_AMB + pLdoMcu * 42.0) - this.tempMcu) * Math.min(1, h * 0.5);

      this.tempMotA += ((this.T_AMB + this.motA.pDiss * 11.5) - this.tempMotA) * Math.min(1, h * 0.35);
      this.tempMotB += ((this.T_AMB + this.motB.pDiss * 11.5) - this.tempMotB) * Math.min(1, h * 0.35);
    }

    // Quantize 12-bit ADC (ESP32-C3 ADC_11db ~3.10 V full scale) with ±2 LSB realistic noise
    const lsbNoise = Math.round((Math.random() - 0.5) * (this.faults.noMotorCaps ? 14 : 3));
    this.adcRaw12 = Math.max(0, Math.min(4095, Math.round((this.vAdc / 3.10) * 4095) + lsbNoise));
    this.vBatMeasured = ((this.adcRaw12 / 4095.0) * 3.10) * ((this.R2_OHM + this.R3_OHM) / this.R3_OHM);

    // Update 4-channel oscilloscope ring buffer
    if (!this.scope.paused) {
      const i = this.scope.idx;
      this.scope.vm[i]   = this.vM;
      this.scope.v5[i]   = this.v5Mcu;
      this.scope.v33[i]  = this.v3v3;
      this.scope.iA[i]   = Math.abs(this.motA.i) + this.iInrush * 0.25;
      this.scope.iB[i]   = Math.abs(this.motB.i);
      this.scope.pwm[i]  = Math.max(Math.abs(this.motA.duty), Math.abs(this.motB.duty)) * 3.3;
      this.scope.vadc[i] = this.vAdc;
      this.scope.idx = (i + 1) % this.SCOPE_LEN;
    }

    // I2C 400 kHz Bus Telemetry Frames
    this.i2cOk = (this.v3v3 >= 2.75) && !this.brownout && !(this.faults.noMotorCaps && this.emiNoiseMv > 210);
    this._i2cAccum += dt;
    if (this._i2cAccum >= 0.22) {
      this._i2cAccum = 0;
      const tStr = this._simTime.toFixed(2).padStart(6, " ");
      const ack = this.i2cOk ? "ACK" : "NACK!";
      const pHex = (Math.round(pitchDeg * 16) & 0xFFFF).toString(16).toUpperCase().padStart(4, "0");
      const rHex = (Math.round(rollDeg * 16) & 0xFFFF).toString(16).toUpperCase().padStart(4, "0");
      this.i2cFrames.unshift(`[${tStr}s] 400kHz | 0x68 MPU6050 R: P=${pitchDeg.toFixed(1)}°(0x${pHex}) R=${rollDeg.toFixed(1)}°(0x${rHex}) [${ack}]`);
      this.i2cFrames.unshift(`[${tStr}s] 400kHz | 0x3C SSD1306 W: VRAM 128x64 (${this.iOledMa.toFixed(1)}mA) [${ack}]`);
      if (this.i2cFrames.length > 10) this.i2cFrames.length = 10;
    }

    return {
      vM: this.vM,
      vBat: this.vBat,
      v3v3: this.v3v3,
      stbyHigh: this.stbyHigh,
      brownout: this.brownout,
      lowBattCutoff: this.lowBattCutoff,
      motorScaleL: this.faults.stall ? 0.0 : (this.stbyHigh && this.faults.sw1On ? Math.max(0, this.vM / 11.1) : 0.0),
      motorScaleR: this.faults.stall ? 0.0 : (this.stbyHigh && this.faults.sw1On ? Math.max(0, this.vM / 11.1) : 0.0),
      iBatMa: Math.round(this.iBat * 1000),
      adcRaw12: this.adcRaw12,
      vAdc: this.vAdc,
    };
  }

  /** Returns live electrical/thermal diagnostics for ANY of the 16 PCB components! */
  inspectComponent(ref) {
    const pTB = ((this.motA.i ** 2 + this.motB.i ** 2) * this.RDS_ON_TB + this.v3v3 * 0.0022) * 1000;
    const pBuck = Math.max(0, (this.vM * this.iBuckIn - this.v5Buck * this.i5Buck)) * 1000;
    const pD1 = this.vfD1 * this.iD1 * 1000;
    const pMcu = (Math.max(0, (this.v5Mcu - this.v3v3) * this.i3v3) + this.v3v3 * 0.038) * 1000;
    const iDivUa = (this.vM / (this.R2_OHM + this.R3_OHM)) * 1e6;
    const pR2Mw = ((iDivUa * 1e-6) ** 2) * this.R2_OHM * 1000;
    const pR3Mw = ((iDivUa * 1e-6) ** 2) * this.R3_OHM * 1000;
    const pR1Mw = this.stbyHigh ? ((this.v3v3 ** 2) / this.R_STBY) * 1000 : 0.0;

    const map = {
      U1: {
        name: "ESP32-C3 Super Mini (RISC-V)",
        nodes: `5V=${this.v5Mcu.toFixed(2)}V | 3V3=${this.v3v3.toFixed(2)}V | GPIO4=${this.vAdc.toFixed(3)}V (${this.adcRaw12}/4095)`,
        current: `${(this.i3v3 * 1000).toFixed(1)} mA (LDO total)`,
        power: `${pMcu.toFixed(1)} mW`,
        temp: `${this.tempMcu.toFixed(1)} °C`,
        status: this.brownout ? "FALLA: BROWNOUT (<2.7V)" : (this.v3v3 < 2.7 ? "APAGADO" : "OK"),
        level: this.brownout ? "err" : (this.v3v3 < 2.7 ? "warn" : "ok"),
        note: `Keep-Out antena B.Cu=0 cobre. USB-C ${this.faults.usbConnected ? "CONECTADO (5.05V)" : "libre"}. STBY=${this.stbyHigh ? "HIGH" : "LOW"}.`,
      },
      U2: {
        name: "Driver Puente H TB6612FNG (Rojo)",
        nodes: `VM=${this.vM.toFixed(2)}V | VCC=${this.v3v3.toFixed(2)}V | STBY=${this.stbyHigh ? "3.3V" : "0.0V"}`,
        current: `I_A=${(Math.abs(this.motA.i)*1000).toFixed(0)} mA | I_B=${(Math.abs(this.motB.i)*1000).toFixed(0)} mA`,
        power: `${pTB.toFixed(1)} mW (Rds=0.5 Ω)`,
        temp: `${this.tempTB.toFixed(1)} °C`,
        status: this.tempTB > 75 ? "ALERTA TERMICA (STALL)" : (!this.stbyHigh ? "STANDBY (SEGURO)" : "OK"),
        level: this.tempTB > 75 ? "err" : (!this.stbyHigh ? "warn" : "ok"),
        note: `Límite continuo 1.2 A/canal (pico 3.2 A). ${this.faults.stall ? "BLOQUEO ACTIVO: alta disipación I²R!" : "Operación nominal segura."}`,
      },
      U3: {
        name: "IMU 6 Ejes GY-521 MPU-6050",
        nodes: `VCC=${this.v3v3.toFixed(2)}V | AD0=GND (0x68) | SDA/SCL=3.3V`,
        current: `${this.v3v3 > 2.75 ? "3.8" : "0.0"} mA`,
        power: `${(this.v3v3 * 3.8).toFixed(1)} mW`,
        temp: `${(this.T_AMB + 2.1).toFixed(1)} °C`,
        status: this.i2cOk ? "OK (I2C 400kHz ACK)" : "ALERTA BUS I2C",
        level: this.i2cOk ? "ok" : "err",
        note: `Montado plano en CoG, aislado de pistas de potencia. Ruido EMI acoplado: ${this.emiNoiseMv.toFixed(0)} mVpp.`,
      },
      U4: {
        name: "Regulador Buck DC-DC Mini360 (5.0V)",
        nodes: `IN+=${this.vM.toFixed(2)}V | OUT+=${this.v5Buck.toFixed(2)}V | η=88%`,
        current: `I_in=${(this.iBuckIn*1000).toFixed(1)} mA -> I_out=${(this.i5Buck*1000).toFixed(1)} mA`,
        power: `${pBuck.toFixed(1)} mW perdidos`,
        temp: `${this.tempBuck.toFixed(1)} °C`,
        status: this.d1ReverseBlocked ? "OK (AISLADO POR D1)" : (this.v5Buck < 4.5 && this.faults.sw1On ? "CAIDA VIN" : "OK"),
        level: (this.v5Buck < 4.5 && this.faults.sw1On) ? "warn" : "ok",
        note: "Ajustar exactamente a 5.00 V antes de insertar ESP32-C3. Aislado de USB-C por D1.",
      },
      J_BAT: {
        name: "Batería LiPo Tattu 3S 550mAh 95C (XT30)",
        nodes: `Voc=${(this.faults.lowBatt ? 9.72 : this.vOc).toFixed(2)}V | V_term=${this.vBat.toFixed(2)}V (Sag=${((this.faults.lowBatt ? 9.72 : this.vOc) - this.vBat)*1000 > 0 ? (((this.faults.lowBatt ? 9.72 : this.vOc) - this.vBat)*1000).toFixed(0) : "0"} mV)`,
        current: `${(this.iBat * 1000).toFixed(0)} mA (${(this.iBat / 0.55).toFixed(2)} C)`,
        power: `${(this.vBat * this.iBat * 1000).toFixed(0)} mW entregados`,
        temp: `${(this.T_AMB + this.iBat * 1.8).toFixed(1)} °C`,
        status: this.lowBattCutoff ? "CORTE BAJA TENSION (<9.9V)" : "OK",
        level: this.lowBattCutoff ? "err" : "ok",
        note: `R_int = 45 mΩ. SoC estimado: ${(this.soc * 100).toFixed(0)}%. Corte protector en 9.90 V (3.30 V/cel).`,
      },
      SW1: {
        name: "Interruptor Principal SPDT (3A)",
        nodes: `IN=${this.vBat.toFixed(2)}V | COM(VM)=${this.vM.toFixed(2)}V`,
        current: `${(this.iBat * 1000).toFixed(0)} mA (Inrush=${this.iInrush.toFixed(2)} A)`,
        power: `${((this.iBat ** 2) * this.R_SW1 * 1000).toFixed(2)} mW`,
        temp: `${(this.T_AMB + 0.5).toFixed(1)} °C`,
        status: this.faults.sw1On ? "CERRADO (ON)" : "ABIERTO (OFF)",
        level: this.faults.sw1On ? "ok" : "warn",
        note: "Al cerrar SW1 genera pico real de inrush hacia C2 (470 µF) visible en el osciloscopio.",
      },
      C2: {
        name: "Capacitor Electrolítico Bulk 470 µF / 25 V",
        nodes: `VM(+) = ${this.vM.toFixed(2)}V | Star-GND(-) = 0.00V`,
        current: `I_inrush=${this.iInrush.toFixed(2)} A | Rizado=${(this.vMRipple*1000).toFixed(0)} mVpp`,
        power: `${((this.iInrush ** 2) * this.C2_ESR * 1000).toFixed(1)} mW (ESR 0.12Ω)`,
        temp: `${(this.T_AMB + 1.2).toFixed(1)} °C`,
        status: this.faults.noC2 ? "FALLA SIMULADA: DESCONECTADO!" : "OK (NODO STAR-GND)",
        level: this.faults.noC2 ? "err" : "ok",
        note: this.faults.noC2 ? "SIN C2: rizado masivo en VM -> alto riesgo de brownout del ESP32-C3!" : "Absorbe picos inductivos de 2x N20 y estabiliza el riel VM.",
      },
      C3: {
        name: "Capacitor Cerámico 100 nF (VM-GND)",
        nodes: `VM = ${this.vM.toFixed(2)}V | PGND = 0.00V`,
        current: `Filtrado HF 20kHz–10MHz`,
        power: `< 0.5 mW`,
        temp: `${this.T_AMB.toFixed(1)} °C`,
        status: "OK",
        level: "ok",
        note: "Pegado a los pines VM/PGND del TB6612FNG para suprimir transitorios rápidos de conmutación.",
      },
      D1: {
        name: "Diodo Schottky 1N5819 (40V / 1A)",
        nodes: `Ánodo(Buck)=${this.v5Buck.toFixed(2)}V | Cátodo(5V_MCU)=${this.v5Mcu.toFixed(2)}V`,
        current: `${(this.iD1 * 1000).toFixed(1)} mA (Vf=${this.vfD1.toFixed(2)}V)`,
        power: `${pD1.toFixed(1)} mW`,
        temp: `${this.tempD1.toFixed(1)} °C`,
        status: this.d1ReverseBlocked ? "OK (BLOQUEO INVERSO USB-C)" : "OK (CONDUCIENDO)",
        level: "ok",
        note: this.d1ReverseBlocked ? "USB-C conectado: D1 bloquea corriente inversa hacia el Buck Mini360 (0 mA)!" : "Protege el Buck 5V ante conexión simultánea de USB-C.",
      },
      R1: {
        name: "Resistor Pull-Down 10 kΩ (STBY)",
        nodes: `STBY(GPIO5)=${this.stbyHigh ? this.v3v3.toFixed(2) : "0.00"}V | GND=0.00V`,
        current: `${(this.stbyHigh ? (this.v3v3 / this.R_STBY * 1000) : 0).toFixed(2)} mA`,
        power: `${pR1Mw.toFixed(2)} mW`,
        temp: `${this.T_AMB.toFixed(1)} °C`,
        status: "OK (ANTI-ARRANQUE)",
        level: "ok",
        note: "Garantiza STBY = LOW durante reset, brownout o flasheo USB-C evitando sacudidas de patas.",
      },
      R2: {
        name: "Resistor Divisor 3S 100 kΩ (Superior)",
        nodes: `VM=${this.vM.toFixed(2)}V -> VBAT_ADC=${this.vAdc.toFixed(3)}V`,
        current: `${iDivUa.toFixed(1)} µA`,
        power: `${pR2Mw.toFixed(3)} mW`,
        temp: `${this.T_AMB.toFixed(1)} °C`,
        status: "OK",
        level: "ok",
        note: "Escalado 27/(100+27) = 0.2126 -> 12.60 V produce 2.679 V seguros en GPIO4 (< 3.30 V).",
      },
      R3: {
        name: "Resistor Divisor 3S 27 kΩ (Inferior)",
        nodes: `VBAT_ADC=${this.vAdc.toFixed(3)}V -> GND=0.00V`,
        current: `${iDivUa.toFixed(1)} µA`,
        power: `${pR3Mw.toFixed(3)} mW`,
        temp: `${this.T_AMB.toFixed(1)} °C`,
        status: "OK",
        level: "ok",
        note: `Junto con R2 y C1 define constante de tiempo tau = ${(this.TAU_ADC*1000).toFixed(2)} ms.`,
      },
      C1: {
        name: "Capacitor Filtro RC ADC 100 nF (GPIO4)",
        nodes: `VBAT_ADC=${this.vAdc.toFixed(3)}V | ADC 12b=${this.adcRaw12}`,
        current: `Filtro paso-bajo fc = 74.9 Hz`,
        power: `< 0.1 mW`,
        temp: `${this.T_AMB.toFixed(1)} °C`,
        status: "OK (τ = 2.13 ms)",
        level: "ok",
        note: "Suaviza picos de PWM de motores antes del muestreo ADC1_CH4 del ESP32-C3.",
      },
      J_OLED: {
        name: "Conector 1×4 OLED 0.96\" SSD1306 (0x3C)",
        nodes: `3V3=${this.v3v3.toFixed(2)}V | SCL=GPIO7 | SDA=GPIO6 (400kHz)`,
        current: `${this.iOledMa.toFixed(1)} mA (dinámico por píxeles)`,
        power: `${(this.v3v3 * this.iOledMa).toFixed(1)} mW`,
        temp: `${(this.T_AMB + 2.8).toFixed(1)} °C`,
        status: this.i2cOk ? "OK (0x3C ACTIVA)" : "SIN SEÑAL / BROWNOUT",
        level: this.i2cOk ? "ok" : "err",
        note: "Alimentada estrictamente a 3.3V para proteger entradas I2C del ESP32-C3.",
      },
      J_MOT_A: {
        name: "Conector Motor Izquierdo N20 (AO1/AO2)",
        nodes: `V_eff=${this.motA.vEff.toFixed(2)}V | Duty=${(this.motA.duty*100).toFixed(0)}%`,
        current: `${(Math.abs(this.motA.i)*1000).toFixed(0)} mA ${this.motA.brake ? "(FRENO ACTIVO)" : ""}`,
        power: `${(this.motA.pDiss * 1000).toFixed(0)} mW`,
        temp: `${this.tempMotA.toFixed(1)} °C`,
        status: this.faults.stall ? "ALERTA: BLOQUEO (STALL)" : (this.faults.noMotorCaps ? "EMI ALTO (SIN 100nF)" : "OK"),
        level: this.faults.stall ? "err" : (this.faults.noMotorCaps ? "warn" : "ok"),
        note: `Modelo ODE: Ra=13.2Ω, La=2.2mH. ${this.faults.noMotorCaps ? "Sin 100nF en bornes: picos EMI en bus I2C!" : "100nF (104) en bornes OK."}`,
      },
      J_MOT_B: {
        name: "Conector Motor Derecho N20 (BO2/BO1)",
        nodes: `V_eff=${this.motB.vEff.toFixed(2)}V | Duty=${(this.motB.duty*100).toFixed(0)}%`,
        current: `${(Math.abs(this.motB.i)*1000).toFixed(0)} mA ${this.motB.brake ? "(FRENO ACTIVO)" : ""}`,
        power: `${(this.motB.pDiss * 1000).toFixed(0)} mW`,
        temp: `${this.tempMotB.toFixed(1)} °C`,
        status: this.faults.stall ? "ALERTA: BLOQUEO (STALL)" : (this.faults.noMotorCaps ? "EMI ALTO (SIN 100nF)" : "OK"),
        level: this.faults.stall ? "err" : (this.faults.noMotorCaps ? "warn" : "ok"),
        note: `Modelo ODE: Ra=13.2Ω, La=2.2mH. ${this.faults.noMotorCaps ? "Sin 100nF en bornes: picos EMI en bus I2C!" : "100nF (104) en bornes OK."}`,
      },
    };
    return map[ref] || map.U2;
  }

  /** Renders the interactive 2D vectorial PCB (real B.Cu tracks + jumpers + current animation + thermal halos) */
  renderPCB2D(canvas, animTime) {
    if (!canvas || !this.layout) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const bL = this.layout.board.length_mm;
    const bW = this.layout.board.width_mm;
    const padX = 28, padY = 24;
    const sc = Math.min((W - 2 * padX) / bL, (H - 2 * padY) / bW);
    const ox = W / 2, oy = H / 2;
    const toX = (xw) => ox + xw * sc;
    const toY = (yw) => oy - yw * sc;
    this._viewTransform = { ox, oy, sc };

    // Board substrate (FR-4 dark emerald)
    const rx = toX(-bL / 2), ry = toY(bW / 2), rw = bL * sc, rh = bW * sc, cr = 2.5 * sc;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, cr);
    ctx.fillStyle = "#082d1a";
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "#10b981";
    ctx.stroke();
    ctx.restore();

    // Antenna Keep-Out Zone
    const ko = this.layout.board.ant_keepout;
    ctx.save();
    ctx.fillStyle = "rgba(239, 68, 68, 0.22)";
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 3]);
    ctx.fillRect(toX(ko[0]), toY(ko[3]), (ko[1] - ko[0]) * sc, (ko[3] - ko[2]) * sc);
    ctx.strokeRect(toX(ko[0]), toY(ko[3]), (ko[1] - ko[0]) * sc, (ko[3] - ko[2]) * sc);
    ctx.setLineDash([]);
    ctx.fillStyle = "#fca5a5";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("ANT", toX((ko[0] + ko[1]) / 2), toY(0) - 2);
    ctx.fillText("KO", toX((ko[0] + ko[1]) / 2), toY(0) + 9);
    ctx.restore();

    // Net colors & live current intensity
    const netColor = (net) => {
      if (net === "VBAT_RAW" || net === "VM") return this.faults.sw1On ? "#ef4444" : "#64748b";
      if (net === "GND") return "#22c55e";
      if (net === "V5_BUCK" || net === "V5_MCU") return "#f59e0b";
      if (net === "VCC_3V3") return this.v3v3 >= 2.7 ? "#38bdf8" : "#475569";
      if (net.startsWith("MOTOR_")) return (this.stbyHigh && this.faults.sw1On) ? "#fb923c" : "#64748b";
      if (net.startsWith("I2C_")) return this.i2cOk ? "#c084fc" : "#ef4444";
      if (net === "VBAT_ADC") return "#fde047";
      return "#60a5fa";
    };
    const netCurrent = (net) => {
      if (!this.faults.sw1On && net !== "V5_MCU" && net !== "VCC_3V3") return 0;
      if (net === "VBAT_RAW" || net === "VM" || net === "GND") return this.iBat;
      if (net === "MOTOR_L1" || net === "MOTOR_L2") return Math.abs(this.motA.i);
      if (net === "MOTOR_R1" || net === "MOTOR_R2") return Math.abs(this.motB.i);
      if (net === "V5_BUCK" || net === "V5_MCU") return this.i5Buck + (this.faults.usbConnected ? this.i3v3 : 0);
      if (net === "VCC_3V3") return this.i3v3;
      if (net.startsWith("I2C_")) return this.i2cOk ? 0.12 : 0;
      return this.stbyHigh ? 0.04 : 0;
    };

    // Draw real vectorial B.Cu tracks (0°/45°/90°)
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const tr of this.layout.tracks) {
      if (tr.pts.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(toX(tr.pts[0][0]), toY(tr.pts[0][1]));
      for (let k = 1; k < tr.pts.length; k++) ctx.lineTo(toX(tr.pts[k][0]), toY(tr.pts[k][1]));
      ctx.strokeStyle = netColor(tr.net);
      ctx.globalAlpha = tr.is_power ? 0.88 : 0.65;
      ctx.lineWidth = Math.max(1.8, tr.width * sc * 0.72);
      ctx.stroke();

      // Animated current flow pulses along energized traces
      const amp = netCurrent(tr.net);
      if (amp > 0.025) {
        ctx.save();
        ctx.strokeStyle = "#ffffff";
        ctx.globalAlpha = Math.min(0.85, 0.25 + amp * 0.55);
        ctx.lineWidth = Math.max(1.2, tr.width * sc * 0.26);
        ctx.setLineDash([4, 14]);
        ctx.lineDashOffset = -animTime * (22 + Math.min(90, amp * 85));
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1.0;

    // Draw Top 0-Ohm straight jumpers
    ctx.save();
    ctx.setLineDash([4, 3]);
    for (const jp of this.layout.jumpers) {
      ctx.beginPath();
      ctx.moveTo(toX(jp.p1[0]), toY(jp.p1[1]));
      ctx.lineTo(toX(jp.p2[0]), toY(jp.p2[1]));
      ctx.strokeStyle = (jp.net === "GND" || jp.net === "V5_MCU") ? "rgba(248,113,113,0.85)" : "rgba(147,197,253,0.75)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();

    // Thermal Glow Overlay on Hot Components (U2, U4, D1, U1)
    const heatMap = { U2: this.tempTB, U4: this.tempBuck, D1: this.tempD1, U1: this.tempMcu };
    for (const c of this.layout.components) {
      const t = heatMap[c.ref];
      if (t && t > 34) {
        const intensity = Math.min(0.68, (t - 32) / 60);
        const rad = Math.max(c.sx, c.sy) * sc * 0.75;
        const grad = ctx.createRadialGradient(toX(c.xw), toY(c.yw), 4, toX(c.xw), toY(c.yw), rad);
        grad.addColorStop(0, `rgba(239, 68, 68, ${intensity})`);
        grad.addColorStop(0.55, `rgba(249, 115, 22, ${intensity * 0.45})`);
        grad.addColorStop(1, "rgba(249, 115, 22, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(toX(c.xw), toY(c.yw), rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw Components & THT Pads (Clickable!)
    for (const c of this.layout.components) {
      if (c.is_jumper) {
        for (const p of c.pads) {
          ctx.beginPath();
          ctx.arc(toX(p.xw), toY(p.yw), p.pad_d * sc * 0.34, 0, Math.PI * 2);
          ctx.fillStyle = "#fde68a";
          ctx.fill();
        }
        continue;
      }
      if (c.category === "mech") {
        ctx.beginPath();
        ctx.arc(toX(c.xw), toY(c.yw), 1.6 * sc, 0, Math.PI * 2);
        ctx.fillStyle = "#0f172a";
        ctx.strokeStyle = "#eab308";
        ctx.lineWidth = 1.5;
        ctx.fill(); ctx.stroke();
        continue;
      }
      const isSel = c.ref === this.selectedRef;
      const isFaulty = (c.ref === "C2" && this.faults.noC2) ||
                       (c.ref === "U1" && this.brownout) ||
                       (c.ref === "U2" && this.tempTB > 75) ||
                       (c.ref === "J_BAT" && this.lowBattCutoff);

      const x0 = toX(c.xw - c.sx / 2), y0 = toY(c.yw + c.sy / 2);
      ctx.fillStyle = isFaulty ? "rgba(239, 68, 68, 0.34)" : (isSel ? "rgba(56, 189, 248, 0.28)" : "rgba(15, 23, 42, 0.52)");
      ctx.strokeStyle = isFaulty ? "#ef4444" : (isSel ? "#38bdf8" : "rgba(226, 232, 240, 0.65)");
      ctx.lineWidth = isSel || isFaulty ? 2.4 : 1.1;
      ctx.fillRect(x0, y0, c.sx * sc, c.sy * sc);
      ctx.strokeRect(x0, y0, c.sx * sc, c.sy * sc);

      // Pads
      for (const p of c.pads) {
        ctx.beginPath();
        ctx.arc(toX(p.xw), toY(p.yw), Math.max(2.2, p.pad_d * sc * 0.36), 0, Math.PI * 2);
        ctx.fillStyle = "#eab308";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(toX(p.xw), toY(p.yw), Math.max(1.0, p.drill_d * sc * 0.25), 0, Math.PI * 2);
        ctx.fillStyle = "#090d14";
        ctx.fill();
      }

      // Label
      ctx.fillStyle = isSel ? "#7dd3fc" : "#f8fafc";
      ctx.font = `bold ${c.sx < 8 ? 9 : 11}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(c.ref, toX(c.xw), toY(c.yw));
    }

    // Star-GND badge
    const sg = this.layout.board.star_gnd;
    ctx.fillStyle = "#4ade80";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "left";
    ctx.fillText("★ STAR-GND", toX(sg[0]) + 10, toY(sg[1]) - 6);
  }

  /** Hit-test click on 2D PCB canvas -> returns Component RefDes or null */
  hitTestPCB2D(canvas, clientX, clientY) {
    if (!this.layout || !this._viewTransform) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = (clientX - rect.left) * (canvas.width / rect.width);
    const sy = (clientY - rect.top) * (canvas.height / rect.height);
    const { ox, oy, sc } = this._viewTransform;
    const xw = (sx - ox) / sc;
    const yw = (oy - sy) / sc;

    // Check smallest boxes first so passives / connectors take priority over big boards
    const candidates = this.layout.components.filter(c => !c.is_jumper && c.category !== "mech");
    candidates.sort((a, b) => (a.sx * a.sy) - (b.sx * b.sy));
    for (const c of candidates) {
      if (Math.abs(xw - c.xw) <= c.sx / 2 + 1.2 && Math.abs(yw - c.yw) <= c.sy / 2 + 1.2) {
        this.selectedRef = c.ref;
        return c.ref;
      }
    }
    return null;
  }

  /** Renders the 4-Channel Real-Time Oscilloscope */
  renderOscilloscope(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = "#050912";
    ctx.fillRect(0, 0, W, H);

    // Graticule grid (10x8 divisions)
    ctx.strokeStyle = "rgba(56, 189, 248, 0.12)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 10; i++) {
      ctx.beginPath(); ctx.moveTo((W * i) / 10, 0); ctx.lineTo((W * i) / 10, H); ctx.stroke();
    }
    for (let j = 1; j < 8; j++) {
      ctx.beginPath(); ctx.moveTo(0, (H * j) / 8); ctx.lineTo(W, (H * j) / 8); ctx.stroke();
    }

    const N = this.SCOPE_LEN;
    const start = this.scope.idx;

    const drawTrace = (buf, minV, maxV, yTop, yBot, color, lw = 1.8) => {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      for (let k = 0; k < N; k++) {
        const val = buf[(start + k) % N];
        const x = (k / (N - 1)) * W;
        const t = Math.max(0, Math.min(1, (val - minV) / (maxV - minV)));
        const y = yBot - t * (yBot - yTop);
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    // 4 clean horizontal bands so all 4 channels stay ultra-readable!
    const band = H / 4;
    // Band dividers
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    for (let b = 1; b < 4; b++) {
      ctx.beginPath(); ctx.moveTo(0, b * band); ctx.lineTo(W, b * band); ctx.stroke();
    }

    // CH1: VM (0..14 V)
    drawTrace(this.scope.vm, 0, 14.0, 6, band - 6, "#facc15", 2.0);
    // CH2: 5V_MCU & 3.3V (0..6 V)
    drawTrace(this.scope.v5, 0, 6.0, band + 6, 2 * band - 6, "#fb923c", 1.6);
    drawTrace(this.scope.v33, 0, 6.0, band + 6, 2 * band - 6, "#38bdf8", 2.0);
    // CH3: I_Motor_A & I_Motor_B (0..2.0 A)
    drawTrace(this.scope.iA, 0, 2.0, 2 * band + 6, 3 * band - 6, "#f43f5e", 2.0);
    drawTrace(this.scope.iB, 0, 2.0, 2 * band + 6, 3 * band - 6, "#4ade80", 1.5);
    // CH4: PWM (0..3.3V) & VBAT_ADC (0..3.3V)
    drawTrace(this.scope.pwm, 0, 3.6, 3 * band + 6, H - 6, "#c084fc", 1.5);
    drawTrace(this.scope.vadc, 0, 3.6, 3 * band + 6, H - 6, "#2dd4bf", 2.0);

    // Channel Labels + Live Readouts
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "left";
    ctx.fillStyle = "#facc15";
    ctx.fillText(`CH1 VM: ${this.vM.toFixed(2)} V (Rizado ${(this.vMRipple*1000).toFixed(0)}mVpp)`, 8, 14);
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(`CH2 5V: ${this.v5Mcu.toFixed(2)}V | 3.3V: ${this.v3v3.toFixed(2)}V ${this.brownout ? "⚠ BROWNOUT!" : ""}`, 8, band + 14);
    ctx.fillStyle = "#fb7185";
    ctx.fillText(`CH3 I_MotA: ${(Math.abs(this.motA.i)*1000).toFixed(0)}mA | I_MotB: ${(Math.abs(this.motB.i)*1000).toFixed(0)}mA | I_3S: ${(this.iBat*1000).toFixed(0)}mA`, 8, 2 * band + 14);
    ctx.fillStyle = "#2dd4bf";
    ctx.fillText(`CH4 VBAT_ADC: ${this.vAdc.toFixed(3)}V (${this.adcRaw12}/4095) | PWM: ${(Math.max(Math.abs(this.motA.duty), Math.abs(this.motB.duty))*100).toFixed(0)}%`, 8, 3 * band + 14);
  }
}
