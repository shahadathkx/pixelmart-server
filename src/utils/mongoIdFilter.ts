import { ObjectId, type Document as MongoDocument, type Filter } from 'mongodb';

export function mongoIdFilter(field: string, id: string): Filter<MongoDocument> {
  const ids: (string | ObjectId)[] = [id];
  if (/^[\da-f]{24}$/i.test(id)) {
    ids.push(new ObjectId(id));
  }

  return { [field]: { $in: ids } };
}
