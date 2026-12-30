import { Eye, EyeOff } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useAuth } from '../context/AuthContext';

export function PasswordField(props: TextInputProps) {
  const { tokens } = useAuth();
  const [visible, setVisible] = useState(false);

  return (
    <View
      style={[
        styles.wrapper,
        { borderColor: tokens.border, backgroundColor: tokens.surface },
      ]}
    >
      <TextInput
        {...props}
        secureTextEntry={!visible}
        placeholderTextColor={props.placeholderTextColor ?? tokens.textMuted}
        style={[styles.input, { color: tokens.text }, props.style]}
      />
      <Pressable
        onPress={() => setVisible((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'}
        accessibilityState={{ selected: visible }}
        style={styles.toggle}
      >
        {visible ? (
          <EyeOff size={20} color={tokens.textMuted} />
        ) : (
          <Eye size={20} color={tokens.textMuted} />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 6,
  },
  input: {
    flex: 1,
    fontSize: 16,
    minHeight: 46,
  },
  toggle: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
