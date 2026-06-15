/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Auth } from 'firebase/auth';

interface FirestoreErrorInfo {
  error: string;
  operationType: 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';
  path: string | null;
  authInfo: {
    userId: string;
    email: string;
    emailVerified: boolean;
    isAnonymous: boolean;
    providerInfo: { providerId: string; displayName: string; email: string; }[];
  }
}

/**
 * Standardized Firestore error handler as per project requirements.
 * Throws a JSON string of FirestoreErrorInfo if permissions are denied.
 */
export function handleFirestoreError(
  error: any, 
  operationType: FirestoreErrorInfo['operationType'], 
  path: string | null, 
  auth: Auth
): never {
  const user = auth.currentUser;
  
  const errorInfo: FirestoreErrorInfo = {
    error: error.message || String(error),
    operationType,
    path,
    authInfo: {
      userId: user?.uid || 'anonymous',
      email: user?.email || 'none',
      emailVerified: user?.emailVerified || false,
      isAnonymous: user?.isAnonymous || true,
      providerInfo: user?.providerData.map((p) => ({
        providerId: p.providerId,
        displayName: p.displayName || '',
        email: p.email || '',
      })) || [],
    }
  };

  // Log for developer convenience
  console.error(`[FirestoreError][${operationType}] at ${path || 'unknown'}:`, error);

  throw JSON.stringify(errorInfo);
}
