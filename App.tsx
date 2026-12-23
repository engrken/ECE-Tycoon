import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GameApp } from './src/components/GameApp';

export default function App() {
  return <SafeAreaProvider><GameApp /></SafeAreaProvider>;
}
