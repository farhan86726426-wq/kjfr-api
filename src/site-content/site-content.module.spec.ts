import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateSiteSettingsDto } from './site-content.module';

describe('UpdateSiteSettingsDto', () => {
  it('accepts all financial card copy fields under whitelist validation', async () => {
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
    });

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    expect(errors).toHaveLength(0);
  });
});
