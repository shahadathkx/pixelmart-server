import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { getMongoClient } from '../src/config/database';
import { env } from '../src/config/env';

const seedDate = new Date('2026-12-01T12:00:00.000Z');
const commissionRate = env.COMMISSION_RATE ?? 0.1;

function seedId(key: string): ObjectId {
  const hex = createHash('sha256').update(`pixelmart-seed:${key}`).digest('hex').slice(0, 24);
  return new ObjectId(hex);
}

function shiftedDate(days: number): Date {
  return new Date(seedDate.getTime() - days * 24 * 60 * 60 * 1000);
}

function money(value: number): number {
  return Math.round(value * 100) / 100;
}

const categories = [
  { slug: 'design-assets', name: 'Design Assets', description: 'Polished assets for digital design workflows.' },
  { slug: 'ui-kits', name: 'UI Kits', description: 'Reusable interface systems and component libraries.' },
  { slug: 'web-templates', name: 'Web Templates', description: 'Responsive layouts for modern websites.' },
  { slug: 'audio', name: 'Audio', description: 'Original audio resources for creators.' },
  { slug: 'productivity', name: 'Productivity', description: 'Templates that make creative work more efficient.' }
];

const sellerDefinitions = [
  { key: 'northstar-studio', name: 'Northstar Studio', description: 'Thoughtful interface systems for focused digital products.' },
  { key: 'juniper-works', name: 'Juniper Works', description: 'Warm, flexible design resources for independent creators.' },
  { key: 'fieldnote-labs', name: 'Fieldnote Labs', description: 'Practical templates and tools for small creative teams.' },
  { key: 'mosaic-audio', name: 'Mosaic Audio', description: 'Original audio collections for video and interactive projects.' }
];

const buyerDefinitions = [
  { key: 'avery-morgan', name: 'Avery Morgan' },
  { key: 'riley-chen', name: 'Riley Chen' }
];

const productDefinitions = [
  { name: 'Atlas Interface Icon Set', category: 'design-assets', description: 'A consistent set of crisp interface icons for dashboards, editors, and mobile products.', tags: ['icons', 'interface', 'dashboard'], fileType: 'ZIP', price: 18 },
  { name: 'Soft Geometry Illustration Pack', category: 'design-assets', description: 'Editable geometric illustrations with a calm palette for product pages and presentations.', tags: ['illustration', 'vector', 'editorial'], fileType: 'ZIP', price: 24 },
  { name: 'Everyday Device Mockups', category: 'design-assets', description: 'Layered device mockups for showcasing responsive screens in client presentations.', tags: ['mockups', 'devices', 'presentation'], fileType: 'ZIP', price: 16 },
  { name: 'Quiet Gradient Backgrounds', category: 'design-assets', description: 'A collection of soft, high-resolution gradients for covers, slides, and landing pages.', tags: ['backgrounds', 'gradients', 'visuals'], fileType: 'ZIP', price: 12 },
  { name: 'Editorial Texture Library', category: 'design-assets', description: 'Subtle paper and grain textures designed to add depth without distracting from content.', tags: ['texture', 'editorial', 'print'], fileType: 'ZIP', price: 14 },
  { name: 'Clarity SaaS Dashboard Kit', category: 'ui-kits', description: 'A flexible dashboard kit with data tables, settings screens, and accessible form states.', tags: ['dashboard', 'saas', 'components'], fileType: 'FIG', price: 42 },
  { name: 'Harbor Mobile Banking UI', category: 'ui-kits', description: 'A clear mobile banking flow covering accounts, transfers, cards, and transaction history.', tags: ['mobile', 'finance', 'banking'], fileType: 'FIG', price: 38 },
  { name: 'Studio Booking Components', category: 'ui-kits', description: 'Booking and scheduling components for service businesses and independent studios.', tags: ['booking', 'calendar', 'components'], fileType: 'FIG', price: 32 },
  { name: 'Common Ground Commerce Kit', category: 'ui-kits', description: 'Product discovery, cart, and checkout screens for a friendly direct-to-customer shop.', tags: ['commerce', 'shop', 'checkout'], fileType: 'FIG', price: 36 },
  { name: 'Accessible Form Patterns', category: 'ui-kits', description: 'Form controls and validation patterns documented for inclusive product experiences.', tags: ['forms', 'accessibility', 'components'], fileType: 'FIG', price: 22 },
  { name: 'Cedar Portfolio Website', category: 'web-templates', description: 'A responsive portfolio template with project case studies and a compact contact flow.', tags: ['portfolio', 'responsive', 'creative'], fileType: 'ZIP', price: 34 },
  { name: 'Daybreak Newsletter Landing Page', category: 'web-templates', description: 'A lightweight landing page template for newsletters, essays, and independent publications.', tags: ['newsletter', 'landing-page', 'publishing'], fileType: 'ZIP', price: 26 },
  { name: 'Open Table Restaurant Site', category: 'web-templates', description: 'A mobile-friendly restaurant site with menu, hours, location, and reservation sections.', tags: ['restaurant', 'local-business', 'responsive'], fileType: 'ZIP', price: 29 },
  { name: 'Northwind Course Pages', category: 'web-templates', description: 'Course overview and lesson page layouts for educators sharing practical skills online.', tags: ['education', 'course', 'learning'], fileType: 'ZIP', price: 31 },
  { name: 'Field Journal Blog Theme', category: 'web-templates', description: 'A readable editorial theme with category pages, author details, and long-form article layouts.', tags: ['blog', 'editorial', 'writing'], fileType: 'ZIP', price: 28 },
  { name: 'Warm Room Ambient Loops', category: 'audio', description: 'A set of gentle ambient loops for interviews, explainers, and quiet product videos.', tags: ['ambient', 'loops', 'video'], fileType: 'ZIP', price: 19 },
  { name: 'Small Moments Transition Pack', category: 'audio', description: 'Short original transition sounds for tutorials, podcasts, and social video edits.', tags: ['sound-effects', 'transitions', 'video'], fileType: 'ZIP', price: 15 },
  { name: 'Morning Pages Piano Beds', category: 'audio', description: 'Minimal piano beds with clean endings for calm narration and reflective storytelling.', tags: ['piano', 'music', 'narration'], fileType: 'ZIP', price: 21 },
  { name: 'City Walk Sound Library', category: 'audio', description: 'Carefully organized urban ambience recordings for documentary and game prototypes.', tags: ['field-recording', 'ambience', 'documentary'], fileType: 'ZIP', price: 27 },
  { name: 'Clear Signal Podcast Stings', category: 'audio', description: 'A coordinated set of short intro and outro cues for a polished podcast identity.', tags: ['podcast', 'intro', 'branding'], fileType: 'ZIP', price: 17 },
  { name: 'Weekly Focus Planner', category: 'productivity', description: 'A practical weekly planning system with priorities, time blocks, and reflection prompts.', tags: ['planner', 'weekly', 'focus'], fileType: 'PDF', price: 9 },
  { name: 'Independent Project Tracker', category: 'productivity', description: 'A project tracker for solo creators with milestones, decision notes, and review dates.', tags: ['project-management', 'tracker', 'creator'], fileType: 'XLSX', price: 12 },
  { name: 'Client Handoff Checklist', category: 'productivity', description: 'A clear handoff checklist for wrapping up design and development work with clients.', tags: ['client-work', 'checklist', 'handoff'], fileType: 'PDF', price: 7 },
  { name: 'Research Interview Workbook', category: 'productivity', description: 'A structured workbook for planning interviews, capturing observations, and synthesizing themes.', tags: ['research', 'interviews', 'workbook'], fileType: 'PDF', price: 11 },
  { name: 'Creative Brief Builder', category: 'productivity', description: 'A guided brief template that aligns project goals, audience, deliverables, and constraints.', tags: ['creative-brief', 'strategy', 'template'], fileType: 'DOCX', price: 8 }
];

async function seed(): Promise<void> {
  const client = await getMongoClient();
  try {
    const db = client.db(env.DB_NAME);
    const categoryDocuments = categories.map((category, index) => ({
      ...category,
      _id: seedId(`category:${category.slug}`),
      image: null,
      isActive: true,
      createdAt: shiftedDate(180 - index * 8),
      updatedAt: seedDate
    }));
    await db.collection('categories').bulkWrite(categoryDocuments.map((category) => {
      const { _id, ...fields } = category;
      return {
        updateOne: {
          filter: { slug: category.slug },
          update: { $set: fields, $setOnInsert: { _id } },
          upsert: true
        }
      };
    }));

    const sellers = sellerDefinitions.map((seller, index) => {
      const id = seedId(`user:${seller.key}`);
      const createdAt = shiftedDate(150 - index * 12);
      return {
        id,
        document: {
          name: seller.name,
          email: `${seller.key}@seed.pixelmart.example`,
          emailVerified: true,
          role: 'seller',
          status: 'active',
          image: null,
          bio: seller.description,
          sellerProfile: { storeName: seller.name, description: seller.description },
          createdAt,
          updatedAt: seedDate
        },
        application: {
          _id: seedId(`seller-application:${seller.key}`),
          userId: id.toHexString(),
          storeName: seller.name,
          description: seller.description,
          status: 'approved',
          createdAt,
          reviewedAt: createdAt,
          updatedAt: seedDate
        }
      };
    });
    const buyers = buyerDefinitions.map((buyer, index) => ({
      id: seedId(`user:${buyer.key}`),
      document: {
        name: buyer.name,
        email: `${buyer.key}@seed.pixelmart.example`,
        emailVerified: true,
        role: 'buyer',
        status: 'active',
        image: null,
        createdAt: shiftedDate(120 - index * 18),
        updatedAt: seedDate
      }
    }));
    await db.collection('user').bulkWrite([
      ...sellers.map((seller) => ({
        updateOne: {
          filter: { _id: seller.id },
          update: { $set: seller.document },
          upsert: true
        }
      })),
      ...buyers.map((buyer) => ({
        updateOne: {
          filter: { _id: buyer.id },
          update: { $set: buyer.document },
          upsert: true
        }
      }))
    ]);
    await db.collection('sellerApplications').bulkWrite(sellers.map((seller) => {
      const { _id, ...fields } = seller.application;
      return {
        updateOne: {
          filter: { _id },
          update: { $set: fields },
          upsert: true
        }
      };
    }));

    const products = productDefinitions.map((definition, index) => {
      const seller = sellers[index % sellers.length];
      const id = seedId(`product:${String(index + 1).padStart(2, '0')}`);
      const price = definition.price;
      const discountPrice = index % 4 === 0 ? money(price * 0.85) : undefined;
      const createdAt = shiftedDate(75 + (index % 10) * 3);
      return {
        _id: id,
        sellerId: seller.id.toHexString(),
        name: definition.name,
        description: definition.description,
        category: definition.category,
        tags: definition.tags,
        fileType: definition.fileType,
        price,
        ...(discountPrice === undefined ? {} : { discountPrice }),
        fileKey: `seed-assets/${id.toHexString()}/original.${definition.fileType.toLowerCase()}`,
        previews: [],
        totalSales: 2,
        status: 'approved',
        updateLog: [],
        createdAt,
        updatedAt: seedDate,
        approvedAt: createdAt
      };
    });
    await db.collection('products').bulkWrite(products.map((product) => {
      const { _id, ...fields } = product;
      return {
        updateOne: {
          filter: { _id },
          update: { $set: fields },
          upsert: true
        }
      };
    }));

    const orderItems = products.map((product) => {
      const effectivePrice = product.discountPrice ?? product.price;
      const commissionAmount = money(effectivePrice * commissionRate);
      return {
        productId: product._id.toHexString(),
        name: product.name,
        fileType: product.fileType,
        price: effectivePrice,
        originalPrice: product.price,
        sellerId: product.sellerId,
        commissionRate,
        commissionAmount,
        netAmount: money(effectivePrice - commissionAmount),
        fileKey: product.fileKey
      };
    });
    const subtotal = money(orderItems.reduce((sum, item) => sum + item.originalPrice, 0));
    const total = money(orderItems.reduce((sum, item) => sum + item.price, 0));
    const discount = money(subtotal - total);
    await db.collection('orders').bulkWrite(buyers.map((buyer, index) => {
      const orderId = seedId(`order:${buyer.id.toHexString()}`);
      const createdAt = new Date(seedDate.getTime() - index * 3 * 24 * 60 * 60 * 1000);
      return {
        updateOne: {
          filter: { _id: orderId },
          update: {
            $set: {
              buyerId: buyer.id.toHexString(),
              status: 'paid',
              items: orderItems,
              subtotal,
              discount,
              total,
              currency: 'usd',
              payment: {
                status: 'paid',
                gateway: 'stripe',
                transactionId: `seed_pi_${buyer.id.toHexString()}`,
                sessionId: `seed_cs_${buyer.id.toHexString()}`,
                validatedAt: createdAt
              },
              createdAt,
              updatedAt: seedDate
            }
          },
          upsert: true
        }
      };
    }));

    const reviewComments = [
      'Clear structure and thoughtful details made this easy to adapt to a real project.',
      'The included variations saved time and kept the final work consistent.',
      'Well organized files and a practical set of components.',
      'A polished resource with enough flexibility for different use cases.',
      'The documentation and naming are especially helpful.',
      'Good quality and straightforward to customize.',
      'A useful collection that fits neatly into an existing workflow.',
      'Carefully assembled and worth the time it saved.'
    ];
    await db.collection('reviews').bulkWrite(reviewComments.map((comment, index) => {
      const product = products[index];
      const buyer = buyers[index % buyers.length];
      const createdAt = new Date(seedDate.getTime() - (index + 1) * 60 * 60 * 1000);
      const review = {
        productId: product._id.toHexString(),
        buyerId: buyer.id.toHexString(),
        rating: index % 3 === 0 ? 4 : 5,
        comment,
        status: 'active',
        createdAt,
        updatedAt: createdAt
      };
      return {
        updateOne: {
          filter: { productId: review.productId, buyerId: review.buyerId },
          update: {
            $set: review,
            $setOnInsert: { _id: seedId(`review:${review.productId}:${review.buyerId}`) }
          },
          upsert: true
        }
      };
    }));

    const productIds = products.map((product) => product._id.toHexString());
    const ratings = await db.collection('reviews').aggregate<{
      _id: string;
      averageRating: number;
      reviewCount: number;
    }>([
      { $match: { productId: { $in: productIds }, status: { $ne: 'removed' } } },
      {
        $group: {
          _id: '$productId',
          averageRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 }
        }
      }
    ]).toArray();
    const ratingsByProduct = new Map(
      ratings.map((rating) => [rating._id, rating])
    );
    await db.collection('products').bulkWrite(products.map((product) => {
      const rating = ratingsByProduct.get(product._id.toHexString());
      return {
        updateOne: {
          filter: { _id: product._id },
          update: {
            $set: {
              avgRating: rating ? money(rating.averageRating) : 0,
              reviewCount: rating?.reviewCount ?? 0
            }
          }
        }
      };
    }));

    console.info('Seeded PixelMart demo records', {
      categories: categoryDocuments.length,
      sellers: sellers.length,
      buyers: buyers.length,
      products: products.length,
      paidOrders: buyers.length,
      reviews: reviewComments.length
    });
  } finally {
    await client.close();
  }
}

seed().catch((error: unknown) => {
  console.error('PixelMart seed failed', error instanceof Error ? error.name : 'UnknownError');
  process.exitCode = 1;
});
