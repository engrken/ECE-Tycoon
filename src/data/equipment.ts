import type { Equipment } from '../types/game';
const names: [string, string, Equipment['category'], number][] = [
  ['soldering-iron','Soldering Iron','Bench',.04],['dmm','Digital Multimeter','Bench',.05],['hot-air','Hot Air Rework','Bench',.06],['logic-analyzer','Logic Analyzer','Bench',.07],['oscilloscope','Oscilloscope','Bench',.08],['thermal-camera','Thermal Camera','Bench',.09],
  ['stencil','Stencil Printer','Factory',.1],['pick-place','Pick-and-Place','Factory',.12],['reflow','Reflow Oven','Factory',.13],['wave-solder','Wave Solder','Factory',.14],['aoi','AOI Scanner','Factory',.15],['xray','X-Ray Inspector','Factory',.16],
  ['programmable-psu','Programmable PSU','RF/Comms',.17],['eload','DC Electronic Load','RF/Comms',.18],['nanovna','NanoVNA Analyzer','RF/Comms',.19],['spectrum','Spectrum Analyzer','RF/Comms',.2],['signal-gen','Signal Generator','RF/Comms',.21],['emc','EMC Chamber','RF/Comms',.22],
  ['wafer-slicer','Wafer Slicer','Fab',.23],['spin-coater','Spin Coater','Fab',.24],['mask-aligner','Photomask Aligner','Fab',.25],['etcher','Dry Etcher','Fab',.26],['probe-station','Automated Probe Station','Fab',.28],['euv','EUV Lithography Stepper','Fab',.32]
];
export const EQUIPMENT: Equipment[] = names.map(([id,name,category,boost]) => ({ id, name, category: category as Equipment['category'], boost: Number(boost) }));
