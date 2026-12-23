import type { UpgradeGroup } from '../types/game';
export const FLOOR_UPGRADES: Record<UpgradeGroup, { id: string; title: string; baseCost: number; growth: number; bonus: string }[]> = {
  FACILITY: [
    { id: 'intake', title: 'Intake Rate', baseCost: 30, growth: 1.17, bonus: '+12% jobs' },
    { id: 'conveyor', title: 'Conveyor Speed', baseCost: 45, growth: 1.18, bonus: '+10% speed' },
    { id: 'facility-revenue', title: 'Facility Revenue', baseCost: 60, growth: 1.19, bonus: '+15% income' }
  ],
  LINE: [
    { id: 'batch-capacity', title: 'Batch Capacity', baseCost: 55, growth: 1.2, bonus: '+1 slot' },
    { id: 'dispatch-speed', title: 'Dispatch Speed', baseCost: 75, growth: 1.18, bonus: '+12% speed' },
    { id: 'lot-bonus', title: 'Lot Bonus', baseCost: 90, growth: 1.2, bonus: '+20% bonus' }
  ],
  STATIONS: [
    { id: 'diagnostic-speed', title: 'Diagnostic Speed', baseCost: 40, growth: 1.18, bonus: '+14% speed' },
    { id: 'instant-fix', title: 'Instant Fix Chance', baseCost: 100, growth: 1.22, bonus: '+2% chance' },
    { id: 'revenue-unit', title: 'Revenue / Unit', baseCost: 65, growth: 1.19, bonus: '+16% income' }
  ]
};
export const RD_UPGRADES = [
  { id: 'batch-yield', title: 'Batch Yield Bonus', description: 'Improve every lot departure bonus.', icon: '▤', baseCost: 240, growth: 1.2, unlock: 'garage-bench' },
  { id: 'component-sourcing', title: 'Component Sourcing', description: 'Increase parts and kiosk revenue.', icon: '⌁', baseCost: 420, growth: 1.2, unlock: 'diagnostic-bay' },
  { id: 'esd-conveyor', title: 'ESD Conveyor Tech', description: 'Move units faster across the floor.', icon: '⇢', baseCost: 680, growth: 1.21, unlock: 'phone-repair' },
  { id: 'rush-diagnostics', title: 'Rush Diagnostics', description: 'Earn more from express service.', icon: 'ϟ', baseCost: 1200, growth: 1.21, unlock: 'audio-amp' },
  { id: 'auto-jigs', title: 'Auto-Testing Jigs', description: 'Increase inspection throughput.', icon: '▦', baseCost: 2200, growth: 1.22, unlock: 'psu-lab' },
  { id: 'rd-automation', title: 'R&D Automation', description: 'Improve global research efficiency.', icon: '⌘', baseCost: 4200, growth: 1.22, unlock: 'plc-workshop' },
  { id: 'iso-qa', title: 'ISO QA Standards', description: 'Raise revenue from every completed unit.', icon: '✓', baseCost: 8000, growth: 1.23, unlock: 'avionics-depot' }
];
