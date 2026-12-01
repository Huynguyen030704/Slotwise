import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';

/**
 * Address of a screen of this app that emails (sign-up confirmation, password reset) send people
 * back to. On the web it keeps the sub-path the site is served under (GitHub Pages serves it at
 * `/Slotwise/`), which `window.location.origin` alone would lose. On a phone it is a deep link.
 * Supabase only honours it when it matches the Redirect URLs of the project.
 * @param {string} [path] route without a leading slash, for example `reset-password`
 * @returns {string}
 */
export function appLink(path = '') {
  if (Platform.OS === 'web') {
    const base = Constants.expoConfig?.experiments?.baseUrl ?? '';
    return `${window.location.origin}${base}/${path}`;
  }
  return Linking.createURL(path);
}
