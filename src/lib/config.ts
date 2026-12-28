export const APP_NAME='Bench to Fab: ECE Tycoon';
export const PACKAGE_ID='com.benchtofab.ecetycoon';
export const SAVE_SCHEMA_VERSION=14;
export const CONTENT_VERSION='1.0.9';
export const RELEASE_CHANNEL='INTERNAL';
// Keep cloud saves off until per-guest database isolation is implemented, reviewed, and deployed.
export const ENABLE_GUEST_CLOUD_SAVE=false;
export const ENABLE_LEADERBOARD=false;
// Live providers remain fail-closed until real store/ad accounts, IDs, verification, and consent are configured.
export const ENABLE_REWARDED_ADS=false;
export const ENABLE_PLAY_BILLING=true;
/** Time away pays this share of what the floor would have made. */
// Synchronized with design/bench-to-fab-assets/design_tokens.json.
export const DESIGN_COLORS={
 navy:'#162A4C',navyMid:'#23406E',navyDark:'#0F1E38',blue:'#1A73E8',blueDark:'#1255B2',blueLight:'#60A5FA',bluePale:'#E6F0FD',
 sky:'#EEF4FA',skyDeep:'#DCE8F6',white:'#FFFFFF',slate:'#64748B',slateLight:'#CBD5E1',border:'#D8E4F0',
 green:'#22C55E',greenDark:'#15803D',greenPale:'#DCFCE7',teal:'#0EA5E9',cyan:'#22D3EE',cyanDark:'#0284C7',cyanDeep:'#0369A1',
 gold:'#F5B82E',goldLight:'#FDE073',goldDark:'#C28312',amber:'#F97316',coral:'#EF6A4D',violet:'#8B5CF6',violetLight:'#C4B5FD',violetDark:'#6D28D9',pinkSoft:'#DDD6FE'
} as const;
export const RARITY_COLORS={common:'#CBD5E1',rare:'#1A73E8',epic:'#8B5CF6',legendary:'#F5B82E'} as const;
export const COLORS={...DESIGN_COLORS,canvas:DESIGN_COLORS.sky,card:DESIGN_COLORS.white,ink:DESIGN_COLORS.navy,muted:DESIGN_COLORS.slate,line:DESIGN_COLORS.border,greenDeep:DESIGN_COLORS.greenDark,cyan:DESIGN_COLORS.teal,red:DESIGN_COLORS.coral,paleBlue:DESIGN_COLORS.bluePale,paleGreen:DESIGN_COLORS.greenPale,paleViolet:DESIGN_COLORS.pinkSoft} as const;
