import { CameraView, useCameraPermissions } from 'expo-camera';
import type { BarcodeScanningResult } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { resolveAssetUrl } from '../api/client';
import { scanStudentId } from '../api/students';
import type { ScanAlertResult } from '../api/students';
import { useAuth } from '../auth/AuthContext';
import type { Student } from '../types/student';

type ScanResult = { student: Student; sms: ScanAlertResult } | { error: string };

function alertForSmsResult(sms: ScanAlertResult) {
  if (sms.sent) {
    Alert.alert('Parent notified', 'SMS sent to parents.');
    return;
  }

  switch (sms.reason) {
    case 'no_parent_mobile':
      Alert.alert('SMS not sent', 'This student has no parent mobile number on file.');
      break;
    case 'not_configured':
      Alert.alert('SMS not sent', 'The SMS gateway is not set up yet.');
      break;
    default:
      Alert.alert('SMS not sent', 'Could not send the notification SMS. Please try again later.');
  }
}

export function ScannerScreen() {
  const { logout } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const scanLocked = useRef(false);

  const handleBarcodeScanned = async ({ data }: BarcodeScanningResult) => {
    if (scanLocked.current) return;
    scanLocked.current = true;
    setIsProcessing(true);

    try {
      const { student, sms } = await scanStudentId(data);
      setResult({ student, sms });
      alertForSmsResult(sms);
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setResult({ error: `No student found for ID "${data}".` });
      } else {
        setResult({ error: 'Could not reach the server. Check your connection and try again.' });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const scanAgain = () => {
    setResult(null);
    scanLocked.current = false;
  };

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permissionText}>Camera access is needed to scan student IDs.</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant camera access</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={result ? undefined : handleBarcodeScanned}
      />

      <View style={styles.scanFrame} pointerEvents="none" />

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Log out</Text>
      </TouchableOpacity>

      {!result && (
        <View style={styles.hint} pointerEvents="none">
          {isProcessing ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#fff" />
              <Text style={styles.hintText}>Looking up student and notifying parent…</Text>
            </View>
          ) : (
            <Text style={styles.hintText}>Point the camera at a student ID QR code</Text>
          )}
        </View>
      )}

      {result && (
        <View style={styles.resultOverlay}>
          {'error' in result ? (
            <View style={styles.card}>
              <Text style={styles.errorTitle}>Not found</Text>
              <Text style={styles.errorText}>{result.error}</Text>
            </View>
          ) : (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                {result.student.photoUrl ? (
                  <Image
                    source={{ uri: resolveAssetUrl(result.student.photoUrl) }}
                    style={styles.cardPhoto}
                  />
                ) : (
                  <View style={styles.cardPhotoPlaceholder} />
                )}
                <Text style={styles.cardName}>
                  {result.student.firstName} {result.student.lastName}
                </Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Student ID</Text>
                <Text style={styles.value}>{result.student.studentId}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Grade</Text>
                <Text style={styles.value}>{result.student.gradeLevel}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Year / Section</Text>
                <Text style={styles.value}>
                  {result.student.year} - {result.student.section}
                </Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Email</Text>
                <Text style={styles.value}>{result.student.email}</Text>
              </View>

              <Text style={result.sms.sent ? styles.smsOk : styles.smsWarn}>
                {result.sms.sent ? '✓ Parent notified via SMS' : '⚠ Parent not notified by SMS'}
              </Text>
            </View>
          )}

          <TouchableOpacity style={styles.button} onPress={scanAgain}>
            <Text style={styles.buttonText}>Scan again</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const FRAME_SIZE = 250;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  permissionText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  scanFrame: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: FRAME_SIZE,
    height: FRAME_SIZE,
    marginTop: -FRAME_SIZE / 2 - 40,
    marginLeft: -FRAME_SIZE / 2,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.8)',
    borderRadius: 16,
  },
  hint: {
    position: 'absolute',
    bottom: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  hintText: {
    color: '#fff',
    fontSize: 14,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logoutButton: {
    position: 'absolute',
    top: 56,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logoutText: {
    color: '#fff',
    fontSize: 13,
  },
  resultOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    paddingBottom: 40,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  cardPhoto: {
    width: 56,
    height: 56,
    borderRadius: 8,
  },
  cardPhotoPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  cardName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#18181b',
    flexShrink: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  label: {
    color: '#71717a',
    fontSize: 13,
  },
  value: {
    color: '#18181b',
    fontSize: 13,
    fontWeight: '500',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#dc2626',
    marginBottom: 6,
  },
  errorText: {
    color: '#3f3f46',
    fontSize: 14,
  },
  smsOk: {
    marginTop: 12,
    color: '#16a34a',
    fontSize: 13,
    fontWeight: '600',
  },
  smsWarn: {
    marginTop: 12,
    color: '#d97706',
    fontSize: 13,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#4f46e5',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
