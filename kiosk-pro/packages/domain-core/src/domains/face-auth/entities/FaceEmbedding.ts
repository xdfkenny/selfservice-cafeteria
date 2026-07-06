import { DomainError } from '../../../shared/errors';

export class FaceEmbedding {
  private constructor(public readonly vector: Float32Array) {
    if (vector.length !== 512) {
      throw new DomainError(`Face embedding must be 512-dimensional, got ${vector.length}`);
    }
  }

  static fromArray(arr: number[] | Float32Array): FaceEmbedding {
    const float32 = arr instanceof Float32Array ? arr : new Float32Array(arr);
    return new FaceEmbedding(float32);
  }

  static fromBuffer(buffer: ArrayBuffer): FaceEmbedding {
    return new FaceEmbedding(new Float32Array(buffer));
  }

  cosineSimilarity(other: FaceEmbedding): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < this.vector.length; i++) {
      dotProduct += this.vector[i] * other.vector[i];
      normA += this.vector[i] * this.vector[i];
      normB += other.vector[i] * other.vector[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  toBuffer(): ArrayBuffer {
    return this.vector.buffer.slice(0) as ArrayBuffer;
  }

  toArray(): number[] {
    return Array.from(this.vector);
  }
}
