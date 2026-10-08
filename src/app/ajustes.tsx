import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSize } from '@/ui/theme';

export default function AjustesScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.empty}>Ajustes</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { fontSize: fontSize.body, color: colors.textMuted },
});
