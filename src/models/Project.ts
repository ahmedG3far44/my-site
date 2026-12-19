import mongoose, { Document, Schema } from 'mongoose';

export interface IProjectGalleryItem {
  url: string;
  caption?: string;
  publicId?: string;
}

export interface IProject extends Document {
  title: string;
  slug: string;
  summary: string;
  content: string;
  thumbnailUrl: string;
  videoUrl: string;
  gallery: IProjectGalleryItem[];
  techTags: string[];
  liveUrl: string;
  repoUrl: string;
  featured: boolean;
  year: string;
  order: number;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const GalleryItemSchema = new Schema<IProjectGalleryItem>(
  {
    url: { type: String, required: true },
    caption: { type: String, default: '' },
    publicId: { type: String, default: '' },
  },
  { _id: false }
);

const ProjectSchema = new Schema<IProject>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, unique: true },
    summary: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    thumbnailUrl: { type: String, default: '' },
    videoUrl: { type: String, default: '' },
    gallery: { type: [GalleryItemSchema], default: [] },
    techTags: { type: [String], default: [] },
    liveUrl: { type: String, default: '' },
    repoUrl: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    year: { type: String, default: '2026' },
    order: { type: Number, default: 0 },
    seoTitle: { type: String, default: '', trim: true },
    seoDescription: { type: String, default: '', trim: true },
    seoKeywords: { type: [String], default: [] },
  },
  { timestamps: true }
);

ProjectSchema.index({ order: 1, createdAt: -1 });

export const Project = (mongoose.models.Project as mongoose.Model<IProject>) || mongoose.model<IProject>('Project', ProjectSchema);
