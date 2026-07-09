import {
  Connection,
  PublicKey,
  SYSVAR_RENT_PUBKEY,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from '@solana/web3.js';
import { Buffer } from 'buffer';
import {
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import type { Contract } from './contracts';

const DEFAULT_PROGRAM_ID = '3XJhjq1djfduZz5YQ9a2uT81ajZtdUTibzLJSBq81gCs';
const DEFAULT_DEVNET_USDC_MINT = '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU';
const CREATE_CONTRACT_IX = 'create_contract';
const DEPOSIT_IX = 'deposit';

export const SOLANA_RPC_URL =
  import.meta.env.VITE_SOLANA_RPC_URL ?? 'https://api.devnet.solana.com';

export const SOLANA_PROGRAM_ID = new PublicKey(
  import.meta.env.VITE_SOLANA_PROGRAM_ID ?? DEFAULT_PROGRAM_ID,
);

export const SOLANA_USDC_MINT = new PublicKey(
  import.meta.env.VITE_SOLANA_USDC_MINT ?? DEFAULT_DEVNET_USDC_MINT,
);

export interface DepositTransactionResult {
  escrowAddress: string;
  signature: string;
  vaultAddress: string;
}

export async function sendEscrowDepositTransaction(input: {
  connection: Connection;
  contract: Contract;
  payer: PublicKey;
  sendTransaction(
    transaction: Transaction,
    connection: Connection,
  ): Promise<string>;
}): Promise<DepositTransactionResult> {
  const freelancer = parsePublicKey(
    input.contract.freelancerWallet,
    'Freelancer wallet',
  );
  const amount = parseDecimalToScaledInt(
    input.contract.amountUsdc,
    getUsdcDecimals(),
  );
  const deadline = BigInt(Math.floor(new Date(input.contract.deadline).getTime() / 1000));
  const [escrowPda] = getEscrowPda(input.payer, freelancer);
  const [vaultPda] = getVaultPda(escrowPda);
  const contractorTokenAccount = getAssociatedTokenAddressSync(
    SOLANA_USDC_MINT,
    input.payer,
  );
  const contractorTokenAccountInfo = await input.connection.getAccountInfo(
    contractorTokenAccount,
  );

  if (!contractorTokenAccountInfo) {
    throw new Error('USDC token account not found for the connected wallet');
  }

  const transaction = new Transaction();
  const escrowAccountInfo = await input.connection.getAccountInfo(escrowPda);

  if (!escrowAccountInfo) {
    transaction.add(
      await buildCreateContractInstruction({
        amount,
        contractId: input.contract.id,
        contractor: input.payer,
        deadline,
        escrowPda,
        freelancer,
        vaultPda,
      }),
    );
  }

  transaction.add(
    await buildDepositInstruction({
      contractor: input.payer,
      contractorTokenAccount,
      escrowPda,
      vaultPda,
    }),
  );

  const signature = await input.sendTransaction(transaction, input.connection);
  await input.connection.confirmTransaction(signature, 'confirmed');

  return {
    escrowAddress: escrowPda.toBase58(),
    signature,
    vaultAddress: vaultPda.toBase58(),
  };
}

export function getSolanaExplorerUrl(signature: string) {
  return `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
}

function getEscrowPda(contractor: PublicKey, freelancer: PublicKey) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('escrow'), contractor.toBuffer(), freelancer.toBuffer()],
    SOLANA_PROGRAM_ID,
  );
}

function getVaultPda(escrowPda: PublicKey) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('vault'), escrowPda.toBuffer()],
    SOLANA_PROGRAM_ID,
  );
}

async function buildCreateContractInstruction(input: {
  amount: bigint;
  contractId: string;
  contractor: PublicKey;
  deadline: bigint;
  escrowPda: PublicKey;
  freelancer: PublicKey;
  vaultPda: PublicKey;
}) {
  return new TransactionInstruction({
    programId: SOLANA_PROGRAM_ID,
    keys: [
      { pubkey: input.escrowPda, isSigner: false, isWritable: true },
      { pubkey: input.vaultPda, isSigner: false, isWritable: true },
      { pubkey: SOLANA_USDC_MINT, isSigner: false, isWritable: false },
      { pubkey: input.contractor, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false },
    ],
    data: concatBytes(
      await anchorDiscriminator(CREATE_CONTRACT_IX),
      encodeString(input.contractId),
      input.freelancer.toBytes(),
      encodeU64(input.amount),
      encodeI64(input.deadline),
    ),
  });
}

async function buildDepositInstruction(input: {
  contractor: PublicKey;
  contractorTokenAccount: PublicKey;
  escrowPda: PublicKey;
  vaultPda: PublicKey;
}) {
  return new TransactionInstruction({
    programId: SOLANA_PROGRAM_ID,
    keys: [
      { pubkey: input.escrowPda, isSigner: false, isWritable: true },
      { pubkey: input.contractor, isSigner: true, isWritable: false },
      {
        pubkey: input.contractorTokenAccount,
        isSigner: false,
        isWritable: true,
      },
      { pubkey: input.vaultPda, isSigner: false, isWritable: true },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    ],
    data: await anchorDiscriminator(DEPOSIT_IX),
  });
}

async function anchorDiscriminator(name: string) {
  const input = toArrayBuffer(new TextEncoder().encode(`global:${name}`));
  const digest = await crypto.subtle.digest('SHA-256', input);
  return Buffer.from(new Uint8Array(digest).slice(0, 8));
}

function encodeString(value: string) {
  const encoded = new TextEncoder().encode(value);
  return concatBytes(encodeU32(encoded.length), encoded);
}

function encodeU32(value: number) {
  const buffer = new ArrayBuffer(4);
  new DataView(buffer).setUint32(0, value, true);
  return new Uint8Array(buffer);
}

function encodeI64(value: bigint) {
  const buffer = new ArrayBuffer(8);
  new DataView(buffer).setBigInt64(0, value, true);
  return new Uint8Array(buffer);
}

function encodeU64(value: bigint) {
  const buffer = new ArrayBuffer(8);
  new DataView(buffer).setBigUint64(0, value, true);
  return new Uint8Array(buffer);
}

function concatBytes(...chunks: Uint8Array[]): Buffer {
  const length = chunks.reduce((total, chunk) => total + chunk.length, 0);
  const bytes = new Uint8Array(length);
  let offset = 0;

  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }

  return Buffer.from(bytes);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

function parseDecimalToScaledInt(value: string, scale: number) {
  const match = value.trim().match(/^(\d+)(?:\.(\d+))?$/);

  if (!match) {
    throw new Error('USDC amount must be a decimal string');
  }

  const [, whole, fraction = ''] = match;

  if (fraction.length > scale) {
    throw new Error(`USDC amount supports at most ${scale} decimals`);
  }

  return BigInt(`${whole}${fraction.padEnd(scale, '0')}`);
}

function parsePublicKey(value: string, label: string) {
  try {
    return new PublicKey(value);
  } catch {
    throw new Error(`${label} must be a Solana public key`);
  }
}

function getUsdcDecimals() {
  const value = Number(import.meta.env.VITE_SOLANA_USDC_DECIMALS ?? 6);
  return Number.isInteger(value) && value >= 0 ? value : 6;
}
