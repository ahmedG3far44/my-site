import mongoose, { Document, Schema } from 'mongoose';

export interface ICustomTool {
  id: string;
  name: string;
  logoUrl: string;
  logoPublicId: string;
  visible: boolean;
}

export interface IAbout extends Document {
  fullName: string;
  jobTitle: string;
  focusOn: string;
  stack: string;
  location: string;
  availableForRemote: boolean;
  remoteStatusText: string;
  experienceYears: string;
  githubUrl: string;
  linkedinUrl: string;
  resumeUrl: string;
  resumeFileName: string;
  avatarUrl: string;
  monogram: string;
  tools: string[];
  customTools: ICustomTool[];
  updatedAt: Date;
}

const CustomToolSchema = new Schema<ICustomTool>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    logoUrl: { type: String, default: '', trim: true },
    logoPublicId: { type: String, default: '', trim: true },
    visible: { type: Boolean, default: true },
  },
  { _id: false }
);

const AboutSchema = new Schema<IAbout>(
  {
    fullName: { type: String, required: true, trim: true },
    jobTitle: { type: String, required: true, trim: true },
    focusOn: { type: String, default: '', trim: true },
    stack: { type: String, default: '', trim: true },
    location: { type: String, default: 'Remote Worldwide', trim: true },
    availableForRemote: { type: Boolean, default: true },
    remoteStatusText: { type: String, default: 'Available for remote work', trim: true },
    experienceYears: { type: String, default: '+2 yrs', trim: true },
    githubUrl: { type: String, default: '', trim: true },
    linkedinUrl: { type: String, default: '', trim: true },
    resumeUrl: { type: String, default: '', trim: true },
    resumeFileName: { type: String, default: '', trim: true },
    avatarUrl: { type: String, default: '', trim: true },
    monogram: { type: String, default: 'DEV', trim: true },
    tools: {
      type: [String],
      default: [
        'React',
        'Next.js',
        'Node.js',
        'Express',
        'MySQL',
        'PostgreSQL',
        'MongoDB',
        'Prisma',
        'Mongoose',
        'Docker',
        'Nginx',
        'Git',
        'GitHub',
        'AWS',
        'Linux',
        'CI/CD',
        'Codex',
        'Claude Code',
        'Antigravity',
        'OpenCode',
      ],
    },
    customTools: {
      type: [CustomToolSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export const About = (mongoose.models.About as mongoose.Model<IAbout>) || mongoose.model<IAbout>('About', AboutSchema);
