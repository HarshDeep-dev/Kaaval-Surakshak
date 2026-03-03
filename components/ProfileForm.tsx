/* ─────────────────────────────────────────────────────────────
   KAAVAL — Profile Form Component (The Vault)
   Real-time profile editing with instant IndexedDB persistence.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useState, useCallback } from 'react';
import { useKaavalStore } from '@/lib/useKaavalStore';
import { useDebouncedCallback } from '@/hooks/useDebounce';
import styles from './ProfileForm.module.css';

export default function ProfileForm() {
    const profile = useKaavalStore((s) => s.userProfile);
    const updateProfile = useKaavalStore((s) => s.updateProfile);
    const addEmergencyContact = useKaavalStore((s) => s.addEmergencyContact);
    const removeEmergencyContact = useKaavalStore((s) => s.removeEmergencyContact);

    // ── Local state for new contact form ──
    const [newContact, setNewContact] = useState({
        name: '',
        phone: '',
        relationship: '',
    });
    const [showContactForm, setShowContactForm] = useState(false);

    // ── Debounced profile update (300ms) ──
    const debouncedUpdate = useDebouncedCallback(
        useCallback(
            (field: string, value: string) => {
                updateProfile({ [field]: value });
            },
            [updateProfile]
        ),
        300
    );

    const handleProfileChange = (field: string, value: string) => {
        debouncedUpdate(field, value);
    };

    const handleAddContact = () => {
        if (!newContact.name.trim() || !newContact.phone.trim()) return;
        addEmergencyContact({
            name: newContact.name.trim(),
            phone: newContact.phone.trim(),
            relationship: newContact.relationship.trim() || 'Other',
        });
        setNewContact({ name: '', phone: '', relationship: '' });
        setShowContactForm(false);
    };

    return (
        <div className={styles.vault}>
            <div className={styles.header}>
                <div className={styles.icon}>🔐</div>
                <div>
                    <h2 className={styles.title}>The Vault</h2>
                    <p className={styles.subtitle}>Your data never leaves this device</p>
                </div>
            </div>

            {/* ── Profile Fields ── */}
            <div className={styles.section}>
                <label className={styles.label}>Name</label>
                <input
                    id="profile-name"
                    className={styles.input}
                    type="text"
                    defaultValue={profile.name}
                    placeholder="Enter your name"
                    onChange={(e) => handleProfileChange('name', e.target.value)}
                />

                <label className={styles.label}>College</label>
                <input
                    id="profile-college"
                    className={styles.input}
                    type="text"
                    defaultValue={profile.college}
                    placeholder="Enter your college"
                    onChange={(e) => handleProfileChange('college', e.target.value)}
                />

                <label className={styles.label}>Phone</label>
                <input
                    id="profile-phone"
                    className={styles.input}
                    type="tel"
                    defaultValue={profile.phone}
                    placeholder="+91 XXXXX XXXXX"
                    onChange={(e) => handleProfileChange('phone', e.target.value)}
                />
            </div>

            {/* ── Emergency Contacts ── */}
            <div className={styles.section}>
                <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>🚨 Emergency Contacts</h3>
                    <button
                        id="btn-add-contact"
                        className={styles.addBtn}
                        onClick={() => setShowContactForm(!showContactForm)}
                    >
                        {showContactForm ? '✕' : '+ Add'}
                    </button>
                </div>

                {showContactForm && (
                    <div className={styles.contactForm}>
                        <input
                            id="contact-name"
                            className={styles.input}
                            type="text"
                            placeholder="Contact name"
                            value={newContact.name}
                            onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                        />
                        <input
                            id="contact-phone"
                            className={styles.input}
                            type="tel"
                            placeholder="Phone number"
                            value={newContact.phone}
                            onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                        />
                        <input
                            id="contact-relationship"
                            className={styles.input}
                            type="text"
                            placeholder="Relationship (e.g., Parent)"
                            value={newContact.relationship}
                            onChange={(e) =>
                                setNewContact({ ...newContact, relationship: e.target.value })
                            }
                        />
                        <button
                            id="btn-save-contact"
                            className={styles.saveBtn}
                            onClick={handleAddContact}
                        >
                            Save Contact
                        </button>
                    </div>
                )}

                {profile.emergencyContacts.length === 0 ? (
                    <p className={styles.emptyState}>No emergency contacts added yet.</p>
                ) : (
                    <ul className={styles.contactList}>
                        {profile.emergencyContacts.map((contact) => (
                            <li key={contact.id} className={styles.contactCard}>
                                <div>
                                    <span className={styles.contactName}>{contact.name}</span>
                                    <span className={styles.contactMeta}>
                                        {contact.relationship} · {contact.phone}
                                    </span>
                                </div>
                                <button
                                    className={styles.removeBtn}
                                    onClick={() => removeEmergencyContact(contact.id)}
                                    aria-label={`Remove ${contact.name}`}
                                >
                                    ✕
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <p className={styles.persistBadge}>
                ✓ Auto-saved to device · IndexedDB
            </p>
        </div>
    );
}
