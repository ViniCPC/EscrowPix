import { SolanaService } from './solana.service';

describe('SolanaService', () => {
  it('parses deposit and approve logs emitted by the escrow program', () => {
    const service = new SolanaService({} as never, {} as never);

    const events = service.parseEscrowPixEvents('signature-1', 123n, [
      'Program log: Instruction: Deposit',
      'Program log: ESCROWPIX_EVENT event=deposit contract_id=contract-1 escrow=EscrowPda amount=100000000',
      'Program log: ESCROWPIX_EVENT event=approve contract_id=contract-1 escrow=EscrowPda amount=100000000',
    ]);

    expect(events).toEqual([
      {
        signature: 'signature-1',
        programId: expect.any(String),
        eventType: 'deposit',
        contractId: 'contract-1',
        slot: 123n,
        payload: {
          event: 'deposit',
          contractId: 'contract-1',
          escrow: 'EscrowPda',
          amount: '100000000',
        },
      },
      {
        signature: 'signature-1',
        programId: expect.any(String),
        eventType: 'approve',
        contractId: 'contract-1',
        slot: 123n,
        payload: {
          event: 'approve',
          contractId: 'contract-1',
          escrow: 'EscrowPda',
          amount: '100000000',
        },
      },
    ]);
  });
});
