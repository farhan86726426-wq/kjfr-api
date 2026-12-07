import { Repository } from 'typeorm';
import { FinancialEntry } from './entities/financial-entry.entity';
import { FinancialReportService } from './financial-report.module';

function createEntry(overrides: Partial<FinancialEntry>): FinancialEntry {
  return {
    id: 'entry-id',
    date: '2026-01-01',
    type: 'income',
    category: 'সাধারণ',
    title: 'হিসাব',
    amount: '0',
    fundName: 'সাধারণ তহবিল',
    homepageCard: 'none',
    beneficiaryCount: 0,
    sourceQardApplicationId: null,
    reference: 'REF-1',
    isPublished: true,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

describe('FinancialReportService', () => {
  it('builds published homepage totals and deducts Qard loan disbursements from the fund balance', async () => {
    const entries = [
      createEntry({
        type: 'income',
        amount: '1000',
        homepageCard: 'qard-fund',
      }),
      createEntry({
        type: 'expense',
        amount: '200',
        homepageCard: 'qard-loan',
        beneficiaryCount: 3,
      }),
      createEntry({
        type: 'income',
        amount: '50',
        homepageCard: 'qard-loan',
      }),
      createEntry({
        type: 'expense',
        amount: '500',
        homepageCard: 'qard-loan',
        beneficiaryCount: 4,
        isPublished: false,
      }),
      createEntry({
        type: 'expense',
        amount: '100',
        homepageCard: 'none',
        beneficiaryCount: 8,
      }),
    ];
    const repo = {
      find: jest.fn().mockResolvedValue(entries),
    };
    const service = new FinancialReportService(
      repo as unknown as Repository<FinancialEntry>,
    );

    const summary = await service.getSummary();
    const qardFund = summary.homepageCards.find((card) => card.id === 'qard-fund');
    const qardLoan = summary.homepageCards.find((card) => card.id === 'qard-loan');

    expect(qardFund?.balance).toBe(850);
    expect(qardLoan).toMatchObject({
      income: 50,
      expense: 200,
      balance: -150,
      beneficiaryCount: 3,
      entryCount: 2,
    });
    expect(summary.totalExpense).toBe(800);
  });
});
