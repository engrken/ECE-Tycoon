import type { Equipment } from '../types/game';
const names: [string, string, Equipment['category'], number, Equipment['stat']][] = [
  ['soldering-iron','Soldering Iron','Bench',.04,'Diagnostic Speed'],
  ['dmm','Digital Multimeter','Bench',.05,'Diagnostic Speed'],
  ['hot-air','Hot Air Rework','Bench',.06,'Diagnostic Speed'],
  ['logic-analyzer','Logic Analyzer','Bench',.07,'QA Speed'],
  ['oscilloscope','Oscilloscope','Bench',.08,'QA Speed'],
  ['thermal-camera','Thermal Camera','Bench',.09,'QA Speed'],
  ['stencil','Stencil Printer','Factory',.1,'Assembly Speed'],
  ['pick-place','Pick-and-Place','Factory',.12,'Assembly Speed'],
  ['reflow','Reflow Oven','Factory',.13,'Assembly Speed'],
  ['wave-solder','Wave Solder','Factory',.14,'Assembly Speed'],
  ['aoi','AOI Scanner','Factory',.15,'QA Speed'],
  ['xray','X-Ray Inspector','Factory',.16,'QA Speed'],
  ['programmable-psu','Programmable PSU','RF/Comms',.17,'Station Income'],
  ['eload','DC Electronic Load','RF/Comms',.18,'Station Income'],
  ['nanovna','NanoVNA Analyzer','RF/Comms',.19,'QA Speed'],
  ['spectrum','Spectrum Analyzer','RF/Comms',.2,'QA Speed'],
  ['signal-gen','Signal Generator','RF/Comms',.21,'Station Income'],
  ['emc','EMC Chamber','RF/Comms',.22,'QA Speed'],
  ['wafer-slicer','Wafer Slicer','Fab',.23,'Batch Income'],
  ['spin-coater','Spin Coater','Fab',.24,'Batch Income'],
  ['mask-aligner','Photomask Aligner','Fab',.25,'Batch Income'],
  ['etcher','Dry Etcher','Fab',.26,'Batch Income'],
  ['probe-station','Automated Probe Station','Fab',.28,'QA Speed'],
  ['euv','EUV Lithography Stepper','Fab',.32,'Batch Income']
];
export const EQUIPMENT: Equipment[] = names.map(([id,name,category,boost,stat]) => ({
  id, name, category: category as Equipment['category'], stat: stat as Equipment['stat'], boost: Number(boost)
}));
