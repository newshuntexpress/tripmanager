import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));

const RP_NAME = 'My Fleet Manager';
const SESSION_SIGNING_SECRET =
  process.env.BIOMETRIC_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const CHALLENGE_TTL_MS = 2 * 60 * 1000;
const CREDENTIAL_STORE_PATH = path.resolve(process.cwd(), '.webauthn-credentials.json');

interface StoredPasskeyCredential {
  id: string;
  publicKey: string;
  counter: number;
  transports: AuthenticatorTransport[];
  deviceType: 'singleDevice' | 'multiDevice';
  backedUp: boolean;
  userId: string;
  displayName: string;
  email: string;
  authMode: 'google' | 'biometric';
  createdAt: string;
  lastUsedAt: string;
}

interface PendingChallenge {
  challenge: string;
  expectedOrigin: string;
  expectedRPID: string;
  expiresAt: number;
  kind: 'register' | 'authenticate';
  userId?: string;
  displayName?: string;
  email?: string;
  authMode?: 'google' | 'biometric';
}

const pendingChallenges = new Map<string, PendingChallenge>();
const credentialStore = new Map<string, StoredPasskeyCredential>();

function loadCredentialStore() {
  if (!CREDENTIAL_STORE_PATH.startsWith(process.cwd() + path.sep)) {
    return;
  }
  try {
    if (!fs.existsSync(CREDENTIAL_STORE_PATH)) return;
    const raw = fs.readFileSync(CREDENTIAL_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (
          item &&
          typeof item === 'object' &&
          typeof (item as StoredPasskeyCredential).id === 'string' &&
          typeof (item as StoredPasskeyCredential).publicKey === 'string'
        ) {
          credentialStore.set((item as StoredPasskeyCredential).id, item as StoredPasskeyCredential);
        }
      }
    }
  } catch (err) {
    console.warn('Unable to load WebAuthn credential store:', err);
  }
}

function persistCredentialStore() {
  if (!CREDENTIAL_STORE_PATH.startsWith(process.cwd() + path.sep)) {
    return;
  }
  try {
    const entries = Array.from(credentialStore.values());
    fs.writeFileSync(CREDENTIAL_STORE_PATH, JSON.stringify(entries, null, 2), { mode: 0o600 });
  } catch (err) {
    console.warn('Unable to persist WebAuthn credential store:', err);
  }
}

loadCredentialStore();

function pruneExpiredChallenges() {
  const now = Date.now();
  for (const [key, value] of pendingChallenges.entries()) {
    if (value.expiresAt <= now) {
      pendingChallenges.delete(key);
    }
  }
}

function base64UrlToUint8Array(value: string): Uint8Array<ArrayBuffer> {
  const buf = Buffer.from(value, 'base64url');
  const ab = new ArrayBuffer(buf.length);
  const view = new Uint8Array(ab);
  view.set(buf);
  return view;
}

function uint8ArrayToBase64Url(value: Uint8Array): string {
  return Buffer.from(value).toString('base64url');
}

function signBiometricSessionToken(payload: {
  sub: string;
  credentialId: string;
  authMode: 'google' | 'biometric';
}): string {
  const data = {
    ...payload,
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyBiometricSessionToken(
  token: string
): { sub: string; credentialId: string; authMode: 'google' | 'biometric'; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      sub?: unknown;
      credentialId?: unknown;
      authMode?: unknown;
      exp?: unknown;
    };
    if (
      typeof decoded.sub !== 'string' ||
      typeof decoded.credentialId !== 'string' ||
      (decoded.authMode !== 'google' && decoded.authMode !== 'biometric') ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= Date.now()
    ) {
      return null;
    }
    return {
      sub: decoded.sub,
      credentialId: decoded.credentialId,
      authMode: decoded.authMode,
      exp: decoded.exp,
    };
  } catch {
    return null;
  }
}

function resolveOriginAndRpId(req: express.Request): {
  expectedOrigin: string;
  expectedRPID: string;
} | null {
  const allowedHosts = new Set<string>(['localhost', '127.0.0.1']);
  const fwdHost = req.get('x-forwarded-host')?.split(',')[0]?.trim().split(':')[0];
  const hostHeader = req.get('host')?.split(':')[0];
  if (fwdHost) allowedHosts.add(fwdHost);
  if (hostHeader) allowedHosts.add(hostHeader);

  if (process.env.APP_URL) {
    try {
      allowedHosts.add(new URL(process.env.APP_URL).hostname);
    } catch {
      // Ignore malformed APP_URL
    }
  }

  const originHeader = req.get('origin');
  if (originHeader) {
    try {
      const originUrl = new URL(originHeader);
      const isHttps = originUrl.protocol === 'https:';
      const isLocalHttp =
        originUrl.protocol === 'http:' &&
        (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1');
      if (!isHttps && !isLocalHttp) {
        return null;
      }
      if (!allowedHosts.has(originUrl.hostname)) {
        return null;
      }
      return {
        expectedOrigin: originUrl.origin,
        expectedRPID: originUrl.hostname,
      };
    } catch {
      return null;
    }
  }

  const fallbackHost = req.get('x-forwarded-host')?.split(',')[0]?.trim() || req.get('host');
  if (!fallbackHost) return null;
  const proto = req.get('x-forwarded-proto')?.split(',')[0]?.trim() || req.protocol || 'https';
  try {
    const url = new URL(`${proto}://${fallbackHost}`);
    return {
      expectedOrigin: url.origin,
      expectedRPID: url.hostname,
    };
  } catch {
    return null;
  }
}

function toPublicCredentialMeta(cred: StoredPasskeyCredential) {
  return {
    id: cred.id,
    userId: cred.userId,
    displayName: cred.displayName,
    email: cred.email,
    authMode: cred.authMode,
    deviceType: cred.deviceType,
    backedUp: cred.backedUp,
    createdAt: cred.createdAt,
    lastUsedAt: cred.lastUsedAt,
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/webauthn/credentials/status', (req, res) => {
  const body = req.body as { credentialIds?: unknown };
  const ids = Array.isArray(body?.credentialIds)
    ? body.credentialIds
        .filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 512)
        .slice(0, 10)
    : [];

  const credentials = ids
    .map((id) => credentialStore.get(id))
    .filter((item): item is StoredPasskeyCredential => Boolean(item))
    .map(toPublicCredentialMeta);

  res.json({ credentials });
});

app.post('/api/webauthn/register/options', async (req, res) => {
  try {
    pruneExpiredChallenges();
    const originInfo = resolveOriginAndRpId(req);
    if (!originInfo) {
      res.status(400).json({ error: 'Invalid origin for WebAuthn biometric registration.' });
      return;
    }

    const body = req.body as {
      displayName?: unknown;
      email?: unknown;
      userId?: unknown;
      authMode?: unknown;
      excludeCredentialIds?: unknown;
    };

    const displayName =
      typeof body?.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 100)
        : 'Fleet Driver';
    const email =
      typeof body?.email === 'string' && body.email.trim()
        ? body.email.trim().slice(0, 140)
        : '';
    const userId =
      typeof body?.userId === 'string' && body.userId.trim()
        ? body.userId.trim().slice(0, 128)
        : `driver_${crypto.randomBytes(8).toString('hex')}`;
    const authMode: 'google' | 'biometric' =
      body?.authMode === 'google' ? 'google' : 'biometric';

    const excludeCredentials = Array.isArray(body?.excludeCredentialIds)
      ? body.excludeCredentialIds
          .filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 512)
          .slice(0, 10)
          .map((id) => ({
            id,
            transports: credentialStore.get(id)?.transports,
          }))
      : [];

    const options = await generateRegistrationOptions({
      rpName: RP_NAME,
      rpID: originInfo.expectedRPID,
      userName: email || displayName,
      userDisplayName: displayName,
      userID: new TextEncoder().encode(userId),
      attestationType: 'none',
      excludeCredentials,
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: 'preferred',
        userVerification: 'required',
      },
      preferredAuthenticatorType: 'localDevice',
      timeout: 60000,
    });

    const challengeId = crypto.randomUUID();
    pendingChallenges.set(challengeId, {
      challenge: options.challenge,
      expectedOrigin: originInfo.expectedOrigin,
      expectedRPID: originInfo.expectedRPID,
      expiresAt: Date.now() + CHALLENGE_TTL_MS,
      kind: 'register',
      userId,
      displayName,
      email,
      authMode,
    });

    res.json({ challengeId, options });
  } catch (error) {
    console.error('WebAuthn register options failed:', error);
    res.status(500).json({ error: 'Unable to prepare biometric registration challenge.' });
  }
});

app.post('/api/webauthn/register/verify', async (req, res) => {
  try {
    pruneExpiredChallenges();
    const body = req.body as {
      challengeId?: unknown;
      response?: unknown;
    };

    if (typeof body?.challengeId !== 'string' || !body.response || typeof body.response !== 'object') {
      res.status(400).json({ error: 'Valid challengeId and WebAuthn registration response are required.' });
      return;
    }

    const pending = pendingChallenges.get(body.challengeId);
    pendingChallenges.delete(body.challengeId);

    if (!pending || pending.kind !== 'register' || pending.expiresAt <= Date.now()) {
      res.status(400).json({ error: 'Biometric registration session expired. Please try again.' });
      return;
    }

    const verification = await verifyRegistrationResponse({
      response: body.response as RegistrationResponseJSON,
      expectedChallenge: pending.challenge,
      expectedOrigin: pending.expectedOrigin,
      expectedRPID: pending.expectedRPID,
      requireUserPresence: true,
      requireUserVerification: true,
    });

    if (!verification.verified || !verification.registrationInfo) {
      res.status(401).json({ error: 'Biometric verification failed. Please try again.' });
      return;
    }

    const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
    const nowIso = new Date().toISOString();

    const stored: StoredPasskeyCredential = {
      id: credential.id,
      publicKey: uint8ArrayToBase64Url(credential.publicKey),
      counter: credential.counter,
      transports: (credential.transports ?? ['internal']) as AuthenticatorTransport[],
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      userId: pending.userId || `driver_${crypto.randomBytes(6).toString('hex')}`,
      displayName: pending.displayName || 'Fleet Driver',
      email: pending.email || '',
      authMode: pending.authMode || 'biometric',
      createdAt: nowIso,
      lastUsedAt: nowIso,
    };

    credentialStore.set(stored.id, stored);
    persistCredentialStore();

    const token = signBiometricSessionToken({
      sub: stored.userId,
      credentialId: stored.id,
      authMode: stored.authMode,
    });

    res.json({
      verified: true,
      token,
      credential: toPublicCredentialMeta(stored),
    });
  } catch (error) {
    console.error('WebAuthn register verify failed:', error);
    const msg = error instanceof Error ? error.message : 'Unable to verify biometric credential.';
    res.status(400).json({ error: msg });
  }
});

app.post('/api/webauthn/auth/options', async (req, res) => {
  try {
    pruneExpiredChallenges();
    const originInfo = resolveOriginAndRpId(req);
    if (!originInfo) {
      res.status(400).json({ error: 'Invalid origin for WebAuthn biometric login.' });
      return;
    }

    const body = req.body as { credentialIds?: unknown };
    const requestedIds = Array.isArray(body?.credentialIds)
      ? body.credentialIds
          .filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 512)
          .slice(0, 10)
      : [];

    const allowCredentials = requestedIds
      .map((id) => credentialStore.get(id))
      .filter((item): item is StoredPasskeyCredential => Boolean(item))
      .map((item) => ({
        id: item.id,
        transports: item.transports,
      }));

    if (requestedIds.length > 0 && allowCredentials.length === 0) {
      res.status(404).json({
        error: 'No matching biometric credential found on server. Please register FaceID/Fingerprint again.',
      });
      return;
    }

    const options = await generateAuthenticationOptions({
      rpID: originInfo.expectedRPID,
      allowCredentials: allowCredentials.length > 0 ? allowCredentials : undefined,
      userVerification: 'required',
      timeout: 60000,
    });

    const challengeId = crypto.randomUUID();
    pendingChallenges.set(challengeId, {
      challenge: options.challenge,
      expectedOrigin: originInfo.expectedOrigin,
      expectedRPID: originInfo.expectedRPID,
      expiresAt: Date.now() + CHALLENGE_TTL_MS,
      kind: 'authenticate',
    });

    res.json({ challengeId, options });
  } catch (error) {
    console.error('WebAuthn auth options failed:', error);
    res.status(500).json({ error: 'Unable to prepare biometric sign-in challenge.' });
  }
});

app.post('/api/webauthn/auth/verify', async (req, res) => {
  try {
    pruneExpiredChallenges();
    const body = req.body as {
      challengeId?: unknown;
      response?: unknown;
    };

    if (typeof body?.challengeId !== 'string' || !body.response || typeof body.response !== 'object') {
      res.status(400).json({ error: 'Valid challengeId and WebAuthn authentication response are required.' });
      return;
    }

    const pending = pendingChallenges.get(body.challengeId);
    pendingChallenges.delete(body.challengeId);

    if (!pending || pending.kind !== 'authenticate' || pending.expiresAt <= Date.now()) {
      res.status(400).json({ error: 'Biometric sign-in session expired. Please try again.' });
      return;
    }

    const authResponse = body.response as AuthenticationResponseJSON;
    const stored = typeof authResponse.id === 'string' ? credentialStore.get(authResponse.id) : undefined;
    if (!stored) {
      res.status(404).json({ error: 'Registered biometric credential not found on this server.' });
      return;
    }

    const verification = await verifyAuthenticationResponse({
      response: authResponse,
      expectedChallenge: pending.challenge,
      expectedOrigin: pending.expectedOrigin,
      expectedRPID: pending.expectedRPID,
      credential: {
        id: stored.id,
        publicKey: base64UrlToUint8Array(stored.publicKey),
        counter: stored.counter,
        transports: stored.transports,
      },
      requireUserVerification: true,
    });

    if (!verification.verified) {
      res.status(401).json({ error: 'Biometric verification failed.' });
      return;
    }

    stored.counter = verification.authenticationInfo.newCounter;
    stored.lastUsedAt = new Date().toISOString();
    credentialStore.set(stored.id, stored);
    persistCredentialStore();

    const token = signBiometricSessionToken({
      sub: stored.userId,
      credentialId: stored.id,
      authMode: stored.authMode,
    });

    res.json({
      verified: true,
      token,
      credential: toPublicCredentialMeta(stored),
    });
  } catch (error) {
    console.error('WebAuthn auth verify failed:', error);
    const msg = error instanceof Error ? error.message : 'Biometric authentication failed.';
    res.status(401).json({ error: msg });
  }
});

app.get('/api/webauthn/session/verify', (req, res) => {
  const authHeader = req.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verified = token ? verifyBiometricSessionToken(token) : null;
  if (!verified) {
    res.status(401).json({ valid: false });
    return;
  }
  res.json({ valid: true, ...verified });
});

app.delete('/api/webauthn/credentials/:id', (req, res) => {
  const credentialId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
  if (!credentialId || credentialId.length > 512) {
    res.status(400).json({ error: 'Valid credential ID is required.' });
    return;
  }

  const authHeader = req.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verifiedToken = token ? verifyBiometricSessionToken(token) : null;
  const confirmId = req.get('x-biometric-credential-id');

  // Require either a valid in-memory Bearer token matching the credential/user OR proof of holding the high-entropy credential ID
  const hasBearerMatch = verifiedToken && verifiedToken.credentialId === credentialId;
  const hasHolderMatch = typeof confirmId === 'string' && confirmId === credentialId;

  if (!hasBearerMatch && !hasHolderMatch) {
    res.status(401).json({ error: 'Unauthorized biometric credential removal request.' });
    return;
  }

  credentialStore.delete(credentialId);
  persistCredentialStore();
  res.json({ deleted: true });
});

async function generateWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  maxAttempts = 3
) {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isNonRetryable =
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('INVALID_ARGUMENT') ||
        msg.includes('400') ||
        msg.includes('403');
      if (isNonRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 350 * Math.pow(2, attempt - 1)));
    }
  }
  throw lastError;
}

app.post('/api/scan/extract', async (req, res) => {
  try {
    const { imageBase64, mimeType } = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
    };

    if (typeof imageBase64 !== 'string' || imageBase64.length < 32) {
      res.status(400).json({ error: 'Valid image data is required for document extraction.' });
      return;
    }

    const allowedMimeTypes = new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
    ]);
    const dataUriMatch = imageBase64.match(/^data:([a-zA-Z0-9.+\/-]+);base64,/);
    const inferredMime = dataUriMatch?.[1];
    const cleanMimeType =
      typeof mimeType === 'string' && allowedMimeTypes.has(mimeType)
        ? mimeType
        : inferredMime && allowedMimeTypes.has(inferredMime)
          ? inferredMime
          : 'image/jpeg';

    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    if (!cleanBase64 || cleanBase64.length > 8_000_000) {
      res.status(400).json({ error: 'Document size exceeds allowed processing limit.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Document extraction service is not configured. Enter trip details manually.',
      });
      return;
    }

    const prompt = [
      'You are an expert logistics document analyzer and auto-categorizer for Saudi Arabia and GCC/international freight trucks.',
      'Inspect this scanned delivery note, waybill (Bayaan / بيان نقل), freight invoice, payment receipt, or traffic violation (Mokhalpha / مخالفة) document.',
      '1. Categorize the document into documentCategory: "delivery_note", "mokhalpha_violation", "payment_receipt", or "other".',
      '2. Classify tripScope as "international" if the origin or destination is outside Saudi Arabia (e.g. UAE, Dubai, Abu Dhabi, Jebel Ali, Sharjah, Bahrain, Kuwait, Qatar, Oman, Jordan, Egypt, etc.) or if the document mentions cross-border customs, GCC transit, export/import clearance, or international freight; otherwise classify as "local" for domestic Saudi Arabia routes.',
      '3. Extract Trip From (origin city/facility) and Trip To (destination city/facility). Normalize Saudi and GCC cities from Arabic or English into clean English names (e.g., الرياض -> Riyadh, جدة -> Jeddah, الدمام -> Dammam, الجبيل -> Jubail, ينبع -> Yanbu, الخبر -> Khobar, مكة -> Makkah, المدينة -> Madinah, دبي -> Dubai (UAE), أبوظبي -> Abu Dhabi (UAE), البحرين -> Manama (Bahrain), الدوحة -> Doha (Qatar), الكويت -> Kuwait City (Kuwait), مسقط -> Muscat (Oman), عمان الأردن -> Amman (Jordan)).',
      '4. Extract Trip Amount (total freight charge / invoice total in SAR) into tripAmount as a number (0 if not visible). If both subtotal and VAT total are shown for a delivery note, prefer the net/total payable freight amount.',
      '5. Extract date (Date of Loading / dispatch date in YYYY-MM-DD or ""), offLoadingDate (Date of Unloading / delivery receipt date in YYYY-MM-DD or "" if not shown separately), deliveryNo (waybill / Bayaan / invoice number), amountReceived (advance or paid SAR), mokhalphaDetails, mokhalphaAmount, and concise cargo/dispatch notes.',
      'Never invent numbers, cities, dates, or delivery numbers that are not visible on the document.',
    ].join(' ');

    const response = await generateWithRetry(ai, {
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: cleanMimeType,
              data: cleanBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            documentCategory: {
              type: Type.STRING,
              description:
                'Category of scanned document: delivery_note, mokhalpha_violation, payment_receipt, or other',
            },
            tripScope: {
              type: Type.STRING,
              description:
                'Route scope: "local" for domestic Saudi Arabia routes, or "international" for cross-border / GCC / international routes',
            },
            date: { type: Type.STRING, description: 'Date of Loading / dispatch date in YYYY-MM-DD format or empty string' },
            offLoadingDate: { type: Type.STRING, description: 'Date of Unloading / delivery receipt date in YYYY-MM-DD format or empty string' },
            deliveryNo: { type: Type.STRING, description: 'Delivery note, Bayaan, or waybill number' },
            tripFrom: { type: Type.STRING, description: 'Origin city or facility (Trip From)' },
            tripTo: { type: Type.STRING, description: 'Destination city or facility (Trip To)' },
            tripAmount: { type: Type.NUMBER, description: 'Total trip freight amount in SAR' },
            amountReceived: { type: Type.NUMBER, description: 'Amount already paid or received in SAR' },
            mokhalphaDetails: { type: Type.STRING, description: 'Traffic/transport violation (mokhalpha) details if present' },
            mokhalphaAmount: { type: Type.NUMBER, description: 'Violation fine amount in SAR' },
            notes: { type: Type.STRING, description: 'Brief cargo or dispatch remarks' },
          },
          required: [
            'documentCategory',
            'tripScope',
            'date',
            'offLoadingDate',
            'deliveryNo',
            'tripFrom',
            'tripTo',
            'tripAmount',
            'amountReceived',
            'mokhalphaDetails',
            'mokhalphaAmount',
            'notes',
          ],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    res.json({ extracted: parsed });
  } catch (error) {
    console.error('Document extraction failed:', error);
    const rawMsg = error instanceof Error ? error.message : 'Unable to extract fields from document.';
    if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED')) {
      res.status(403).json({
        error: 'Gemini API access denied. Please check your API key in Settings > Secrets.',
      });
      return;
    }
    if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
      res.status(429).json({
        error: 'AI parsing rate limit reached. Please try again in a moment or enter fields manually.',
      });
      return;
    }
    res.status(500).json({ error: rawMsg });
  }
});

app.post('/api/scan/extract-diesel', async (req, res) => {
  try {
    const { imageBase64, mimeType } = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
    };

    if (typeof imageBase64 !== 'string' || imageBase64.length < 32) {
      res.status(400).json({ error: 'Valid fuel receipt image data is required.' });
      return;
    }

    const allowedMimeTypes = new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
    ]);
    const dataUriMatch = imageBase64.match(/^data:([a-zA-Z0-9.+\/-]+);base64,/);
    const inferredMime = dataUriMatch?.[1];
    const cleanMimeType =
      typeof mimeType === 'string' && allowedMimeTypes.has(mimeType)
        ? mimeType
        : inferredMime && allowedMimeTypes.has(inferredMime)
          ? inferredMime
          : 'image/jpeg';

    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    if (!cleanBase64 || cleanBase64.length > 8_000_000) {
      res.status(400).json({ error: 'Receipt size exceeds allowed processing limit.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Receipt extraction service is not configured. Enter diesel details manually.',
      });
      return;
    }

    const prompt = [
      'You are an expert diesel fuel receipt reader for Saudi Arabia and GCC truck fleets (Aldrees, SASCO, Naft, Enoc, ADNOC, etc.).',
      'Inspect this fuel pump receipt, diesel voucher, or fuel invoice.',
      'Extract: date (YYYY-MM-DD or ""), stationOrRoute (station brand & city in English), deliveryNo (invoice/slip/trip ref if any),',
      'totalAmount (total SAR paid/billed), totalLiters (diesel liters pumped), odometerKm (odometer km if printed, else 0),',
      'paymentMethod ("company_pump", "cash", "card", or "pocket"), and notes (pump slip no. or VAT/remarks).',
      'Never invent numbers or names that are not visible on the receipt.',
    ].join(' ');

    const response = await generateWithRetry(ai, {
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: cleanMimeType,
              data: cleanBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            date: { type: Type.STRING, description: 'Receipt date in YYYY-MM-DD or empty string' },
            stationOrRoute: { type: Type.STRING, description: 'Fuel station brand and city/route' },
            deliveryNo: { type: Type.STRING, description: 'Invoice, slip, or linked trip reference' },
            totalAmount: { type: Type.NUMBER, description: 'Total diesel amount in SAR' },
            totalLiters: { type: Type.NUMBER, description: 'Diesel volume in liters' },
            odometerKm: { type: Type.NUMBER, description: 'Odometer kilometers if shown, else 0' },
            paymentMethod: {
              type: Type.STRING,
              description: 'company_pump, cash, card, or pocket',
            },
            notes: { type: Type.STRING, description: 'Receipt number or brief remarks' },
          },
          required: [
            'date',
            'stationOrRoute',
            'deliveryNo',
            'totalAmount',
            'totalLiters',
            'odometerKm',
            'paymentMethod',
            'notes',
          ],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    res.json({ extracted: parsed });
  } catch (error) {
    console.error('Diesel receipt extraction failed:', error);
    const rawMsg = error instanceof Error ? error.message : 'Unable to extract fuel receipt details.';
    res.status(500).json({ error: rawMsg });
  }
});

function rewriteMetaOriginForRequest(html: string, req: express.Request): string {
  const fwdHost = req.get('x-forwarded-host')?.split(',')[0]?.trim();
  const hostHeader = fwdHost || req.get('host')?.trim() || '';
  const hostname = hostHeader.split(':')[0].toLowerCase();
  if (!hostname || hostname === 'localhost' || hostname === '127.0.0.1') {
    return html;
  }
  const protoHeader = req.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  const safeProto = protoHeader === 'http' || protoHeader === 'https' ? protoHeader : 'https';
  const requestOrigin = `${safeProto}://${hostHeader}`;
  return html.replace(/https:\/\/tripmanager\.online/g, requestOrigin);
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    if (process.env.DISABLE_HMR === undefined) {
      process.env.DISABLE_HMR = 'true';
    }
    const hmrDisabled = process.env.DISABLE_HMR === 'true';

    if (hmrDisabled) {
      // Serve a WebSocket-free /@vite/client shim when HMR is disabled in AI Studio / Cloud Run,
      // preventing Vite 8's client runtime from attempting ws://...:24678 connections that fail.
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(`import "/node_modules/vite/dist/client/env.mjs";

const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}

let lastInsertedStyle;
export function updateStyle(id, content) {
  if (!("document" in globalThis) || linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => {
        lastInsertedStyle = undefined;
      }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}

export function removeStyle(id) {
  if (!("document" in globalThis)) return;
  if (linkSheetsMap.has(id)) {
    document
      .querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]')
      .forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}

export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}

export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? \`&\${search.slice(1)}\` : ""}\${hash || ""}\`;
}

const { HTMLElement: BaseHTMLElement = class {} } = globalThis;
export class ErrorOverlay extends BaseHTMLElement {}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : undefined,
        ws: hmrDisabled ? false : undefined,
      },
      appType: 'spa',
    });

    app.get(
      [
        '/',
        '/about',
        '/about-us',
        '/contact',
        '/contact-us',
        '/privacy',
        '/privacy-policy',
        '/disclaimer',
        '/terms',
        '/terms-and-conditions',
        '/sitemap',
      ],
      async (req, res, next) => {
        try {
          const templatePath = path.resolve(__dirname, 'index.html');
          const rawTemplate = fs.readFileSync(templatePath, 'utf-8');
          const rewritten = rewriteMetaOriginForRequest(rawTemplate, req);
          const transformed = await vite.transformIndexHtml(req.originalUrl, rewritten);
          res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
        } catch (err) {
          next(err);
        }
      }
    );

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*all', (req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        const rawHtml = fs.readFileSync(indexFile, 'utf-8');
        res.status(200).type('text/html').send(rewriteMetaOriginForRequest(rawHtml, req));
      } else {
        res.status(404).send('Application build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`My Fleet Manager server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
