import { BadRequestException, Injectable } from '@nestjs/common';

const USDC_SCALE = 6;
const FX_RATE_SCALE = 6;
const BRL_SCALE = 2;

export interface UsdcToBrlQuote {
  amountUsdc: string;
  fxRate: string;
  amountBrl: string;
}

@Injectable()
export class FxService {
  convertUsdcToBrl(amountUsdc: string): UsdcToBrlQuote {
    const amountUsdcUnits = this.parseDecimalToScaledInt(
      amountUsdc,
      USDC_SCALE,
      'USDC amount',
    );
    const fxRateUnits = this.parseDecimalToScaledInt(
      this.getMockRate(),
      FX_RATE_SCALE,
      'USDC/BRL FX rate',
    );

    if (amountUsdcUnits <= 0n) {
      throw new BadRequestException('USDC amount must be positive');
    }

    if (fxRateUnits <= 0n) {
      throw new BadRequestException('USDC/BRL FX rate must be positive');
    }

    const divisor = 10n ** BigInt(USDC_SCALE + FX_RATE_SCALE);
    const brlCents = this.roundDiv(
      amountUsdcUnits * fxRateUnits * 10n ** BigInt(BRL_SCALE),
      divisor,
    );

    return {
      amountUsdc: this.formatScaledInt(amountUsdcUnits, USDC_SCALE),
      fxRate: this.formatScaledInt(fxRateUnits, FX_RATE_SCALE),
      amountBrl: this.formatScaledInt(brlCents, BRL_SCALE),
    };
  }

  private getMockRate() {
    return process.env.MOCK_USDC_BRL_RATE ?? '5';
  }

  private parseDecimalToScaledInt(
    value: string,
    scale: number,
    label: string,
  ) {
    const normalized = value.trim();
    const match = normalized.match(/^(\d+)(?:\.(\d+))?$/);

    if (!match) {
      throw new BadRequestException(`${label} must be a positive decimal`);
    }

    const [, whole, fraction = ''] = match;

    if (fraction.length > scale) {
      throw new BadRequestException(
        `${label} supports at most ${scale} decimal places`,
      );
    }

    return BigInt(`${whole}${fraction.padEnd(scale, '0')}`);
  }

  private roundDiv(numerator: bigint, denominator: bigint) {
    return (numerator + denominator / 2n) / denominator;
  }

  private formatScaledInt(value: bigint, scale: number) {
    if (scale === 0) {
      return value.toString();
    }

    const raw = value.toString().padStart(scale + 1, '0');
    const whole = raw.slice(0, -scale);
    const fraction = raw.slice(-scale);

    return `${whole}.${fraction}`;
  }
}
