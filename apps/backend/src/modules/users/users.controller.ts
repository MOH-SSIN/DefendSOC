import { Controller, Get, Query } from '@nestjs/common';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('search')
  async search(@Query('query') query: string) {
    console.log(`🔍 Searching for users matching: ${query}`);
    return await this.usersService.searchUsers(query);
  }
}