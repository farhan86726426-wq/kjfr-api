import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HeroContent } from './entities/hero-content.entity';
import { AdminHeroController, PublicHeroController } from './hero.controller';
import { HeroService } from './hero.service';

@Module({
  imports: [TypeOrmModule.forFeature([HeroContent])],
  controllers: [PublicHeroController, AdminHeroController],
  providers: [HeroService],
  exports: [HeroService, TypeOrmModule],
})
export class HeroModule {}
