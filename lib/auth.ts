// ─────────────────────────────────────────────────────────────
//  KAAVAL — Auth Module (Local-First)
//  Manages user accounts in IndexedDB via localforage.
//  Passwords are hashed with a simulated bcrypt (SHA-256 + salt).
//  Works fully offline — no network required after first signup.
// ─────────────────────────────────────────────────────────────

import localforage from 'localforage';

// ─── Types ──────────────────────────────────────────────────

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
export type Gender = 'Male' | 'Female' | 'Other';

export interface UserAccount {
    id: string;
    firstName: string;
    middleName: string;
    lastName: string;
    mobile: string;
    username: string;
    passwordHash: string;
    bloodGroup: BloodGroup;
    gender: Gender;
    collegeName: string;
    createdAt: number;
}

export interface SignupData {
    firstName: string;
    middleName: string;
    lastName: string;
    mobile: string;
    username: string;
    password: string;
    bloodGroup: BloodGroup;
    gender: Gender;
    collegeName: string;
}

// ─── Storage Setup ──────────────────────────────────────────

const authStore = localforage.createInstance({
    name: 'kaaval-auth',
    storeName: 'user_accounts',
});

// ─── Password Hashing (SHA-256 + salt) ──────────────────────

async function hashPassword(password: string): Promise<string> {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const saltHex = Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join('');
    const encoder = new TextEncoder();
    const data = encoder.encode(saltHex + password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
    return `${saltHex}:${hashHex}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
    const [saltHex, expectedHash] = stored.split(':');
    if (!saltHex || !expectedHash) return false;
    const encoder = new TextEncoder();
    const data = encoder.encode(saltHex + password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex === expectedHash;
}

// ─── CRUD Operations ────────────────────────────────────────

/** Get all usernames (for uniqueness check). */
async function getAllUsers(): Promise<UserAccount[]> {
    const users: UserAccount[] = [];
    await authStore.iterate<UserAccount, void>((value) => {
        users.push(value);
    });
    return users;
}

/** Find a user by username (indexed lookup). */
export async function findUserByUsername(username: string): Promise<UserAccount | null> {
    const normalizedUsername = username.toLowerCase().trim();
    const users = await getAllUsers();
    return users.find(u => u.username.toLowerCase() === normalizedUsername) ?? null;
}

/** Register a new user. Returns the user or throws on duplicate username. */
export async function signup(data: SignupData): Promise<UserAccount> {
    // Check for duplicate username
    const existing = await findUserByUsername(data.username);
    if (existing) {
        throw new Error('Username already exists. Please choose a different one.');
    }

    // Hash password
    const passwordHash = await hashPassword(data.password);

    const user: UserAccount = {
        id: crypto.randomUUID(),
        firstName: data.firstName.trim(),
        middleName: data.middleName.trim(),
        lastName: data.lastName.trim(),
        mobile: data.mobile.trim(),
        username: data.username.toLowerCase().trim(),
        passwordHash,
        bloodGroup: data.bloodGroup,
        gender: data.gender,
        collegeName: data.collegeName.trim(),
        createdAt: Date.now(),
    };

    await authStore.setItem(user.id, user);
    console.info('[KAAVAL Auth] ✅ User registered:', user.username);
    return user;
}

/** Authenticate a user by username + password. Returns user or null. */
export async function login(username: string, password: string): Promise<UserAccount | null> {
    const user = await findUserByUsername(username);
    if (!user) return null;

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) return null;

    console.info('[KAAVAL Auth] ✅ Login successful:', user.username);
    return user;
}

/** Get currently stored session (if any). */
export async function getStoredSession(): Promise<UserAccount | null> {
    const userId = await localforage.getItem<string>('kaaval-current-user');
    if (!userId) return null;
    return await authStore.getItem<UserAccount>(userId);
}

/** Persist session locally. */
export async function persistSession(user: UserAccount): Promise<void> {
    await localforage.setItem('kaaval-current-user', user.id);
}

/** Clear session. */
export async function clearSession(): Promise<void> {
    await localforage.removeItem('kaaval-current-user');
}
