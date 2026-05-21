import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';

@Injectable()
export class FilesService {
  private s3Client: S3Client | null = null;

  constructor(private configService: ConfigService) {
    const accessKeyId = this.configService.get<string>('aws.accessKeyId');
    const secretAccessKey = this.configService.get<string>('aws.secretAccessKey');

    if (accessKeyId && secretAccessKey) {
      this.s3Client = new S3Client({
        region: this.configService.get<string>('aws.region'),
        credentials: { accessKeyId, secretAccessKey },
      });
    }
  }

  async uploadFile(file: Express.Multer.File) {
    const bucket = this.configService.get<string>('aws.s3Bucket');
    if (!this.s3Client || !bucket) {
      throw new ServiceUnavailableException('File storage is not configured');
    }

    const key = `uploads/${randomUUID()}-${file.originalname}`;

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );

    return {
      key,
      url: `https://${bucket}.s3.${this.configService.get('aws.region')}.amazonaws.com/${key}`,
      originalName: file.originalname,
      size: file.size,
    };
  }
}
