import { Option } from '../../../shared/option';
import { FaceRecordId } from '../../../shared/identifiers';
import { FaceRecord } from '../entities/FaceRecord';

export interface FaceRecordRepository {
  findById(id: FaceRecordId): Promise<Option<FaceRecord>>;
  findAll(): Promise<FaceRecord[]>;
  findByEmbeddingHash(hash: string): Promise<Option<FaceRecord>>;
  save(record: FaceRecord): Promise<void>;
  delete(id: FaceRecordId): Promise<void>;
  count(): Promise<number>;
}
