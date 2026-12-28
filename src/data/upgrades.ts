import type { UpgradeGroup } from '../types/game';
export const FLOOR_UPGRADES: Record<UpgradeGroup, { id: string; title: string; baseCost: number; growth: number; bonus: string }[]> = {
  FACILITY: [
    { id: 'intake', title: 'Intake Rate', baseCost: 30, growth: 1.17, bonus: '+12% production speed / level' },
    { id: 'conveyor', title: 'Conveyor Speed', baseCost: 45, growth: 1.18, bonus: '+10% production speed / level' },
    { id: 'facility-revenue', title: 'Facility Revenue', baseCost: 60, growth: 1.19, bonus: '+15% passive income / level' }
  ],
  LINE: [
    { id: 'batch-capacity', title: 'Batch Capacity', baseCost: 55, growth: 1.2, bonus: '+2 work slots and +1 board per level' },
    { id: 'dispatch-speed', title: 'Dispatch Speed', baseCost: 75, growth: 1.18, bonus: '+12% production speed / level' },
    { id: 'lot-bonus', title: 'Lot Bonus', baseCost: 90, growth: 1.2, bonus: '+20% batch payout / level' }
  ],
  STATIONS: [
    { id: 'diagnostic-speed', title: 'Diagnostic Speed', baseCost: 40, growth: 1.18, bonus: '+14% production speed / level' },
    { id: 'instant-fix', title: 'Instant Fix Chance', baseCost: 100, growth: 1.22, bonus: '+2% chance for one bonus inspected board / batch' },
    { id: 'revenue-unit', title: 'Revenue / Unit', baseCost: 65, growth: 1.19, bonus: '+16% passive income / level' }
  ]
};
export const RD_UPGRADES = [
  { id: 'batch-yield', title: 'Batch Yield Bonus', description: '+10% transport delivery bonus per level.', icon: '▤', baseCost: 240, growth: 1.2, unlock: 'garage-bench', max: 20 },
  { id: 'component-sourcing', title: 'Component Sourcing', description: '+8% passive facility income per level.', icon: '⌁', baseCost: 420, growth: 1.2, unlock: 'diagnostic-bay', max: 20 },
  { id: 'esd-conveyor', title: 'ESD Conveyor Tech', description: '+8% station, transfer, and transport speed per level.', icon: '⇢', baseCost: 680, growth: 1.21, unlock: 'phone-repair', max: 20 },
  { id: 'rush-diagnostics', title: 'Rush Diagnostics', description: '+5% Circuit Diagnostics speed per level.', icon: 'ϟ', baseCost: 1200, growth: 1.21, unlock: 'audio-amp', max: 20 },
  { id: 'auto-jigs', title: 'Auto-Testing Jigs', description: '+1 transport cargo slot per level, up to the 40-slot limit.', icon: '▦', baseCost: 2200, growth: 1.22, unlock: 'psu-lab', max: 10 },
  { id: 'rd-automation', title: 'R&D Automation', description: 'Reduce R&D upgrade costs by 5% per level, up to 50%.', icon: '⌘', baseCost: 4200, growth: 1.22, unlock: 'plc-workshop', max: 10 },
  { id: 'iso-qa', title: 'ISO QA Standards', description: '+10% passive facility income per level.', icon: '✓', baseCost: 8000, growth: 1.23, unlock: 'avionics-depot', max: 20 }
];
