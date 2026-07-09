export type ContractStatus =
  | 'AWAITING_DEPOSIT'
  | 'CREATED'
  | 'FUNDED'
  | 'APPROVED'
  | 'PAID'
  | 'COMPLETED'
  | 'DISPUTED'
  | 'REFUNDED';

export interface ContractTransaction {
  id: string;
  type: string;
  status: string;
  amount: string;
  currency: string;
  metadata?: unknown;
  createdAt: string;
  updatedAt: string;
}

export interface Contract {
  id: string;
  contractorName: string;
  freelancerName: string;
  freelancerWallet: string;
  amountUsdc: string;
  fxRate: string | null;
  amountBrl: string | null;
  status: ContractStatus;
  deadline: string;
  createdAt: string;
  updatedAt: string;
  transactions: ContractTransaction[];
}

export interface CreateContractInput {
  contractorName: string;
  freelancerName: string;
  freelancerWallet: string;
  amountUsdc: number;
  deadline: string;
}
