import mongoose, { Document, Schema } from 'mongoose';

export interface ISocialLink {
  platform: string;
  label: string;
  url: string;
}

export interface IContactInfo extends Document {
  email: string;
  phone: string;
  location: string;
  availabilityText: string;
  available: boolean;
  responseTime: string;
  socials: ISocialLink[];
  updatedAt: Date;
}

const SocialLinkSchema = new Schema<ISocialLink>(
  {
    platform: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const ContactInfoSchema = new Schema<IContactInfo>(
  {
    email: { type: String, required: true, trim: true },
    phone: { type: String, default: '', trim: true },
    location: { type: String, default: 'San Francisco, CA', trim: true },
    availabilityText: { type: String, default: 'Open to Senior Full-Stack & Architecture roles' },
    available: { type: Boolean, default: true },
    responseTime: { type: String, default: 'Usually responds within 24 hours' },
    socials: { type: [SocialLinkSchema], default: [] },
  },
  { timestamps: true }
);

export const ContactInfo = (mongoose.models.ContactInfo as mongoose.Model<IContactInfo>) || mongoose.model<IContactInfo>('ContactInfo', ContactInfoSchema);

export interface IContactMessage extends Document {
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ContactMessageSchema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ContactMessageSchema.index({ createdAt: -1 });

export const ContactMessage = (mongoose.models.ContactMessage as mongoose.Model<IContactMessage>) || mongoose.model<IContactMessage>('ContactMessage', ContactMessageSchema);
