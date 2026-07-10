import { Transform, Type } from 'class-transformer';
import {
  IsDate,
  IsNotEmpty,
  IsNumber,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateContractDto {
  @ApiProperty({
    example: 'Empresa X',
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  contractorName!: string;

  @ApiProperty({
    example: 'Joao Freelancer',
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  freelancerName!: string;

  @ApiProperty({
    description:
      'In demo mode this can be a placeholder. In Web3 mode it must be a Solana public key.',
    example: 'wallet_solana_aqui',
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  freelancerWallet!: string;

  @ApiProperty({
    example: 100,
    minimum: 0.000001,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0.000001)
  amountUsdc!: number;

  @ApiProperty({
    example: '2026-07-20T23:59:59.000Z',
  })
  @Type(() => Date)
  @IsDate()
  deadline!: Date;
}
