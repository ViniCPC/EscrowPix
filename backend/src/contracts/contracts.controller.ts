import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ContractsService } from './contracts.service';
import { CreateContractDto } from './dto/create-contract.dto';

@Controller('contracts')
export class ContractsController {
  constructor(private readonly contractsService: ContractsService) {}

  @Post()
  create(@Body() createContractDto: CreateContractDto) {
    return this.contractsService.create(createContractDto);
  }

  @Get()
  list() {
    return this.contractsService.list();
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.contractsService.findById(id);
  }

  @Post(':id/approve')
  approve(@Param('id') id: string) {
    return this.contractsService.approve(id);
  }

  @Post(':id/mock-deposit')
  mockDeposit(@Param('id') id: string) {
    return this.contractsService.mockDeposit(id);
  }
}
