import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import defaultConfig from '../firebase-applet-config.json';

const readEnv = (value: string | undefined, fallback: string): string => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
};

const firebaseConfig = {
  apiKey: readEnv(import.meta.env.VITE_FIREBASE_API_KEY, defaultConfig.apiKey),
  authDomain: readEnv(
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    defaultConfig.authDomain
  ),
  projectId: readEnv(
    import.meta.env.VITE_FIREBASE_PROJECT_ID,
    defaultConfig.projectId
  ),
  storageBucket: readEnv(
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    defaultConfig.storageBucket
  ),
  messagingSenderId: readEnv(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    defaultConfig.messagingSenderId
  ),
  appId: readEnv(import.meta.env.VITE_FIREBASE_APP_ID, defaultConfig.appId),
};

const firestoreDatabaseId = readEnv(
  import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID,
  defaultConfig.firestoreDatabaseId
);

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const ADMIN_EMAIL = readEnv(
  import.meta.env.VITE_ADMIN_EMAIL,
  'dellomasdivineivy21@gmail.com'
);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
