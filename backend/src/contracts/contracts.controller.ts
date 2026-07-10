import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ContractsService } from './contracts.service';
import { CreateContractDto } from './dto/create-contract.dto';

@ApiTags('contracts')
@Controller('contracts')
export class ContractsController {
  constructor(private readonly contractsService: ContractsService) {}

  @ApiOperation({
    summary: 'Create a contract awaiting USDC deposit',
  })
  @Post()
  create(@Body() createContractDto: CreateContractDto) {
    return this.contractsService.create(createContractDto);
  }

  @ApiOperation({
    summary: 'List contracts',
  })
  @Get()
  list() {
    return this.contractsService.list();
  }

  @ApiOperation({
    summary: 'Find contract by id',
  })
  @ApiParam({ name: 'id' })
  @Get(':id')
  findById(@Param('id') id: string) {
    return this.contractsService.findById(id);
  }

  @ApiOperation({
    summary: 'Approve a funded contract and enqueue mock PIX payout',
  })
  @ApiParam({ name: 'id' })
  @Post(':id/approve')
  approve(@Param('id') id: string) {
    return this.contractsService.approve(id);
  }

  @ApiOperation({
    summary: 'Demo only: simulate USDC deposit and create ledger entries',
  })
  @ApiParam({ name: 'id' })
  @Post(':id/mock-deposit')
  mockDeposit(@Param('id') id: string) {
    return this.contractsService.mockDeposit(id);
  }
}
