import { BadRequestException } from '@nestjs/common';
import { FxService } from './fx.service';

describe('FxService', () => {
  const previousRate = process.env.MOCK_USDC_BRL_RATE;

  afterEach(() => {
    if (previousRate === undefined) {
      delete process.env.MOCK_USDC_BRL_RATE;
    } else {
      process.env.MOCK_USDC_BRL_RATE = previousRate;
    }
  });

  it('converts USDC to BRL using the fixed mock rate', () => {
    delete process.env.MOCK_USDC_BRL_RATE;
    const service = new FxService();

    expect(service.convertUsdcToBrl('100.000000')).toEqual({
      amountUsdc: '100.000000',
      fxRate: '5.000000',
      amountBrl: '500.00',
    });
  });

  it('supports overriding the mock rate by env', () => {
    process.env.MOCK_USDC_BRL_RATE = '5.25';
    const service = new FxService();

    expect(service.convertUsdcToBrl('10.000000')).toEqual({
      amountUsdc: '10.000000',
      fxRate: '5.250000',
      amountBrl: '52.50',
    });
  });

  it('rejects invalid rates', () => {
    process.env.MOCK_USDC_BRL_RATE = '0';
    const service = new FxService();

    expect(() => service.convertUsdcToBrl('10.000000')).toThrow(
      BadRequestException,
    );
  });
});
