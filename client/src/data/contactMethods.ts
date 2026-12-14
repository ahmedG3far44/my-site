import { PreferredContactMethod } from '../types';

export interface ContactMethodMeta {
  id: PreferredContactMethod;
  label: string;
  shortLabel: string;
  description: string;
}

export const CONTACT_METHODS: ContactMethodMeta[] = [
  {
    id: 'whatsapp',
    label: 'WhatsApp Chat',
    shortLabel: 'WhatsApp',
    description: 'Fast chat & voice notes',
  },
  {
    id: 'email',
    label: 'Email',
    shortLabel: 'Email',
    description: 'Detailed proposals & files',
  },
  {
    id: 'online_meeting',
    label: 'Online Meet',
    shortLabel: 'Online Meet',
    description: 'Zoom, Google Meet, Teams...',
  },
  {
    id: 'phone_call',
    label: 'Phone Call',
    shortLabel: 'Calling',
    description: 'Direct phone conversation',
  },
];

export function getContactMethodMeta(method?: PreferredContactMethod | string): ContactMethodMeta {
  return (
    CONTACT_METHODS.find((m) => m.id === method) || CONTACT_METHODS[0]
  );
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
