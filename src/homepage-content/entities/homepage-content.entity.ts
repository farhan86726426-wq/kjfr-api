import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { HomepageContent as HomepageContentPayload } from '../homepage-content.types';

@Entity({ name: 'homepage_content' })
export class HomepageContentEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    name: 'singleton_key',
    type: 'varchar',
    length: 40,
    unique: true,
    default: 'homepage',
  })
  singletonKey!: string;

  @Column({ type: 'jsonb' })
  content!: HomepageContentPayload;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
