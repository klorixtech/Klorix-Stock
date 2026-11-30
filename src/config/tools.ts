export interface StudioToolDefinition {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  status: 'live' | 'coming-soon';
  iframeSrc?: string;
  highlights: string[];
}

/**
 * Central Tools Registry for Klorix Stock.
 * Add new subscriber tools (e.g. Image Generator, Metadata Batcher) here
 * to automatically expose them across the Landing Page and Subscriber Studio.
 */
export const STUDIO_TOOLS: StudioToolDefinition[] = [
  {
    id: 'vector-video-generator',
    name: 'Vector Video Generator',
    shortName: 'Vector Video',
    tagline: '4K 60Mbps 2D Vector AI Video Factory',
    description:
      '২১টি অফিশিয়াল Adobe Stock ক্যাটাগরি, ১২টি রেডিমেড প্রিসেট, Simple ও 4-Step Advanced AI ইঞ্জিন, Chroma Key এবং অটোমেটিক XMP মেটাডেটা ইনজেকশনসহ 4K MP4 রেন্ডারার।',
    status: 'live',
    iframeSrc: '/tool_10.html',
    highlights: [
      '21 Official Adobe Stock Categories',
      '4K 60Mbps GPU Turbo WebCodecs',
      'Auto XMP UUID & 48 Keywords',
      'Chroma Green / Blue / Matte',
    ],
  },
  {
    id: 'ai-image-generator',
    name: 'AI Stock Image Generator',
    shortName: 'Image Generator',
    tagline: 'Commercial Stock Illustration & Photo Studio',
    description:
      'আসন্ন অ্যাড-অন টুল — হাই-রেজোলিউশন স্টক ইমেজ ও অটোমেটিক SEO মেটাডেটা জেনারেশনের জন্য আলাদা সাবস্ক্রিপশন মডিউল হিসেবে যুক্ত হবে।',
    status: 'coming-soon',
    highlights: [
      'Commercial Stock-Ready Resolution',
      'Auto Title & Keyword Generation',
      'Separate Add-on Subscription',
    ],
  },
];

export const DEFAULT_ACTIVE_TOOL_ID = 'vector-video-generator';
