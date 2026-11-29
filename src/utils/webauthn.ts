import {
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable,
  startAuthentication,
  startRegistration,
  WebAuthnError,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser';

export interface BiometricPasskeyRecord {
  id: string;
  userId: string;
  displayName: string;
  email: string;
  authMode: 'google' | 'biometric';
  deviceType?: 'singleDevice' | 'multiDevice';
  backedUp?: boolean;
  createdAt: string;
  lastUsedAt: string;
}

export interface BiometricSupportInfo {
  supported: boolean;
  platformAvailable: boolean;
  secureContext: boolean;
  inIframe: boolean;
}

export interface BiometricAuthResult {
  token: string;
  credential: BiometricPasskeyRecord;
}

const PASSKEYS_STORAGE_KEY = 'my_fleet_biometric_passkeys_v1';
const LOCK_ON_OPEN_STORAGE_KEY = 'my_fleet_biometric_lock_on_open_v1';

export function getStoredBiometricPasskeys(): BiometricPasskeyRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PASSKEYS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BiometricPasskeyRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as BiometricPasskeyRecord).id === 'string' &&
        typeof (item as BiometricPasskeyRecord).displayName === 'string'
    );
  } catch {
    return [];
  }
}

export function saveStoredBiometricPasskeys(passkeys: BiometricPasskeyRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PASSKEYS_STORAGE_KEY, JSON.stringify(passkeys.slice(0, 10)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getBiometricLockOnOpen(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(LOCK_ON_OPEN_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setBiometricLockOnOpen(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCK_ON_OPEN_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export async function checkBiometricSupport(): Promise<BiometricSupportInfo> {
  if (typeof window === 'undefined') {
    return {
      supported: false,
      platformAvailable: false,
      secureContext: false,
      inIframe: false,
    };
  }

  const secureContext = Boolean(window.isSecureContext);
  const inIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  const supported = secureContext && browserSupportsWebAuthn();
  let platformAvailable = false;
  if (supported) {
    try {
      platformAvailable = await platformAuthenticatorIsAvailable();
    } catch {
      platformAvailable = false;
    }
  }

  return {
    supported,
    platformAvailable,
    secureContext,
    inIframe,
  };
}

export async function syncBiometricPasskeysWithServer(): Promise<BiometricPasskeyRecord[]> {
  const local = getStoredBiometricPasskeys();
  if (local.length === 0) return [];

  try {
    const res = await fetch('/api/webauthn/credentials/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credentialIds: local.map((item) => item.id) }),
    });
    if (!res.ok) return local;
    const data = (await res.json()) as { credentials?: BiometricPasskeyRecord[] };
    if (!Array.isArray(data.credentials)) return local;

    saveStoredBiometricPasskeys(data.credentials);
    if (data.credentials.length === 0) {
      setBiometricLockOnOpen(false);
    }
    return data.credentials;
  } catch {
    return local;
  }
}

export function formatWebAuthnError(err: unknown, inIframe: boolean, iframeNotice: string): string {
  if (err instanceof WebAuthnError) {
    if (err.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED') {
      return 'This device FaceID / Fingerprint is already registered.';
    }
    if (err.code === 'ERROR_CEREMONY_ABORTED') {
      return 'Biometric verification was cancelled.';
    }
  }

  const name = err instanceof Error ? err.name : '';
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();

  if (
    name === 'SecurityError' ||
    lower.includes('permissions policy') ||
    lower.includes('publickey-credentials') ||
    lower.includes('not allowed to use') ||
    (inIframe && name === 'NotAllowedError' && lower.includes('feature'))
  ) {
    return iframeNotice;
  }

  if (name === 'NotAllowedError') {
    return inIframe
      ? 'Biometric prompt was cancelled or blocked in embedded preview. Try again or open in a standalone browser tab / installed Mobile App.'
      : 'Biometric prompt timed out or was cancelled. Please try again.';
  }

  if (name === 'InvalidStateError') {
    return 'This device biometric passkey is already registered.';
  }

  if (name === 'NotSupportedError') {
    return 'FaceID / Fingerprint authentication is not supported on this browser or device.';
  }

  return msg || 'Biometric authentication failed.';
}

export async function registerBiometricPasskey(params: {
  displayName: string;
  email?: string;
  userId?: string;
  authMode: 'google' | 'biometric';
  inIframe?: boolean;
  iframeNotice?: string;
}): Promise<BiometricAuthResult> {
  const existing = getStoredBiometricPasskeys();

  const optionsRes = await fetch('/api/webauthn/register/options', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      displayName: params.displayName,
      email: params.email || '',
      userId: params.userId || '',
      authMode: params.authMode,
      excludeCredentialIds: existing.map((item) => item.id),
    }),
  });

  const optionsBody = (await optionsRes.json().catch(() => ({}))) as {
    challengeId?: string;
    options?: PublicKeyCredentialCreationOptionsJSON;
    error?: string;
  };

  if (!optionsRes.ok || !optionsBody.challengeId || !optionsBody.options) {
    throw new Error(optionsBody.error || 'Unable to start biometric registration.');
  }

  let registrationResponse;
  try {
    registrationResponse = await startRegistration({ optionsJSON: optionsBody.options });
  } catch (err) {
    throw new Error(
      formatWebAuthnError(
        err,
        Boolean(params.inIframe),
        params.iframeNotice ||
          'Embedded preview frame blocked biometric prompt. Open in a new tab or install the Mobile App.'
      )
    );
  }

  const verifyRes = await fetch('/api/webauthn/register/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      challengeId: optionsBody.challengeId,
      response: registrationResponse,
    }),
  });

  const verifyBody = (await verifyRes.json().catch(() => ({}))) as {
    verified?: boolean;
    token?: string;
    credential?: BiometricPasskeyRecord;
    error?: string;
  };

  if (!verifyRes.ok || !verifyBody.verified || !verifyBody.token || !verifyBody.credential) {
    throw new Error(verifyBody.error || 'Biometric verification failed.');
  }

  const updated = [
    verifyBody.credential,
    ...existing.filter((item) => item.id !== verifyBody.credential!.id),
  ];
  saveStoredBiometricPasskeys(updated);

  return {
    token: verifyBody.token,
    credential: verifyBody.credential,
  };
}

export async function authenticateBiometricPasskey(params?: {
  credentialIds?: string[];
  inIframe?: boolean;
  iframeNotice?: string;
}): Promise<BiometricAuthResult> {
  const existing = getStoredBiometricPasskeys();
  const ids =
    params?.credentialIds && params.credentialIds.length > 0
      ? params.credentialIds
      : existing.map((item) => item.id);

  const optionsRes = await fetch('/api/webauthn/auth/options', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ credentialIds: ids }),
  });

  const optionsBody = (await optionsRes.json().catch(() => ({}))) as {
    challengeId?: string;
    options?: PublicKeyCredentialRequestOptionsJSON;
    error?: string;
  };

  if (!optionsRes.ok || !optionsBody.challengeId || !optionsBody.options) {
    if (optionsRes.status === 404 && ids.length > 0) {
      saveStoredBiometricPasskeys([]);
      setBiometricLockOnOpen(false);
    }
    throw new Error(optionsBody.error || 'Unable to start biometric login.');
  }

  let authResponse;
  try {
    authResponse = await startAuthentication({ optionsJSON: optionsBody.options });
  } catch (err) {
    throw new Error(
      formatWebAuthnError(
        err,
        Boolean(params?.inIframe),
        params?.iframeNotice ||
          'Embedded preview frame blocked biometric prompt. Open in a new tab or install the Mobile App.'
      )
    );
  }

  const verifyRes = await fetch('/api/webauthn/auth/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      challengeId: optionsBody.challengeId,
      response: authResponse,
    }),
  });

  const verifyBody = (await verifyRes.json().catch(() => ({}))) as {
    verified?: boolean;
    token?: string;
    credential?: BiometricPasskeyRecord;
    error?: string;
  };

  if (!verifyRes.ok || !verifyBody.verified || !verifyBody.token || !verifyBody.credential) {
    throw new Error(verifyBody.error || 'Biometric sign-in verification failed.');
  }

  const merged = [
    verifyBody.credential,
    ...existing.filter((item) => item.id !== verifyBody.credential!.id),
  ];
  saveStoredBiometricPasskeys(merged);

  return {
    token: verifyBody.token,
    credential: verifyBody.credential,
  };
}

export async function removeBiometricPasskey(
  credentialId: string,
  bearerToken?: string | null
): Promise<BiometricPasskeyRecord[]> {
  const headers: Record<string, string> = {
    'x-biometric-credential-id': credentialId,
  };
  if (bearerToken) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }

  await fetch(`/api/webauthn/credentials/${encodeURIComponent(credentialId)}`, {
    method: 'DELETE',
    headers,
  }).catch(() => undefined);

  const remaining = getStoredBiometricPasskeys().filter((item) => item.id !== credentialId);
  saveStoredBiometricPasskeys(remaining);
  if (remaining.length === 0) {
    setBiometricLockOnOpen(false);
  }
  return remaining;
}
