import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter, Link } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';

type Role = 'owner' | 'walker';

export default function RegisterScreen() {
  const router = useRouter();
  const { register, isLoading } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('owner');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Name is required';
    if (!email.trim()) next.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) next.email = 'Enter a valid email';
    if (!password) next.password = 'Password is required';
    else if (password.length < 8) next.password = 'Minimum 8 characters';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    try {
      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        phone: phone.trim() || undefined,
      });
      // AuthGate redirects to dashboard
    } catch (e: any) {
      Alert.alert('Registration Failed', e?.message ?? 'Please try again.');
    }
  };

  const clearError = (field: string) =>
    setErrors((prev) => {
      const n = { ...prev };
      delete n[field];
      return n;
    });

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.appName}>🐾 PawWalk</Text>
          <Text style={styles.subheading}>Create your account</Text>
        </View>

        {/* Role Toggle */}
        <View style={styles.roleRow}>
          <RoleTab label="Dog Owner" value="owner" selected={role} onPress={setRole} />
          <RoleTab label="Dog Walker" value="walker" selected={role} onPress={setRole} />
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Field
            label="Full Name"
            placeholder="Jane Smith"
            value={name}
            onChangeText={(t) => {
              setName(t);
              clearError('name');
            }}
            error={errors.name}
            autoComplete="name"
          />
          <Field
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              clearError('email');
            }}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <Field
            label="Phone (optional)"
            placeholder="+1 555 000 0000"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            autoComplete="tel"
          />
          <Field
            label="Password"
            placeholder="At least 8 characters"
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              clearError('password');
            }}
            error={errors.password}
            secureTextEntry
            autoComplete="new-password"
            returnKeyType="done"
            onSubmitEditing={handleRegister}
          />

          <TouchableOpacity
            style={[styles.btn, isLoading && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={isLoading}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.btnText}>Create Account</Text>
            )}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity>
                <Text style={styles.footerLink}>Sign in</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function RoleTab({
  label,
  value,
  selected,
  onPress,
}: {
  label: string;
  value: Role;
  selected: Role;
  onPress: (v: Role) => void;
}) {
  const active = selected === value;
  return (
    <TouchableOpacity
      style={[styles.roleTab, active && styles.roleTabActive]}
      onPress={() => onPress(value)}
      activeOpacity={0.8}
    >
      <Text style={[styles.roleTabText, active && styles.roleTabTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function Field({
  label,
  error,
  ...inputProps
}: {
  label: string;
  error?: string;
} & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, error ? styles.inputError : null]}
        placeholderTextColor="#555"
        {...inputProps}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#0F0F0F' },
  container: { flexGrow: 1, padding: 28, paddingTop: 60 },

  header: { marginBottom: 28 },
  appName: { fontSize: 24, fontWeight: '800', color: '#FFFFFF', marginBottom: 6 },
  subheading: { fontSize: 28, fontWeight: '700', color: '#FFFFFF' },

  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  roleTab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
  },
  roleTabActive: { backgroundColor: '#FF6B35', borderColor: '#FF6B35' },
  roleTabText: { color: '#666', fontWeight: '600', fontSize: 14 },
  roleTabTextActive: { color: '#FFFFFF' },

  form: { backgroundColor: '#1A1A1A', borderRadius: 20, padding: 24 },

  field: { marginBottom: 16 },
  label: {
    color: '#999',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 7,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#2A2A2A',
    borderRadius: 12,
    padding: 14,
    color: '#FFFFFF',
    fontSize: 16,
  },
  inputError: { borderColor: '#EF4444' },
  errorText: { color: '#EF4444', fontSize: 12, marginTop: 5 },

  btn: {
    backgroundColor: '#FF6B35',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { color: '#666', fontSize: 14 },
  footerLink: { color: '#FF6B35', fontSize: 14, fontWeight: '600' },
});
