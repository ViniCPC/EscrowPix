use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

declare_id!("3XJhjq1djfduZz5YQ9a2uT81ajZtdUTibzLJSBq81gCs");

const MAX_CONTRACT_ID_LEN: usize = 64;

#[program]
pub mod escrow_pix {
    use super::*;

    pub fn create_contract(
        ctx: Context<CreateContract>,
        contract_id: String,
        freelancer: Pubkey,
        amount: u64,
        deadline: i64,
    ) -> Result<()> {
        require!(
            !contract_id.is_empty() && contract_id.len() <= MAX_CONTRACT_ID_LEN,
            EscrowError::InvalidContractId
        );
        require!(amount > 0, EscrowError::InvalidAmount);
        require!(
            deadline > Clock::get()?.unix_timestamp,
            EscrowError::InvalidDeadline
        );

        let escrow_key = ctx.accounts.escrow_contract.key();
        let escrow_contract = &mut ctx.accounts.escrow_contract;
        escrow_contract.contract_id = contract_id.clone();
        escrow_contract.contractor = ctx.accounts.contractor.key();
        escrow_contract.freelancer = freelancer;
        escrow_contract.amount = amount;
        escrow_contract.deadline = deadline;
        escrow_contract.is_funded = false;
        escrow_contract.is_released = false;
        escrow_contract.bump = ctx.bumps.escrow_contract;

        msg!(
            "ESCROWPIX_EVENT event=create contract_id={} escrow={} amount={}",
            contract_id,
            escrow_key,
            amount
        );

        Ok(())
    }

    pub fn deposit(ctx: Context<Deposit>) -> Result<()> {
        let escrow_key = ctx.accounts.escrow_contract.key();
        let escrow_contract = &mut ctx.accounts.escrow_contract;

        require!(!escrow_contract.is_funded, EscrowError::AlreadyFunded);
        require!(!escrow_contract.is_released, EscrowError::AlreadyReleased);
        require!(
            ctx.accounts.contractor_token_account.amount >= escrow_contract.amount,
            EscrowError::InsufficientFunds
        );

        let cpi_accounts = Transfer {
            from: ctx.accounts.contractor_token_account.to_account_info(),
            to: ctx.accounts.vault_token_account.to_account_info(),
            authority: ctx.accounts.contractor.to_account_info(),
        };
        let cpi_context =
            CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi_accounts);

        token::transfer(cpi_context, escrow_contract.amount)?;
        escrow_contract.is_funded = true;

        msg!(
            "ESCROWPIX_EVENT event=deposit contract_id={} escrow={} amount={}",
            escrow_contract.contract_id,
            escrow_key,
            escrow_contract.amount
        );

        Ok(())
    }

    pub fn approve_and_release(ctx: Context<ApproveAndRelease>) -> Result<()> {
        let escrow_key = ctx.accounts.escrow_contract.key();
        let escrow_contract = &mut ctx.accounts.escrow_contract;

        require!(escrow_contract.is_funded, EscrowError::NotFunded);
        require!(!escrow_contract.is_released, EscrowError::AlreadyReleased);

        let contractor = escrow_contract.contractor;
        let freelancer = escrow_contract.freelancer;
        let signer_seeds: &[&[u8]] = &[
            b"escrow",
            contractor.as_ref(),
            freelancer.as_ref(),
            &[escrow_contract.bump],
        ];
        let signer = &[signer_seeds];

        let cpi_accounts = Transfer {
            from: ctx.accounts.vault_token_account.to_account_info(),
            to: ctx.accounts.freelancer_token_account.to_account_info(),
            authority: escrow_contract.to_account_info(),
        };
        let cpi_context = CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            cpi_accounts,
            signer,
        );

        token::transfer(cpi_context, escrow_contract.amount)?;
        escrow_contract.is_released = true;

        msg!(
            "ESCROWPIX_EVENT event=approve contract_id={} escrow={} amount={}",
            escrow_contract.contract_id,
            escrow_key,
            escrow_contract.amount
        );

        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(contract_id: String, freelancer: Pubkey)]
pub struct CreateContract<'info> {
    #[account(
        init,
        payer = contractor,
        space = 8 + EscrowContract::LEN,
        seeds = [b"escrow", contractor.key().as_ref(), freelancer.as_ref()],
        bump
    )]
    pub escrow_contract: Account<'info, EscrowContract>,
    #[account(
        init,
        payer = contractor,
        token::mint = mint,
        token::authority = escrow_contract,
        seeds = [b"vault", escrow_contract.key().as_ref()],
        bump
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    pub mint: Account<'info, Mint>,
    #[account(mut)]
    pub contractor: Signer<'info>,
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(
        mut,
        has_one = contractor,
        seeds = [
            b"escrow",
            escrow_contract.contractor.as_ref(),
            escrow_contract.freelancer.as_ref()
        ],
        bump = escrow_contract.bump
    )]
    pub escrow_contract: Account<'info, EscrowContract>,
    #[account(mut)]
    pub contractor: Signer<'info>,
    #[account(
        mut,
        constraint = contractor_token_account.owner == contractor.key()
            @ EscrowError::InvalidContractorTokenAccount,
        constraint = contractor_token_account.mint == vault_token_account.mint
            @ EscrowError::InvalidMint
    )]
    pub contractor_token_account: Account<'info, TokenAccount>,
    #[account(
        mut,
        seeds = [b"vault", escrow_contract.key().as_ref()],
        bump,
        token::authority = escrow_contract
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct ApproveAndRelease<'info> {
    #[account(
        mut,
        has_one = contractor,
        seeds = [
            b"escrow",
            escrow_contract.contractor.as_ref(),
            escrow_contract.freelancer.as_ref()
        ],
        bump = escrow_contract.bump
    )]
    pub escrow_contract: Account<'info, EscrowContract>,
    pub contractor: Signer<'info>,
    #[account(
        mut,
        seeds = [b"vault", escrow_contract.key().as_ref()],
        bump,
        token::authority = escrow_contract,
        constraint = vault_token_account.amount >= escrow_contract.amount
            @ EscrowError::InsufficientFunds
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    #[account(
        mut,
        constraint = freelancer_token_account.owner == escrow_contract.freelancer
            @ EscrowError::InvalidFreelancerTokenAccount,
        constraint = freelancer_token_account.mint == vault_token_account.mint
            @ EscrowError::InvalidMint
    )]
    pub freelancer_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[account]
pub struct EscrowContract {
    pub contract_id: String,
    pub contractor: Pubkey,
    pub freelancer: Pubkey,
    pub amount: u64,
    pub deadline: i64,
    pub is_funded: bool,
    pub is_released: bool,
    pub bump: u8,
}

impl EscrowContract {
    pub const LEN: usize = 4 + MAX_CONTRACT_ID_LEN + 32 + 32 + 8 + 8 + 1 + 1 + 1;
}

#[error_code]
pub enum EscrowError {
    #[msg("Contract id must be 1 to 64 bytes")]
    InvalidContractId,
    #[msg("Amount must be greater than zero")]
    InvalidAmount,
    #[msg("Deadline must be in the future")]
    InvalidDeadline,
    #[msg("Contract is already funded")]
    AlreadyFunded,
    #[msg("Contract is not funded")]
    NotFunded,
    #[msg("Contract has already released funds")]
    AlreadyReleased,
    #[msg("Token account does not have enough funds")]
    InsufficientFunds,
    #[msg("Contractor token account is invalid")]
    InvalidContractorTokenAccount,
    #[msg("Freelancer token account is invalid")]
    InvalidFreelancerTokenAccount,
    #[msg("Token mint does not match")]
    InvalidMint,
}
