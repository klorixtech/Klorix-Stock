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

export interface StudioServiceDefinition {
  id: string;
  code: string;
  title: string;
  description: string;
  footerMeta: string;
  wide?: boolean;
}

/**
 * Central Tools Registry for Klorix Stock.
 * Uses relative `./` paths so both Vercel and GitHub Pages (root or subpath) resolve cleanly.
 */
export const STUDIO_TOOLS: StudioToolDefinition[] = [
  {
    id: 'vector-video-generator',
    name: 'Vector Video Generator',
    shortName: 'Vector Video',
    tagline: '8-Family Commercial 2D Vector Motion Studio (4K 60Mbps)',
    description:
      '৮টি কমার্শিয়াল ভেক্টর ফ্যামিলি (৪৯+ আইকন, রিগড ক্যারেক্টার, ইনফোগ্রাফিক, লোডার, ট্রানজিশন, সিনারি), রেফারেন্স ইমেজ/ভিডিও অ্যানালাইজার, অফলাইন ইঞ্জিন, ব্যাচ 4K MP4 রেন্ডার এবং অটো XMP মেটাডেটা ইনজেকশন।',
    status: 'live',
    iframeSrc: './tool_10.html',
    highlights: [
      '8 Commercial Families & 49+ Vector Icons',
      'Reference Image/Video + Offline Engine',
      'Batch 4K 60Mbps H.264 & Auto XMP UUID',
      '21 Categories + Chroma Green/Blue/Scene',
    ],
  },
  {
    id: 'ai-image-generator',
    name: 'Vector Image Generator (16MP)',
    shortName: 'Image Studio',
    tagline: 'Commercial 2D Vector Image Studio (16MP + Reference Mode)',
    description:
      '৭টি কমার্শিয়াল ভেক্টর ফ্যামিলি (৬৭+ আইকন, আইকন প্যাক, ২ডি ক্যারেক্টার, ইনফোগ্রাফিক, সিনারি), রেফারেন্স ইমেজ/ভিডিও আপলোড, অফলাইন ইঞ্জিন, ব্যাচ 16MP JPEG/PNG এক্সপোর্ট ও অটো APP1 XMP মেটাডেটা।',
    status: 'live',
    iframeSrc: './image_tool.html',
    highlights: [
      '7 Commercial Vector Families & 67+ Icons',
      'Reference Image/Video + Offline Engine',
      'Batch 16MP JPEG/PNG & APP1 XMP Embed',
      '21 Categories + Pose & Palette Editor',
    ],
  },
  {
    id: 'stock-image-tagger',
    name: 'Stock Image Tagger Pro',
    shortName: 'Image Tagger',
    tagline: 'AI Vision Scanner · XMP & IPTC Metadata Embedder',
    description:
      'Gemini, ChatGPT বা যেকোনো জায়গার ইমেজ আপলোড করলেই AI Vision স্ক্যান করে Adobe Stock টাইটেল, ৪৯টি কিওয়ার্ড, ক্যাটাগরি ও Generative AI/Release টিক-চিহ্ন গাইড দেবে — ডাউনলোডে XMP/IPTC এমবেড ও ক্যাটাগরি নামে রিনেম হবে।',
    status: 'live',
    iframeSrc: './image_tagger.html',
    highlights: [
      'Auto AI Vision Scan & Checklist Guide',
      'Dual XMP APP1 + IPTC APP13 Embed',
      'Category-Printed Auto File Renaming',
      'Auto 4.5MP+ Upscale & Adobe CSV',
    ],
  },
  {
    id: 'stock-video-tagger',
    name: 'Stock Video Tagger Pro',
    shortName: 'Video Tagger',
    tagline: 'AI Frame Scanner · Mute, Bitrate & MP4 XMP Optimizer',
    description:
      'যেকোনো জায়গার ভিডিও আপলোড করলে ৪টি ফ্রেম স্ক্যান করে টাইটেল, ৪৮টি কিওয়ার্ড, ক্যাটাগরি ও Adobe Stock টিক-চিহ্ন গাইড দেবে — ডাউনলোডে সাউন্ড মিউট, ৩৫–৬০ Mbps অপ্টিমাইজ ও MP4 XMP এমবেড হবে।',
    status: 'live',
    iframeSrc: './video_tagger.html',
    highlights: [
      '4-Keyframe Vision & Upload Checklist',
      'Auto Audio Mute & 35–60 Mbps H.264',
      'Binary MP4 XMP UUID & UDTA Embed',
      'Category-Printed Rename & Adobe CSV',
    ],
  },
];

export const STUDIO_SERVICES: StudioServiceDefinition[] = [
  {
    id: 'service-categories',
    code: '01. Category Engine',
    title: 'All 21 Official Adobe Stock Categories',
    description:
      'Animals থেকে Travel পর্যন্ত Adobe Stock-এর ২১টি অফিশিয়াল ক্যাটাগরিতে অটো-রোটেশন করে ইউনিক কমার্শিয়াল ভিডিও ও ভেক্টর কনসেপ্ট তৈরি করে এবং ডাউনলোডের সময় ফাইলের নামে ক্যাটাগরি প্রিন্ট করে দেয়।',
    footerMeta: '+ 13 more official categories',
    wide: true,
  },
  {
    id: 'service-renderer',
    code: '02. GPU Renderer',
    title: '4K 60Mbps GPU Turbo Render',
    description:
      'Zero-Copy WebCodecs হার্ডওয়্যার অ্যাক্সিলারেটেড H.264 এনকোডার দিয়ে সরাসরি ব্রাউজারেই 60 Mbps 4K UHD এবং 35 Mbps 1080p MP4 দ্রুত রেন্ডার ও ডাউনলোড করুন।',
    footerMeta: '3840×2160 · 30/60 FPS · Auto Mute',
  },
  {
    id: 'service-metadata',
    code: '03. Binary SEO',
    title: 'Auto XMP, IPTC & Acceptance Score',
    description:
      'প্রতিটি ইমেজ ও ভিডিওতে Adobe XMP + IPTC মেটাডেটা, ৪৯টি কিওয়ার্ড এবং Adobe Stock Acceptance Probability স্কোর অটোমেটিক তৈরি হয়।',
    footerMeta: 'XMP UUID · IPTC APP13 · Adobe CSV',
  },
  {
    id: 'service-compositing',
    code: '04. Compositing',
    title: 'Chroma Key Green/Blue Screen & Batch Export',
    description:
      'পিওর Chroma Green (#00FF00), Chroma Blue (#0047FF), Black Matte এবং White Studio ব্যাকগ্রাউন্ড সাপোর্ট। সাথে একক ও Select All স্মার্ট ব্যাচ ডাউনলোড।',
    footerMeta: 'Chroma Green · Chroma Blue · Black Matte · White Studio',
    wide: true,
  },
];

export const DEFAULT_ACTIVE_TOOL_ID = 'vector-video-generator';
