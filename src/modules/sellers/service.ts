import type { Document } from 'mongodb';
import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { mongoIdFilter } from '../../utils/mongoIdFilter';
import { createPagination, type Pagination } from '../../utils/pagination';
import type { SellerListQuery } from './validation';

interface FeaturedSellerFacet {
  items: Array<{
    id: string;
    displayName: string | null;
    image: string | null;
    approvedProductCount: number;
  }>;
  total: Array<{ value: number }>;
}

interface SellerProfileResult {
  id: string;
  displayName: string | null;
  image: string | null;
  bio: string | null;
  storeName: string | null;
  description: string | null;
  productPage: {
    items: Document[];
    total: Array<{ value: number }>;
  };
}

function approvedApplicationLookup(): Document {
  return {
    $lookup: {
      from: 'sellerApplications',
      let: { sellerUserId: { $toString: '$_id' } },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $eq: [{ $toString: '$userId' }, '$$sellerUserId'] },
                { $eq: ['$status', 'approved'] }
              ]
            }
          }
        },
        { $limit: 1 },
        { $project: { _id: 1 } }
      ],
      as: 'approvedApplication'
    }
  };
}

function productCountLookup(): Document {
  return {
    $lookup: {
      from: 'products',
      let: { sellerId: { $toString: '$_id' } },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $eq: [{ $toString: '$sellerId' }, '$$sellerId'] },
                { $eq: ['$status', 'approved'] }
              ]
            }
          }
        },
        { $count: 'count' }
      ],
      as: 'approvedProducts'
    }
  };
}

export async function listFeaturedSellers(query: SellerListQuery): Promise<{
  items: FeaturedSellerFacet['items'];
  pagination: Pagination;
}> {
  const [facet] = await (await getDb()).collection('user')
    .aggregate<FeaturedSellerFacet>([
      { $match: { role: 'seller', status: { $ne: 'blocked' } } },
      approvedApplicationLookup(),
      { $match: { 'approvedApplication.0': { $exists: true } } },
      productCountLookup(),
      {
        $addFields: {
          approvedProductCount: {
            $ifNull: [{ $arrayElemAt: ['$approvedProducts.count', 0] }, 0]
          },
          displayName: { $ifNull: ['$sellerProfile.storeName', '$name'] }
        }
      },
      { $match: { approvedProductCount: { $gt: 0 } } },
      {
        $facet: {
          items: [
            { $sort: { approvedProductCount: -1, displayName: 1, _id: 1 } },
            { $skip: (query.page - 1) * query.limit },
            { $limit: query.limit },
            {
              $project: {
                _id: 0,
                id: { $toString: '$_id' },
                displayName: 1,
                image: { $ifNull: ['$image', null] },
                approvedProductCount: 1
              }
            }
          ],
          total: [{ $count: 'value' }]
        }
      }
    ]).toArray();
  const total = facet?.total[0]?.value ?? 0;
  return {
    items: facet?.items ?? [],
    pagination: createPagination(total, query.page, query.limit)
  };
}

export async function getPublicSellerProfile(
  sellerId: string,
  query: SellerListQuery
): Promise<{
  seller: Omit<SellerProfileResult, 'productPage'>;
  products: { items: Document[]; pagination: Pagination };
} | null> {
  const productPipeline: Document[] = [
    {
      $match: {
        $expr: {
          $and: [
            { $eq: [{ $toString: '$sellerId' }, { $toString: '$$sellerId' }] },
            { $eq: ['$status', 'approved'] }
          ]
        }
      }
    },
    {
      $facet: {
        items: [
          { $sort: { createdAt: -1, _id: -1 } },
          { $skip: (query.page - 1) * query.limit },
          { $limit: query.limit },
          {
            $project: {
              _id: 0,
              id: { $toString: '$_id' },
              name: 1,
              description: 1,
              category: 1,
              tags: 1,
              price: 1,
              discountPrice: 1,
              fileType: 1,
              previews: 1,
              totalSales: 1,
              avgRating: { $ifNull: ['$avgRating', 0] },
              reviewCount: { $ifNull: ['$reviewCount', 0] },
              createdAt: 1
            }
          }
        ],
        total: [{ $count: 'value' }]
      }
    }
  ];
  const profilePipeline: Document[] = [
    {
      $match: {
        ...mongoIdFilter('_id', sellerId),
        role: 'seller',
        status: { $ne: 'blocked' }
      }
    },
    approvedApplicationLookup(),
    { $match: { 'approvedApplication.0': { $exists: true } } },
    {
      $lookup: {
        from: 'products',
        let: { sellerId: '$_id' },
        pipeline: productPipeline,
        as: 'productResult'
      }
    },
    {
      $project: {
        _id: 0,
        id: { $toString: '$_id' },
        displayName: { $ifNull: ['$sellerProfile.storeName', '$name'] },
        image: { $ifNull: ['$image', null] },
        bio: { $ifNull: ['$bio', null] },
        storeName: { $ifNull: ['$sellerProfile.storeName', null] },
        description: { $ifNull: ['$sellerProfile.description', null] },
        productPage: { $arrayElemAt: ['$productResult', 0] }
      }
    },
    { $limit: 1 }
  ];
  const [profile] = await (await getDb()).collection('user')
    .aggregate<SellerProfileResult>(profilePipeline).toArray();
  if (!profile) {
    return null;
  }

  const total = profile.productPage?.total[0]?.value ?? 0;
  return {
    seller: {
      id: profile.id,
      displayName: profile.displayName,
      image: profile.image,
      bio: profile.bio,
      storeName: profile.storeName,
      description: profile.description
    },
    products: {
      items: profile.productPage?.items ?? [],
      pagination: createPagination(total, query.page, query.limit)
    }
  };
}
