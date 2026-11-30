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
    name: 'Vector Image Generator (16MP)',
    shortName: 'Image Studio',
    tagline: 'Pro 16MP Commercial Vector Illustration Studio',
    description:
      '২১টি অফিশিয়াল Adobe Stock ক্যাটাগরি, শেয়ার্ড Gemini API কানেকশন, 16MP (5333×3000) ও 8K JPEG/SVG এক্সপোর্ট এবং অটোমেটিক XMP মেটাডেটা ও ৪৯টি কিওয়ার্ড ইনজেকশন।',
    status: 'live',
    iframeSrc: '/image_tool.html',
    highlights: [
      '21 Official Adobe Stock Categories',
      'Shared Gemini API Key Rotation',
      '16MP Ultra-Sharp JPEG & Raw SVG',
      'Auto Binary XMP & 49 Keywords',
    ],
  },
];

export const DEFAULT_ACTIVE_TOOL_ID = 'vector-video-generator';
