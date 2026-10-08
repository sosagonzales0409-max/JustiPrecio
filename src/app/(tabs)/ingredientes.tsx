import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSize } from '@/ui/theme';

export default function IngredientesScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.empty}>Aún no tienes ingredientes</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { fontSize: fontSize.body, color: colors.textMuted },
});
