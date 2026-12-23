import { MongoServerError, ObjectId, type Document } from 'mongodb';
import { getDb } from '../../config/database';

export interface RecommendationCandidate {
  id: string;
  name: string;
  category: string;
  tags: string[];
  description: string;
  price: number;
  rating: number;
}

function candidateProjection(): Document {
  return {
    $project: {
      _id: 0,
      id: { $toString: '$_id' },
      name: 1,
      category: 1,
      tags: { $ifNull: ['$tags', []] },
      description: {
        $substrCP: [{ $ifNull: ['$description', ''] }, 0, 300]
      },
      price: { $ifNull: ['$discountPrice', '$price'] },
      rating: { $ifNull: ['$avgRating', 0] }
    }
  };
}

async function findTextCandidates(query: string): Promise<RecommendationCandidate[]> {
  return (await getDb()).collection('products')
    .aggregate<RecommendationCandidate>([
      { $match: { status: 'approved', $text: { $search: query } } },
      { $addFields: { searchScore: { $meta: 'textScore' } } },
      { $sort: { searchScore: -1, createdAt: -1 } },
      { $limit: 30 },
      candidateProjection()
    ]).toArray();
}

async function findFallbackCandidates(): Promise<RecommendationCandidate[]> {
  return (await getDb()).collection('products')
    .aggregate<RecommendationCandidate>([
      { $match: { status: 'approved' } },
      { $sort: { totalSales: -1, createdAt: -1, _id: -1 } },
      { $limit: 30 },
      candidateProjection()
    ]).toArray();
}

export async function retrieveRecommendationCandidates(
  query: string
): Promise<RecommendationCandidate[]> {
  let candidates: RecommendationCandidate[];
  try {
    candidates = await findTextCandidates(query);
  } catch (error) {
    if (!(error instanceof MongoServerError) || error.code !== 27) {
      throw error;
    }
    candidates = [];
  }
  return candidates.length > 0 ? candidates : findFallbackCandidates();
}

export async function hydrateRecommendationCandidates(
  candidates: RecommendationCandidate[],
  productIds: string[]
): Promise<Map<string, RecommendationCandidate>> {
  const ids = [...new Set(productIds)]
    .filter((id) => /^[\da-f]{24}$/i.test(id))
    .map((id) => new ObjectId(id));
  if (ids.length === 0) {
    return new Map();
  }
  const products = await (await getDb()).collection('products')
    .aggregate<RecommendationCandidate>([
      { $match: { _id: { $in: ids }, status: 'approved' } },
      candidateProjection()
    ]).toArray();
  const candidateIds = new Set(candidates.map((candidate) => candidate.id));
  return new Map(
    products
      .filter((product) => candidateIds.has(product.id))
      .map((product) => [product.id, product])
  );
}
