import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateSiteSettingsDto } from './site-content.module';

describe('UpdateSiteSettingsDto', () => {
  it('accepts financial card copy and amount fields under whitelist validation', async () => {
    const dto = plainToInstance(UpdateSiteSettingsDto, {
      financialCard1PrimaryLabel: 'কর্জে হাসানা তহবিল',
      financialCard1Footer: 'স্থায়ী তহবিল',
      financialCard2Row1Label: 'কর্জে হাসানা বিতরণ ঋণ',
      financialCard2Row2Label: 'মোট সহায়তাপ্রাপ্ত পরিবার',
      financialCard2Footer: 'কর্জে হাসানা তহবিলে অবদান',
      financialCard3Row1Label: 'কর্জে হাসানা মোট তহবিল',
      financialCard3Row2Label: 'বিতরণকৃত ঋণ',
      financialCard3Row3Label: 'বর্তমান অবশিষ্ট তহবিল',
      financialCard3Footer: 'সাধারণ মানবিক সহায়তা',
      financialCard4Row1Label: 'মোট দুর্যোগ সহায়তা তহবিল',
      financialCard4Row2Label: 'মোট বিতরণকৃত তহবিল',
      financialCard4Row3Label: 'বর্তমান অবশিষ্ট তহবিল',
      financialCard4Row4Label: 'মোট উপকারভোগী সদস্য',
      financialCard4Footer: 'দুর্যোগকালীন সহযোগিতা',
      financialReportButtonLabel: 'পূর্ণ আর্থিক প্রতিবেদন',
      financialCard1Amount: 50000,
      financialCard2Row1Value: 25000,
      financialCard2Row2Value: 12,
      financialCard3Row1Value: 30000,
      financialCard3Row2Value: 10000,
      financialCard3Row3Value: 20000,
      financialCard4Row1Value: 40000,
      financialCard4Row2Value: 15000,
      financialCard4Row3Value: 25000,
      financialCard4Row4Value: 8,
    });

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    expect(errors).toHaveLength(0);
  });

  it('rejects negative financial card amounts and fractional member counts', async () => {
    const dto = plainToInstance(UpdateSiteSettingsDto, {
      financialCard1Amount: -1,
      financialCard2Row2Value: 1.5,
    });

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    expect(errors.map(({ property }) => property)).toEqual([
      'financialCard1Amount',
      'financialCard2Row2Value',
    ]);
  });
});
