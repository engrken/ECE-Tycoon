import type { Facility } from '../types/game';
export const SECTORS = [
  { id: 1, name: 'REPAIR & BENCH LAB', subtitle: 'Precision starts at the workbench', icon: '⌁' },
  { id: 2, name: 'PCB & EMS FACTORY', subtitle: 'From prototypes to production lines', icon: '▦' },
  { id: 3, name: 'RF & COMMUNICATIONS SYSTEMS', subtitle: 'Antennas, transceivers, repeaters, and power-conversion modules', icon: 'ϟ' },
  { id: 4, name: 'EMBEDDED & IoT PLANT', subtitle: 'Connect every device', icon: '⌘' },
  { id: 5, name: 'SEMICONDUCTOR FAB', subtitle: 'The crown of electronics engineering', icon: '◈' }
];
export const FACILITIES: Facility[] = [
  { id: 'garage-bench', name: 'GARAGE BENCH', short: 'BASE', sector: 1, unlockCost: 0, income: 12, subtitle: 'Home electronics repair' },
  { id: 'diagnostic-bay', name: 'DIAGNOSTIC BAY', short: 'TEST', sector: 1, unlockCost: 3600, income: 34, subtitle: 'Fault-finding and inspection' },
  { id: 'phone-repair', name: 'PHONE REPAIR', short: 'MOBILE', sector: 1, unlockCost: 10000, income: 82, subtitle: 'Board-level mobile repair' },
  { id: 'audio-amp', name: 'AUDIO AMP SHOP', short: 'AUDIO', sector: 1, unlockCost: 25000, income: 190, subtitle: 'Amplifiers and audio systems' },
  { id: 'psu-lab', name: 'PSU LAB', short: 'POWER', sector: 1, unlockCost: 58000, income: 480, subtitle: 'Power supply design and repair' },
  { id: 'plc-workshop', name: 'PLC WORKSHOP', short: 'CONTROL', sector: 1, unlockCost: 145000, income: 1250, subtitle: 'Industrial control systems' },
  { id: 'avionics-depot', name: 'AVIONICS DEPOT', short: 'AVIONICS', sector: 1, unlockCost: 375000, income: 3200, subtitle: 'Mission-critical electronics' },
  { id: 'smt-line', name: 'SMT LINE', short: 'PICK & PLACE', sector: 2, unlockCost: 960000, income: 8200, subtitle: 'Automated PCB assembly' },
  { id: 'reflow-hall', name: 'REFLOW HALL', short: 'REFLOW', sector: 2, unlockCost: 2500000, income: 19000, subtitle: 'Thermal solder processing' },
  { id: 'aoi-center', name: 'AOI CENTER', short: 'INSPECT', sector: 2, unlockCost: 5700000, income: 46000, subtitle: 'Optical quality assurance' },
  { id: 'rf-chamber', name: 'RF CHAMBER', short: 'RF', sector: 3, unlockCost: 14000000, income: 125000, subtitle: 'Antenna and RF validation' },
  { id: 'power-grid', name: 'POWER CONVERSION LAB', short: 'POWER', sector: 3, unlockCost: 38000000, income: 360000, subtitle: 'Inverters and storage systems' },
  { id: 'iot-plant', name: 'IoT INTEGRATION', short: 'IoT', sector: 4, unlockCost: 110000000, income: 950000, subtitle: 'Embedded production systems' },
  { id: 'sensor-foundry', name: 'SENSOR FOUNDRY', short: 'SENSORS', sector: 4, unlockCost: 285000000, income: 2800000, subtitle: 'Smart sensing modules' },
  { id: 'wafer-fab', name: 'WAFER FAB', short: 'FAB', sector: 5, unlockCost: 840000000, income: 9000000, subtitle: 'Advanced semiconductor process' }
];

export function getSectorUnlockStatus(sector: number, unlockedFacilityIds: string[]) {
  if (sector <= 1) return { unlocked: true, requiredSector: null as number | null, remaining: [] as Facility[] };
  const requiredSector = sector - 1;
  const remaining = FACILITIES.filter(f => f.sector === requiredSector && !unlockedFacilityIds.includes(f.id));
  return { unlocked: remaining.length === 0, requiredSector, remaining };
}
