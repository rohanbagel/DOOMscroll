import AsyncStorage from '@react-native-async-storage/async-storage';

import { readAppearance, type Appearance } from './appearance';

const key = 'doomscroll.appearance.v1';

export async function loadAppearance() {
  return readAppearance(await AsyncStorage.getItem(key));
}

export function saveAppearance(value: Appearance) {
  return AsyncStorage.setItem(key, value);
}
