/** The three side rooms of each facility, cheapest first: [name, equipment artwork]. No two rooms share a name. */
export const FACILITY_ROOMS: Record<string, [string, string][]> = {
  'garage-bench': [['Battery Testing Nook', 'eload'], ['Cable & Connector Corner', 'soldering-iron'], ['Parts Salvage Shelf', 'hot-air']],
  'diagnostic-bay': [['Curve Tracer Room', 'oscilloscope'], ['Thermal Imaging Room', 'thermal-camera'], ['Failure Analysis Lab', 'probe-station']],
  'phone-repair': [['Screen Lamination Room', 'spin-coater'], ['BGA Reballing Room', 'stencil'], ['Data Recovery Room', 'logic-analyzer']],
  'audio-amp': [['Speaker Listening Room', 'signal-gen'], ['Transformer Winding Room', 'dmm'], ['Cabinet Acoustics Booth', 'spectrum']],
  'psu-lab': [['Magnetics Design Room', 'nanovna'], ['Load Bank Room', 'eload'], ['Surge Protection Bay', 'programmable-psu']],
  'plc-workshop': [['Panel Wiring Room', 'soldering-iron'], ['Motor Drive Test Room', 'programmable-psu'], ['SCADA Control Room', 'logic-analyzer']],
  'avionics-depot': [['Conformal Coating Booth', 'spin-coater'], ['Vibration Test Cell', 'aoi'], ['Altitude Chamber', 'thermal-camera']],
  'smt-line': [['Stencil Cleaning Room', 'stencil'], ['Feeder Setup Room', 'pick-place'], ['Wave Soldering Room', 'wave-solder']],
  'reflow-hall': [['Nitrogen Reflow Room', 'reflow'], ['Component Baking Room', 'thermal-camera'], ['Cross-Section Lab', 'xray']],
  'aoi-center': [['3D Paste Inspection Room', 'aoi'], ['Flying Probe Room', 'probe-station'], ['X-Ray Vault', 'xray']],
  'rf-chamber': [['RF Tuning Room', 'spectrum'], ['Anechoic Chamber', 'emc'], ['Antenna Range', 'nanovna']],
  'power-grid': [['Battery Pack Assembly', 'dmm'], ['Grid Simulator Room', 'programmable-psu'], ['High-Voltage Test Cage', 'eload']],
  'iot-plant': [['Firmware Flashing Room', 'logic-analyzer'], ['Cloud Provisioning Room', 'signal-gen'], ['Enclosure Molding Room', 'pick-place']],
  'sensor-foundry': [['MEMS Bonding Room', 'mask-aligner'], ['Humidity Chamber', 'thermal-camera'], ['Optical Sensor Darkroom', 'aoi']],
  'wafer-fab': [['Photolithography Bay', 'mask-aligner'], ['Plasma Etch Room', 'etcher'], ['EUV Exposure Vault', 'euv']]
};
