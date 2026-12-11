import {
  Body,
  BadRequestException,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { InjectRepository, TypeOrmModule } from "@nestjs/typeorm";
import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { Repository } from "typeorm";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { AdminRole } from "../common/constants/roles.constant";
import { Roles } from "../common/decorators/roles.decorator";
import { Donor } from "../donor/entities/donor.entity";
import {
  FINANCIAL_TRANSACTION_CARD_KEYS,
  FinancialEntry,
  type FinancialTransactionCardKey,
} from "./entities/financial-entry.entity";

export class UpsertFinancialEntryDto {
  @IsString() @IsNotEmpty() @MaxLength(40) date!: string;
  @IsIn(["income", "expense"]) type!: "income" | "expense";
  @IsString() @IsNotEmpty() @MaxLength(140) category!: string;
  @IsString() @IsNotEmpty() @MaxLength(240) title!: string;
  @Transform(({ value }) =>
    String(value ?? "")
      .replace(/,/g, "")
      .trim(),
  )
  @Matches(/^\d+(\.\d{1,2})?$/)
  amount!: string;
  @IsString() @IsNotEmpty() @MaxLength(180) fundName!: string;
  @IsString() @IsNotEmpty() @MaxLength(120) reference!: string;
  @IsOptional()
  @IsIn(FINANCIAL_TRANSACTION_CARD_KEYS)
  homepageCard?: FinancialTransactionCardKey;
  @Transform(({ value }) =>
    value === undefined || value === null || value === ""
      ? value
      : Number(value),
  )
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10000000)
  beneficiaryCount?: number;
  @IsOptional() @IsBoolean() isPublished?: boolean;
}

@Injectable()
export class FinancialReportService {
  constructor(
    @InjectRepository(FinancialEntry)
    private readonly repo: Repository<FinancialEntry>,
    @InjectRepository(Donor)
    private readonly donorRepo: Repository<Donor>,
  ) {}

  findPublic(): Promise<FinancialEntry[]> {
    return this.repo.find({
      where: { isPublished: true },
      order: { date: "DESC", createdAt: "DESC" },
    });
  }

  findAllAdmin(): Promise<FinancialEntry[]> {
    return this.repo.find({ order: { date: "DESC", createdAt: "DESC" } });
  }

  async getSummary(publicOnly = false) {
    const [entries, donors] = await Promise.all([
      publicOnly ? this.findPublic() : this.findAllAdmin(),
      this.donorRepo.find({ select: { contributionAmount: true } }),
    ]);
    const donorContributions = donors.reduce(
      (total, donor) => total + (Number(donor.contributionAmount) || 0),
      0,
    );
    let totalIncome = 0;
    let totalExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    const expenseMap = new Map<
      string,
      { category: string; amount: number; count: number }
    >();
    const incomeMap = new Map<
      string,
      { category: string; amount: number; count: number }
    >();
    const fundMap = new Map<
      string,
      { fundName: string; income: number; expense: number; count: number }
    >();
    const homepageCards = new Map(
      (
        ["qard-fund", "qard-loan", "humanitarian", "disaster-relief"] as const
      ).map((id) => [
        id,
        {
          id,
          income: 0,
          expense: 0,
          balance: 0,
          beneficiaryCount: 0,
          incomeCount: 0,
          expenseCount: 0,
          entryCount: 0,
        },
      ]),
    );

    for (const entry of entries) {
      const amt = Number(entry.amount) || 0;
      const cat = entry.category?.trim() || "অন্যান্য";
      const fund = entry.fundName?.trim() || "সাধারণ তহবিল";

      const fundRow = fundMap.get(fund) ?? {
        fundName: fund,
        income: 0,
        expense: 0,
        count: 0,
      };
      fundRow.count += 1;

      const card =
        entry.homepageCard === "none"
          ? undefined
          : homepageCards.get(entry.homepageCard);
      if (card && entry.isPublished) {
        card.entryCount += 1;
        if (entry.type === "income") {
          card.income += amt;
          card.incomeCount += 1;
        } else {
          card.expense += amt;
          card.expenseCount += 1;
          card.beneficiaryCount += Number(entry.beneficiaryCount) || 0;
        }
      }

      if (entry.type === "income") {
        totalIncome += amt;
        incomeCount += 1;
        fundRow.income += amt;
        const row = incomeMap.get(cat) ?? {
          category: cat,
          amount: 0,
          count: 0,
        };
        row.amount += amt;
        row.count += 1;
        incomeMap.set(cat, row);
      } else {
        totalExpense += amt;
        expenseCount += 1;
        fundRow.expense += amt;
        const row = expenseMap.get(cat) ?? {
          category: cat,
          amount: 0,
          count: 0,
        };
        row.amount += amt;
        row.count += 1;
        expenseMap.set(cat, row);
      }
      fundMap.set(fund, fundRow);
    }

    const expenseBreakdown = Array.from(expenseMap.values())
      .sort((a, b) => b.amount - a.amount)
      .map((item) => ({
        ...item,
        percentage:
          totalExpense > 0 ? Math.round((item.amount / totalExpense) * 100) : 0,
      }));

    const incomeBreakdown = Array.from(incomeMap.values())
      .sort((a, b) => b.amount - a.amount)
      .map((item) => ({
        ...item,
        percentage:
          totalIncome > 0 ? Math.round((item.amount / totalIncome) * 100) : 0,
      }));

    const fundBreakdown = Array.from(fundMap.values())
      .map((f) => ({
        ...f,
        balance: f.income - f.expense,
      }))
      .sort((a, b) => b.income + b.expense - (a.income + a.expense));

    const qardFund = homepageCards.get("qard-fund");
    if (qardFund) {
      qardFund.income += donorContributions;
    }

    for (const card of homepageCards.values()) {
      card.balance = card.income - card.expense;
    }
    return {
      totalIncome,
      totalExpense,
      netBalance: totalIncome - totalExpense,
      incomeCount,
      expenseCount,
      expenseBreakdown,
      incomeBreakdown,
      fundBreakdown,
      homepageCards: Array.from(homepageCards.values()),
    };
  }

  create(dto: UpsertFinancialEntryDto): Promise<FinancialEntry> {
    if (
      !dto.homepageCard ||
      !FINANCIAL_TRANSACTION_CARD_KEYS.includes(dto.homepageCard)
    ) {
      throw new BadRequestException("Choose a financial transaction box.");
    }
    const entity = this.repo.create({
      date: dto.date.trim(),
      type: dto.type,
      category: dto.category.trim(),
      title: dto.title.trim(),
      amount: dto.amount,
      fundName: dto.fundName.trim(),
      homepageCard: dto.homepageCard,
      beneficiaryCount: dto.beneficiaryCount ?? 0,
      reference: dto.reference.trim(),
      isPublished: dto.isPublished ?? true,
    });
    return this.repo.save(entity);
  }

  async update(
    id: string,
    dto: Partial<UpsertFinancialEntryDto>,
  ): Promise<FinancialEntry> {
    if (
      dto.homepageCard &&
      !FINANCIAL_TRANSACTION_CARD_KEYS.includes(dto.homepageCard)
    ) {
      throw new BadRequestException("Choose a financial transaction box.");
    }
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException("Financial entry not found");
    if (existing.sourceQardApplicationId) {
      throw new BadRequestException(
        "This financial entry is managed by its Qard application.",
      );
    }
    Object.assign(existing, dto);
    return this.repo.save(existing);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException("Financial entry not found");
    if (existing.sourceQardApplicationId && existing.type !== "expense") {
      throw new BadRequestException(
        "Only linked Qard expense entries can be deleted from the financial report.",
      );
    }
    await this.repo.remove(existing);
  }
}

@ApiTags("Public - Financial Reports")
@Controller("public/financial-reports")
export class PublicFinancialReportController {
  constructor(private readonly service: FinancialReportService) {}

  @Get()
  async list() {
    return {
      message: "Financial reports retrieved successfully",
      data: await this.service.findPublic(),
    };
  }

  @Get("summary")
  async summary() {
    return {
      message: "Financial report summary retrieved successfully",
      data: await this.service.getSummary(true),
    };
  }
}

@ApiTags("Admin - Financial Reports")
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN)
@Controller("admin/financial-reports")
export class AdminFinancialReportController {
  constructor(private readonly service: FinancialReportService) {}

  @Get()
  async list() {
    return {
      message: "Financial reports retrieved successfully",
      data: await this.service.findAllAdmin(),
    };
  }

  @Get("summary")
  async summary() {
    return {
      message: "Financial report summary retrieved successfully",
      data: await this.service.getSummary(false),
    };
  }

  @Post()
  async create(@Body() dto: UpsertFinancialEntryDto) {
    return {
      message: "Financial entry created successfully",
      data: await this.service.create(dto),
    };
  }

  @Patch(":id")
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: Partial<UpsertFinancialEntryDto>,
  ) {
    return {
      message: "Financial entry updated successfully",
      data: await this.service.update(id, dto),
    };
  }

  @Delete(":id")
  async remove(@Param("id", ParseUUIDPipe) id: string) {
    await this.service.remove(id);
    return { message: "Financial entry deleted successfully", data: null };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([FinancialEntry, Donor])],
  controllers: [
    PublicFinancialReportController,
    AdminFinancialReportController,
  ],
  providers: [FinancialReportService],
})
export class FinancialReportModule {}
