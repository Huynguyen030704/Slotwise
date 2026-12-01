import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../data/AuthProvider';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { FormField } from '../../ui/FormField';
import { KeyboardSpacer } from '../../ui/KeyboardSpacer';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { MIN_PASSWORD, authErrorKey } from './authErrors';

/**
 * Where the link in the password reset email lands. Opening it signs the person in (the library
 * exchanges the code on the web, the screen does it on a phone), then this asks for a new password.
 * Without a session the link is used up, expired or was opened in another browser than the one that
 * asked for it, so the screen says so and sends them back to ask again.
 */
export function ResetPasswordScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const auth = useAuth();
  const { code } = useLocalSearchParams();

  const [exchanging, setExchanging] = useState(Platform.OS !== 'web' && !!code);
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(/** @type {string | null} */ (null));
  const [saved, setSaved] = useState(false);

  // On the web the client has already turned the code in the address into a session; a phone gets
  // the code from the deep link and exchanges it here.
  useEffect(() => {
    if (Platform.OS === 'web' || !code) return;
    let alive = true;
    auth.exchangeRecoveryCode(String(code)).finally(() => {
      if (alive) setExchanging(false);
    });
    return () => {
      alive = false;
    };
  }, [code]);

  const home = () => router.replace('/');

  const card = {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  };

  const shortPassword = tried && password.length < MIN_PASSWORD;
  const mismatch = tried && !shortPassword && password !== again;

  const submit = async () => {
    setTried(true);
    setError(null);
    if (password.length < MIN_PASSWORD || password !== again) return;
    setBusy(true);
    const err = await auth.updatePassword(password);
    setBusy(false);
    if (err) setError(t(`auth.errors.${authErrorKey(err)}`));
    else setSaved(true);
  };

  let body;
  if (auth.loading || exchanging) {
    body = <ActivityIndicator accessibilityLabel="loading" color={colors.accent} />;
  } else if (!auth.session) {
    body = (
      <View style={card}>
        <AppText weight="bodyBold">{t('reset.expiredTitle')}</AppText>
        <AppText tone="muted">{t('reset.expiredBody')}</AppText>
        <Button title={t('reset.backToSignIn')} onPress={home} />
      </View>
    );
  } else if (saved) {
    body = (
      <View style={card}>
        <AppText tone="ok" accessibilityLiveRegion="polite">
          {t('reset.saved')}
        </AppText>
        <Button title={t('reset.openApp')} onPress={home} />
      </View>
    );
  } else {
    body = (
      <View style={card}>
        <AppText tone="muted">{t('reset.intro')}</AppText>
        <FormField
          label={t('reset.newPassword')}
          value={password}
          onChange={setPassword}
          error={shortPassword ? t('auth.errors.passwordShort', { n: MIN_PASSWORD }) : undefined}
          hint={t('auth.passwordHint', { n: MIN_PASSWORD })}
          password
          showLabel={t('auth.showPassword')}
          hideLabel={t('auth.hidePassword')}
          autoComplete="new-password"
          returnKeyType="next"
          editable={!busy}
        />
        <FormField
          label={t('reset.again')}
          value={again}
          onChange={setAgain}
          error={mismatch ? t('reset.mismatch') : undefined}
          password
          showLabel={t('auth.showPassword')}
          hideLabel={t('auth.hidePassword')}
          autoComplete="new-password"
          returnKeyType="done"
          onSubmit={submit}
          editable={!busy}
        />
        {error ? (
          <AppText tone="danger" size={14} accessibilityRole="alert">
            {error}
          </AppText>
        ) : null}
        <Button title={t('reset.submit')} onPress={submit} loading={busy} />
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', gap: spacing.lg }}>
          <AppText accessibilityRole="header" weight="heading" size={26}>
            {t('reset.title')}
          </AppText>
          {body}
        </View>
        <KeyboardSpacer />
      </ScrollView>
    </SafeAreaView>
  );
}
