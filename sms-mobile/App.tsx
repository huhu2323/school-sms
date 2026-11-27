import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './src/auth/AuthContext';
import { LoginScreen } from './src/screens/LoginScreen';
import { ScannerScreen } from './src/screens/ScannerScreen';

function Root() {
  const { user } = useAuth();
  return (
    <>
      {user ? <ScannerScreen /> : <LoginScreen />}
      <StatusBar style={user ? 'light' : 'auto'} />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  );
}
