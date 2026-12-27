import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../lib/config';
import { upgradeCost } from '../../engine/economy';
import { peso } from '../../engine/format';
import { FLOW_UPGRADES, needsRoom, type FlowUpgradeTab } from '../../engine/flow/config';
import { MAX_SAVE_PROGRESSION_LEVEL } from '../../engine/safeNumbers';
import type { GameState } from '../../types/game';

const TABS: { id: FlowUpgradeTab; label: string }[] = [
  { id: 'front', label: 'FRONT AREA' }, { id: 'transport', label: 'TRANSPORT' }, { id: 'rooms', label: 'SIDE ROOMS' }
];

/** `row` lays the upgrades out side by side, leaving more of a phone screen for the floor plan. */
export function UpgradeDock({ game, onBuy, row }: { game: GameState; onBuy: (id: string, title: string) => void; row?: boolean }) {
  const [tab, setTab] = useState<FlowUpgradeTab>('front');
  return <View style={S.dock}>
    <View style={S.tabs}>{TABS.map(item => <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: tab === item.id }}
      onPress={() => setTab(item.id)} style={[S.tab, tab === item.id && S.active]}>
      <Text style={[S.tabText, tab === item.id && { color: COLORS.blue }]}>{item.label}</Text>
    </Pressable>)}</View>
    <ScrollView horizontal={row} contentContainerStyle={{ gap: 6 }}>{FLOW_UPGRADES.filter(item => item.tab === tab).map(item => {
      const level = game.upgradeLevels[item.id] || 0;
      const mastery = item.max === 60 && game.prestigeCount >= 1;
      const maxed = level >= MAX_SAVE_PROGRESSION_LEVEL || (level >= item.max && !mastery);
      const cost = upgradeCost(item.baseCost, item.growth, level);
      const locked = needsRoom(item.id, game.upgradeLevels);
      const disabled = locked || maxed || game.credits < cost;
      const rank = level > item.max ? `Mastery +${level - item.max}` : `Lv. ${level}/${item.max}`;
      return <View key={item.id} style={[S.card, row && S.tile, !disabled && { borderColor: COLORS.blue, borderWidth: 2 }]}>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={S.title}>{item.title}{row ? '' : ` · ${rank}`}</Text>
          {row && <Text numberOfLines={1} style={S.benefit}>{rank}</Text>}
          <Text numberOfLines={2} style={S.benefit}>{locked ? 'Unlock a side room on the map first' : maxed ? 'Maximum reached' : `${row ? '' : 'Next: '}${item.description}`}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Buy ${item.title}`} disabled={disabled}
          onPress={() => onBuy(item.id, item.title)} style={[S.buy, row && { paddingVertical: 7 }, disabled && { backgroundColor: '#E9EEF4' }]}>
          <Text style={[S.buyText, disabled && { color: COLORS.muted }]}>{locked ? 'LOCKED' : maxed ? 'MAX' : peso(cost)}</Text>
        </Pressable>
      </View>;
    })}</ScrollView>
  </View>;
}

const S = StyleSheet.create({
  dock: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.line, borderRadius: 16, padding: 7, gap: 6 },
  tabs: { flexDirection: 'row', gap: 4 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 9, backgroundColor: '#EEF2F7' },
  active: { backgroundColor: COLORS.paleBlue },
  tabText: { fontSize: 10, fontWeight: '900', color: COLORS.muted },
  card: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: COLORS.line, borderRadius: 11, padding: 8 },
  tile: { width: 118, flexDirection: 'column', alignItems: 'stretch', gap: 4 },
  title: { fontSize: 11, fontWeight: '900', color: COLORS.ink },
  benefit: { fontSize: 10, color: COLORS.muted },
  buy: { minWidth: 72, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 8, borderRadius: 10, backgroundColor: COLORS.blue },
  buyText: { fontSize: 11, fontWeight: '900', color: '#fff' }
});
