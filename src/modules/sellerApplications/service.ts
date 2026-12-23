import { MongoServerError, type Document } from 'mongodb';
import { getDb, getMongoClient } from '../../config/database';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { createPagination, type Pagination } from '../../utils/pagination';
import { mongoIdFilter } from '../../utils/mongoIdFilter';
import type {
  ApplicationListQuery,
  CreateApplication,
  RejectApplication
} from './validation';

export interface SellerApplication {
  id: string;
  userId: string;
  storeName: string;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  note?: string | null;
  createdAt: Date;
  updatedAt: Date;
  reviewedAt?: Date;
}

function serializeApplication(document: Document): SellerApplication {
  return {
    id: String(document._id),
    userId: String(document.userId),
    storeName: document.storeName,
    description: document.description,
    status: document.status,
    ...(document.note !== undefined ? { note: document.note } : {}),
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    ...(document.reviewedAt ? { reviewedAt: document.reviewedAt } : {})
  };
}

export async function createApplication(
  userId: string,
  input: CreateApplication
): Promise<SellerApplication> {
  const db = await getDb();
  const applications = db.collection('sellerApplications');
  if (await applications.findOne({ ...mongoIdFilter('userId', userId), status: 'pending' })) {
    throw new ApiError(409, 'An open seller application already exists', 'APPLICATION_OPEN');
  }
  if (await applications.findOne({ ...mongoIdFilter('userId', userId), status: 'approved' })) {
    throw new ApiError(409, 'This user is already an approved seller', 'ALREADY_SELLER');
  }

  const now = new Date();
  try {
    const result = await applications.insertOne({
      userId,
      ...input,
      status: 'pending',
      createdAt: now,
      updatedAt: now
    });
    const created = await applications.findOne({ _id: result.insertedId });
    if (!created) {
      throw new ApiError(500, 'Created application could not be loaded', 'APPLICATION_CREATE_FAILED');
    }

    return serializeApplication(created);
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new ApiError(409, 'An open seller application already exists', 'APPLICATION_OPEN');
    }
    throw error;
  }
}

export async function listApplications(
  query: ApplicationListQuery,
  userId?: string
): Promise<{ items: SellerApplication[]; pagination: Pagination }> {
  const db = await getDb();
  const filter: Document = {};
  if (query.status) {
    filter.status = query.status;
  }
  if (userId) {
    Object.assign(filter, mongoIdFilter('userId', userId));
  }

  const collection = db.collection('sellerApplications');
  const [documents, total] = await Promise.all([
    collection.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .toArray(),
    collection.countDocuments(filter)
  ]);

  return {
    items: documents.map(serializeApplication),
    pagination: createPagination(total, query.page, query.limit)
  };
}

export async function approveApplication(id: string): Promise<SellerApplication> {
  const client = await getMongoClient();
  const db = client.db(env.DB_NAME);
  const session = client.startSession();
  let approvedApplication: Document | null = null;

  try {
    await session.withTransaction(async () => {
      const applications = db.collection('sellerApplications');
      const application = await applications.findOne(mongoIdFilter('_id', id), { session });
      if (!application) {
        throw new ApiError(404, 'Seller application not found', 'APPLICATION_NOT_FOUND');
      }
      if (application.status !== 'pending') {
        throw new ApiError(409, 'Seller application is no longer pending', 'APPLICATION_NOT_PENDING');
      }

      const userUpdate = await db.collection('user').updateOne(
        mongoIdFilter('_id', String(application.userId)),
        {
          $set: {
            role: 'seller',
            sellerProfile: {
              storeName: application.storeName,
              description: application.description
            }
          }
        },
        { session }
      );
      if (userUpdate.matchedCount === 0) {
        throw new ApiError(404, 'Applicant user not found', 'USER_NOT_FOUND');
      }

      const now = new Date();
      const update = await applications.updateOne(
        { ...mongoIdFilter('_id', id), status: 'pending' },
        { $set: { status: 'approved', reviewedAt: now, updatedAt: now, note: null } },
        { session }
      );
      if (update.matchedCount === 0) {
        throw new ApiError(409, 'Seller application is no longer pending', 'APPLICATION_NOT_PENDING');
      }

      approvedApplication = await applications.findOne(mongoIdFilter('_id', id), { session });
    });
  } finally {
    await session.endSession();
  }

  if (!approvedApplication) {
    throw new ApiError(500, 'Approved application could not be loaded', 'APPLICATION_APPROVE_FAILED');
  }
  return serializeApplication(approvedApplication);
}

export async function rejectApplication(
  id: string,
  input: RejectApplication
): Promise<SellerApplication> {
  const db = await getDb();
  const applications = db.collection('sellerApplications');
  const now = new Date();
  const update = await applications.updateOne(
    { ...mongoIdFilter('_id', id), status: 'pending' },
    {
      $set: {
        status: 'rejected',
        note: input.note ?? null,
        reviewedAt: now,
        updatedAt: now
      }
    }
  );
  if (update.matchedCount === 0) {
    const application = await applications.findOne(mongoIdFilter('_id', id));
    if (!application) {
      throw new ApiError(404, 'Seller application not found', 'APPLICATION_NOT_FOUND');
    }
    throw new ApiError(409, 'Seller application is no longer pending', 'APPLICATION_NOT_PENDING');
  }

  const rejectedApplication = await applications.findOne(mongoIdFilter('_id', id));
  if (!rejectedApplication) {
    throw new ApiError(500, 'Rejected application could not be loaded', 'APPLICATION_REJECT_FAILED');
  }
  return serializeApplication(rejectedApplication);
}
