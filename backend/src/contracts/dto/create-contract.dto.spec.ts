import 'reflect-metadata';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateContractDto } from './create-contract.dto';

describe('CreateContractDto', () => {
  it('accepts and transforms a valid payload', async () => {
    const dto = plainToInstance(CreateContractDto, {
      contractorName: ' Empresa X ',
      freelancerName: ' Joao Freelancer ',
      freelancerWallet: ' wallet_solana_aqui ',
      amountUsdc: '100.25',
      deadline: '2026-07-20T23:59:59.000Z',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.contractorName).toBe('Empresa X');
    expect(dto.freelancerName).toBe('Joao Freelancer');
    expect(dto.freelancerWallet).toBe('wallet_solana_aqui');
    expect(dto.amountUsdc).toBe(100.25);
    expect(dto.deadline).toBeInstanceOf(Date);
  });

  it('rejects invalid contract payloads', async () => {
    const dto = plainToInstance(CreateContractDto, {
      contractorName: '',
      freelancerName: '',
      freelancerWallet: '',
      amountUsdc: 0,
      deadline: 'invalid-date',
    });

    const errors = await validate(dto);
    const fields = errors.map((error) => error.property);

    expect(fields).toEqual(
      expect.arrayContaining([
        'contractorName',
        'freelancerName',
        'freelancerWallet',
        'amountUsdc',
        'deadline',
      ]),
    );
  });
});
