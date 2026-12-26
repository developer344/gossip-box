import { View } from 'react-native';
import { useI18n } from '../lib/i18n';
import { Field, Label } from './ui';

export function NicknameField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const { t } = useI18n();
  return (
    <View style={{ gap: 6 }}>
      <Label>{t('nickname.label')}</Label>
      <Field
        value={value}
        onChangeText={onChange}
        placeholder={t('nickname.example')}
        maxLength={24}
        autoCapitalize="words"
        returnKeyType="done"
        accessibilityLabel={t('nickname.label')}
      />
    </View>
  );
}
