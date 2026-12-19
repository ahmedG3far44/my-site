import type { Metadata } from 'next';
import { PublicTestimonialPage } from '@/views/PublicTestimonialPage';

export const metadata: Metadata = {
  title: 'Submit a Testimonial',
  robots: {
    index: false,
    follow: false,
  },
};

export default function TestimonialInvitePage() {
  return <PublicTestimonialPage />;
}
