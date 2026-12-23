export type ProductionStation = [string, string, string];
export type FacilityProductionConfig = {
  lineTitle: string;
  intakeLabel: string;
  shipmentLabel: string;
  stations: ProductionStation[];
};

export const FACILITY_PRODUCTION: Record<string, FacilityProductionConfig> = {
  'garage-bench': {
    lineTitle: 'BENCH REPAIR WORKCELL', intakeLabel: 'CUSTOMER ELECTRONICS', shipmentLabel: 'REPAIRED UNIT LOT',
    stations: [['⌕','CIRCUIT DIAGNOSTICS','Fault tracing and inspection'],['⌁','COMPONENT REWORK','Soldering and board repair'],['▦','BENCH CALIBRATION','Instrument verification'],['⇢','FINAL FUNCTION QA','Release repaired units']]
  },
  'diagnostic-bay': {
    lineTitle: 'PRECISION TEST BAY', intakeLabel: 'UNVERIFIED PCB ASSEMBLIES', shipmentLabel: 'VERIFIED BOARD LOT',
    stations: [['⌕','FAULT ISOLATION','Voltage and signal tracing'],['◉','OSCILLOSCOPE BENCH','Waveform inspection'],['♨','THERMAL CHECK','Hotspot and load screening'],['✓','QA RELEASE','Diagnostic report approval']]
  },
  'phone-repair': {
    lineTitle: 'MOBILE PCB REPAIR CELL', intakeLabel: 'MOBILE DEVICE BOARDS', shipmentLabel: 'REPAIRED DEVICE LOT',
    stations: [['⌕','BOARD SCAN','Mobile PCB fault mapping'],['⌁','MICRO-SOLDER REWORK','Pads, traces, and connectors'],['◉','MICROSCOPE INSPECTION','BGA and fine-pitch joints'],['✓','FUNCTION TEST','Charging, RF, and display checks']]
  },
  'audio-amp': {
    lineTitle: 'AUDIO ELECTRONICS LINE', intakeLabel: 'AMPLIFIER MODULES', shipmentLabel: 'AUDIO MODULE LOT',
    stations: [['⌕','SIGNAL TRACE','Input and output stages'],['⌁','AMPLIFIER REWORK','Driver and output components'],['ϟ','LOAD & THD TEST','Distortion and stability'],['✓','BURN-IN QA','Thermal reliability check']]
  },
  'psu-lab': {
    lineTitle: 'POWER CONVERSION CELL', intakeLabel: 'DC POWER MODULES', shipmentLabel: 'POWER MODULE LOT',
    stations: [['⌕','PSU DIAGNOSTICS','Switching-stage inspection'],['⌁','CONVERTER REWORK','Control and power components'],['ϟ','DC LOAD TEST','Ripple and regulation'],['✓','THERMAL QA','Temperature and protection checks']]
  },
  'plc-workshop': {
    lineTitle: 'INDUSTRIAL CONTROL WORKCELL', intakeLabel: 'PLC AND INTERFACE BOARDS', shipmentLabel: 'CONTROL MODULE LOT',
    stations: [['⌕','I/O DIAGNOSTICS','Digital and analog channels'],['▦','MCU INTERFACE REWORK','Embedded interface checks'],['ϟ','SIGNAL SIMULATION','Control logic validation'],['✓','SYSTEM QA','Controller acceptance test']]
  },
  'avionics-depot': {
    lineTitle: 'AVIONICS ELECTRONICS BAY', intakeLabel: 'AVIONICS MODULES', shipmentLabel: 'FLIGHT ELECTRONICS LOT',
    stations: [['⌕','MODULE INSPECTION','Harness and board diagnostics'],['◉','RF & BUS TEST','Communication link checks'],['♨','ENVIRONMENTAL BURN-IN','Thermal reliability screen'],['✓','FLIGHT-SYSTEM QA','Traceable release checks']]
  },
  'smt-line': {
    lineTitle: 'SMT PCB ASSEMBLY LINE', intakeLabel: 'BARE PCB PANELS', shipmentLabel: 'ASSEMBLED PCB LOT',
    stations: [['▦','SOLDER PASTE PRINT','Stencil and deposit check'],['⌁','PICK & PLACE','SMT component placement'],['♨','REFLOW PROCESS','Profile-controlled soldering'],['◉','PRE-REFLOW AOI','Placement verification']]
  },
  'reflow-hall': {
    lineTitle: 'REFLOW PROCESS HALL', intakeLabel: 'PASTED PCB PANELS', shipmentLabel: 'SOLDERED PCB LOT',
    stations: [['⌕','PASTE VERIFICATION','Deposit and alignment'],['♨','REFLOW PROFILE','Thermal-zone control'],['◉','X-RAY INSPECTION','Hidden-joint verification'],['✓','LOT ACCEPTANCE','Process quality release']]
  },
  'aoi-center': {
    lineTitle: 'PCB INSPECTION CENTER', intakeLabel: 'ASSEMBLED PCB PANELS', shipmentLabel: 'INSPECTED PCB LOT',
    stations: [['◉','OPTICAL SCAN','Automated optical inspection'],['⌕','DEFECT CLASSIFICATION','Solder and placement review'],['▦','X-RAY VERIFICATION','Internal joint analysis'],['✓','QUALITY RELEASE','AOI disposition']]
  },
  'rf-chamber': {
    lineTitle: 'RF VALIDATION LAB', intakeLabel: 'RF & ANTENNA MODULES', shipmentLabel: 'RF-VALIDATED MODULE LOT',
    stations: [['⌁','ANTENNA TUNING','Impedance and matching'],['◉','SPECTRUM SCAN','Spurious and occupied bandwidth'],['ϟ','TRANSCEIVER TEST','Link and sensitivity checks'],['✓','EMC ACCEPTANCE','Emissions and immunity review']]
  },
  'power-grid': {
    lineTitle: 'POWER CONVERSION LAB', intakeLabel: 'INVERTER AND STORAGE MODULES', shipmentLabel: 'POWER SYSTEM MODULE LOT',
    stations: [['⌕','INVERTER ASSEMBLY','Converter control stages'],['▦','BATTERY INTERFACE','BMS and charging checks'],['ϟ','DC LOAD TEST','Efficiency and transient response'],['✓','THERMAL / EMI QA','Reliability and EMC review']]
  },
  'iot-plant': {
    lineTitle: 'EMBEDDED IoT PLANT', intakeLabel: 'EMBEDDED PCB MODULES', shipmentLabel: 'PROVISIONED IoT DEVICE LOT',
    stations: [['⌕','MCU FLASHING','Firmware provisioning'],['⌁','SENSOR CALIBRATION','Analog and digital inputs'],['◉','CONNECTIVITY TEST','Wi-Fi, BLE, and RFID checks'],['✓','DEVICE QA','Functional and burn-in checks']]
  },
  'sensor-foundry': {
    lineTitle: 'SENSOR MODULE FOUNDRY', intakeLabel: 'SENSOR SUBASSEMBLIES', shipmentLabel: 'CALIBRATED SENSOR LOT',
    stations: [['⌕','MEMS INTAKE','Sensor die and package check'],['▦','SIGNAL CONDITIONING','AFE and filtering stages'],['◉','SENSOR CALIBRATION','Accuracy and drift testing'],['✓','RELIABILITY BURN-IN','Long-cycle stability checks']]
  },
  'wafer-fab': {
    lineTitle: 'SEMICONDUCTOR CLEANROOM FAB', intakeLabel: 'SILICON WAFER CARRIERS', shipmentLabel: 'PROBED AND PACKAGED IC LOT',
    stations: [['▦','LITHOGRAPHY & ETCH','Pattern transfer and wafer etch'],['⌕','PROCESS METROLOGY','Critical dimension checks'],['◉','AUTOMATED WAFER PROBE','Electrical die screening'],['⇢','IC PACKAGING','Package and final test']]
  }
};
