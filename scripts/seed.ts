import 'dotenv/config';
import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { MongoClient, ObjectId, type Db, type Document } from 'mongodb';
import { createIndexes } from './indexDefinitions';

const DAY_MS = 24 * 60 * 60 * 1000;
const seedNow = new Date();
const sampleFilePath = 'samples/sample-pack.zip';
const commissionRate = 0.1;

interface SeedUser {
  id: string;
  email: string;
  name: string;
}

interface ProductDefinition {
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  category: string;
  tags: string[];
  fileType: 'PSD' | 'FIG' | 'ZIP' | 'PDF' | 'PPTX' | 'EPUB' | 'SVG';
  price: number;
}

interface SeedProduct extends Document {
  _id: ObjectId;
  slug: string;
  name: string;
  sellerId: string;
  category: string;
  price: number;
  discountPrice?: number;
  fileType: string;
  fileKey: string;
  createdAt: Date;
}

interface SeedOrderItem extends Document {
  productId: string;
  sellerId: string;
  title: string;
  name: string;
  fileType: string;
  fileKey: string;
  price: number;
  originalPrice: number;
  commissionRate: number;
  commissionAmount: number;
  netAmount: number;
}

interface SeedOrder extends Document {
  buyerId: string;
  items: SeedOrderItem[];
  createdAt: Date;
  payment: { status: string; transactionId: string };
}

class SeedConfigurationError extends Error {}

function safeErrorDetail(error: unknown): string {
  const detailSource = error instanceof Error
    ? error.stack ?? `${error.name}: ${error.message}`
    : typeof error === 'object' &&
        error !== null &&
        'message' in error &&
        typeof error.message === 'string'
      ? `${'name' in error && typeof error.name === 'string' ? error.name : 'Error'}: ${error.message}`
      : 'UnknownError';
  let detail = detailSource;
  const configuredSecrets = Object.entries(process.env)
    .filter(([name, value]) => value && /uri|key|secret|token|password/i.test(name))
    .map(([, value]) => value)
    .filter((value): value is string => Boolean(value));
  for (const secret of configuredSecrets) {
    detail = detail.split(secret).join('[redacted]');
  }
  return detail.replace(/mongodb(?:\+srv)?:\/\/[^@\s]+@/gi, 'mongodb://[redacted]@').slice(0, 500);
}

const categories = [
  { slug: 'ui-kits', name: 'UI Kits', description: 'Reusable interface systems and component libraries.' },
  { slug: 'website-templates', name: 'Website Templates', description: 'Flexible layouts for polished websites.' },
  { slug: 'source-code', name: 'Source Code', description: 'Well-crafted code starters and development tools.' },
  { slug: 'graphics', name: 'Graphics', description: 'Original visual assets for digital projects.' },
  { slug: 'illustrations', name: 'Illustrations', description: 'Distinctive artwork for screens and stories.' },
  { slug: 'ebooks', name: 'E-books', description: 'Practical guides for learning and creative work.' },
  { slug: 'presentation-templates', name: 'Presentation Templates', description: 'Clear, flexible decks for sharing ideas.' },
  { slug: 'icons', name: 'Icons', description: 'Cohesive icon collections for modern interfaces.' }
];

const creatorDefinitions = [
  {
    email: 'creator1@pixelmart.demo',
    name: 'Maya Chen',
    storeName: 'Northstar Studio',
    description: 'Thoughtful interface systems for focused digital products.',
    avatar: 12
  },
  {
    email: 'creator2@pixelmart.demo',
    name: 'Rafael Ortiz',
    storeName: 'Mosaic Works',
    description: 'Warm, flexible design resources for independent creators.',
    avatar: 15
  },
  {
    email: 'creator3@pixelmart.demo',
    name: 'Amina Okafor',
    storeName: 'Fieldnote Labs',
    description: 'Practical templates and tools for small creative teams.',
    avatar: 32
  },
  {
    email: 'creator4@pixelmart.demo',
    name: 'Jonah Reed',
    storeName: 'Brightside Editions',
    description: 'Clear learning resources and visual stories for curious people.',
    avatar: 53
  }
];

const buyerDefinitions = [
  { email: 'buyer1@pixelmart.demo', name: 'Avery Morgan', avatar: 22 },
  { email: 'buyer2@pixelmart.demo', name: 'Riley Chen', avatar: 24 },
  { email: 'buyer3@pixelmart.demo', name: 'Samira Patel', avatar: 44 },
  { email: 'buyer4@pixelmart.demo', name: 'Noah Williams', avatar: 68 }
];

const approvedProducts: ProductDefinition[] = [
  { slug: 'orbit-mobile-ui-kit', name: 'Orbit Mobile UI Kit', shortDescription: 'A calm, complete mobile interface system.', description: 'A flexible mobile UI kit with onboarding, account, search, and checkout screens. Carefully named components make it simple to adapt for a real product.', category: 'ui-kits', tags: ['mobile', 'components', 'figma'], fileType: 'FIG', price: 42 },
  { slug: 'harbor-finance-dashboard', name: 'Harbor Finance Dashboard', shortDescription: 'A clear dashboard for modern finance tools.', description: 'A detailed finance dashboard system with transaction tables, account summaries, filters, and accessible form states. Designed to keep dense information readable.', category: 'ui-kits', tags: ['dashboard', 'finance', 'design-system'], fileType: 'FIG', price: 58 },
  { slug: 'sunday-commerce-components', name: 'Sunday Commerce Components', shortDescription: 'Friendly storefront patterns for small shops.', description: 'A reusable commerce component library covering product discovery, cart, checkout, and order history. Includes responsive variants and practical interaction notes.', category: 'ui-kits', tags: ['commerce', 'storefront', 'components'], fileType: 'FIG', price: 36 },
  { slug: 'clear-form-patterns', name: 'Clear Form Patterns', shortDescription: 'Accessible forms with useful validation states.', description: 'A compact interface kit for forms, settings, and account flows. Each pattern includes error, success, disabled, and loading states for a consistent experience.', category: 'ui-kits', tags: ['forms', 'accessibility', 'components'], fileType: 'FIG', price: 24 },

  { slug: 'cedar-portfolio-template', name: 'Cedar Portfolio Template', shortDescription: 'A warm portfolio for independent creatives.', description: 'A responsive portfolio template with selected work, case studies, biography, and contact sections. A restrained editorial layout keeps projects at the center.', category: 'website-templates', tags: ['portfolio', 'responsive', 'creative'], fileType: 'ZIP', price: 34 },
  { slug: 'daybreak-newsletter-site', name: 'Daybreak Newsletter Website', shortDescription: 'A focused home for newsletters and essays.', description: 'A lightweight website template for newsletters, essays, and independent publications. Includes an archive, signup states, author profile, and article layout.', category: 'website-templates', tags: ['newsletter', 'publishing', 'landing-page'], fileType: 'ZIP', price: 29 },
  { slug: 'open-table-restaurant-template', name: 'Open Table Restaurant Template', shortDescription: 'A welcoming site for neighborhood restaurants.', description: 'A mobile-friendly restaurant website with menu, hours, location, and reservation sections. The structure is easy to tailor for a single location or a small group.', category: 'website-templates', tags: ['restaurant', 'local-business', 'responsive'], fileType: 'ZIP', price: 39 },
  { slug: 'field-journal-blog-theme', name: 'Field Journal Blog Theme', shortDescription: 'An editorial theme for long-form stories.', description: 'A readable blog theme with category pages, author details, and long-form article layouts. Includes thoughtful typography and a distraction-free reading view.', category: 'website-templates', tags: ['blog', 'editorial', 'writing'], fileType: 'ZIP', price: 32 },

  { slug: 'typed-api-starter', name: 'Typed API Starter', shortDescription: 'A practical foundation for typed web APIs.', description: 'A source-code starter with request validation, structured errors, health checks, and a clean service boundary. Includes setup notes and examples for common routes.', category: 'source-code', tags: ['typescript', 'api', 'starter'], fileType: 'ZIP', price: 64 },
  { slug: 'accessible-component-library', name: 'Accessible Component Library', shortDescription: 'Reusable front-end components with sensible defaults.', description: 'A compact library of accessible interface primitives and examples. Components include keyboard states, responsive behavior, and clear extension points.', category: 'source-code', tags: ['frontend', 'accessibility', 'components'], fileType: 'ZIP', price: 72 },
  { slug: 'commerce-search-starter', name: 'Commerce Search Starter', shortDescription: 'Search and filter patterns for digital catalogs.', description: 'A small starter for searchable catalogs with query state, category filters, sorting, and pagination. Designed to be adapted to an existing data source.', category: 'source-code', tags: ['search', 'catalog', 'typescript'], fileType: 'ZIP', price: 48 },
  { slug: 'creator-analytics-toolkit', name: 'Creator Analytics Toolkit', shortDescription: 'Dashboard utilities for creator businesses.', description: 'A set of dashboard utilities for summarizing orders, charting monthly activity, and presenting top items. Includes sample aggregation patterns and type definitions.', category: 'source-code', tags: ['analytics', 'dashboard', 'mongodb'], fileType: 'ZIP', price: 86 },

  { slug: 'soft-shapes-graphics-pack', name: 'Soft Shapes Graphics Pack', shortDescription: 'A versatile collection of layered visual shapes.', description: 'A coordinated collection of editable shapes, gradients, and layout accents for editorial and product work. The layered files make color and composition easy to adjust.', category: 'graphics', tags: ['shapes', 'gradients', 'visuals'], fileType: 'PSD', price: 22 },
  { slug: 'paper-grain-texture-library', name: 'Paper Grain Texture Library', shortDescription: 'Subtle textures for adding warmth to layouts.', description: 'A set of high-resolution paper and grain textures designed to add depth without distracting from content. Includes light, medium, and dark variations.', category: 'graphics', tags: ['texture', 'paper', 'editorial'], fileType: 'ZIP', price: 18 },
  { slug: 'everyday-device-mockups', name: 'Everyday Device Mockups', shortDescription: 'Clean device scenes for product presentations.', description: 'Layered device mockups for showcasing responsive screens in proposals and case studies. Smart object layers keep replacement quick and straightforward.', category: 'graphics', tags: ['mockups', 'devices', 'presentation'], fileType: 'PSD', price: 31 },
  { slug: 'quiet-gradient-backgrounds', name: 'Quiet Gradient Backgrounds', shortDescription: 'Soft, balanced backdrops for digital projects.', description: 'A pack of high-resolution gradients for covers, slides, and landing pages. Each background is tuned to support text and product imagery.', category: 'graphics', tags: ['backgrounds', 'gradients', 'covers'], fileType: 'ZIP', price: 15 },

  { slug: 'city-garden-illustrations', name: 'City Garden Illustrations', shortDescription: 'An optimistic set of city life illustrations.', description: 'A cohesive illustration set depicting small urban gardens, balconies, and neighborhood scenes. Clean shapes and editable color layers make the artwork adaptable.', category: 'illustrations', tags: ['city', 'garden', 'vector'], fileType: 'SVG', price: 28 },
  { slug: 'little-space-illustration-set', name: 'Little Space Illustration Set', shortDescription: 'Playful space scenes for learning and storytelling.', description: 'A friendly set of planets, satellites, and small space scenes for educational and editorial projects. Includes individual elements and ready-made compositions.', category: 'illustrations', tags: ['space', 'education', 'storytelling'], fileType: 'SVG', price: 25 },
  { slug: 'botanical-line-art', name: 'Botanical Line Art Collection', shortDescription: 'Elegant plant drawings with editable strokes.', description: 'A collection of botanical line drawings prepared for print and screen. The simple paths are easy to recolor and work well in both quiet and bold layouts.', category: 'illustrations', tags: ['botanical', 'line-art', 'nature'], fileType: 'SVG', price: 19 },
  { slug: 'everyday-objects-editorial-art', name: 'Everyday Objects Editorial Art', shortDescription: 'Expressive still-life art for editorial projects.', description: 'A set of still-life illustrations built around familiar desk and studio objects. Use individual pieces or combine them into original compositions.', category: 'illustrations', tags: ['editorial', 'still-life', 'studio'], fileType: 'SVG', price: 33 },

  { slug: 'independent-product-field-guide', name: 'Independent Product Field Guide', shortDescription: 'A grounded guide to shipping your first product.', description: 'A practical guide to shaping a small digital product, talking with early users, and building a focused release plan. Includes checklists and reflection prompts.', category: 'ebooks', tags: ['product', 'independent', 'guide'], fileType: 'EPUB', price: 17 },
  { slug: 'research-interview-workbook', name: 'Research Interview Workbook', shortDescription: 'A repeatable process for useful customer interviews.', description: 'A workbook for planning interviews, capturing observations, and synthesizing themes. Includes session templates and examples for small research teams.', category: 'ebooks', tags: ['research', 'interviews', 'workbook'], fileType: 'PDF', price: 14 },
  { slug: 'creative-business-basics', name: 'Creative Business Basics', shortDescription: 'Clear starting points for a sustainable practice.', description: 'An approachable handbook covering project scoping, pricing, client communication, and sustainable work habits for independent creative professionals.', category: 'ebooks', tags: ['business', 'freelance', 'creative'], fileType: 'EPUB', price: 21 },
  { slug: 'better-briefs-practical-guide', name: 'Better Briefs: A Practical Guide', shortDescription: 'Turn vague requests into focused project plans.', description: 'A concise guide to writing useful project briefs, aligning goals, and recording constraints before work begins. Includes examples and a reusable brief template.', category: 'ebooks', tags: ['briefs', 'planning', 'communication'], fileType: 'PDF', price: 12 },

  { slug: 'northstar-pitch-deck', name: 'Northstar Pitch Deck', shortDescription: 'A clear, flexible deck for an early-stage idea.', description: 'A presentation system for explaining a product, its audience, and its direction. Includes clean chart styles, section dividers, and speaker-note prompts.', category: 'presentation-templates', tags: ['pitch', 'startup', 'slides'], fileType: 'PPTX', price: 27 },
  { slug: 'studio-workshop-slides', name: 'Studio Workshop Slides', shortDescription: 'Facilitation slides for focused team sessions.', description: 'A workshop deck with agenda, activity, discussion, and recap layouts. Built to make collaborative sessions easy to follow and simple to customize.', category: 'presentation-templates', tags: ['workshop', 'facilitation', 'team'], fileType: 'PPTX', price: 23 },
  { slug: 'clear-data-story-deck', name: 'Clear Data Story Deck', shortDescription: 'Make important findings easier to understand.', description: 'A presentation template for turning research and metrics into a clear narrative. Includes chart layouts, annotation styles, and accessible color pairings.', category: 'presentation-templates', tags: ['data', 'storytelling', 'charts'], fileType: 'PPTX', price: 35 },
  { slug: 'classroom-lesson-slides', name: 'Classroom Lesson Slides', shortDescription: 'A bright, organized system for teaching.', description: 'A versatile slide deck for lessons, short courses, and learning sessions. Includes concept, example, exercise, and review layouts.', category: 'presentation-templates', tags: ['education', 'teaching', 'slides'], fileType: 'PPTX', price: 18 },

  { slug: 'atlas-interface-icons', name: 'Atlas Interface Icon Set', shortDescription: 'A consistent set of crisp interface icons.', description: 'A carefully aligned icon collection for dashboards, editors, and mobile products. SVG files use a consistent grid and remain easy to recolor.', category: 'icons', tags: ['icons', 'interface', 'dashboard'], fileType: 'SVG', price: 16 },
  { slug: 'waypoint-navigation-icons', name: 'Waypoint Navigation Icons', shortDescription: 'Navigation symbols for clear product journeys.', description: 'A practical set of navigation, location, and direction icons for maps and digital products. Includes outlined and filled variants in SVG format.', category: 'icons', tags: ['navigation', 'maps', 'symbols'], fileType: 'SVG', price: 13 },
  { slug: 'tiny-commerce-icons', name: 'Tiny Commerce Icons', shortDescription: 'Small, readable icons for shopping experiences.', description: 'A compact icon set for product cards, carts, shipping details, and payment states. Designed to stay legible at common interface sizes.', category: 'icons', tags: ['commerce', 'shopping', 'interface'], fileType: 'SVG', price: 11 },
  { slug: 'maker-tool-icons', name: 'Maker Tool Icons', shortDescription: 'Friendly symbols for creative software tools.', description: 'A coordinated set of symbols for drawing, editing, organizing, and exporting. Includes source vectors and a simple naming reference.', category: 'icons', tags: ['creative-tools', 'symbols', 'vector'], fileType: 'SVG', price: 14 }
];

const statusProducts: Array<ProductDefinition & {
  status: 'pending' | 'rejected' | 'archived';
  rejectionReason?: string;
}> = [
  { slug: 'pending-notion-creator-planner', name: 'Creator Weekly Planner', shortDescription: 'A weekly workspace for independent makers.', description: 'A simple weekly planning workspace for organizing creative projects, priorities, and review notes.', category: 'ebooks', tags: ['planner', 'creator', 'weekly'], fileType: 'PDF', price: 12, status: 'pending' },
  { slug: 'pending-social-launch-kit', name: 'Social Launch Graphics Kit', shortDescription: 'A coordinated set of launch-day graphics.', description: 'A flexible graphics kit for announcing a new release across common social formats.', category: 'graphics', tags: ['launch', 'social', 'graphics'], fileType: 'PSD', price: 24, status: 'pending' },
  { slug: 'pending-portfolio-code-starter', name: 'Portfolio Code Starter', shortDescription: 'A clean starting point for a personal portfolio.', description: 'A small responsive portfolio starter with project pages, biography, and contact sections.', category: 'source-code', tags: ['portfolio', 'starter', 'code'], fileType: 'ZIP', price: 49, status: 'pending' },
  { slug: 'rejected-retro-icon-bundle', name: 'Retro Pixel Icon Bundle', shortDescription: 'A playful pixel-inspired icon collection.', description: 'A compact collection of pixel-inspired icons for hobby projects and retro interfaces.', category: 'icons', tags: ['pixel', 'retro', 'icons'], fileType: 'SVG', price: 15, status: 'rejected', rejectionReason: 'Please confirm the submitted artwork is original and replace the unlicensed preview.' },
  { slug: 'rejected-quick-brand-deck', name: 'Quick Brand Presentation Deck', shortDescription: 'A concise deck for sharing brand directions.', description: 'A short presentation deck for explaining visual directions and gathering structured feedback.', category: 'presentation-templates', tags: ['brand', 'presentation', 'design'], fileType: 'PPTX', price: 20, status: 'rejected', rejectionReason: 'Please add the required source and usage details before resubmitting.' },
  { slug: 'archived-old-ui-wireframes', name: 'Classic Wireframe Set', shortDescription: 'A minimal set of early-stage wireframe blocks.', description: 'A retired wireframe collection retained for historical seller catalog examples.', category: 'ui-kits', tags: ['wireframe', 'layout', 'ui'], fileType: 'FIG', price: 9, status: 'archived' }
];

const reviewComments = [
  'Thoughtfully organized and easy to adapt to a real project.',
  'The variations saved time and kept the final work consistent.',
  'Clear files, useful details, and a practical overall structure.',
  'Polished without being restrictive; customization was straightforward.',
  'The documentation and naming are especially helpful.',
  'A useful collection that fits neatly into an existing workflow.',
  'Good quality and a sensible set of included options.',
  'The small details make this feel considered and complete.',
  'Exactly the kind of flexible starting point I was looking for.',
  'Easy to understand, and the examples made setup quicker.',
  'A clean resource that was simple to tailor for my needs.',
  'The layout is clear and the supporting files are well organized.',
  'Practical, polished, and easy to work into an existing project.',
  'A thoughtful set with enough variety for different use cases.',
  'The structure is strong and the details are consistently finished.',
  'Useful from the first minute; I would happily use this again.',
  'A balanced design with enough flexibility to make it my own.',
  'Everything is easy to find and the result looks professional.'
];

function stableId(key: string): ObjectId {
  const hex = createHash('sha256').update(`pixelmart-demo:${key}`).digest('hex').slice(0, 24);
  return new ObjectId(hex);
}

function dateSpread(index: number, count: number): Date {
  const position = count <= 1 ? 1 : index / (count - 1);
  return new Date(seedNow.getTime() - Math.round((1 - position) * 180 * DAY_MS));
}

function money(value: number): number {
  return Math.round(value * 100) / 100;
}

async function ensureUser(
  db: Db,
  email: string,
  name: string,
  role: 'seller' | 'buyer',
  avatar: number,
  createdAt: Date,
  sellerProfile?: { storeName: string; description: string }
): Promise<SeedUser> {
  const users = db.collection('user');
  const now = new Date();
  await users.updateOne(
    { email },
    {
      $set: {
        name,
        image: `https://i.pravatar.cc/150?img=${avatar}`,
        role,
        status: 'active',
        updatedAt: now,
        ...(sellerProfile ? { sellerProfile } : {})
      },
      $setOnInsert: {
        _id: stableId(`user:${email}`),
        email,
        emailVerified: true,
        createdAt
      }
    },
    { upsert: true }
  );
  const user = await users.findOne({ email }, { projection: { _id: 1, email: 1, name: 1 } });
  if (!user) {
    throw new Error(`Could not load seeded user ${email}`);
  }
  return { id: String(user._id), email, name };
}

function makeSampleZip(): Buffer {
  const filename = Buffer.from('README.txt');
  const contents = Buffer.from(
    'PixelMart demo sample file. This archive is a shared placeholder for seeded products.\n',
    'utf8'
  );
  let crc = 0xffffffff;
  for (const byte of contents) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) === 1 ? 0xedb88320 : 0);
    }
  }
  crc = (crc ^ 0xffffffff) >>> 0;

  const localHeader = Buffer.alloc(30 + filename.length);
  localHeader.writeUInt32LE(0x04034b50, 0);
  localHeader.writeUInt16LE(20, 4);
  localHeader.writeUInt16LE(0, 6);
  localHeader.writeUInt16LE(0, 8);
  localHeader.writeUInt16LE(0, 10);
  localHeader.writeUInt16LE(0x21, 12);
  localHeader.writeUInt32LE(crc, 14);
  localHeader.writeUInt32LE(contents.length, 18);
  localHeader.writeUInt32LE(contents.length, 22);
  localHeader.writeUInt16LE(filename.length, 26);
  localHeader.writeUInt16LE(0, 28);
  filename.copy(localHeader, 30);

  const centralHeader = Buffer.alloc(46 + filename.length);
  centralHeader.writeUInt32LE(0x02014b50, 0);
  centralHeader.writeUInt16LE(20, 4);
  centralHeader.writeUInt16LE(20, 6);
  centralHeader.writeUInt16LE(0, 8);
  centralHeader.writeUInt16LE(0, 10);
  centralHeader.writeUInt16LE(0, 12);
  centralHeader.writeUInt16LE(0x21, 14);
  centralHeader.writeUInt32LE(crc, 16);
  centralHeader.writeUInt32LE(contents.length, 20);
  centralHeader.writeUInt32LE(contents.length, 24);
  centralHeader.writeUInt16LE(filename.length, 28);
  centralHeader.writeUInt16LE(0, 30);
  centralHeader.writeUInt16LE(0, 32);
  centralHeader.writeUInt16LE(0, 34);
  centralHeader.writeUInt16LE(0, 36);
  centralHeader.writeUInt32LE(0, 38);
  centralHeader.writeUInt32LE(0, 42);
  filename.copy(centralHeader, 46);

  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(1, 8);
  endRecord.writeUInt16LE(1, 10);
  endRecord.writeUInt32LE(centralHeader.length, 12);
  endRecord.writeUInt32LE(localHeader.length + contents.length, 16);
  endRecord.writeUInt16LE(0, 20);
  return Buffer.concat([localHeader, contents, centralHeader, endRecord]);
}

async function ensureSampleAsset(): Promise<'uploaded' | 'exists' | 'skipped'> {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_KEY?.trim();
  const bucketName = process.env.SUPABASE_BUCKET?.trim();
  if (!url || !serviceKey || !bucketName) {
    const missing = [
      !url ? 'SUPABASE_URL' : null,
      !serviceKey ? 'SUPABASE_SERVICE_KEY' : null,
      !bucketName ? 'SUPABASE_BUCKET' : null
    ].filter((name): name is string => name !== null);
    console.warn(`Supabase sample upload skipped; missing variables: ${missing.join(', ')}`);
    return 'skipped';
  }

  const storage = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  }).storage.from(bucketName);
  const listSample = async () => {
    const { data, error } = await storage.list('samples', {
      limit: 100,
      search: 'sample-pack.zip'
    });
    if (error) {
      console.error('Supabase sample file lookup failed', safeErrorDetail(error));
      throw new Error('Supabase sample file lookup failed');
    }
    return data.some((file) => file.name === 'sample-pack.zip');
  };

  if (await listSample()) {
    console.info(`Supabase sample file already exists at ${sampleFilePath}`);
    return 'exists';
  }

  const { error } = await storage.upload(sampleFilePath, makeSampleZip(), {
    contentType: 'application/zip',
    upsert: false
  });
  if (error) {
    console.error('Supabase sample file upload failed', safeErrorDetail(error));
    if (await listSample()) {
      console.info(`Supabase sample file already exists at ${sampleFilePath}`);
      return 'exists';
    }
    throw new Error('Supabase sample file upload failed');
  }
  return 'uploaded';
}

async function upsertCategories(db: Db): Promise<void> {
  const collection = db.collection('categories');
  await collection.bulkWrite(categories.map((category, index) => ({
    updateOne: {
      filter: { slug: category.slug },
      update: {
        $set: { ...category, isActive: true, updatedAt: seedNow },
        $setOnInsert: {
          _id: stableId(`category:${category.slug}`),
          createdAt: dateSpread(index, categories.length)
        }
      },
      upsert: true
    }
  })));
}

async function upsertProducts(db: Db, creators: SeedUser[]): Promise<SeedProduct[]> {
  const definitions = [
    ...approvedProducts.map((product) => ({ ...product, status: 'approved' as const })),
    ...statusProducts
  ];
  const collection = db.collection<SeedProduct>('products');
  const operations = definitions.map((product, index) => {
    const createdAt = dateSpread(index, definitions.length);
    const approvedAt = product.status === 'approved' ? createdAt : undefined;
    const document: Document = {
      slug: product.slug,
      name: product.name,
      shortDescription: product.shortDescription,
      description: product.description,
      category: product.category,
      tags: product.tags,
      fileType: product.fileType,
      fileSize: 180_000 + ((index * 137_321) % 7_500_000),
      price: product.price,
      ...(index % 3 === 0 ? { discountPrice: money(product.price * 0.85) } : {}),
      thumbnail: `https://picsum.photos/seed/${product.slug}/800/600`,
      previews: [1, 2, 3].map(
        (preview) => `https://picsum.photos/seed/${product.slug}-${preview}/1200/800`
      ),
      fileKey: sampleFilePath,
      sellerId: creators[index % creators.length].id,
      status: product.status,
      updatedAt: seedNow,
      ...(approvedAt ? { approvedAt } : {}),
      ...(product.status === 'rejected' ? { rejectionReason: product.rejectionReason } : {}),
      ...(product.status === 'archived' ? { archivedAt: createdAt } : {})
    };
    return {
      updateOne: {
        filter: { slug: product.slug },
        update: {
          $set: document,
          $setOnInsert: { _id: stableId(`product:${product.slug}`), createdAt }
        },
        upsert: true
      }
    };
  });
  await collection.bulkWrite(operations);
  return collection.find({ slug: { $in: definitions.map((product) => product.slug) } }).toArray();
}

async function upsertSellerApplications(
  db: Db,
  mainCreator: SeedUser,
  buyers: SeedUser[]
): Promise<void> {
  const applications = db.collection('sellerApplications');
  const definitions = [
    { user: mainCreator, storeName: 'PixelMart Studio', description: 'Digital resources for makers and small teams.', status: 'approved' },
    { user: buyers[1], storeName: 'Avery Makes', description: 'Thoughtful templates for independent creative work.', status: 'pending' },
    { user: buyers[2], storeName: 'Riley Design Co.', description: 'Visual systems and practical tools for product teams.', status: 'pending' },
    { user: buyers[3], storeName: 'Samira Paperworks', description: 'Editorial resources with a warm, human touch.', status: 'rejected', note: 'Please add original work samples and clarify the commercial usage terms.' }
  ] as const;

  for (const [index, definition] of definitions.entries()) {
    const userIdOptions: Array<string | ObjectId> = [definition.user.id];
    if (ObjectId.isValid(definition.user.id)) {
      userIdOptions.push(new ObjectId(definition.user.id));
    }
    const existing = await applications.findOne({ userId: { $in: userIdOptions } });
    const createdAt = dateSpread(index, definitions.length);
    await applications.updateOne(
      { _id: existing?._id ?? stableId(`seller-application:${definition.user.email}`) },
      {
        $set: {
          userId: definition.user.id,
          storeName: definition.storeName,
          description: definition.description,
          status: definition.status,
          updatedAt: seedNow,
          ...(definition.status === 'rejected' ? { note: definition.note } : {}),
          ...(definition.status !== 'pending' ? { reviewedAt: createdAt } : {})
        },
        $setOnInsert: {
          _id: stableId(`seller-application:${definition.user.email}`),
          createdAt
        },
        ...(definition.status === 'pending' ? { $unset: { note: '', reviewedAt: '' } } : {})
      },
      { upsert: true }
    );
  }
}

function makeOrderItem(product: SeedProduct): SeedOrderItem {
  const price = product.discountPrice ?? product.price;
  const commissionAmount = money(price * commissionRate);
  return {
    productId: String(product._id),
    sellerId: String(product.sellerId),
    title: product.name,
    name: product.name,
    fileType: product.fileType,
    fileKey: sampleFilePath,
    price,
    originalPrice: product.price,
    commissionRate,
    commissionAmount,
    netAmount: money(price - commissionAmount)
  };
}

async function upsertOrders(
  db: Db,
  products: SeedProduct[],
  buyers: SeedUser[]
): Promise<SeedOrder[]> {
  const orders = db.collection<SeedOrder>('orders');
  const paidDefinitions = Array.from({ length: 30 }, (_, index) => {
    const first = products[(index * 2) % products.length];
    const second = products[(index * 2 + 1) % products.length];
    const items = [makeOrderItem(first), makeOrderItem(second)];
    const subtotal = money(items.reduce((sum, item) => sum + item.originalPrice, 0));
    const total = money(items.reduce((sum, item) => sum + item.price, 0));
    const transactionId = `seed_txn_paid_${String(index + 1).padStart(3, '0')}`;
    const createdAt = dateSpread(index, 30);
    const buyer = buyers[index % buyers.length];
    return {
      transactionId,
      buyerId: buyer.id,
      items,
      subtotal,
      discount: money(subtotal - total),
      total,
      createdAt,
      status: 'paid',
      orderStatus: 'completed',
      payment: {
        gateway: 'stripe',
        transactionId,
        status: 'paid',
        validatedAt: createdAt
      }
    };
  });
  const otherDefinitions = [
    { status: 'pending', orderStatus: 'pending', buyer: buyers[1], product: products[30] },
    { status: 'pending', orderStatus: 'pending', buyer: buyers[2], product: products[31] },
    { status: 'failed', orderStatus: 'failed', buyer: buyers[3], product: products[0] },
    { status: 'failed', orderStatus: 'failed', buyer: buyers[0], product: products[1] }
  ];
  const orderDefinitions = [
    ...paidDefinitions,
    ...otherDefinitions.map((definition, index) => {
      const item = makeOrderItem(definition.product);
      const transactionId = `seed_txn_${definition.status}_${String(index + 1).padStart(2, '0')}`;
      const createdAt = dateSpread(index, otherDefinitions.length);
      return {
        transactionId,
        buyerId: definition.buyer.id,
        items: [item],
        subtotal: item.originalPrice,
        discount: money(item.originalPrice - item.price),
        total: item.price,
        createdAt,
        status: definition.status,
        orderStatus: definition.orderStatus,
        payment: {
          gateway: 'stripe',
          transactionId,
          status: definition.status,
          ...(definition.status === 'paid' ? { validatedAt: createdAt } : {})
        }
      };
    })
  ];

  await orders.bulkWrite(orderDefinitions.map((order) => ({
    updateOne: {
      filter: { 'payment.transactionId': order.transactionId },
      update: {
        $set: {
          buyerId: order.buyerId,
          items: order.items,
          subtotal: order.subtotal,
          discount: order.discount,
          total: order.total,
          currency: 'usd',
          status: order.status,
          orderStatus: order.orderStatus,
          payment: order.payment,
          updatedAt: seedNow
        },
        $setOnInsert: {
          _id: stableId(`order:${order.transactionId}`),
          createdAt: order.createdAt
        }
      },
      upsert: true
    }
  })));

  return orders.find({
    'payment.transactionId': { $in: paidDefinitions.map((order) => order.transactionId) }
  }).toArray();
}

async function upsertReviews(db: Db, paidOrders: SeedOrder[]): Promise<void> {
  const reviewPairs = paidOrders.slice(0, reviewComments.length).map((order, index) => ({
    buyerId: order.buyerId,
    item: order.items[0],
    rating: 3 + (index % 3),
    comment: reviewComments[index],
    createdAt: new Date(order.createdAt.getTime() + DAY_MS)
  }));
  await db.collection('reviews').bulkWrite(reviewPairs.map((review) => ({
    updateOne: {
      filter: { productId: review.item.productId, buyerId: review.buyerId },
      update: {
        $setOnInsert: {
          _id: stableId(`review:${review.item.productId}:${review.buyerId}`),
          productId: review.item.productId,
          buyerId: review.buyerId,
          rating: review.rating,
          comment: review.comment,
          status: 'active',
          createdAt: review.createdAt,
          updatedAt: review.createdAt
        }
      },
      upsert: true
    }
  })));
}

async function recomputeProductMetrics(db: Db): Promise<void> {
  const products = db.collection('products');
  await products.updateMany({}, {
    $set: { totalSales: 0, avgRating: 0, reviewCount: 0 }
  });

  const [sales, ratings] = await Promise.all([
    db.collection('orders').aggregate<{ _id: string; totalSales: number }>([
      { $match: { 'payment.status': 'paid' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: { $toString: '$items.productId' },
          totalSales: { $sum: { $ifNull: ['$items.quantity', 1] } }
        }
      }
    ]).toArray(),
    db.collection('reviews').aggregate<{
      _id: string;
      avgRating: number;
      reviewCount: number;
    }>([
      { $match: { status: { $ne: 'removed' } } },
      {
        $group: {
          _id: { $toString: '$productId' },
          avgRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 }
        }
      }
    ]).toArray()
  ]);
  const salesByProduct = new Map(sales.map((row) => [row._id, row.totalSales]));
  const ratingsByProduct = new Map(ratings.map((row) => [row._id, row]));
  const allProducts = await products.find({}, { projection: { _id: 1 } }).toArray();
  if (allProducts.length === 0) {
    return;
  }
  await products.bulkWrite(allProducts.map((product) => {
    const id = String(product._id);
    const rating = ratingsByProduct.get(id);
    return {
      updateOne: {
        filter: { _id: product._id },
        update: {
          $set: {
            totalSales: salesByProduct.get(id) ?? 0,
            avgRating: rating ? money(rating.avgRating) : 0,
            reviewCount: rating?.reviewCount ?? 0
          }
        }
      }
    };
  }));
}

async function seedDemoData(): Promise<void> {
  const uri = process.env.MONGODB_URI?.trim();
  const databaseName = process.env.DB_NAME?.trim();
  if (!uri || !databaseName) {
    const missing = [
      !uri ? 'MONGODB_URI' : null,
      !databaseName ? 'DB_NAME' : null
    ].filter((name): name is string => name !== null);
    throw new SeedConfigurationError(`Missing environment variables: ${missing.join(', ')}`);
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 30000 });
  try {
    await client.connect();
    const db = client.db(databaseName);
    const sampleAsset = await ensureSampleAsset();
    await upsertCategories(db);

    const mainCreator = await ensureUser(
      db,
      'seller@pixelmart.com',
      'PixelMart Studio',
      'seller',
      5,
      dateSpread(0, 5),
      {
        storeName: 'PixelMart Studio',
        description: 'Digital resources for makers and small teams.'
      }
    );
    const creators = [mainCreator];
    for (const [index, definition] of creatorDefinitions.entries()) {
      creators.push(await ensureUser(
        db,
        definition.email,
        definition.name,
        'seller',
        definition.avatar,
        dateSpread(index + 1, 5),
        { storeName: definition.storeName, description: definition.description }
      ));
    }

    const buyers: SeedUser[] = [];
    const primaryBuyer = await db.collection('user').findOne({
      email: 'buyer@pixelmart.com',
      role: 'buyer'
    }, { projection: { _id: 1, email: 1, name: 1 } });
    if (primaryBuyer) {
      buyers.push({
        id: String(primaryBuyer._id),
        email: String(primaryBuyer.email),
        name: typeof primaryBuyer.name === 'string' ? primaryBuyer.name : 'PixelMart Buyer'
      });
    }

    for (const [index, definition] of buyerDefinitions.entries()) {
      buyers.push(await ensureUser(
        db,
        definition.email,
        definition.name,
        'buyer',
        definition.avatar,
        dateSpread(index, buyerDefinitions.length)
      ));
    }

    const products = await upsertProducts(db, creators);
    await upsertSellerApplications(db, mainCreator, buyers);
    const paidOrders = await upsertOrders(db, products, buyers);
    await upsertReviews(db, paidOrders);
    await recomputeProductMetrics(db);
    await createIndexes(db);

    const productSlugs = [...approvedProducts, ...statusProducts].map((product) => product.slug);
    const productIds = products.map((product) => String(product._id));
    const buyerIds = buyers.map((buyer) => buyer.id);
    const paidTransactionIds = Array.from({ length: 30 }, (_, index) =>
      `seed_txn_paid_${String(index + 1).padStart(3, '0')}`
    );
    const applications = db.collection('sellerApplications');
    const summary = {
      activeCategories: await db.collection('categories').countDocuments({
        slug: { $in: categories.map((category) => category.slug) },
        isActive: true
      }),
      creators: creators.length,
      buyers: buyers.length,
      approvedProducts: await db.collection('products').countDocuments({
        slug: { $in: approvedProducts.map((product) => product.slug) },
        status: 'approved'
      }),
      pendingProducts: await db.collection('products').countDocuments({
        slug: { $in: statusProducts.filter((product) => product.status === 'pending').map((product) => product.slug) },
        status: 'pending'
      }),
      rejectedProducts: await db.collection('products').countDocuments({
        slug: { $in: statusProducts.filter((product) => product.status === 'rejected').map((product) => product.slug) },
        status: 'rejected'
      }),
      archivedProducts: await db.collection('products').countDocuments({
        slug: { $in: statusProducts.filter((product) => product.status === 'archived').map((product) => product.slug) },
        status: 'archived'
      }),
      paidOrders: await db.collection('orders').countDocuments({
        'payment.transactionId': { $in: paidTransactionIds },
        'payment.status': 'paid'
      }),
      pendingOrders: await db.collection('orders').countDocuments({
        'payment.transactionId': /^seed_txn_pending_/,
        'payment.status': 'pending'
      }),
      failedOrders: await db.collection('orders').countDocuments({
        'payment.transactionId': /^seed_txn_failed_/,
        'payment.status': 'failed'
      }),
      approvedApplications: await applications.countDocuments({
        userId: mainCreator.id,
        status: 'approved'
      }),
      pendingApplications: await applications.countDocuments({
        userId: { $in: [buyers[1].id, buyers[2].id] },
        status: 'pending'
      }),
      rejectedApplications: await applications.countDocuments({
        userId: buyers[3].id,
        status: 'rejected'
      }),
      reviews: await db.collection('reviews').countDocuments({
        productId: { $in: productIds },
        buyerId: { $in: buyerIds },
        status: { $ne: 'removed' }
      }),
      sampleAsset,
      seededProductSlugs: productSlugs.length
    };
    console.info('PixelMart demo seed completed', summary);
  } finally {
    await client.close();
  }
}

seedDemoData().catch((error: unknown) => {
  if (error instanceof SeedConfigurationError) {
    console.error('PixelMart seed configuration error', error.message);
  } else {
    console.error('PixelMart demo seed failed', safeErrorDetail(error));
  }
  process.exitCode = 1;
});
