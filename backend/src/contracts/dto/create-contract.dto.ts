import { Transform, Type } from 'class-transformer';
import {
  IsDate,
  IsNotEmpty,
  IsNumber,
  IsString,
  Min,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateContractDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  contractorName!: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  freelancerName!: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  freelancerWallet!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0.000001)
  amountUsdc!: number;

  @Type(() => Date)
  @IsDate()
  deadline!: Date;
}
