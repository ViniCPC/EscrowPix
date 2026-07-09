import * as anchor from "@coral-xyz/anchor";
import {
  createAssociatedTokenAccount,
  createMint,
  getAccount,
  mintTo,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import {
  Keypair,
  PublicKey,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
} from "@solana/web3.js";
import assert from "assert";

describe("escrowpix", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const workspace = anchor.workspace as Record<string, anchor.Program<any>>;
  const program = workspace.Escrowpix ?? workspace.EscrowPix;
  const payer = (provider.wallet as anchor.Wallet & { payer: Keypair }).payer;
  const freelancer = Keypair.generate();

  const contractId = "contract_123";
  const amount = 100_000_000;
  const deadline = Math.floor(Date.now() / 1000) + 3600;

  let mint: PublicKey;
  let contractorTokenAccount: PublicKey;
  let freelancerTokenAccount: PublicKey;
  let escrowContract: PublicKey;
  let vaultTokenAccount: PublicKey;

  before(async () => {
    mint = await createMint(
      provider.connection,
      payer,
      payer.publicKey,
      null,
      6,
    );

    contractorTokenAccount = await createAssociatedTokenAccount(
      provider.connection,
      payer,
      mint,
      payer.publicKey,
    );

    freelancerTokenAccount = await createAssociatedTokenAccount(
      provider.connection,
      payer,
      mint,
      freelancer.publicKey,
    );

    await mintTo(
      provider.connection,
      payer,
      mint,
      contractorTokenAccount,
      payer,
      amount,
    );

    [escrowContract] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("escrow"),
        payer.publicKey.toBuffer(),
        freelancer.publicKey.toBuffer(),
      ],
      program.programId,
    );

    [vaultTokenAccount] = PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), escrowContract.toBuffer()],
      program.programId,
    );
  });

  it("runs create -> deposit -> approve", async () => {
    await (program.methods as any)
      .createContract(
        contractId,
        freelancer.publicKey,
        new anchor.BN(amount),
        new anchor.BN(deadline),
      )
      .accounts({
        escrowContract,
        vaultTokenAccount,
        mint,
        contractor: payer.publicKey,
        systemProgram: SystemProgram.programId,
        tokenProgram: TOKEN_PROGRAM_ID,
        rent: SYSVAR_RENT_PUBKEY,
      })
      .rpc();

    let state = await (program.account as any).escrowContract.fetch(
      escrowContract,
    );
    assert.equal(state.contractor.toBase58(), payer.publicKey.toBase58());
    assert.equal(state.contractId, contractId);
    assert.equal(state.freelancer.toBase58(), freelancer.publicKey.toBase58());
    assert.equal(state.amount.toNumber(), amount);
    assert.equal(state.isFunded, false);
    assert.equal(state.isReleased, false);

    await (program.methods as any)
      .deposit()
      .accounts({
        escrowContract,
        contractor: payer.publicKey,
        contractorTokenAccount,
        vaultTokenAccount,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc();

    state = await (program.account as any).escrowContract.fetch(escrowContract);
    const vaultAfterDeposit = await getAccount(
      provider.connection,
      vaultTokenAccount,
    );
    assert.equal(state.isFunded, true);
    assert.equal(vaultAfterDeposit.amount, BigInt(amount));

    await (program.methods as any)
      .approveAndRelease()
      .accounts({
        escrowContract,
        contractor: payer.publicKey,
        vaultTokenAccount,
        freelancerTokenAccount,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc();

    state = await (program.account as any).escrowContract.fetch(escrowContract);
    const freelancerToken = await getAccount(
      provider.connection,
      freelancerTokenAccount,
    );
    assert.equal(state.isReleased, true);
    assert.equal(freelancerToken.amount, BigInt(amount));
  });
});
