import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpsertHomepageContentDto } from './dto/homepage-content.dto';
import { HomepageContentEntity } from './entities/homepage-content.entity';
import type { HomepageContent } from './homepage-content.types';

const HOMEPAGE_SINGLETON_KEY = 'homepage';

@Injectable()
export class HomepageContentService {
  constructor(
    @InjectRepository(HomepageContentEntity)
    private readonly repo: Repository<HomepageContentEntity>,
  ) {}

  async findPublic(): Promise<HomepageContent | null> {
    const record = await this.repo.findOne({
      where: { singletonKey: HOMEPAGE_SINGLETON_KEY },
    });
    return record?.content ?? null;
  }

  async findAdmin(): Promise<HomepageContentEntity | null> {
    return this.repo.findOne({
      where: { singletonKey: HOMEPAGE_SINGLETON_KEY },
    });
  }

  async upsert(dto: UpsertHomepageContentDto): Promise<HomepageContentEntity> {
    let record = await this.findAdmin();
    if (!record) {
      record = this.repo.create({
        singletonKey: HOMEPAGE_SINGLETON_KEY,
        content: dto,
      });
    } else {
      record.content = dto;
    }

    return this.repo.save(record);
  }
}
