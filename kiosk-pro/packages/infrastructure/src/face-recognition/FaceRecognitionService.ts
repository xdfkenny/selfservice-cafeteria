import { FaceEmbedding } from '@kiosk-pro/domain-core';

export interface FaceRecognitionResult {
  matched: boolean;
  recordId?: string;
  confidence: number;
  embedding: FaceEmbedding;
}

export interface EnrollmentResult {
  embedding: FaceEmbedding;
  success: boolean;
  error?: string;
}

export class FaceRecognitionService {
  constructor(
    private modelPath: string,
    private detectionThreshold: number = 0.6,
  ) {}

  async detectFace(_imageData: Buffer): Promise<FaceRecognitionResult | null> {
    // In production, this communicates with the Python subprocess
    // via the PythonBridge. Here we provide the interface contract.
    return null;
  }

  async extractEmbedding(_imageData: Buffer): Promise<EnrollmentResult> {
    // In production, sends image to Python subprocess for embedding extraction
    throw new Error('Not implemented — requires Python InsightFace worker');
  }

  compareEmbeddings(
    embedding1: FaceEmbedding,
    embedding2: FaceEmbedding,
  ): number {
    return embedding1.cosineSimilarity(embedding2);
  }

  isMatch(
    embedding1: FaceEmbedding,
    embedding2: FaceEmbedding,
    threshold?: number,
  ): boolean {
    const similarity = this.compareEmbeddings(embedding1, embedding2);
    return similarity >= (threshold ?? this.detectionThreshold);
  }
}
