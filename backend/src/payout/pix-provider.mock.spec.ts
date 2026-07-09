import { PixProviderMock } from './pix-provider.mock';

describe('PixProviderMock', () => {
  it('returns a paid mock PIX response', async () => {
    const provider = new PixProviderMock();

    const response = await provider.sendPix({
      contractId: 'contract-1',
      amountBrl: 100,
      pixKey: 'pix-key',
      idempotencyKey: 'payout:contract-1',
    });

    expect(response).toEqual({
      providerPaymentId: 'pix_mock_payout_contract-1',
      status: 'PAID',
    });
  });
});
